import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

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
    const internships = experiences
      .filter((e) => (e.jobTitle || "").toLowerCase().includes("intern"))
      .map((e) => `${e.jobTitle} at ${e.companyName}${e.description ? `: ${e.description}` : ""}`)
      .join("; ");
    const workExps = experiences
      .filter((e) => !(e.jobTitle || "").toLowerCase().includes("intern"))
      .map((e) => `${e.jobTitle} at ${e.companyName}${e.description ? `: ${e.description}` : ""}`)
      .join("; ");

    return NextResponse.json({
      imported: {
        fullName: user?.name || "",
        currentEducation: latestEdu
          ? `${latestEdu.degree || latestEdu.level}${latestEdu.fieldOfStudy ? ` in ${latestEdu.fieldOfStudy}` : ""}`
          : profile?.course || "",
        institution: latestEdu?.institution || profile?.institution || "",
        academicAchievements: latestEdu?.scoreOrGrade ? `Grade/Score: ${latestEdu.scoreOrGrade}` : "",
        relevantSubjects: skills.map((s) => s.name).slice(0, 10).join(", "),
        projects: projects
          .slice(0, 4)
          .map((p) => `${p.title}${p.description ? ` (${p.description})` : ""}`)
          .join("; "),
        internships,
        professionalExperience: workExps,
        certifications: certifications
          .slice(0, 5)
          .map((c) => `${c.title}${c.issuingOrganization ? ` (${c.issuingOrganization})` : ""}`)
          .join(", "),
      },
    });
  } catch (err) {
    console.error("[SOP IMPORT PROFILE GET]", err);
    return NextResponse.json({ error: "Failed to import profile data." }, { status: 500 });
  }
}
