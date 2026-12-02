import type { LinkedInImprovementGoal } from "@/lib/linkedin/optimizer";

export type LinkedInStep =
  | "start"
  | "profile"
  | "improve"
  | "preview"
  | "export";

export type ProfileSectionKey =
  | "basic"
  | "headline"
  | "about"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "certifications";

export interface LinkedInExperienceItem {
  id: string;
  title: string;
  company: string;
  duration: string;
  description: string;
}

export interface LinkedInEducationItem {
  id: string;
  degree: string;
  institution: string;
  year: string;
}

export interface LinkedInProjectItem {
  id: string;
  title: string;
  tools: string;
  description: string;
}

export interface LinkedInCertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
}

export interface LinkedInBuilderData {
  basic: {
    name: string;
    location: string;
    targetRole: string;
    domain: string;
    photoDataUrl?: string;
  };
  headline: string;
  about: string;
  experiences: LinkedInExperienceItem[];
  educations: LinkedInEducationItem[];
  skills: string[];
  projects: LinkedInProjectItem[];
  certifications: LinkedInCertificationItem[];
}

export const IMPROVEMENT_GOALS: Array<{
  id: LinkedInImprovementGoal;
  label: string;
}> = [
  { id: "clarity", label: "Improve clarity" },
  { id: "professional", label: "Make it more professional" },
  { id: "achievements", label: "Highlight achievements" },
  { id: "keywords", label: "Optimize keywords" },
  { id: "recruiter", label: "Make it more recruiter-friendly" },
];
