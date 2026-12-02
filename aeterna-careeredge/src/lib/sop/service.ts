import zlib from "node:zlib";
import { aiService } from "@/lib/ai/provider";
import {
  SOP_STRUCTURE_TEMPLATES,
  SOP_TYPE_LABELS,
  type SopAiActionId,
  type SopDocNode,
  type SopFormatRequirementsProfile,
  type SopInlineRun,
  type SopIntakeData,
  type SopOutlineSection,
  type SopPreservationCheck,
  type SopQualityDimension,
  type SopQualityReport,
  type SopType,
} from "./types";
import {
  countNodeWords,
  markdownOrHtmlToNodes,
  runsToPlainText,
  structuredNodesToHtml,
  structuredNodesToMarkdown,
  validatePostApplyPreservation,
} from "./structured-doc";

export function stripMarkupToPlainText(raw: string): string {
  return raw
    .replace(/<\/(p|div|h1|h2|h3|li)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string): number {
  const plain = stripMarkupToPlainText(text);
  if (!plain) return 0;
  return plain.split(/\s+/).length;
}

export function getOutlineForType(sopType: SopType): SopOutlineSection[] {
  return SOP_STRUCTURE_TEMPLATES[sopType] ?? SOP_STRUCTURE_TEMPLATES.MASTERS;
}

export function validateRequiredSopIntake(intake: Partial<SopIntakeData>): {
  valid: boolean;
  missingFields: string[];
  message: string;
} {
  const missingFields: string[] = [];
  if (!intake.targetUniversity?.trim()) missingFields.push("Target University / Institution");
  if (!intake.targetProgram?.trim() && !intake.fieldOfStudy?.trim()) {
    missingFields.push("Target Program or Field of Study");
  }
  const hasPersonalBackground = Boolean(
    intake.currentEducation?.trim() ||
      intake.institution?.trim() ||
      intake.projects?.trim() ||
      intake.internships?.trim() ||
      intake.professionalExperience?.trim() ||
      intake.researchExperience?.trim() ||
      intake.whyThisField?.trim() ||
      intake.whyThisProgram?.trim() ||
      intake.shortTermGoals?.trim(),
  );
  if (!hasPersonalBackground) {
    missingFields.push("Personal Background, Experience, or Motivation");
  }

  return {
    valid: missingFields.length === 0,
    missingFields,
    message:
      missingFields.length > 0
        ? `Please provide the following required details before generating your SOP: ${missingFields.join(", ")}.`
        : "",
  };
}

export function buildBlankDraft(
  sopType: SopType,
  targetUniversity?: string | null,
  targetProgram?: string | null
): string {
  const sections = getOutlineForType(sopType);
  const introLine =
    targetUniversity?.trim() && targetProgram?.trim()
      ? `## Introduction & Motivation\n\nWrite your opening narrative explaining why you are applying to ${targetProgram.trim()} at ${targetUniversity.trim()}.`
      : `## Introduction & Motivation\n\nBegin your opening paragraph with your motivation and academic direction.`;
  return [
    introLine,
    ...sections.slice(1).map((s) => `## ${s.title}\n\n${s.guidance}`),
  ].join("\n\n");
}

function cleanSentenceGrammar(text: string): string {
  return text
    .replace(/\bthe\s+this\b/gi, "this")
    .replace(/\b(\w+)\s+\1\b/gi, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\.\s*\./g, ".")
    .trim();
}

function buildFallbackGeneratedDraft(intake: SopIntakeData): string {
  const validation = validateRequiredSopIntake(intake);
  if (!validation.valid) {
    throw new Error(validation.message);
  }

  const university = intake.targetUniversity.trim();
  const program = (intake.targetProgram || intake.fieldOfStudy).trim();
  const field = (intake.fieldOfStudy || intake.targetProgram).trim();
  const applicant = intake.fullName?.trim() || "";

  const sectionBlocks: Array<{ heading: string; body: string }> = [];

  // 1. Introduction & Motivation
  const introParts: string[] = [];
  if (intake.relevantPersonalExperiences?.trim()) {
    introParts.push(intake.relevantPersonalExperiences.trim());
  } else if (intake.whyThisField?.trim()) {
    introParts.push(intake.whyThisField.trim());
  } else {
    introParts.push(
      `My academic and practical focus in ${field} has shaped my decision to pursue advanced study in ${program}.`,
    );
  }
  introParts.push(
    `Applying to ${program} at ${university}${intake.country?.trim() ? ` in ${intake.country.trim()}` : ""} is a focused step toward deepening my expertise and contributing to ${field}.`,
  );
  sectionBlocks.push({
    heading: "Introduction & Motivation",
    body: cleanSentenceGrammar(introParts.join(" ")),
  });

  // 2. Academic Background
  const academicParts: string[] = [];
  if (intake.currentEducation?.trim() || intake.institution?.trim()) {
    const degreePhrase = intake.currentEducation?.trim() || `studies in ${field}`;
    const instPhrase = intake.institution?.trim() ? ` at ${intake.institution.trim()}` : "";
    const subjPhrase = intake.relevantSubjects?.trim()
      ? `, completing focused coursework in ${intake.relevantSubjects.trim()}`
      : "";
    academicParts.push(`During my ${degreePhrase}${instPhrase}${subjPhrase}, I built a rigorous academic foundation.`);
  }
  if (intake.academicAchievements?.trim()) {
    academicParts.push(`My academic record includes ${intake.academicAchievements.trim()}.`);
  }
  if (intake.certifications?.trim()) {
    academicParts.push(`I further supplemented my coursework with certifications including ${intake.certifications.trim()}.`);
  }
  if (academicParts.length > 0) {
    sectionBlocks.push({
      heading: "Academic Background",
      body: cleanSentenceGrammar(academicParts.join(" ")),
    });
  }

  // 3. Relevant Experience & Projects
  const expParts: string[] = [];
  if (intake.projects?.trim()) {
    expParts.push(`Through my project work (${intake.projects.trim()}), I applied classroom theory to concrete engineering and analytical challenges.`);
  }
  if (intake.internships?.trim()) {
    expParts.push(`During my internship experience (${intake.internships.trim()}), I delivered practical outcomes in collaborative environments.`);
  }
  if (intake.professionalExperience?.trim()) {
    expParts.push(`In my professional work (${intake.professionalExperience.trim()}), I strengthened my execution, problem-solving, and ownership.`);
  }
  if (intake.researchExperience?.trim()) {
    expParts.push(`My research experience (${intake.researchExperience.trim()}) trained me to formulate hypotheses and evaluate results systematically.`);
  }
  if (intake.extracurriculars?.trim() || intake.leadershipExperiences?.trim()) {
    const extra = [intake.extracurriculars?.trim(), intake.leadershipExperiences?.trim()].filter(Boolean).join("; ");
    expParts.push(`Beyond formal work, my involvement in ${extra} sharpened my leadership and communication skills.`);
  }
  if (expParts.length > 0) {
    sectionBlocks.push({
      heading: "Relevant Experience & Projects",
      body: cleanSentenceGrammar(expParts.join(" ")),
    });
  }

  // 4. Reason for Selecting the Program & University Alignment
  const alignParts: string[] = [];
  if (intake.whyThisProgram?.trim()) {
    alignParts.push(`I am drawn to ${program} because ${intake.whyThisProgram.trim()}.`);
  } else if (intake.academicInterests?.trim()) {
    alignParts.push(`My academic interests in ${intake.academicInterests.trim()} align directly with the curriculum of ${program}.`);
  }
  if (intake.whyThisUniversity?.trim()) {
    alignParts.push(`${university} stands out to me because ${intake.whyThisUniversity.trim()}.`);
  } else {
    alignParts.push(
      `${university} offers the specialized curriculum, mentorship, and peer environment needed to advance my work in ${field}.`,
    );
  }
  if (intake.additionalResearchInterests?.trim()) {
    alignParts.push(`In particular, I hope to explore ${intake.additionalResearchInterests.trim()} during the program.`);
  }
  if (intake.academicChallenges?.trim() || intake.careerTransitions?.trim()) {
    const context = [intake.academicChallenges?.trim(), intake.careerTransitions?.trim()].filter(Boolean).join(" ");
    alignParts.push(context);
  }
  sectionBlocks.push({
    heading: "Program Selection & University Alignment",
    body: cleanSentenceGrammar(alignParts.join(" ")),
  });

  // 5. Short-Term & Long-Term Goals
  const goalParts: string[] = [];
  if (intake.shortTermGoals?.trim()) {
    goalParts.push(`In the short term after completing ${program}, I aim to ${intake.shortTermGoals.trim()}.`);
  }
  if (intake.longTermGoals?.trim()) {
    goalParts.push(`Over the long term, my objective is to ${intake.longTermGoals.trim()}.`);
  }
  if (intake.futureContribution?.trim()) {
    goalParts.push(`At ${university}, I also intend to contribute by ${intake.futureContribution.trim()}.`);
  }
  if (goalParts.length > 0) {
    sectionBlocks.push({
      heading: "Short-Term & Long-Term Goals",
      body: cleanSentenceGrammar(goalParts.join(" ")),
    });
  }

  // 6. Conclusion
  const closingName = applicant ? `As ${applicant}, I` : "I";
  sectionBlocks.push({
    heading: "Conclusion",
    body: cleanSentenceGrammar(
      `${closingName} bring grounded preparation in ${field} and clear academic and professional direction. I look forward to contributing to ${university} and making full use of ${program}.`,
    ),
  });

  return sectionBlocks.map((b) => `## ${b.heading}\n\n${b.body}`).join("\n\n");
}

export async function generateSopDraft(
  userId: string,
  intake: SopIntakeData
): Promise<{ content: string; usedFallback: boolean }> {
  const validation = validateRequiredSopIntake(intake);
  if (!validation.valid) {
    throw new Error(validation.message);
  }

  const sections = getOutlineForType(intake.sopType);
  const typeLabel = SOP_TYPE_LABELS[intake.sopType] || "Academic Application";

  const prompt = [
    `Draft a cohesive, authentic Statement of Purpose (${typeLabel}) using ONLY the applicant facts provided below.`,
    `CRITICAL RULES:`,
    `- Format the SOP with clean ## Section headings and well-separated paragraphs (\\n\\n).`,
    `- NEVER include placeholder text such as "your target institution", "this program", "this field", "[insert ...]", or "TBD". Always use the actual university ("${intake.targetUniversity}") and program ("${intake.targetProgram || intake.fieldOfStudy}").`,
    `- NEVER invent achievements, GPA, publications, job titles, or institutions not explicitly provided.`,
    `- Avoid generic clichés ("since childhood I was passionate", "prestigious university").`,
    `- Respect the target word limit of approximately ${intake.wordLimit || 1000} words.`,
    `- Include sections covering: ${sections.map((s) => s.title).join(", ")}.`,
    `Return JSON: { "draft": "<structured multi-paragraph SOP markdown with ## Section headings>" }`,
    ``,
    `APPLICANT DATA:`,
    JSON.stringify(intake),
  ].join("\n");

  try {
    const res = await aiService.generateStructuredAdvice<{ draft: string }>({
      userId,
      operation: "RESUME_CREATION",
      modelTier: "QUALITY",
      studentContext: {
        academicDomain: intake.fieldOfStudy || intake.targetProgram || "General",
        preferredJobRole: intake.shortTermGoals || intake.targetProgram || "Applicant",
        skills: [],
      },
      schemaDescription: '{ "draft": "string (full SOP markdown with ## Section headings)" }',
      customPrompt: prompt,
      bypassCache: true,
    });

    const draft = res.data?.draft?.trim();
    const hasPlaceholder = /\b(your target institution|this program|this field|the this program)\b/i.test(draft || "");
    if (draft && draft.length > 120 && !hasPlaceholder) {
      return { content: cleanSentenceGrammar(draft), usedFallback: false };
    }
  } catch (err) {
    console.warn("[SOP Generate AI Fallback]:", err instanceof Error ? err.message : err);
  }

  return { content: buildFallbackGeneratedDraft(intake), usedFallback: true };
}

const AI_ACTION_INSTRUCTIONS: Record<SopAiActionId, string> = {
  improve_writing: "Polish flow, word choice, and academic register while preserving every factual claim.",
  rewrite_paragraph: "Restructure the selected text for stronger narrative clarity and rhythm.",
  make_professional: "Elevate the tone to a formal, confident admissions-committee register without sounding stiff.",
  simplify_language: "Replace unnecessary jargon and wordiness with crisp, direct sentences.",
  expand_section: "Expand slightly on the reasoning and connection to goals using ONLY facts already present in the document.",
  shorten_section: "Tighten and condense the text by ~25-30% without losing core meaning or facts.",
  improve_clarity: "Clarify the main point of each sentence and strengthen logical transitions.",
  fix_grammar: "Fix all grammar, punctuation, spelling, and verb-tense inconsistencies while keeping the author's voice.",
  improve_storytelling: "Improve narrative arc so experiences lead naturally into motivation and goals.",
  check_repetition: "Eliminate repeated phrases, redundant ideas, and overused sentence starters.",
  strengthen_alignment: "Strengthen how the applicant's background connects to the target program and institution.",
  improve_conclusion: "Craft a grounded, forward-looking conclusion that ties past preparation to future contribution.",
  check_word_limit: "Trim filler and tighten phrasing so the text fits comfortably within the target word limit.",
  reduce_to_word_limit: "Reduce the document to fit strictly within the target word limit while preserving all headings, lists, emphasis, paragraph breaks, and core facts.",
  add_missing_section: "Draft the requested missing section cleanly using ONLY facts provided by the applicant or already in the document.",
  fix_structure: "Organize headings, subheadings, and paragraph breaks into a logical SOP flow without altering factual meaning.",
  generate_alternative: "Write an alternative version with a fresh opening angle while preserving all facts.",
};

function transformRunText(text: string, action: SopAiActionId): string {
  let out = text
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\bthe\s+this\b/gi, "this")
    .replace(/\b(the|this|to|in|at|of|for|and|is|are)\s+\1\b/gi, "$1")
    .replace(/\bi\b/g, "I")
    .replace(/\bi am very passionate about\b/gi, "I am committed to")
    .replace(/\bin conclusion,?\s*/gi, "")
    .replace(/\bneedless to say,?\s*/gi, "");

  if (
    action === "reduce_to_word_limit" ||
    action === "shorten_section" ||
    action === "check_word_limit" ||
    action === "simplify_language" ||
    action === "improve_clarity"
  ) {
    out = out
      .replace(/\bin order to\b/gi, "to")
      .replace(/\bdue to the fact that\b/gi, "because")
      .replace(/\bat this point in time\b/gi, "currently")
      .replace(/\bvery unique\b/gi, "distinctive")
      .replace(/\bhas the ability to\b/gi, "can")
      .replace(/\ba combination of\b/gi, "integrated")
      .replace(/\ba wide range of\b/gi, "diverse")
      .replace(/\bit is important to note that\b/gi, "")
      .replace(/\bthis helped me understand\b/gi, "this strengthened my understanding of");
  }
  if (
    action === "make_professional" ||
    action === "improve_writing" ||
    action === "rewrite_paragraph" ||
    action === "improve_storytelling" ||
    action === "strengthen_alignment"
  ) {
    out = out
      .replace(/\ba lot of\b/gi, "substantial")
      .replace(/\bgot into\b/gi, "entered")
      .replace(/\bpretty good\b/gi, "strong")
      .replace(/\bsince (my )?childhood\b/gi, "throughout my academic development")
      .replace(/\bdream university\b/gi, "target university")
      .replace(/\bprestigious institution\b/gi, "distinguished institution")
      .replace(/\bhelped me understand\b/gi, "deepened my understanding of")
      .replace(/\bhelped me develop\b/gi, "cultivated");
  }
  return out.replace(/[ \t]{2,}/g, " ");
}

function buildGroundedSectionParagraph(
  sectionTitle: string,
  fullTextPlain: string,
  targetUniversity?: string | null,
  targetProgram?: string | null,
): string {
  const prog = targetProgram?.trim() || "the target program";
  const uni = targetUniversity?.trim() || "the university";
  const lowerTitle = sectionTitle.toLowerCase();

  // Extract a relevant sentence from the user's own SOP so nothing is fabricated
  const sentences = fullTextPlain
    .replace(/\[[^\]]*\]/g, "")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 35 && !/replace the illustrative/i.test(s));

  const pickMatchingSentence = (keywords: string[]) =>
    sentences.find((s) => keywords.some((k) => s.toLowerCase().includes(k)));

  if (/why|motivation|alignment|fit|program|university/i.test(lowerTitle)) {
    const match = pickMatchingSentence(["apply", "program", "interest", "goal", "research", "coursework"]);
    return match
      ? `Building on my academic preparation, ${match.charAt(0).toLowerCase()}${match.slice(1)} Pursuing ${prog}${targetUniversity ? ` at ${uni}` : ""} at this stage allows me to bridge my technical foundation with advanced problem-solving and leadership.`
      : `Pursuing ${prog}${targetUniversity ? ` at ${uni}` : ""} at this stage allows me to build directly on my existing academic foundation and move toward greater technical and leadership responsibility.`;
  }
  if (/conclusion|closing|summary/i.test(lowerTitle)) {
    return `With my academic foundation, practical project experience, and clear direction for graduate study, I am prepared to contribute thoughtfully to ${uni} and make full use of ${prog}.`;
  }
  const fallbackMatch = pickMatchingSentence(["project", "experience", "develop", "study", "goal"]);
  return (
    fallbackMatch ||
    `Building directly on my prior academic and project work, I aim to deepen my expertise through ${prog}${targetUniversity ? ` at ${uni}` : ""}.`
  );
}

function applyStructuredFallback(
  nodes: SopDocNode[],
  action: SopAiActionId,
  wordLimit?: number | null,
  sectionTitle?: string,
  userContextNote?: string,
  fullTextPlain?: string,
  targetUniversity?: string | null,
  targetProgram?: string | null,
): SopDocNode[] {
  if (action === "add_missing_section" && sectionTitle) {
    const newBody = userContextNote?.trim()
      ? userContextNote.trim()
      : buildGroundedSectionParagraph(
          sectionTitle,
          fullTextPlain || "",
          targetUniversity,
          targetProgram,
        );
    return [
      { id: "added-heading", type: "heading", level: 2, runs: [{ text: sectionTitle }] },
      { id: "added-para", type: "paragraph", runs: [{ text: newBody }] },
    ];
  }

  let result: SopDocNode[] = nodes.map((node) => {
    switch (node.type) {
      case "heading":
      case "subheading":
      case "blockquote":
        return {
          ...node,
          runs: node.runs.map((r) => ({ ...r, text: r.text.replace(/[ \t]{2,}/g, " ") })),
        };
      case "paragraph":
        return {
          ...node,
          runs: node.runs.map((r) => ({ ...r, text: transformRunText(r.text, action) })),
        };
      case "bullet_list":
      case "numbered_list":
        return {
          ...node,
          items: node.items.map((item) =>
            item.map((r) => ({ ...r, text: transformRunText(r.text, action) })),
          ),
        };
    }
  });

  // If user provided real context for expand_section (or other edit), integrate it into the target section
  if (userContextNote?.trim() && action !== "add_missing_section") {
    const note = userContextNote.trim();
    const targetLower = sectionTitle?.trim().toLowerCase();
    let inserted = false;
    if (targetLower) {
      for (let i = 0; i < result.length; i++) {
        const n = result[i];
        if (n.type === "heading" && runsToPlainText(n.runs).trim().toLowerCase() === targetLower) {
          // Find the paragraph right after this heading
          const nextParaIdx = result.findIndex((x, idx) => idx > i && x.type === "paragraph");
          if (nextParaIdx !== -1 && result[nextParaIdx].type === "paragraph") {
            const p = result[nextParaIdx] as Extract<SopDocNode, { type: "paragraph" }>;
            const existing = runsToPlainText(p.runs);
            const isPlaceholder = /\[.*?\]/.test(existing);
            result[nextParaIdx] = {
              ...p,
              runs: [{ text: isPlaceholder ? note : `${existing} ${note}`.trim() }],
            };
            inserted = true;
            break;
          }
        }
      }
    }
    if (!inserted) {
      result.push({
        id: "user-expanded-para",
        type: "paragraph",
        runs: [{ text: note }],
      });
    }
  }

  // If expand_section on a placeholder/thin section without userContextNote, synthesize from full SOP context
  if (action === "expand_section" && !userContextNote?.trim()) {
    const targetIdx = result.findIndex((n) => n.type === "paragraph");
    if (targetIdx !== -1 && result[targetIdx].type === "paragraph") {
      const p = result[targetIdx] as Extract<SopDocNode, { type: "paragraph" }>;
      const existing = runsToPlainText(p.runs);
      if (/\[.*?\]/.test(existing) || existing.split(/\s+/).length < 22) {
        result[targetIdx] = {
          ...p,
          runs: [
            {
              text: buildGroundedSectionParagraph(
                sectionTitle || "Section",
                fullTextPlain || existing,
                targetUniversity,
                targetProgram,
              ),
            },
          ],
        };
      }
    }
  }

  // If improve_conclusion or expand_section on Conclusion, polish the Conclusion paragraph if present
  if (
    action === "improve_conclusion" ||
    (action === "expand_section" && /^(conclusion|closing|summary)$/i.test(sectionTitle?.trim() || ""))
  ) {
    const conclIdx = result.findIndex(
      (n) => n.type === "heading" && /^(conclusion|closing|summary)$/i.test(runsToPlainText(n.runs).trim()),
    );
    if (conclIdx !== -1) {
      const nextParaIdx = result.findIndex((x, idx) => idx > conclIdx && x.type === "paragraph");
      if (nextParaIdx !== -1 && result[nextParaIdx].type === "paragraph") {
        const p = result[nextParaIdx] as Extract<SopDocNode, { type: "paragraph" }>;
        const existing = runsToPlainText(p.runs);
        if (existing.split(/\s+/).length < 22 || /replace the illustrative/i.test(existing)) {
          result[nextParaIdx] = {
            ...p,
            runs: [
              {
                text: "With my academic foundation, hands-on technical projects, and clear long-term direction, I am prepared to contribute actively to the program and make the most of its collaborative research environment.",
              },
            ],
          };
        }
      }
    }
  }

  // If reduce_to_word_limit and still over limit, trim trailing filler sentences proportionally per paragraph
  if (action === "reduce_to_word_limit" && wordLimit && wordLimit > 0) {
    let currentWords = countNodeWords(result);
    if (currentWords > wordLimit) {
      const ratio = Math.max(0.45, wordLimit / currentWords);
      result = result.map((node) => {
        if (node.type !== "paragraph") return node;
        const plain = runsToPlainText(node.runs);
        const sentences = plain.match(/[^.!?]+[.!?]+/g) || [plain];
        if (sentences.length <= 1) return node;
        const keepCount = Math.max(1, Math.floor(sentences.length * ratio));
        const trimmed = sentences.slice(0, keepCount).join(" ").trim();
        return { ...node, runs: [{ text: trimmed }] };
      });
      currentWords = countNodeWords(result);
    }
  }

  // Deduplicate identical paragraphs on check_repetition
  if (action === "check_repetition") {
    const seen = new Set<string>();
    result = result.filter((node) => {
      if (node.type !== "paragraph") return true;
      const key = runsToPlainText(node.runs).toLowerCase().replace(/\s+/g, " ");
      if (key.length > 40 && seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // Split dense paragraphs (>150 words) on clarity / writing improvements
  if (action === "improve_clarity" || action === "improve_writing") {
    const expanded: SopDocNode[] = [];
    for (const node of result) {
      if (node.type !== "paragraph") {
        expanded.push(node);
        continue;
      }
      const plain = runsToPlainText(node.runs);
      const words = plain.split(/\s+/).filter(Boolean).length;
      const sentences = plain.match(/[^.!?]+[.!?]+(?:\s+|$)/g) || [plain];
      if (words > 150 && sentences.length >= 3) {
        const mid = Math.ceil(sentences.length / 2);
        expanded.push({ ...node, id: `${node.id}-a`, runs: [{ text: sentences.slice(0, mid).join(" ").trim() }] });
        expanded.push({ ...node, id: `${node.id}-b`, runs: [{ text: sentences.slice(mid).join(" ").trim() }] });
      } else {
        expanded.push(node);
      }
    }
    result = expanded;
  }

  // If fix_structure and there are no headings in a multi-paragraph doc, add clean SOP headings
  if (action === "fix_structure") {
    const hasHeading = result.some((n) => n.type === "heading" || n.type === "subheading");
    if (!hasHeading && result.length >= 3) {
      const labels = ["Introduction", "Background & Experience", "Motivation & Program Fit", "Conclusion"];
      const structured: SopDocNode[] = [];
      result.forEach((n, idx) => {
        if (idx === 0) {
          structured.push({ id: `fix-h-${idx}`, type: "heading", level: 2, runs: [{ text: labels[0] }] });
        } else if (idx === 1) {
          structured.push({ id: `fix-h-${idx}`, type: "heading", level: 2, runs: [{ text: labels[1] }] });
        } else if (idx === result.length - 1) {
          structured.push({ id: `fix-h-${idx}`, type: "heading", level: 2, runs: [{ text: labels[3] }] });
        } else if (idx === Math.floor(result.length / 2)) {
          structured.push({ id: `fix-h-${idx}`, type: "heading", level: 2, runs: [{ text: labels[2] }] });
        }
        structured.push(n);
      });
      result = structured;
    }
  }

  return result;
}

export async function runSopAiAction(params: {
  userId: string;
  action: SopAiActionId;
  selectedText: string;
  fullContent: string;
  targetUniversity?: string | null;
  targetProgram?: string | null;
  wordLimit?: number | null;
  sectionTitle?: string;
  scope?: "selection" | "section" | "full_document";
  userContextNote?: string;
}): Promise<{
  original: string;
  suggested: string;
  originalHtml: string;
  suggestedHtml: string;
  explanation: string;
  preservationCheck: SopPreservationCheck;
}> {
  const scope: "selection" | "section" | "full_document" =
    params.scope || (params.selectedText.trim() ? "selection" : "full_document");
  const rawInput = (params.selectedText.trim() || params.fullContent.trim());
  const beforeNodes = markdownOrHtmlToNodes(rawInput);
  const originalStructured = structuredNodesToMarkdown(beforeNodes) || stripMarkupToPlainText(rawInput);
  const originalHtml = structuredNodesToHtml(beforeNodes);
  const instruction = AI_ACTION_INSTRUCTIONS[params.action];

  const prompt = [
    `You are an expert admissions writing editor. Apply this edit to the provided SOP content (${scope}):`,
    `Action: ${params.action} — ${instruction}`,
    `Target University: ${params.targetUniversity || "Not specified"}`,
    `Target Program: ${params.targetProgram || "Not specified"}`,
    `Word Limit for full SOP: ${params.wordLimit || 1000}`,
    params.sectionTitle ? `Target Section: ${params.sectionTitle}` : "",
    params.userContextNote ? `Applicant-Provided Context (use ONLY these facts): ${params.userContextNote}` : "",
    `CRITICAL FORMATTING & STRUCTURE RULES:`,
    `- Never fabricate facts, awards, metrics, or experiences.`,
    `- PRESERVE exact document structure: keep all headings (## Heading, ### Subheading), bullet lists (- item), numbered lists (1. item), **bold**, *italic*, and paragraph breaks (\\n\\n).`,
    `- NEVER collapse multiple paragraphs into one single paragraph.`,
    `- Return JSON: { "suggested": "<edited structured markdown preserving headings, lists, and paragraph breaks>", "explanation": "<1-2 sentence explanation of what improved>" }`,
    ``,
    `CONTENT TO EDIT:`,
    originalStructured,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const res = await aiService.generateStructuredAdvice<{
      suggested: string;
      explanation: string;
    }>({
      userId: params.userId,
      operation: "RESUME_REVIEW",
      modelTier: "FAST",
      studentContext: {
        academicDomain: params.targetProgram || "Academic",
        preferredJobRole: params.targetUniversity || "Applicant",
        skills: [],
      },
      schemaDescription: '{ "suggested": "string", "explanation": "string" }',
      customPrompt: prompt,
      bypassCache: true,
    });

    if (res.data?.suggested?.trim()) {
      const afterNodes = markdownOrHtmlToNodes(res.data.suggested.trim());
      const preservationCheck = validatePostApplyPreservation(beforeNodes, afterNodes, scope);
      return {
        original: originalStructured,
        suggested: structuredNodesToMarkdown(afterNodes),
        originalHtml,
        suggestedHtml: structuredNodesToHtml(afterNodes),
        explanation:
          res.data.explanation?.trim() || "Suggested revision preserving your structure and original facts.",
        preservationCheck,
      };
    }
  } catch (err) {
    console.warn("[SOP AI Action Fallback]:", err instanceof Error ? err.message : err);
  }

  const fallbackNodes = applyStructuredFallback(
    beforeNodes,
    params.action,
    params.wordLimit,
    params.sectionTitle,
    params.userContextNote,
    stripMarkupToPlainText(params.fullContent),
    params.targetUniversity,
    params.targetProgram,
  );
  const preservationCheck = validatePostApplyPreservation(beforeNodes, fallbackNodes, scope);
  const suggestedHtml = structuredNodesToHtml(fallbackNodes);
  const noDiff = suggestedHtml === originalHtml;

  return {
    original: originalStructured,
    suggested: structuredNodesToMarkdown(fallbackNodes),
    originalHtml,
    suggestedHtml,
    explanation: noDiff
      ? "No automatic changes were needed for this text. Select a specific paragraph or edit directly in the editor."
      : "Applied structured refinement while preserving headings, lists, formatting, and paragraph separation.",
    preservationCheck,
  };
}

export async function analyzeSopQuality(params: {
  userId: string;
  content: string;
  wordLimit: number;
  targetUniversity?: string | null;
  targetProgram?: string | null;
}): Promise<SopQualityReport> {
  const wordCount = countWords(params.content);
  const limit = params.wordLimit || 1000;
  const lower = params.content.toLowerCase();

  const dimensions: SopQualityDimension[] = [];

  const headingCount = (params.content.match(/^##\s+/gm) || []).length;
  dimensions.push({
    key: "structure",
    label: "Structure",
    status: headingCount >= 4 || params.content.split(/\n\n+/).length >= 5 ? "STRONG" : "NEEDS_WORK",
    feedback:
      headingCount >= 4
        ? "Clear multi-section progression across background, motivation, and goals."
        : "Break your draft into distinct paragraphs covering background, motivation, institution fit, and goals.",
    suggestedAction: "improve_storytelling",
  });

  const avgSentenceWords = (() => {
    const sentences = params.content.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    return sentences.length > 0 ? wordCount / sentences.length : wordCount;
  })();
  dimensions.push({
    key: "clarity",
    label: "Clarity",
    status: avgSentenceWords <= 24 ? "STRONG" : "NEEDS_WORK",
    feedback:
      avgSentenceWords <= 24
        ? `Average sentence length (~${Math.round(avgSentenceWords)} words) is crisp and readable.`
        : `Average sentence length is ~${Math.round(avgSentenceWords)} words. Shorten long clauses for better readability.`,
    suggestedAction: "improve_clarity",
  });

  const hasMotivation = /motivat|interest|curios|goal|aim|aspire|drive/i.test(lower);
  const hasProjectTie = /project|research|internship|built|developed|analyzed|designed/i.test(lower);
  dimensions.push({
    key: "motivation",
    label: "Academic Motivation",
    status: hasMotivation && hasProjectTie ? "STRONG" : hasMotivation ? "NEEDS_WORK" : "MISSING",
    feedback:
      hasMotivation && hasProjectTie
        ? "Motivation is grounded in concrete academic or practical work."
        : hasMotivation
          ? "Your motivation states an interest, but connect it more directly to your previous projects or coursework."
          : "Explicitly explain what sparked your academic interest and why graduate/program study is needed now.",
    suggestedAction: "improve_storytelling",
    sectionTitle: "Motivation",
  });

  const clicheMatches =
    lower.match(/since childhood|always dreamed|prestigious|world-class|passionate since/g) || [];
  dimensions.push({
    key: "authenticity",
    label: "Personal Authenticity",
    status: clicheMatches.length === 0 ? "STRONG" : "NEEDS_WORK",
    feedback:
      clicheMatches.length === 0
        ? "Tone avoids generic admissions clichés and stays grounded in specific experiences."
        : `Found generic phrases (${clicheMatches.slice(0, 2).join(", ")}). Replace them with specific moments or outcomes.`,
    suggestedAction: "rewrite_paragraph",
  });

  const uniName = (params.targetUniversity || "").trim().toLowerCase();
  const progName = (params.targetProgram || "").trim().toLowerCase();
  const mentionsUni = uniName ? lower.includes(uniName) : /university|program|curriculum|faculty|lab/i.test(lower);
  const mentionsProg = progName ? lower.includes(progName) : true;
  dimensions.push({
    key: "alignment",
    label: "University Alignment",
    status: mentionsUni && mentionsProg ? "STRONG" : "NEEDS_WORK",
    feedback:
      mentionsUni && mentionsProg
        ? "Draft references your target program and institutional alignment."
        : "Name specific courses, faculty, labs, or program features that explain why this university fits your goals.",
    suggestedAction: "strengthen_alignment",
    sectionTitle: "University Alignment",
  });

  const hasGoals = /short-term|long-term|career|future|contribute|impact/i.test(lower);
  dimensions.push({
    key: "goals",
    label: "Career Goals",
    status: hasGoals ? "STRONG" : "NEEDS_WORK",
    feedback: hasGoals
      ? "Short-term and long-term direction are articulated."
      : "Clarify your concrete post-program role and long-term contribution.",
    suggestedAction: "improve_conclusion",
    sectionTitle: "Career Goals",
  });

  const words = lower.match(/\b[a-z]{5,}\b/g) || [];
  const freq = new Map<string, number>();
  for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
  const repeated = [...freq.entries()]
    .filter(([w, c]) => c >= 7 && !["which", "their", "about", "through", "where", "these"].includes(w))
    .map(([w]) => w);
  dimensions.push({
    key: "repetition",
    label: "Repetition",
    status: repeated.length === 0 ? "STRONG" : "NEEDS_WORK",
    feedback:
      repeated.length === 0
        ? "Vocabulary variation looks balanced across paragraphs."
        : `Frequent repetition of: ${repeated.slice(0, 4).join(", ")}. Vary phrasing to keep prose sharp.`,
    suggestedAction: "check_repetition",
  });

  const withinLimit = wordCount > 0 && wordCount <= limit && wordCount >= Math.round(limit * 0.6);
  dimensions.push({
    key: "word_count",
    label: "Word Count",
    status: withinLimit ? "STRONG" : "NEEDS_WORK",
    feedback:
      wordCount > limit
        ? `Draft is ${wordCount} words (${wordCount - limit} words over your ${limit}-word limit).`
        : wordCount < Math.round(limit * 0.6)
          ? `Draft is ${wordCount} words — consider expanding key evidence toward your ${limit}-word target.`
          : `Word count (${wordCount} / ${limit}) is well-paced for your target limit.`,
    suggestedAction: wordCount > limit ? "check_word_limit" : "expand_section",
  });

  const strongCount = dimensions.filter((d) => d.status === "STRONG").length;
  return {
    analyzedAt: new Date().toISOString(),
    wordCount,
    wordLimit: limit,
    summary: `${strongCount} of ${dimensions.length} quality checks look strong. Focus on the highlighted areas below to sharpen specificity and alignment.`,
    disclaimer:
      "Editorial quality feedback only — strong writing supports your application, but admissions decisions depend on holistic institutional review.",
    dimensions,
  };
}

// ── Minimal Pure-TS DOCX Builder (OOXML ZIP using CRC32 + STORE) ──────────────
function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildZip(files: Array<{ name: string; content: Buffer }>): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, "utf8");
    const compressed = zlib.deflateRawSync(file.content);
    const crc = crc32(file.content);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(file.content.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(file.content.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralSize = centralChunks.reduce((acc, b) => acc + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, eocd]);
}

function docxRunsXml(runs: SopInlineRun[], szHalfPt: number, fontFamily?: string | null, forceBold = false): string {
  const fontTag = fontFamily
    ? `<w:rFonts w:ascii="${escapeXml(fontFamily)}" w:hAnsi="${escapeXml(fontFamily)}"/>`
    : "";
  return runs
    .map((run) => {
      const b = forceBold || run.bold ? "<w:b/>" : "";
      const i = run.italic ? "<w:i/>" : "";
      const u = run.underline ? `<w:u w:val="single"/>` : "";
      return `<w:r><w:rPr>${fontTag}${b}${i}${u}<w:sz w:val="${szHalfPt}"/></w:rPr><w:t xml:space="preserve">${escapeXml(
        run.text,
      )}</w:t></w:r>`;
    })
    .join("");
}

export function buildDocxBuffer(
  title: string,
  subtitle: string,
  content: string,
  profile?: SopFormatRequirementsProfile | null,
): Buffer {
  const nodes = markdownOrHtmlToNodes(content);
  const bodySizeHalfPt = (profile?.fontSizePt && profile.fontSizePt > 0 ? profile.fontSizePt : 11) * 2;
  const lineTwips = Math.round((profile?.lineSpacing && profile.lineSpacing > 0 ? profile.lineSpacing : 1.15) * 240);
  const marginTwips = Math.round((profile?.marginInches && profile.marginInches > 0 ? profile.marginInches : 1) * 1440);
  const fontFamily = profile?.fontFamily || null;

  const paragraphs: string[] = [
    `<w:p><w:pPr><w:spacing w:after="100"/></w:pPr>${docxRunsXml([{ text: title || "Statement of Purpose", bold: true }], 32, fontFamily, true)}</w:p>`,
  ];
  if (subtitle.trim()) {
    paragraphs.push(
      `<w:p><w:pPr><w:spacing w:after="200"/></w:pPr><w:r><w:rPr><w:color w:val="59413F"/><w:sz w:val="20"/></w:rPr><w:t>${escapeXml(subtitle)}</w:t></w:r></w:p>`,
    );
  }

  for (const node of nodes) {
    switch (node.type) {
      case "heading":
        paragraphs.push(
          `<w:p><w:pPr><w:spacing w:before="220" w:after="80"/></w:pPr>${docxRunsXml(
            node.runs,
            node.level === 1 ? bodySizeHalfPt + 6 : bodySizeHalfPt + 4,
            fontFamily,
            true,
          )}</w:p>`,
        );
        break;
      case "subheading":
        paragraphs.push(
          `<w:p><w:pPr><w:spacing w:before="160" w:after="60"/></w:pPr>${docxRunsXml(
            node.runs,
            bodySizeHalfPt + 2,
            fontFamily,
            true,
          )}</w:p>`,
        );
        break;
      case "paragraph":
        paragraphs.push(
          `<w:p><w:pPr><w:spacing w:after="140" w:line="${lineTwips}" w:lineRule="auto"/></w:pPr>${docxRunsXml(
            node.runs,
            bodySizeHalfPt,
            fontFamily,
          )}</w:p>`,
        );
        break;
      case "bullet_list":
        for (const item of node.items) {
          paragraphs.push(
            `<w:p><w:pPr><w:ind w:left="480" w:hanging="240"/><w:spacing w:after="80" w:line="${lineTwips}" w:lineRule="auto"/></w:pPr>${docxRunsXml(
              [{ text: "• " }, ...item],
              bodySizeHalfPt,
              fontFamily,
            )}</w:p>`,
          );
        }
        break;
      case "numbered_list":
        node.items.forEach((item, idx) => {
          paragraphs.push(
            `<w:p><w:pPr><w:ind w:left="480" w:hanging="240"/><w:spacing w:after="80" w:line="${lineTwips}" w:lineRule="auto"/></w:pPr>${docxRunsXml(
              [{ text: `${idx + 1}. ` }, ...item],
              bodySizeHalfPt,
              fontFamily,
            )}</w:p>`,
          );
        });
        break;
      case "blockquote":
        paragraphs.push(
          `<w:p><w:pPr><w:ind w:left="480"/><w:spacing w:after="120" w:line="${lineTwips}" w:lineRule="auto"/></w:pPr>${docxRunsXml(
            node.runs.map((r) => ({ ...r, italic: true })),
            bodySizeHalfPt,
            fontFamily,
          )}</w:p>`,
        );
        break;
    }
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join("\n    ")}
    <w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="${marginTwips}" w:right="${marginTwips}" w:bottom="${marginTwips}" w:left="${marginTwips}"/></w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  return buildZip([
    { name: "[Content_Types].xml", content: Buffer.from(contentTypesXml, "utf8") },
    { name: "_rels/.rels", content: Buffer.from(relsXml, "utf8") },
    { name: "word/document.xml", content: Buffer.from(documentXml, "utf8") },
  ]);
}

// ── Pure-TS PDF 1.4 Builder (Multi-page Letter, WinAnsi encoding) ───────────────
function sanitizePdfText(str: string): string {
  return str
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    if (!line) {
      line = w;
    } else if (line.length + 1 + w.length <= maxChars) {
      line += ` ${w}`;
    } else {
      out.push(line);
      line = w;
    }
  }
  if (line) out.push(line);
  return out;
}

export function buildPdfBuffer(
  title: string,
  subtitle: string,
  content: string,
  profile?: SopFormatRequirementsProfile | null,
): Buffer {
  const nodes = markdownOrHtmlToNodes(content);
  const bodySize = profile?.fontSizePt && profile.fontSizePt > 0 ? profile.fontSizePt : 11;
  const lineRatio = profile?.lineSpacing && profile.lineSpacing > 0 ? profile.lineSpacing : 1.25;
  const marginPt = Math.round((profile?.marginInches && profile.marginInches > 0 ? profile.marginInches : 0.9) * 72);
  const printableWidth = Math.max(320, 612 - marginPt * 2);
  const maxChars = Math.max(55, Math.floor(printableWidth / (bodySize * 0.52)));

  type PdfFont = "F1" | "F2" | "F3";
  type PdfLine = { text: string; font: PdfFont; size: number; spaceAfter: number; indent?: number; isHeading?: boolean };
  const lines: PdfLine[] = [
    { text: title || "Statement of Purpose", font: "F2", size: 16, spaceAfter: 8, isHeading: true },
  ];
  if (subtitle.trim()) {
    lines.push({ text: subtitle, font: "F1", size: 10, spaceAfter: 16 });
  } else {
    lines.push({ text: "", font: "F1", size: 10, spaceAfter: 8 });
  }

  const pickFont = (runs: SopInlineRun[], defaultFont: PdfFont = "F1"): PdfFont => {
    const hasBold = runs.some((r) => r.bold);
    const hasItalic = runs.some((r) => r.italic);
    if (defaultFont === "F2" || hasBold) return "F2";
    if (hasItalic) return "F3";
    return defaultFont;
  };

  for (const node of nodes) {
    switch (node.type) {
      case "heading": {
        lines.push({ text: "", font: "F1", size: bodySize, spaceAfter: 4 });
        const txt = runsToPlainText(node.runs);
        for (const wrapped of wrapTextLines(txt, Math.max(45, maxChars - 10))) {
          lines.push({ text: wrapped, font: "F2", size: node.level === 1 ? bodySize + 3 : bodySize + 2, spaceAfter: 5, isHeading: true });
        }
        break;
      }
      case "subheading": {
        lines.push({ text: "", font: "F1", size: bodySize, spaceAfter: 2 });
        const txt = runsToPlainText(node.runs);
        for (const wrapped of wrapTextLines(txt, Math.max(48, maxChars - 6))) {
          lines.push({ text: wrapped, font: "F2", size: bodySize + 1, spaceAfter: 4, isHeading: true });
        }
        break;
      }
      case "paragraph": {
        const txt = runsToPlainText(node.runs);
        const font = pickFont(node.runs, "F1");
        const wrappedLines = wrapTextLines(txt, maxChars);
        wrappedLines.forEach((wrapped, i) => {
          const isLast = i === wrappedLines.length - 1;
          lines.push({
            text: wrapped,
            font,
            size: bodySize,
            spaceAfter: isLast ? Math.round(bodySize * 0.8) : Math.round(bodySize * (lineRatio - 1) + 3),
          });
        });
        break;
      }
      case "bullet_list": {
        for (const item of node.items) {
          const txt = `* ${runsToPlainText(item)}`;
          const wrappedLines = wrapTextLines(txt, maxChars - 4);
          wrappedLines.forEach((wrapped, i) => {
            lines.push({
              text: wrapped,
              font: pickFont(item, "F1"),
              size: bodySize,
              indent: 18,
              spaceAfter: i === wrappedLines.length - 1 ? 5 : 3,
            });
          });
        }
        lines.push({ text: "", font: "F1", size: bodySize, spaceAfter: 4 });
        break;
      }
      case "numbered_list": {
        node.items.forEach((item, idx) => {
          const txt = `${idx + 1}. ${runsToPlainText(item)}`;
          const wrappedLines = wrapTextLines(txt, maxChars - 4);
          wrappedLines.forEach((wrapped, i) => {
            lines.push({
              text: wrapped,
              font: pickFont(item, "F1"),
              size: bodySize,
              indent: 18,
              spaceAfter: i === wrappedLines.length - 1 ? 5 : 3,
            });
          });
        });
        lines.push({ text: "", font: "F1", size: bodySize, spaceAfter: 4 });
        break;
      }
      case "blockquote": {
        const txt = runsToPlainText(node.runs);
        for (const wrapped of wrapTextLines(txt, maxChars - 6)) {
          lines.push({ text: wrapped, font: "F3", size: bodySize, indent: 18, spaceAfter: 4 });
        }
        lines.push({ text: "", font: "F1", size: bodySize, spaceAfter: 4 });
        break;
      }
    }
  }

  // Paginate onto US Letter (612 x 792) with configurable margins
  const pages: string[][] = [[]];
  const topY = 792 - marginPt;
  let y = topY;
  for (const l of lines) {
    const step = l.size + l.spaceAfter;
    const minRemaining = l.isHeading ? step + bodySize * 2.5 : step;
    if (y - minRemaining < marginPt) {
      pages.push([]);
      y = topY;
    }
    if (l.text) {
      const x = marginPt + (l.indent || 0);
      pages[pages.length - 1].push(
        `BT /${l.font} ${l.size} Tf ${x} ${y} Td (${sanitizePdfText(l.text)}) Tj ET`,
      );
    }
    y -= step;
  }

  const objects: string[] = [];
  const pageObjNums: number[] = [];
  const nextObj = () => objects.length + 1;

  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold, 5: Helvetica-Oblique
  objects.push(""); // placeholder 1
  objects.push(""); // placeholder 2
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>");

  for (const pageCmds of pages) {
    const stream = pageCmds.join("\n");
    const contentNum = nextObj();
    objects.push(`<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}\nendstream`);
    const pageNum = nextObj();
    pageObjNums.push(pageNum);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentNum} 0 R >>`,
    );
  }

  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageObjNums.length} >>`;

  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n", "utf8")];
  const offsets: number[] = [];
  let cursor = chunks[0].length;

  for (let i = 0; i < objects.length; i++) {
    offsets.push(cursor);
    const body = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    const buf = Buffer.from(body, "utf8");
    chunks.push(buf);
    cursor += buf.length;
  }

  const xrefOffset = cursor;
  const xrefLines = [
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`,
    ...offsets.map((off) => `${String(off).padStart(10, "0")} 00000 n \n`),
  ];
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(Buffer.from(xrefLines.join("") + trailer, "utf8"));

  return Buffer.concat(chunks);
}
