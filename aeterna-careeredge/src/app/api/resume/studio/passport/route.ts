import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user, profile, educations, experiences, projects, skills, certifications] =
      await Promise.all([
        db.user.findUnique({
          where: { id: session.userId },
          select: { name: true, email: true, mobile: true },
        }),
        db.studentProfile.findUnique({
          where: { userId: session.userId },
        }),
        db.educationRecord.findMany({
          where: { userId: session.userId },
          orderBy: { startYear: "desc" },
        }),
        db.studentExperience.findMany({
          where: { userId: session.userId },
        }),
        db.studentProject.findMany({
          where: { userId: session.userId },
        }),
        db.studentSkill.findMany({
          where: { userId: session.userId },
        }),
        db.certification.findMany({
          where: { userId: session.userId },
        }),
      ]);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      passport: {
        user: {
          name: user.name || "",
          email: user.email || "",
          mobile: user.mobile || "",
        },
        profile: profile
          ? {
              headline: profile.headline || "",
              bio: profile.bio || "",
              academicDomain: profile.academicDomain || "",
              specialization: profile.specialization || "",
              preferredJobRole: profile.preferredJobRole || "",
              targetIndustry: profile.targetIndustry || "",
              institution: profile.institution || "",
              course: profile.course || "",
              graduationYear: profile.graduationYear ? String(profile.graduationYear) : "",
            }
          : null,
        educations: educations.map((e) => ({
          id: e.id,
          degree: e.degree || "",
          institution: e.institution || "",
          specialization: e.fieldOfStudy || "",
          graduationYear: e.endYear ? String(e.endYear) : "",
          achievements: e.scoreOrGrade ? `Score: ${e.scoreOrGrade}` : "",
        })),
        experiences: experiences.map((exp) => {
          const startStr = exp.startDate
            ? new Date(exp.startDate).toISOString().slice(0, 7)
            : "";
          const endStr = exp.endDate
            ? new Date(exp.endDate).toISOString().slice(0, 7)
            : exp.isCurrent
              ? "Present"
              : "";
          return {
            id: exp.id,
            company: exp.companyName || "",
            title: exp.jobTitle || "",
            duration: [startStr, endStr].filter(Boolean).join(" - "),
            responsibilities: exp.description || "",
            achievements: "",
          };
        }),
        projects: projects.map((p) => ({
          id: p.id,
          name: p.title || "",
          description: p.description || "",
          tools: p.techStack || "",
          contributions: "",
          outcomes: "",
        })),
        skills: skills.map((s) => ({
          name: s.name,
          category: s.category || "TECHNICAL",
        })),
        certifications: certifications.map((c) => ({
          id: c.id,
          name: c.title || "",
          issuer: c.issuingOrganization || "",
          date: c.issueDate ? new Date(c.issueDate).toISOString().slice(0, 7) : "",
        })),
      },
    });
  } catch (err) {
    console.error("[Studio Passport GET Error]:", err);
    return NextResponse.json(
      { error: "Failed to load Career Passport data." },
      { status: 500 }
    );
  }
}
