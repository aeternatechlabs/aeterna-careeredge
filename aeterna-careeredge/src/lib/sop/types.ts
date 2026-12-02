export type SopType =
  | "UNDERGRAD"
  | "MASTERS"
  | "MBA"
  | "PHD"
  | "SCHOLARSHIP"
  | "INTERNSHIP"
  | "GENERAL";

export type SopStatus = "DRAFT" | "IN_REVIEW" | "FINAL";

export type SopAiActionId =
  | "improve_writing"
  | "rewrite_paragraph"
  | "make_professional"
  | "simplify_language"
  | "expand_section"
  | "shorten_section"
  | "improve_clarity"
  | "fix_grammar"
  | "improve_storytelling"
  | "check_repetition"
  | "strengthen_alignment"
  | "improve_conclusion"
  | "check_word_limit"
  | "reduce_to_word_limit"
  | "add_missing_section"
  | "fix_structure"
  | "generate_alternative";

export interface SopOutlineSection {
  key: string;
  title: string;
  guidance: string;
}

export interface SopIntakeData {
  // Step 1: Application Information
  title: string;
  targetUniversity: string;
  country: string;
  degreeLevel: string;
  targetProgram: string;
  fieldOfStudy: string;
  intake: string;
  wordLimit: number;
  deadline: string;
  sopType: SopType;
  sopPurpose: string;
  // Step 2: Personal Background
  fullName: string;
  currentEducation: string;
  institution: string;
  graduationYear?: string;
  academicAchievements: string;
  relevantSubjects: string;
  projects: string;
  researchExperience: string;
  internships: string;
  professionalExperience: string;
  certifications: string;
  extracurriculars: string;
  experienceItems?: Array<{ role: string; organization: string; impact: string }>;
  projectItems?: Array<{ title: string; summary: string }>;
  // Step 3: Motivation & Goals
  whyThisField: string;
  whyThisProgram: string;
  whyThisUniversity: string;
  relevantPersonalExperiences: string;
  academicInterests: string;
  shortTermGoals: string;
  longTermGoals: string;
  futureContribution: string;
  // Step 4: Additional Information
  academicChallenges: string;
  careerTransitions: string;
  additionalResearchInterests: string;
  leadershipExperiences: string;
  personalCircumstances: string;
}

export interface SopQualityDimension {
  key: string;
  label: string;
  status: "STRONG" | "NEEDS_WORK" | "MISSING";
  feedback: string;
  suggestedAction?: SopAiActionId;
  sectionTitle?: string;
}

export interface SopQualityReport {
  analyzedAt: string;
  wordCount: number;
  wordLimit: number;
  summary: string;
  disclaimer: string;
  dimensions: SopQualityDimension[];
}

export const SOP_TYPE_LABELS: Record<SopType, string> = {
  UNDERGRAD: "Undergraduate Admissions",
  MASTERS: "Master's Admissions",
  MBA: "MBA Admissions",
  PHD: "PhD Application",
  SCHOLARSHIP: "Scholarship Application",
  INTERNSHIP: "Internship Application",
  GENERAL: "General Academic Application",
};

export const SOP_STRUCTURE_TEMPLATES: Record<SopType, SopOutlineSection[]> = {
  UNDERGRAD: [
    { key: "introduction", title: "Introduction", guidance: "Opening curiosity and defining academic spark." },
    { key: "academic_background", title: "Academic Background", guidance: "Coursework, projects, and intellectual habits." },
    { key: "extracurricular", title: "Leadership & Activities", guidance: "Initiative outside the classroom and impact." },
    { key: "motivation", title: "Motivation", guidance: "Why this field of study matters to you." },
    { key: "university_alignment", title: "University Alignment", guidance: "Specific courses, labs, and campus fit." },
    { key: "career_goals", title: "Career Goals", guidance: "Post-graduation direction and contribution." },
    { key: "conclusion", title: "Conclusion", guidance: "Grounded closing commitment." },
  ],
  MASTERS: [
    { key: "introduction", title: "Introduction", guidance: "Clear academic hook and target specialization." },
    { key: "academic_background", title: "Academic Background", guidance: "Undergraduate foundation, coursework, and projects." },
    { key: "professional_experience", title: "Professional Experience", guidance: "Internships, industry work, and measurable outcomes." },
    { key: "motivation", title: "Motivation", guidance: "Why graduate study is the necessary next step." },
    { key: "university_alignment", title: "University Alignment", guidance: "Faculty, curriculum, and research alignment." },
    { key: "career_goals", title: "Career Goals", guidance: "Short-term and long-term impact." },
    { key: "conclusion", title: "Conclusion", guidance: "Cohesive summary of readiness." },
  ],
  MBA: [
    { key: "introduction", title: "Introduction", guidance: "Leadership trajectory and inflection point." },
    { key: "professional_experience", title: "Professional Experience", guidance: "Business impact, ownership, and team leadership." },
    { key: "academic_background", title: "Academic Background", guidance: "Analytical and quantitative readiness." },
    { key: "motivation", title: "Motivation", guidance: "Why an MBA now and skill gaps to close." },
    { key: "university_alignment", title: "University Alignment", guidance: "Clubs, experiential labs, and cohort fit." },
    { key: "career_goals", title: "Career Goals", guidance: "Post-MBA role and long-term leadership vision." },
    { key: "conclusion", title: "Conclusion", guidance: "Value you bring to the class." },
  ],
  PHD: [
    { key: "introduction", title: "Introduction", guidance: "Core research question and scholarly focus." },
    { key: "academic_background", title: "Academic & Research Background", guidance: "Prior research, methods, and publications." },
    { key: "professional_experience", title: "Technical & Teaching Experience", guidance: "Lab work, assistantships, and field experience." },
    { key: "motivation", title: "Research Motivation", guidance: "Why this problem demands doctoral inquiry." },
    { key: "university_alignment", title: "Faculty & Lab Alignment", guidance: "Target advisors, labs, and research groups." },
    { key: "career_goals", title: "Scholarly Goals", guidance: "Academic or R&D trajectory." },
    { key: "conclusion", title: "Conclusion", guidance: "Readiness for independent research." },
  ],
  SCHOLARSHIP: [
    { key: "introduction", title: "Introduction", guidance: "Personal mission and academic context." },
    { key: "academic_background", title: "Academic Merit & Resilience", guidance: "Achievements alongside obstacles overcome." },
    { key: "professional_experience", title: "Community & Practical Impact", guidance: "Leadership, volunteering, or applied work." },
    { key: "motivation", title: "Motivation & Need", guidance: "How this scholarship unlocks your next step." },
    { key: "university_alignment", title: "Program Alignment", guidance: "How the program supports your mission." },
    { key: "career_goals", title: "Future Contribution", guidance: "Expected community or industry return." },
    { key: "conclusion", title: "Conclusion", guidance: "Appreciation and commitment." },
  ],
  INTERNSHIP: [
    { key: "introduction", title: "Introduction", guidance: "Target role and core technical/domain focus." },
    { key: "academic_background", title: "Academic Foundation", guidance: "Relevant coursework and hands-on projects." },
    { key: "professional_experience", title: "Applied Experience", guidance: "Prior teams, labs, or personal builds." },
    { key: "motivation", title: "Motivation", guidance: "Why this internship and problem space." },
    { key: "university_alignment", title: "Organization Alignment", guidance: "Specific team, product, or mission fit." },
    { key: "career_goals", title: "Learning & Contribution Goals", guidance: "What you aim to deliver and learn." },
    { key: "conclusion", title: "Conclusion", guidance: "Enthusiastic, concise closing." },
  ],
  GENERAL: [
    { key: "introduction", title: "Introduction", guidance: "Purpose and core background." },
    { key: "academic_background", title: "Academic Background", guidance: "Education, achievements, and coursework." },
    { key: "professional_experience", title: "Professional Experience", guidance: "Work, projects, and practical exposure." },
    { key: "motivation", title: "Motivation", guidance: "Why this field and opportunity." },
    { key: "university_alignment", title: "Institution Alignment", guidance: "Why this institution or program." },
    { key: "career_goals", title: "Career Goals", guidance: "Short-term and long-term direction." },
    { key: "conclusion", title: "Conclusion", guidance: "Clear closing statement." },
  ],
};

export interface SopTemplateGalleryItem {
  sopType: SopType;
  name: string;
  purpose: string;
  wordRange: string;
  structure: string[];
}

export const SOP_TEMPLATES_GALLERY: SopTemplateGalleryItem[] = [
  {
    sopType: "MASTERS",
    name: "Master's Application",
    purpose: "Graduate coursework, specialization readiness, and career trajectory.",
    wordRange: "800–1,100 words",
    structure: ["Introduction", "Academic Background", "Professional Experience", "Motivation", "University Alignment", "Career Goals", "Conclusion"],
  },
  {
    sopType: "UNDERGRAD",
    name: "Bachelor's Application",
    purpose: "Intellectual curiosity, academic habits, and campus engagement.",
    wordRange: "500–750 words",
    structure: ["Introduction", "Academic Background", "Leadership & Activities", "Motivation", "University Alignment", "Career Goals", "Conclusion"],
  },
  {
    sopType: "MBA",
    name: "MBA Application",
    purpose: "Leadership impact, career inflection point, and post-MBA vision.",
    wordRange: "750–1,000 words",
    structure: ["Introduction", "Professional Experience", "Academic Background", "Motivation", "University Alignment", "Career Goals", "Conclusion"],
  },
  {
    sopType: "PHD",
    name: "PhD Application",
    purpose: "Research questions, methodology depth, and advisor/lab alignment.",
    wordRange: "1,000–1,500 words",
    structure: ["Introduction", "Academic & Research Background", "Technical & Teaching Experience", "Research Motivation", "Faculty & Lab Alignment", "Scholarly Goals", "Conclusion"],
  },
  {
    sopType: "SCHOLARSHIP",
    name: "Scholarship Application",
    purpose: "Merit, resilience, community impact, and mission alignment.",
    wordRange: "600–900 words",
    structure: ["Introduction", "Academic Merit & Resilience", "Community & Practical Impact", "Motivation & Need", "Program Alignment", "Future Contribution", "Conclusion"],
  },
  {
    sopType: "INTERNSHIP",
    name: "Internship Application",
    purpose: "Applied skills, project ownership, and immediate team contribution.",
    wordRange: "400–650 words",
    structure: ["Introduction", "Academic Foundation", "Applied Experience", "Motivation", "Organization Alignment", "Learning & Contribution Goals", "Conclusion"],
  },
];

export const SOP_AI_ACTIONS: Array<{
  id: SopAiActionId;
  label: string;
  description: string;
}> = [
  { id: "improve_writing", label: "Improve Writing", description: "Polish flow, precision, and academic tone." },
  { id: "rewrite_paragraph", label: "Rewrite Paragraph", description: "Restructure for stronger narrative clarity." },
  { id: "make_professional", label: "Make More Professional", description: "Elevate register for admissions/committees." },
  { id: "simplify_language", label: "Simplify Language", description: "Remove jargon and wordiness." },
  { id: "expand_section", label: "Expand Section", description: "Add depth using your existing context." },
  { id: "shorten_section", label: "Shorten Section", description: "Tighten sentences without losing meaning." },
  { id: "improve_clarity", label: "Improve Clarity", description: "Make arguments direct and easy to follow." },
  { id: "fix_grammar", label: "Fix Grammar", description: "Correct grammar, punctuation, and tense." },
  { id: "improve_storytelling", label: "Improve Storytelling", description: "Connect experiences into a cohesive arc." },
  { id: "check_repetition", label: "Check Repetition", description: "Remove redundant phrases and ideas." },
  { id: "strengthen_alignment", label: "Strengthen University Alignment", description: "Tie your background to the target program." },
  { id: "improve_conclusion", label: "Improve Conclusion", description: "Craft a grounded, forward-looking ending." },
  { id: "check_word_limit", label: "Check Word Limit", description: "Trim or balance text to fit your word limit." },
  { id: "reduce_to_word_limit", label: "Reduce to Required Word Limit", description: "Condense while preserving headings, lists, and key facts." },
  { id: "add_missing_section", label: "Add Missing Section", description: "Draft a structured section using your existing context." },
  { id: "fix_structure", label: "Fix Document Structure", description: "Organize headings, spacing, and hierarchy without losing meaning." },
  { id: "generate_alternative", label: "Generate Alternative Version", description: "Offer a fresh angle on the selected text." },
];

// --- Structured Document Representation (Part 1) ---

export interface SopInlineRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  href?: string;
}

export type SopDocNode =
  | { id: string; type: "heading"; level: 1 | 2; runs: SopInlineRun[] }
  | { id: string; type: "subheading"; level: 3; runs: SopInlineRun[] }
  | { id: string; type: "paragraph"; runs: SopInlineRun[] }
  | { id: string; type: "bullet_list"; items: SopInlineRun[][] }
  | { id: string; type: "numbered_list"; items: SopInlineRun[][] }
  | { id: string; type: "blockquote"; runs: SopInlineRun[] };

export interface SopPreservationCheck {
  passed: boolean;
  scope: "selection" | "section" | "full_document";
  beforeParagraphs: number;
  afterParagraphs: number;
  beforeHeadings: number;
  afterHeadings: number;
  beforeLists: number;
  afterLists: number;
  beforeWords: number;
  afterWords: number;
  warnings: string[];
}

// --- Format Requirements Profile & Validation Engine (Part 2-4) ---

export interface SopFormatRequirementsProfile {
  sopType: SopType;
  targetUniversity: string;
  targetProgram: string;
  country: string;
  requiredWordCount: number | null;
  minWordCount: number | null;
  maxWordCount: number | null;
  requiredSections: string[];
  optionalSections: string[];
  fontFamily: string | null; // e.g. "Times New Roman", "Calibri", or null if not specified
  fontSizePt: number | null; // e.g. 11, 12, or null
  lineSpacing: number | null; // e.g. 1.15, 1.5, 2.0, or null
  marginInches: number | null; // e.g. 1.0, or null
  pageLimit: number | null; // e.g. 2, or null
  customInstructions: string;
  requirementsSource: "custom" | "default_sop_type" | "not_specified";
}

export type SopValidationStatus = "PASS" | "NEEDS_ATTENTION" | "NOT_VERIFIED";

export interface SopValidationIssue {
  id: string;
  category: "structure" | "formatting" | "word_count" | "writing_quality";
  severity: "warning" | "error" | "info";
  title: string;
  whatIsWrong: string;
  whyItMatters: string;
  affectedSection?: string;
  suggestedFix: string;
  aiAction?: SopAiActionId;
  aiTargetSection?: string;
  requiresUserInfo?: boolean;
  missingInfoPrompt?: string;
}

export interface SopValidationCheckItem {
  id: string;
  label: string;
  status: SopValidationStatus;
  detail: string;
}

export interface SopValidationGroup {
  key: "structure" | "formatting" | "word_count" | "writing_quality";
  label: string;
  status: SopValidationStatus;
  summary: string;
  checks: SopValidationCheckItem[];
  issues: SopValidationIssue[];
}

export interface SopFormatValidationReport {
  validatedAt: string;
  overallStatus: SopValidationStatus;
  wordCount: number;
  estimatedPages: number;
  minWordCount: number | null;
  maxWordCount: number | null;
  requiredWordCount: number | null;
  pageLimit: number | null;
  wordCountStatus: "WITHIN_LIMIT" | "UNDER_MIN" | "OVER_MAX" | "NO_LIMIT_SET";
  profile: SopFormatRequirementsProfile;
  groups: SopValidationGroup[];
  blockingErrors: SopValidationIssue[];
  warnings: SopValidationIssue[];
  totalIssues: number;
  passCount: number;
  attentionCount: number;
  notVerifiedCount: number;
}

export function getDefaultFormatRequirementsProfile(
  sopType: SopType,
  wordLimit?: number | null,
  targetUniversity?: string,
  targetProgram?: string,
  country?: string,
): SopFormatRequirementsProfile {
  const defaultRanges: Record<SopType, { min: number; max: number; required: string[]; optional: string[] }> = {
    UNDERGRAD: {
      min: 500,
      max: 800,
      required: ["Introduction", "Academic Interests", "Activities & Projects", "Why This University", "Conclusion"],
      optional: ["Personal Background", "Future Goals"],
    },
    MASTERS: {
      min: 700,
      max: 1100,
      required: ["Introduction", "Academic Background", "Relevant Experience", "Motivation & Program Fit", "Career Goals", "Conclusion"],
      optional: ["Research Interests", "Additional Context"],
    },
    MBA: {
      min: 600,
      max: 1000,
      required: ["Introduction", "Career Progression", "Leadership & Impact", "Why MBA Now", "Why This Business School", "Conclusion"],
      optional: ["Post-MBA Goals", "Community Contribution"],
    },
    PHD: {
      min: 900,
      max: 1500,
      required: ["Introduction", "Academic & Research Foundation", "Research Experience", "Research Proposal & Faculty Fit", "Long-Term Academic Goals", "Conclusion"],
      optional: ["Publications", "Teaching Experience"],
    },
    SCHOLARSHIP: {
      min: 550,
      max: 900,
      required: ["Introduction", "Merit & Achievements", "Leadership & Community Impact", "Alignment With Scholarship Mission", "Conclusion"],
      optional: ["Financial Context", "Future Return Impact"],
    },
    INTERNSHIP: {
      min: 400,
      max: 700,
      required: ["Introduction", "Academic Foundation", "Applied Experience", "Organization Alignment", "Conclusion"],
      optional: ["Key Projects", "Learning Goals"],
    },
    GENERAL: {
      min: 600,
      max: 1000,
      required: ["Introduction", "Background", "Motivation & Fit", "Future Goals", "Conclusion"],
      optional: ["Additional Context"],
    },
  };

  const preset = defaultRanges[sopType] ?? defaultRanges.GENERAL;
  const max = wordLimit && wordLimit > 0 ? wordLimit : preset.max;
  const min = wordLimit && wordLimit > 0 ? Math.max(250, Math.round(wordLimit * 0.65)) : preset.min;

  return {
    sopType,
    targetUniversity: targetUniversity?.trim() || "",
    targetProgram: targetProgram?.trim() || "",
    country: country?.trim() || "",
    requiredWordCount: wordLimit && wordLimit > 0 ? wordLimit : null,
    minWordCount: min,
    maxWordCount: max,
    requiredSections: preset.required,
    optionalSections: preset.optional,
    fontFamily: null, // Never invent university-specific font rules unless user provides them
    fontSizePt: null,
    lineSpacing: null,
    marginInches: null,
    pageLimit: null,
    customInstructions: "",
    requirementsSource: "default_sop_type",
  };
}
