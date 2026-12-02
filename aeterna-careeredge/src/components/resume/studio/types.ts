export type DataProvenance =
  | "DOCUMENT_EXTRACTED"
  | "PASSPORT_VERIFIED"
  | "MANUAL_ENTRY";

export type StudioStage =
  | "welcome"
  | "upload"
  | "create"
  | "extracting"
  | "review"
  | "template"
  | "confirm"
  | "workspace"
  | "saved";

export interface StudioEducationItem {
  id: string;
  degree: string;
  institution: string;
  specialization: string;
  graduationYear: string;
  achievements: string;
  source: DataProvenance;
}

export interface StudioExperienceItem {
  id: string;
  company: string;
  title: string;
  duration: string;
  responsibilities: string;
  achievements: string;
  source: DataProvenance;
}

export interface StudioProjectItem {
  id: string;
  name: string;
  description: string;
  tools: string;
  contributions: string;
  outcomes: string;
  source: DataProvenance;
}

export interface StudioCertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  source: DataProvenance;
}

export interface StudioDraftData {
  personal: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedinUrl: string;
    portfolioUrl: string;
    githubUrl: string;
    source: DataProvenance;
  };
  career: {
    targetJobTitle: string;
    targetIndustry: string;
    experienceLevel: "Fresher / Student" | "Junior (0-2 yrs)" | "Mid-Level (2-5 yrs)" | "Senior (5+ yrs)";
    summary: string;
    source: DataProvenance;
  };
  education: StudioEducationItem[];
  experience: StudioExperienceItem[];
  projects: StudioProjectItem[];
  skills: {
    technical: string[];
    professional: string[];
    tools: string[];
    domainSpecific: string[];
    source: DataProvenance;
  };
  certifications: StudioCertificationItem[];
  achievements: string[];
  uploadedFileMeta: {
    fileName: string;
    fileSize: number;
    documentId: string | null;
    format: string;
  } | null;
  selectedTemplateId: string;
}

export function createEmptyStudioDraft(
  source: DataProvenance = "MANUAL_ENTRY"
): StudioDraftData {
  return {
    personal: {
      fullName: "",
      email: "",
      phone: "",
      location: "",
      linkedinUrl: "",
      portfolioUrl: "",
      githubUrl: "",
      source,
    },
    career: {
      targetJobTitle: "",
      targetIndustry: "Engineering & Technology",
      experienceLevel: "Fresher / Student",
      summary: "",
      source,
    },
    education: [],
    experience: [],
    projects: [],
    skills: {
      technical: [],
      professional: [],
      tools: [],
      domainSpecific: [],
      source,
    },
    certifications: [],
    achievements: [],
    uploadedFileMeta: null,
    selectedTemplateId: "ats-classic",
  };
}

export function isTechnicalDomain(industry: string): boolean {
  const lower = industry.toLowerCase();
  return (
    lower.includes("engineering") ||
    lower.includes("computer") ||
    lower.includes("software") ||
    lower.includes("technology") ||
    lower.includes("data") ||
    lower.includes("it") ||
    lower.includes("design") ||
    lower.includes("architecture")
  );
}
