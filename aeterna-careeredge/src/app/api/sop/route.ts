import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { checkEntitlement } from "@/lib/monetization/entitlements";
import { trackProgressEvent } from "@/lib/guidance/progress";
import {
  buildBlankDraft,
  countWords,
  generateSopDraft,
  getOutlineForType,
  validateRequiredSopIntake,
} from "@/lib/sop/service";
import {
  createSopRecord,
  createSopVersionSafe,
  hydrateSopRecord,
} from "@/lib/sop/db-helpers";
import type { SopIntakeData, SopType } from "@/lib/sop/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const sort = searchParams.get("sort") || "updated_desc";

    const sops = (
      await db.sopDocument.findMany({
        where: { userId: session.userId },
        orderBy:
          sort === "title_asc"
            ? { title: "asc" }
            : sort === "created_desc"
              ? { createdAt: "desc" }
              : { updatedAt: "desc" },
      })
    ).map((s) => hydrateSopRecord(s));

    const filtered = q
      ? sops.filter((s) =>
          [s.title, s.targetUniversity || "", s.targetProgram || "", s.fieldOfStudy || ""]
            .join(" ")
            .toLowerCase()
            .includes(q)
        )
      : sops;

    return NextResponse.json({ sops: filtered });
  } catch (err) {
    console.error("[SOP GET]", err);
    return NextResponse.json({ error: "Failed to load SOP documents." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const entitlement = await checkEntitlement(session.userId, "SOP_DOCUMENT");
    if (!entitlement.allowed) {
      return NextResponse.json(
        { error: entitlement.reason, quotaExhausted: true, meter: entitlement.meter },
        { status: 402 },
      );
    }

    const body = (await req.json().catch(() => null)) as {
      mode?: "SCRATCH" | "AI";
      title?: string;
      sopType?: SopType;
      intake?: Partial<SopIntakeData>;
    } | null;

    if (!body) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const sopType: SopType = body.sopType || body.intake?.sopType || "MASTERS";
    const intake: SopIntakeData = {
      title: (body.title || body.intake?.title || "Statement of Purpose").trim(),
      targetUniversity: (body.intake?.targetUniversity || "").trim(),
      country: (body.intake?.country || "").trim(),
      degreeLevel: (body.intake?.degreeLevel || "").trim(),
      targetProgram: (body.intake?.targetProgram || "").trim(),
      fieldOfStudy: (body.intake?.fieldOfStudy || "").trim(),
      intake: (body.intake?.intake || "").trim(),
      wordLimit: Math.min(3000, Math.max(250, Number(body.intake?.wordLimit) || 1000)),
      deadline: (body.intake?.deadline || "").trim(),
      sopType,
      sopPurpose: (body.intake?.sopPurpose || "").trim(),
      fullName: (body.intake?.fullName || "").trim(),
      currentEducation: (body.intake?.currentEducation || "").trim(),
      institution: (body.intake?.institution || "").trim(),
      academicAchievements: (body.intake?.academicAchievements || "").trim(),
      relevantSubjects: (body.intake?.relevantSubjects || "").trim(),
      projects: (body.intake?.projects || "").trim(),
      researchExperience: (body.intake?.researchExperience || "").trim(),
      internships: (body.intake?.internships || "").trim(),
      professionalExperience: (body.intake?.professionalExperience || "").trim(),
      certifications: (body.intake?.certifications || "").trim(),
      extracurriculars: (body.intake?.extracurriculars || "").trim(),
      whyThisField: (body.intake?.whyThisField || "").trim(),
      whyThisProgram: (body.intake?.whyThisProgram || "").trim(),
      whyThisUniversity: (body.intake?.whyThisUniversity || "").trim(),
      relevantPersonalExperiences: (body.intake?.relevantPersonalExperiences || "").trim(),
      academicInterests: (body.intake?.academicInterests || "").trim(),
      shortTermGoals: (body.intake?.shortTermGoals || "").trim(),
      longTermGoals: (body.intake?.longTermGoals || "").trim(),
      futureContribution: (body.intake?.futureContribution || "").trim(),
      academicChallenges: (body.intake?.academicChallenges || "").trim(),
      careerTransitions: (body.intake?.careerTransitions || "").trim(),
      additionalResearchInterests: (body.intake?.additionalResearchInterests || "").trim(),
      leadershipExperiences: (body.intake?.leadershipExperiences || "").trim(),
      personalCircumstances: (body.intake?.personalCircumstances || "").trim(),
    };

    let draftContent = "";
    let usedFallback = false;

    if (body.mode === "AI") {
      // Auto-enrich empty personal background fields from CareerEdge profile/resume/projects
      const [user, profile, educations, experiences, projects, certifications, skills] =
        await Promise.all([
          db.user.findUnique({ where: { id: session.userId }, select: { name: true } }),
          db.studentProfile.findUnique({ where: { userId: session.userId } }),
          db.educationRecord.findMany({ where: { userId: session.userId } }),
          db.studentExperience.findMany({ where: { userId: session.userId } }),
          db.studentProject.findMany({ where: { userId: session.userId } }),
          db.certification.findMany({ where: { userId: session.userId } }),
          db.studentSkill.findMany({ where: { userId: session.userId } }),
        ]);

      const latestEdu = educations[0];
      if (!intake.fullName && user?.name) intake.fullName = user.name;
      if (!intake.currentEducation) {
        intake.currentEducation = latestEdu
          ? `${latestEdu.degree || latestEdu.level}${latestEdu.fieldOfStudy ? ` in ${latestEdu.fieldOfStudy}` : ""}`
          : profile?.course || "";
      }
      if (!intake.institution) intake.institution = latestEdu?.institution || profile?.institution || "";
      if (!intake.academicAchievements && latestEdu?.scoreOrGrade) {
        intake.academicAchievements = `Grade/Score: ${latestEdu.scoreOrGrade}`;
      }
      if (!intake.relevantSubjects && skills.length > 0) {
        intake.relevantSubjects = skills.map((s) => s.name).slice(0, 10).join(", ");
      }
      if (!intake.projects && projects.length > 0) {
        intake.projects = projects
          .slice(0, 4)
          .map((p) => `${p.title}${p.description ? ` (${p.description})` : ""}`)
          .join("; ");
      }
      if (!intake.internships && experiences.length > 0) {
        intake.internships = experiences
          .filter((e) => (e.jobTitle || "").toLowerCase().includes("intern"))
          .map((e) => `${e.jobTitle} at ${e.companyName}${e.description ? `: ${e.description}` : ""}`)
          .join("; ");
      }
      if (!intake.professionalExperience && experiences.length > 0) {
        intake.professionalExperience = experiences
          .filter((e) => !(e.jobTitle || "").toLowerCase().includes("intern"))
          .map((e) => `${e.jobTitle} at ${e.companyName}${e.description ? `: ${e.description}` : ""}`)
          .join("; ");
      }
      if (!intake.certifications && certifications.length > 0) {
        intake.certifications = certifications
          .slice(0, 5)
          .map((c) => `${c.title}${c.issuingOrganization ? ` (${c.issuingOrganization})` : ""}`)
          .join(", ");
      }

      const intakeCheck = validateRequiredSopIntake(intake);
      if (!intakeCheck.valid) {
        return NextResponse.json(
          { error: intakeCheck.message, missingFields: intakeCheck.missingFields },
          { status: 400 },
        );
      }

      const generated = await generateSopDraft(session.userId, intake);
      draftContent = generated.content;
      usedFallback = generated.usedFallback;
    } else {
      draftContent = buildBlankDraft(sopType, intake.targetUniversity, intake.targetProgram);
    }

    const wordCount = countWords(draftContent);
    const deadlineDate =
      intake.deadline && !Number.isNaN(new Date(intake.deadline).getTime())
        ? new Date(intake.deadline)
        : null;

    const created = await createSopRecord({
      userId: session.userId,
      title: intake.title || "Statement of Purpose",
      targetUniversity: intake.targetUniversity || null,
      targetProgram: intake.targetProgram || null,
      country: intake.country || null,
      degreeLevel: intake.degreeLevel || null,
      fieldOfStudy: intake.fieldOfStudy || null,
      intake: intake.intake || null,
      wordLimit: intake.wordLimit,
      deadline: deadlineDate,
      sopType,
      status: "DRAFT",
      intakeDataJson: JSON.stringify(intake),
      sectionsJson: JSON.stringify(getOutlineForType(sopType)),
      draftContent,
      wordCount,
    });

    await createSopVersionSafe({
      sopId: created.id,
      versionNumber: 1,
      content: draftContent,
      wordCount,
      note: body.mode === "AI" ? "Initial AI draft" : "Initial blank template",
    });

    await trackProgressEvent({
      userId: session.userId,
      eventType: "SOP_CREATED",
      title: `Created SOP: ${created.title}`,
      description: created.targetUniversity
        ? `Target: ${created.targetUniversity}`
        : undefined,
      refId: created.id,
    });

    return NextResponse.json({ sop: created, usedFallback }, { status: 201 });
  } catch (err) {
    console.error("[SOP POST]", err);
    return NextResponse.json({ error: "Failed to create SOP document." }, { status: 500 });
  }
}
