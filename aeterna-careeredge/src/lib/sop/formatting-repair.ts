import { validateSopDocument } from "./format-validator";
import {
  countNodeWords,
  markdownOrHtmlToNodes,
  parseInlineRuns,
  runsToPlainText,
  structuredNodesToHtml,
} from "./structured-doc";
import type {
  SopAiActionId,
  SopDocNode,
  SopFormatRequirementsProfile,
} from "./types";

export interface SopFormattingIssue {
  id: string;
  title: string;
  explanation: string;
  affectedSection: string;
  beforeSnippet?: string;
  afterSnippet?: string;
}

export interface SopFormattingRepairPlan {
  hasRepairs: boolean;
  issues: SopFormattingIssue[];
  originalHtml: string;
  repairedHtml: string;
  repairedNodes: SopDocNode[];
  beforeStats: { paragraphs: number; headings: number; lists: number; words: number };
  afterStats: { paragraphs: number; headings: number; lists: number; words: number };
  wordingPreserved: boolean;
  summary: string;
}

export type SopFixAllCategory = "formatting" | "structure" | "writing" | "requirements";
export type SopFixItemStatus = "NEEDS_ATTENTION" | "FIXED" | "IGNORED" | "UNABLE_TO_VERIFY";

export interface SopFixAllItem {
  id: string;
  category: SopFixAllCategory;
  title: string;
  explanation: string;
  affectedSection: string;
  suggestedFix: string;
  status: SopFixItemStatus;
  autoFixable: boolean;
  aiAction?: SopAiActionId;
  aiTargetSection?: string;
  requiresUserInfo?: boolean;
  missingInfoPrompt?: string;
}

export interface SopFixAllPlan {
  generatedAt: string;
  items: SopFixAllItem[];
  formattingRepairPlan: SopFormattingRepairPlan;
  counts: {
    needsAttention: number;
    unableToVerify: number;
    autoFixable: number;
  };
}

function getStats(nodes: SopDocNode[]) {
  return {
    paragraphs: nodes.filter((n) => n.type === "paragraph").length,
    headings: nodes.filter((n) => n.type === "heading" || n.type === "subheading").length,
    lists: nodes.filter((n) => n.type === "bullet_list" || n.type === "numbered_list").length,
    words: countNodeWords(nodes),
  };
}

function splitLongParagraphIntoParagraphs(text: string): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)/g) || [text];
  if (sentences.length <= 2) return [text.trim()];

  const chunks: string[] = [];
  let current = "";
  let currentWords = 0;

  for (const s of sentences) {
    const sWords = s.trim().split(/\s+/).filter(Boolean).length;
    if (current && currentWords + sWords > 125) {
      chunks.push(current.trim());
      current = s;
      currentWords = sWords;
    } else {
      current += (current ? " " : "") + s.trim();
      currentWords += sWords;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text.trim()];
}

export function analyzeAndPlanFormattingRepair(
  inputNodes: SopDocNode[],
  profile: SopFormatRequirementsProfile,
): SopFormattingRepairPlan {
  const beforeStats = getStats(inputNodes);
  const originalHtml = structuredNodesToHtml(inputNodes);
  const issues: SopFormattingIssue[] = [];
  let repaired: SopDocNode[] = [];
  let idCounter = 0;

  const seenHeadingKeys = new Set<string>();
  let seenMainHeading = false;
  let splitCount = 0;
  let inlineListCount = 0;
  let hierarchyFixed = 0;
  let whitespaceFixed = 0;

  for (const node of inputNodes) {
    if (node.type === "heading" || node.type === "subheading") {
      const plain = runsToPlainText(node.runs);
      if (!plain) continue;
      const key = plain.toLowerCase().replace(/\s+/g, " ");
      if (seenHeadingKeys.has(key)) {
        issues.push({
          id: `dup-heading-${idCounter++}`,
          title: `Duplicate heading "${plain}"`,
          explanation: "Repeated section headings break document outline clarity.",
          affectedSection: plain,
          beforeSnippet: plain,
          afterSnippet: "(Removed duplicate heading)",
        });
        continue;
      }
      seenHeadingKeys.add(key);

      if (node.type === "subheading" && !seenMainHeading) {
        hierarchyFixed++;
        seenMainHeading = true;
        repaired.push({
          id: `repair-h-${idCounter++}`,
          type: "heading",
          level: 2,
          runs: node.runs,
        });
        continue;
      }
      if (node.type === "heading") seenMainHeading = true;
      repaired.push({
        ...node,
        runs: node.runs.map((r) => ({ ...r, text: r.text.replace(/[ \t]{2,}/g, " ") })),
      });
      continue;
    }

    if (node.type === "paragraph") {
      const plain = runsToPlainText(node.runs);
      if (!plain) continue;

      // Normalize spacing inside runs without altering words
      const cleanedRuns = node.runs.map((r) => {
        const cleaned = r.text.replace(/[ \t]{2,}/g, " ");
        if (cleaned !== r.text) whitespaceFixed++;
        return { ...r, text: cleaned };
      });

      // Detect inline bullet items merged into a paragraph (e.g. "• item 1 • item 2")
      const bulletSegments = plain.split(/\s*[•▪◦]\s+/).map((s) => s.trim()).filter(Boolean);
      if (bulletSegments.length >= 2 && plain.includes("•")) {
        inlineListCount++;
        const startsWithIntro = !plain.trim().startsWith("•");
        if (startsWithIntro) {
          repaired.push({
            id: `repair-p-${idCounter++}`,
            type: "paragraph",
            runs: parseInlineRuns(bulletSegments[0]),
          });
          repaired.push({
            id: `repair-ul-${idCounter++}`,
            type: "bullet_list",
            items: bulletSegments.slice(1).map((seg) => parseInlineRuns(seg)),
          });
        } else {
          repaired.push({
            id: `repair-ul-${idCounter++}`,
            type: "bullet_list",
            items: bulletSegments.map((seg) => parseInlineRuns(seg)),
          });
        }
        continue;
      }

      // Split merged/overly dense paragraphs (>175 words) cleanly at sentence boundaries
      const words = plain.split(/\s+/).filter(Boolean).length;
      if (words > 175) {
        const parts = splitLongParagraphIntoParagraphs(plain);
        if (parts.length > 1) {
          splitCount++;
          for (const part of parts) {
            repaired.push({
              id: `repair-split-${idCounter++}`,
              type: "paragraph",
              runs: parseInlineRuns(part),
            });
          }
          continue;
        }
      }

      repaired.push({ ...node, runs: cleanedRuns });
      continue;
    }

    repaired.push(node);
  }

  // If document has 3+ paragraphs and zero headings, insert clean structural headings without changing wording
  const hasAnyHeading = repaired.some((n) => n.type === "heading" || n.type === "subheading");
  let addedHeadings = 0;
  if (!hasAnyHeading && repaired.filter((n) => n.type === "paragraph").length >= 3) {
    const paraTotal = repaired.filter((n) => n.type === "paragraph").length;
    const labels =
      profile.requiredSections.length >= 3
        ? profile.requiredSections
        : ["Introduction", "Background & Experience", "Program Alignment & Goals", "Conclusion"];
    const withHeadings: SopDocNode[] = [];
    let pSeen = 0;

    for (const n of repaired) {
      if (n.type === "paragraph") {
        if (pSeen === 0) {
          withHeadings.push({
            id: `repair-auto-h-${idCounter++}`,
            type: "heading",
            level: 2,
            runs: [{ text: labels[0] || "Introduction" }],
          });
          addedHeadings++;
        } else if (pSeen === 1) {
          withHeadings.push({
            id: `repair-auto-h-${idCounter++}`,
            type: "heading",
            level: 2,
            runs: [{ text: labels[1] || "Academic & Relevant Background" }],
          });
          addedHeadings++;
        } else if (pSeen === paraTotal - 1) {
          withHeadings.push({
            id: `repair-auto-h-${idCounter++}`,
            type: "heading",
            level: 2,
            runs: [{ text: labels[labels.length - 1] || "Conclusion" }],
          });
          addedHeadings++;
        } else if (pSeen === Math.floor(paraTotal / 2) && labels.length >= 3) {
          withHeadings.push({
            id: `repair-auto-h-${idCounter++}`,
            type: "heading",
            level: 2,
            runs: [{ text: labels[2] || "Motivation & Program Fit" }],
          });
          addedHeadings++;
        }
        pSeen++;
      }
      withHeadings.push(n);
    }
    repaired = withHeadings;
  }

  // Ensure Conclusion section is always the final section if it appears earlier
  let movedConclusion = false;
  const headingIndices = repaired
    .map((n, idx) => ({ n, idx }))
    .filter(({ n }) => n.type === "heading");
  const conclHeadingPos = headingIndices.findIndex(({ n }) =>
    /^(conclusion|closing|summary)$/i.test(runsToPlainText((n as Extract<SopDocNode, { type: "heading" }>).runs).trim()),
  );
  if (conclHeadingPos !== -1 && conclHeadingPos < headingIndices.length - 1) {
    const startIdx = headingIndices[conclHeadingPos].idx;
    const endIdx = headingIndices[conclHeadingPos + 1].idx;
    const conclSlice = repaired.slice(startIdx, endIdx);
    repaired = [...repaired.slice(0, startIdx), ...repaired.slice(endIdx), ...conclSlice];
    movedConclusion = true;
  }

  if (splitCount > 0) {
    issues.push({
      id: "split-merged-paragraphs",
      title: `Split ${splitCount} merged paragraph(s)`,
      explanation: "Long unbroken blocks (>175 words) were separated at sentence boundaries for readability without changing wording.",
      affectedSection: "Body Paragraphs",
    });
  }
  if (inlineListCount > 0) {
    issues.push({
      id: "convert-inline-lists",
      title: `Converted ${inlineListCount} inline bullet block(s) into proper lists`,
      explanation: "Inline bullet markers (•) inside paragraphs were converted into structured bullet lists.",
      affectedSection: "Lists",
    });
  }
  if (hierarchyFixed > 0) {
    issues.push({
      id: "fix-heading-hierarchy",
      title: "Normalized heading hierarchy",
      explanation: "Promoted an orphaned subheading (H3) to H2 so the document outline starts cleanly.",
      affectedSection: "Headings",
    });
  }
  if (addedHeadings > 0) {
    issues.push({
      id: "add-structural-headings",
      title: `Added ${addedHeadings} section heading(s)`,
      explanation: "Inserted clear SOP section headings while keeping every sentence of your original text intact.",
      affectedSection: "Document Outline",
    });
  }
  if (whitespaceFixed > 0) {
    issues.push({
      id: "normalize-whitespace",
      title: "Normalized extra spaces",
      explanation: "Removed redundant spaces inside paragraphs.",
      affectedSection: "Spacing",
    });
  }
  if (movedConclusion) {
    issues.push({
      id: "move-conclusion-last",
      title: "Moved Conclusion to the end",
      explanation: "Reordered the Conclusion section so it appears at the end of the SOP.",
      affectedSection: "Conclusion",
    });
  }

  const afterStats = getStats(repaired);
  const repairedHtml = structuredNodesToHtml(repaired);
  const hasRepairs = issues.length > 0 && repairedHtml !== originalHtml;

  return {
    hasRepairs,
    issues,
    originalHtml,
    repairedHtml,
    repairedNodes: repaired,
    beforeStats,
    afterStats,
    wordingPreserved: true,
    summary: hasRepairs
      ? `Found ${issues.length} formatting improvement(s) preserving your original wording.`
      : "Document formatting and paragraph structure already look clean.",
  };
}

export function buildFixAllPlan(
  nodes: SopDocNode[],
  rawHtml: string,
  profile: SopFormatRequirementsProfile,
): SopFixAllPlan {
  const formattingRepairPlan = analyzeAndPlanFormattingRepair(nodes, profile);
  const validation = validateSopDocument(nodes, rawHtml, profile);
  const items: SopFixAllItem[] = [];

  for (const fmtIssue of formattingRepairPlan.issues) {
    items.push({
      id: `fixfmt:${fmtIssue.id}`,
      category: "formatting",
      title: fmtIssue.title,
      explanation: fmtIssue.explanation,
      affectedSection: fmtIssue.affectedSection,
      suggestedFix: "Apply deterministic formatting repair (preserves original wording).",
      status: "NEEDS_ATTENTION",
      autoFixable: true,
    });
  }

  for (const group of validation.groups) {
    for (const chk of group.checks) {
      if (chk.status === "NOT_VERIFIED") {
        items.push({
          id: `unverified:${chk.id}`,
          category: group.key === "word_count" ? "requirements" : group.key === "writing_quality" ? "writing" : group.key,
          title: chk.label,
          explanation: chk.detail,
          affectedSection: "Format Profile",
          suggestedFix: "Configure institution-specific rules in Format Rules if available.",
          status: "UNABLE_TO_VERIFY",
          autoFixable: false,
        });
      }
    }

    for (const iss of group.issues) {
      // Avoid duplicating issues already covered by formattingRepairPlan
      if (iss.id === "wall-of-text" && formattingRepairPlan.issues.some((i) => i.id === "split-merged-paragraphs")) {
        continue;
      }
      if (iss.id === "heading-hierarchy" && formattingRepairPlan.issues.some((i) => i.id === "fix-heading-hierarchy")) {
        continue;
      }
      if (iss.id === "no-headings" && formattingRepairPlan.issues.some((i) => i.id === "add-structural-headings")) {
        continue;
      }

      const mappedCategory: SopFixAllCategory =
        iss.category === "word_count" || iss.id === "unresolved-placeholders" || iss.id === "missing-university-mention"
          ? "requirements"
          : iss.category === "writing_quality"
          ? "writing"
          : iss.category;

      items.push({
        id: `val:${iss.id}`,
        category: mappedCategory,
        title: iss.title,
        explanation: `${iss.whatIsWrong} ${iss.whyItMatters}`,
        affectedSection: iss.affectedSection || "Document",
        suggestedFix: iss.suggestedFix,
        status: "NEEDS_ATTENTION",
        autoFixable: iss.id === "awkward-grammar" || iss.id === "extra-blank-lines",
        aiAction: iss.aiAction,
        aiTargetSection: iss.aiTargetSection,
        requiresUserInfo: iss.requiresUserInfo,
        missingInfoPrompt: iss.missingInfoPrompt,
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    items,
    formattingRepairPlan,
    counts: {
      needsAttention: items.filter((i) => i.status === "NEEDS_ATTENTION").length,
      unableToVerify: items.filter((i) => i.status === "UNABLE_TO_VERIFY").length,
      autoFixable: items.filter((i) => i.autoFixable).length,
    },
  };
}

export function applyFixAllSelection(
  nodes: SopDocNode[],
  profile: SopFormatRequirementsProfile,
  selectedIds: string[],
): {
  updatedNodes: SopDocNode[];
  updatedHtml: string;
  appliedIds: string[];
  aiActionIds: string[];
} {
  const selected = new Set(selectedIds);
  let workingNodes = [...nodes];
  const appliedIds: string[] = [];
  const aiActionIds: string[] = [];

  // 1. Apply formatting repair if any fixfmt:* id is selected
  const hasFmtSelected = selectedIds.some((id) => id.startsWith("fixfmt:"));
  if (hasFmtSelected) {
    const plan = analyzeAndPlanFormattingRepair(workingNodes, profile);
    if (plan.hasRepairs) {
      workingNodes = plan.repairedNodes;
      for (const id of selectedIds) {
        if (id.startsWith("fixfmt:")) appliedIds.push(id);
      }
    }
  }

  // 2. Apply deterministic grammar cleanup if val:awkward-grammar is selected
  if (selected.has("val:awkward-grammar")) {
    workingNodes = workingNodes.map((n) => {
      if (n.type === "paragraph") {
        return {
          ...n,
          runs: n.runs.map((r) => ({
            ...r,
            text: r.text
              .replace(/\bthe\s+this\b/gi, "this")
              .replace(/\b(the|this|to|in|at|of|for|and|is|are)\s+\1\b/gi, "$1"),
          })),
        };
      }
      return n;
    });
    appliedIds.push("val:awkward-grammar");
  }

  // 3. Collect remaining selected val:* items that require AI or user confirmation
  for (const id of selectedIds) {
    if (id.startsWith("val:") && !appliedIds.includes(id)) {
      aiActionIds.push(id);
    }
  }

  const normalizedNodes = markdownOrHtmlToNodes(structuredNodesToHtml(workingNodes));
  return {
    updatedNodes: normalizedNodes,
    updatedHtml: structuredNodesToHtml(normalizedNodes),
    appliedIds,
    aiActionIds,
  };
}
