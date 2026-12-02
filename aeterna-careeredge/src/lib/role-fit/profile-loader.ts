import { db } from "@/lib/db";
import type { ProfileAnalysisInput } from "./scoring";

export async function loadUserProfileAnalysisInput(
  userId: string
): Promise<ProfileAnalysisInput> {
  const [user, profile, educations, skills, experiences, projects, certs] =
    await Promise.all([
      db.user.findUnique({ where: { id: userId }, select: { name: true } }),
      db.studentProfile.findUnique({ where: { userId } }),
      db.educationRecord.findMany({ where: { userId } }),
      db.studentSkill.findMany({ where: { userId } }),
      db.studentExperience.findMany({ where: { userId } }),
      db.studentProject.findMany({ where: { userId } }),
      db.certification.findMany({ where: { userId } }),
    ]);

  const latestEdu = educations[0];
  const technicalSkills = skills
    .filter((s) => s.category !== "SOFT")
    .map((s) => s.name);
  const softSkills = skills
    .filter((s) => s.category === "SOFT")
    .map((s) => s.name);

  return {
    fullName: user?.name || "",
    academicDomain: profile?.academicDomain || "",
    degree: latestEdu?.degree || latestEdu?.level || "",
    fieldOfStudy: latestEdu?.fieldOfStudy || profile?.course || "",
    technicalSkills,
    softSkills,
    experienceSummary: experiences
      .map((e) => `${e.jobTitle} at ${e.companyName}`)
      .join("; "),
    projectsSummary: projects.map((p) => p.title).join("; "),
    certificationsCount: certs.length,
    interests: profile?.preferredJobRole || profile?.specialization || "",
    preferredIndustries: profile?.targetIndustry || "",
    preferredLocations: "",
    desiredWorkMode: "",
  };
}
