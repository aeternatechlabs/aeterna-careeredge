import type { ParsedResumePayload } from "@/lib/resume/parser";
import type {
  FullResumeData,
  ResumeSection,
  ResumeStyleConfig,
  ResumeTemplateId,
} from "@/lib/resume/types";
import {
  DEFAULT_STYLE_CONFIG,
  getTemplatePreset,
} from "@/lib/resume/templates";
import {
  createEmptyStudioDraft,
  type StudioDraftData,
} from "@/components/resume/studio/types";

export interface PassportApiPayload {
  user: { name: string; email: string; mobile: string };
  profile: {
    headline: string;
    bio: string;
    academicDomain: string;
    specialization: string;
    preferredJobRole: string;
    targetIndustry: string;
    institution: string;
    course: string;
    graduationYear: string;
  } | null;
  educations: Array<{
    id: string;
    degree: string;
    institution: string;
    specialization: string;
    graduationYear: string;
    achievements: string;
  }>;
  experiences: Array<{
    id: string;
    company: string;
    title: string;
    duration: string;
    responsibilities: string;
    achievements: string;
  }>;
  projects: Array<{
    id: string;
    name: string;
    description: string;
    tools: string;
    contributions: string;
    outcomes: string;
  }>;
  skills: Array<{ name: string; category: string }>;
  certifications: Array<{
    id: string;
    name: string;
    issuer: string;
    date: string;
  }>;
}

export function mapParsedResumeToDraft(
  parsed: ParsedResumePayload,
  fileMeta: { fileName: string; fileSize: number; documentId: string | null; format: string }
): StudioDraftData {
  const draft = createEmptyStudioDraft("DOCUMENT_EXTRACTED");
  draft.uploadedFileMeta = fileMeta;

  draft.personal = {
    fullName: parsed.contactInfo?.name || "",
    email: parsed.contactInfo?.email || "",
    phone: parsed.contactInfo?.phone || "",
    location: parsed.contactInfo?.location || "",
    linkedinUrl: parsed.contactInfo?.linkedinUrl || "",
    portfolioUrl: parsed.contactInfo?.portfolioUrl || "",
    githubUrl: parsed.contactInfo?.githubUrl || "",
    source: "DOCUMENT_EXTRACTED",
  };

  draft.career = {
    targetJobTitle: "",
    targetIndustry: "Engineering & Technology",
    experienceLevel:
      (parsed.experience?.length || 0) > 1 ? "Mid-Level (2-5 yrs)" : "Fresher / Student",
    summary: parsed.summary || "",
    source: "DOCUMENT_EXTRACTED",
  };

  draft.education = (parsed.education || []).map((e, i) => ({
    id: `edu_${i}_${Date.now()}`,
    degree: e.degree || "",
    institution: e.institution || "",
    specialization: e.branch || "",
    graduationYear: e.endYear || "",
    achievements: e.score || "",
    source: "DOCUMENT_EXTRACTED",
  }));

  draft.experience = (parsed.experience || []).map((exp, i) => ({
    id: `exp_${i}_${Date.now()}`,
    company: exp.company || "",
    title: exp.title || "",
    duration: [exp.startDate, exp.endDate || (exp.isCurrent ? "Present" : "")]
      .filter(Boolean)
      .join(" - "),
    responsibilities: (exp.bullets || []).join("\n"),
    achievements: "",
    source: "DOCUMENT_EXTRACTED",
  }));

  draft.projects = (parsed.projects || []).map((p, i) => ({
    id: `prj_${i}_${Date.now()}`,
    name: p.title || "",
    description: (p.bullets || []).join("\n"),
    tools: (p.techStack || []).join(", "),
    contributions: "",
    outcomes: "",
    source: "DOCUMENT_EXTRACTED",
  }));

  const tech: string[] = [];
  const prof: string[] = [];
  const tools: string[] = [];
  const domainSpec: string[] = [];
  for (const s of parsed.skills || []) {
    if (s.category === "TOOL") tools.push(s.name);
    else if (s.category === "SOFT") prof.push(s.name);
    else if (s.category === "DOMAIN") domainSpec.push(s.name);
    else tech.push(s.name);
  }

  draft.skills = {
    technical: tech,
    professional: prof,
    tools,
    domainSpecific: domainSpec,
    source: "DOCUMENT_EXTRACTED",
  };

  draft.certifications = (parsed.certifications || []).map((c, i) => ({
    id: `cert_${i}_${Date.now()}`,
    name: c.title || "",
    issuer: c.issuer || "",
    date: c.year || "",
    source: "DOCUMENT_EXTRACTED",
  }));

  draft.achievements = [];
  return draft;
}

export function mapPassportToDraft(passport: PassportApiPayload): StudioDraftData {
  const draft = createEmptyStudioDraft("PASSPORT_VERIFIED");
  draft.personal = {
    fullName: passport.user.name || "",
    email: passport.user.email || "",
    phone: passport.user.mobile || "",
    location: "",
    linkedinUrl: "",
    portfolioUrl: "",
    githubUrl: "",
    source: "PASSPORT_VERIFIED",
  };

  draft.career = {
    targetJobTitle: passport.profile?.preferredJobRole || "",
    targetIndustry:
      passport.profile?.targetIndustry ||
      passport.profile?.academicDomain ||
      "Engineering & Technology",
    experienceLevel:
      passport.experiences.length > 1 ? "Mid-Level (2-5 yrs)" : "Fresher / Student",
    summary: passport.profile?.bio || passport.profile?.headline || "",
    source: "PASSPORT_VERIFIED",
  };

  draft.education =
    passport.educations.length > 0
      ? passport.educations.map((e) => ({ ...e, source: "PASSPORT_VERIFIED" as const }))
      : passport.profile?.institution || passport.profile?.course
        ? [
            {
              id: `edu_profile_${Date.now()}`,
              degree: passport.profile.course || "",
              institution: passport.profile.institution || "",
              specialization: passport.profile.specialization || "",
              graduationYear: passport.profile.graduationYear || "",
              achievements: "",
              source: "PASSPORT_VERIFIED",
            },
          ]
        : [];

  draft.experience = passport.experiences.map((exp) => ({
    ...exp,
    source: "PASSPORT_VERIFIED",
  }));

  draft.projects = passport.projects.map((p) => ({
    ...p,
    source: "PASSPORT_VERIFIED",
  }));

  const technical: string[] = [];
  const tools: string[] = [];
  const professional: string[] = [];
  for (const s of passport.skills) {
    if (s.category === "TOOL") tools.push(s.name);
    else if (s.category === "SOFT") professional.push(s.name);
    else technical.push(s.name);
  }

  draft.skills = {
    technical,
    professional,
    tools,
    domainSpecific: [],
    source: "PASSPORT_VERIFIED",
  };

  draft.certifications = passport.certifications.map((c) => ({
    ...c,
    source: "PASSPORT_VERIFIED",
  }));

  return draft;
}

export function mergeMissingFromPassport(
  current: StudioDraftData,
  passport: StudioDraftData
): StudioDraftData {
  return {
    ...current,
    personal: {
      ...current.personal,
      fullName: current.personal.fullName || passport.personal.fullName,
      email: current.personal.email || passport.personal.email,
      phone: current.personal.phone || passport.personal.phone,
    },
    career: {
      ...current.career,
      targetJobTitle: current.career.targetJobTitle || passport.career.targetJobTitle,
      targetIndustry: current.career.targetIndustry || passport.career.targetIndustry,
      summary: current.career.summary || passport.career.summary,
    },
    education: current.education.length > 0 ? current.education : passport.education,
    experience: current.experience.length > 0 ? current.experience : passport.experience,
    projects: current.projects.length > 0 ? current.projects : passport.projects,
    skills:
      current.skills.technical.length +
        current.skills.professional.length +
        current.skills.tools.length +
        current.skills.domainSpecific.length >
      0
        ? current.skills
        : passport.skills,
    certifications:
      current.certifications.length > 0
        ? current.certifications
        : passport.certifications,
  };
}

function makeBullets(text: string, prefixId: string) {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean)
    .map((line, i) => ({
      id: `${prefixId}_b_${i}`,
      text: line,
      provenance: "STUDENT_INPUT" as const,
      isApproved: true,
    }));
}

export function draftToFullResumeData(
  draft: StudioDraftData,
  templateId: ResumeTemplateId,
  options?: { useSampleFallback?: boolean }
): FullResumeData {
  const preset = getTemplatePreset(templateId);
  const style: ResumeStyleConfig = {
    ...DEFAULT_STYLE_CONFIG,
    ...preset,
    templateId,
    colors: { ...DEFAULT_STYLE_CONFIG.colors, ...(preset.colors || {}) },
    fonts: { ...DEFAULT_STYLE_CONFIG.fonts, ...(preset.fonts || {}) },
    fontSizes: { ...DEFAULT_STYLE_CONFIG.fontSizes, ...(preset.fontSizes || {}) },
    spacing: { ...DEFAULT_STYLE_CONFIG.spacing, ...(preset.spacing || {}) },
    layout: { ...DEFAULT_STYLE_CONFIG.layout, ...(preset.layout || {}) },
  };

  const fallback = options?.useSampleFallback ?? false;
  const fullName = draft.personal.fullName.trim() || (fallback ? "Ananya Sharma" : "Your Name");
  const email = draft.personal.email.trim() || (fallback ? "ananya.sample@example.com" : "");
  const phone = draft.personal.phone.trim() || (fallback ? "+91 98000 00000" : "");
  const location = draft.personal.location.trim() || (fallback ? "Bengaluru, India" : "");
  const summaryText =
    draft.career.summary.trim() ||
    (fallback
      ? "Detail-oriented candidate focused on measurable impact, clear communication, and continuous growth."
      : "");

  const summarySec: ResumeSection | null = summaryText
    ? {
        id: "sec_summary",
        type: "summary",
        customTitle: "Professional Summary",
        visible: true,
        entries: [{ id: "ent_sum", text: summaryText, bullets: [], provenance: "STUDENT_INPUT" }],
      }
    : null;

  const expEntries =
    draft.experience.length > 0
      ? draft.experience.map((e, i) => ({
          id: e.id || `ent_exp_${i}`,
          title: e.title || "Role",
          subtitle: e.company || "",
          startDate: e.duration || "",
          bullets: makeBullets(e.responsibilities, `exp_${i}`),
          provenance: "STUDENT_INPUT" as const,
        }))
      : fallback
        ? [
            {
              id: "ent_exp_sample",
              title: "Analyst Intern",
              subtitle: "Meridian Solutions",
              startDate: "2025",
              bullets: makeBullets("Streamlined weekly reporting workflows across teams.", "sample_exp"),
              provenance: "STUDENT_INPUT" as const,
            },
          ]
        : [];

  const expSec: ResumeSection | null =
    expEntries.length > 0
      ? {
          id: "sec_experience",
          type: "experience",
          customTitle: "Experience",
          visible: true,
          entries: expEntries,
        }
      : null;

  const eduEntries =
    draft.education.length > 0
      ? draft.education.map((e, i) => ({
          id: e.id || `ent_edu_${i}`,
          title: [e.degree, e.specialization].filter(Boolean).join(" — ") || "Degree",
          subtitle: e.institution || "",
          endDate: e.graduationYear || "",
          bullets: e.achievements ? makeBullets(e.achievements, `edu_${i}`) : [],
          provenance: "STUDENT_INPUT" as const,
        }))
      : fallback
        ? [
            {
              id: "ent_edu_sample",
              title: "Bachelor's Degree",
              subtitle: "National Institute",
              endDate: "2025",
              bullets: [],
              provenance: "STUDENT_INPUT" as const,
            },
          ]
        : [];

  const eduSec: ResumeSection | null =
    eduEntries.length > 0
      ? {
          id: "sec_education",
          type: "education",
          customTitle: "Education",
          visible: true,
          entries: eduEntries,
        }
      : null;

  const prjEntries = draft.projects.map((p, i) => ({
    id: p.id || `ent_prj_${i}`,
    title: p.name || "Project",
    subtitle: p.tools || "",
    bullets: makeBullets(p.description, `prj_${i}`),
    provenance: "STUDENT_INPUT" as const,
  }));
  const prjSec: ResumeSection | null =
    prjEntries.length > 0
      ? {
          id: "sec_projects",
          type: "projects",
          customTitle: "Projects",
          visible: true,
          entries: prjEntries,
        }
      : null;

  const skillEntries: ResumeSection["entries"] = [];
  if (draft.skills.technical.length > 0) {
    skillEntries.push({
      id: "ent_sk_tech",
      title: "Technical Skills",
      tags: draft.skills.technical,
      bullets: [],
      provenance: "STUDENT_INPUT",
    });
  }
  if (draft.skills.domainSpecific.length > 0) {
    skillEntries.push({
      id: "ent_sk_domain",
      title: "Domain Expertise",
      tags: draft.skills.domainSpecific,
      bullets: [],
      provenance: "STUDENT_INPUT",
    });
  }
  if (draft.skills.tools.length > 0) {
    skillEntries.push({
      id: "ent_sk_tools",
      title: "Tools & Software",
      tags: draft.skills.tools,
      bullets: [],
      provenance: "STUDENT_INPUT",
    });
  }
  if (draft.skills.professional.length > 0) {
    skillEntries.push({
      id: "ent_sk_prof",
      title: "Core Competencies",
      tags: draft.skills.professional,
      bullets: [],
      provenance: "STUDENT_INPUT",
    });
  }
  if (skillEntries.length === 0 && fallback) {
    skillEntries.push({
      id: "ent_sk_sample",
      title: "Core Competencies",
      tags: ["Communication", "Problem Solving", "Project Coordination", "Data Analysis"],
      bullets: [],
      provenance: "STUDENT_INPUT",
    });
  }

  const skillsSec: ResumeSection | null =
    skillEntries.length > 0
      ? {
          id: "sec_skills",
          type: "skills",
          customTitle: "Skills",
          visible: true,
          layoutOptions: { displayMode: "tags" },
          entries: skillEntries,
        }
      : null;

  const certSec: ResumeSection | null =
    draft.certifications.length > 0
      ? {
          id: "sec_certs",
          type: "certifications",
          customTitle: "Certifications",
          visible: true,
          entries: draft.certifications.map((c, i) => ({
            id: c.id || `ent_cert_${i}`,
            title: c.name || "Certification",
            subtitle: c.issuer || "",
            startDate: c.date || "",
            bullets: [],
            provenance: "STUDENT_INPUT" as const,
          })),
        }
      : null;

  const achSec: ResumeSection | null =
    draft.achievements.length > 0
      ? {
          id: "sec_achievements",
          type: "achievements",
          customTitle: "Achievements",
          visible: true,
          entries: draft.achievements.map((a, i) => ({
            id: `ent_ach_${i}`,
            title: a,
            bullets: [],
            provenance: "STUDENT_INPUT" as const,
          })),
        }
      : null;

  let ordered: Array<ResumeSection | null>;
  if (templateId === "graduate-fresher") {
    ordered = [summarySec, eduSec, skillsSec, prjSec, expSec, certSec, achSec];
  } else if (templateId === "tech-minimal") {
    ordered = [summarySec, skillsSec, prjSec, expSec, eduSec, certSec, achSec];
  } else if (templateId === "academic-clinical") {
    ordered = [summarySec, eduSec, expSec, certSec, prjSec, skillsSec, achSec];
  } else {
    ordered = [summarySec, expSec, eduSec, prjSec, skillsSec, certSec, achSec];
  }

  return {
    domainKey: "GENERAL",
    domainName: draft.career.targetIndustry || "General",
    targetRole: draft.career.targetJobTitle.trim() || "",
    contactInfo: {
      name: fullName,
      email,
      phone,
      location,
      linkedinUrl: draft.personal.linkedinUrl || undefined,
      portfolioUrl: draft.personal.portfolioUrl || undefined,
      githubUrl: draft.personal.githubUrl || undefined,
    },
    sections: ordered.filter((s): s is ResumeSection => s !== null),
    style,
  };
}
