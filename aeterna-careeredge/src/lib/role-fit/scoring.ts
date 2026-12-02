import { CAREER_ROLES_CATALOG, type CareerRoleDef } from "./catalog";

export interface ProfileAnalysisInput {
  fullName?: string;
  academicDomain?: string;
  degree?: string;
  fieldOfStudy?: string;
  technicalSkills: string[];
  softSkills: string[];
  experienceSummary?: string;
  projectsSummary?: string;
  certificationsCount: number;
  interests?: string;
  preferredIndustries?: string;
  preferredLocations?: string;
  desiredWorkMode?: string;
}

export interface RoleFitAssessmentItem {
  role: CareerRoleDef;
  fitPercent: number;
  fitBand: "Strong Alignment" | "Moderate Alignment" | "Exploratory Fit";
  strongMatches: string[];
  partialMatches: string[];
  missingSkills: string[];
  educationRelevance: string;
  experienceRelevance: string;
  recommendedNextSteps: string[];
  explanation: string;
}

function normalizeToken(s: string): string {
  return s.trim().toLowerCase();
}

export function computeProfileCompleteness(input: ProfileAnalysisInput): number {
  let checks = 0;
  let passed = 0;
  const check = (cond: boolean) => {
    checks++;
    if (cond) passed++;
  };
  check(Boolean(input.degree || input.academicDomain));
  check(Boolean(input.fieldOfStudy));
  check(input.technicalSkills.length >= 3);
  check(input.softSkills.length >= 1);
  check(Boolean(input.experienceSummary && input.experienceSummary.trim().length > 5));
  check(Boolean(input.projectsSummary && input.projectsSummary.trim().length > 5));
  check(input.certificationsCount > 0);
  check(Boolean(input.interests));
  return Math.round((passed / Math.max(1, checks)) * 100);
}

export function scoreRolesForProfile(input: ProfileAnalysisInput): RoleFitAssessmentItem[] {
  const userSkills = [...input.technicalSkills, ...input.softSkills].map(normalizeToken);
  const contextBlob = [
    input.academicDomain,
    input.degree,
    input.fieldOfStudy,
    input.experienceSummary,
    input.projectsSummary,
    input.interests,
    input.preferredIndustries,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return CAREER_ROLES_CATALOG.map((role) => {
    const strongMatches: string[] = [];
    const partialMatches: string[] = [];
    const missingSkills: string[] = [];

    for (const req of role.technicalSkills) {
      const reqNorm = normalizeToken(req);
      const exact = userSkills.some(
        (us) => us === reqNorm || us.includes(reqNorm) || reqNorm.includes(us)
      );
      if (exact) {
        strongMatches.push(req);
      } else if (contextBlob.includes(reqNorm)) {
        partialMatches.push(req);
      } else {
        missingSkills.push(req);
      }
    }

    const softMatches = role.softSkills.filter(
      (ss) =>
        userSkills.some((us) => us.includes(normalizeToken(ss))) ||
        contextBlob.includes(normalizeToken(ss))
    );

    const techRatio =
      (strongMatches.length + partialMatches.length * 0.5) /
      Math.max(1, role.technicalSkills.length);
    const softBonus = (softMatches.length / Math.max(1, role.softSkills.length)) * 10;

    const eduText = `${input.degree || ""} ${input.fieldOfStudy || ""} ${input.academicDomain || ""}`
      .toLowerCase()
      .trim();
    const eduMatches =
      eduText.length > 0 &&
      (role.educationBackground.toLowerCase().includes(eduText) ||
        role.title.toLowerCase().split(" ").some((w) => w.length > 3 && eduText.includes(w)) ||
        (role.category === "Technology" && /computer|software|it|engineering|cs/.test(eduText)) ||
        (role.category === "Data and Analytics" && /data|math|stat|computer|econ|analytics/.test(eduText)) ||
        (role.category === "Finance" && /finance|account|commerce|econ|mba/.test(eduText)) ||
        (role.category === "Design" && /design|art|hci|architecture|media/.test(eduText)));

    const eduPoints = eduMatches ? 15 : eduText ? 5 : 0;
    const expPoints =
      input.experienceSummary && input.experienceSummary.trim().length > 10 ? 10 : 0;
    const projPoints =
      input.projectsSummary && input.projectsSummary.trim().length > 10 ? 10 : 0;

    const rawScore = Math.round(techRatio * 55 + softBonus + eduPoints + expPoints + projPoints);
    const fitPercent = Math.min(98, Math.max(10, rawScore));

    const fitBand: RoleFitAssessmentItem["fitBand"] =
      fitPercent >= 65
        ? "Strong Alignment"
        : fitPercent >= 40
          ? "Moderate Alignment"
          : "Exploratory Fit";

    const educationRelevance = eduMatches
      ? `Your academic background (${input.degree || input.fieldOfStudy || input.academicDomain}) aligns directly with typical ${role.title} expectations.`
      : eduText
        ? `Your background (${input.degree || input.fieldOfStudy || input.academicDomain}) is adjacent; targeted projects and core skills can bridge into ${role.title}.`
        : "Add your degree and field of study to evaluate education alignment.";

    const experienceRelevance =
      expPoints > 0 || projPoints > 0
        ? "Your recorded experience and project work provide transferable context for this role."
        : "Add internships, work experience, or projects in Career Passport to strengthen your fit evidence.";

    const recommendedNextSteps: string[] = [];
    if (missingSkills.length > 0) {
      recommendedNextSteps.push(`Build core foundations in ${missingSkills.slice(0, 3).join(", ")}.`);
    }
    if (role.roadmapSlug) {
      recommendedNextSteps.push(`Follow the ${role.title} learning roadmap in CareerEdge.`);
    }
    if (role.relevantProjects[0]) {
      recommendedNextSteps.push(`Ship a portfolio artifact such as: ${role.relevantProjects[0]}.`);
    }

    const explanation =
      strongMatches.length > 0
        ? `Estimated ${fitPercent}% alignment based on ${strongMatches.length} matched technical skill${strongMatches.length === 1 ? "" : "s"} (${strongMatches.slice(0, 3).join(", ")}) and your profile details.`
        : `Estimated ${fitPercent}% alignment based on your current profile. Adding ${role.technicalSkills.slice(0, 3).join(", ")} will clarify readiness.`;

    return {
      role,
      fitPercent,
      fitBand,
      strongMatches,
      partialMatches,
      missingSkills,
      educationRelevance,
      experienceRelevance,
      recommendedNextSteps,
      explanation,
    };
  }).sort((a, b) => b.fitPercent - a.fitPercent);
}
