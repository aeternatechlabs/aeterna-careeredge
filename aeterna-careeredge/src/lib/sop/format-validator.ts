import {
  countNodeWords,
  extractSectionsFromNodes,
  runsToPlainText,
  structuredNodesToPlainText,
} from "./structured-doc";
import type {
  SopDocNode,
  SopFormatRequirementsProfile,
  SopFormatValidationReport,
  SopValidationCheckItem,
  SopValidationGroup,
  SopValidationIssue,
  SopValidationStatus,
} from "./types";

function normalizeHeadingKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SECTION_SYNONYMS: Array<{ canonical: string; patterns: string[] }> = [
  { canonical: "introduction", patterns: ["introduction", "opening", "hook", "overview", "background & hook"] },
  { canonical: "academic", patterns: ["academic", "education", "foundation", "coursework", "scholastic"] },
  { canonical: "experience", patterns: ["experience", "projects", "research", "internship", "career progression", "leadership", "applied"] },
  { canonical: "motivation", patterns: ["motivation", "why", "program fit", "university", "school", "alignment", "proposal"] },
  { canonical: "goals", patterns: ["goal", "future", "vision", "aspiration", "contribution", "post-mba", "long-term"] },
  { canonical: "conclusion", patterns: ["conclusion", "closing", "summary", "final"] },
];

function matchesSectionRequirement(heading: string, requiredSection: string): boolean {
  const hNorm = normalizeHeadingKey(heading);
  const rNorm = normalizeHeadingKey(requiredSection);
  if (!hNorm || !rNorm) return false;
  if (hNorm.includes(rNorm) || rNorm.includes(hNorm)) return true;

  for (const group of SECTION_SYNONYMS) {
    const reqMatchesGroup = group.patterns.some((p) => rNorm.includes(p));
    const headMatchesGroup = group.patterns.some((p) => hNorm.includes(p));
    if (reqMatchesGroup && headMatchesGroup) return true;
  }
  return false;
}

function worstStatus(statuses: SopValidationStatus[]): SopValidationStatus {
  if (statuses.includes("NEEDS_ATTENTION")) return "NEEDS_ATTENTION";
  if (statuses.includes("NOT_VERIFIED")) return "NOT_VERIFIED";
  return "PASS";
}

export function validateSopDocument(
  nodes: SopDocNode[],
  rawHtml: string,
  profile: SopFormatRequirementsProfile,
): SopFormatValidationReport {
  const plainText = structuredNodesToPlainText(nodes);
  const wordCount = countNodeWords(nodes);
  const wordsPerPage = profile.lineSpacing && profile.lineSpacing >= 1.8 ? 260 : 350;
  const estimatedPages = wordCount === 0 ? 0 : Math.max(1, Number((wordCount / wordsPerPage).toFixed(1)));

  const sections = extractSectionsFromNodes(nodes);
  const headingNodes = nodes.filter(
    (n): n is Extract<SopDocNode, { type: "heading" | "subheading" }> =>
      n.type === "heading" || n.type === "subheading",
  );
  const paragraphNodes = nodes.filter(
    (n): n is Extract<SopDocNode, { type: "paragraph" }> => n.type === "paragraph",
  );

  // =========================================================================
  // 1. DOCUMENT STRUCTURE
  // =========================================================================
  const structureChecks: SopValidationCheckItem[] = [];
  const structureIssues: SopValidationIssue[] = [];

  const sectionHeadings = sections
    .filter((s) => s.headingNode)
    .map((s) => s.title);

  // 1a. Required sections check
  const missingSections: string[] = [];
  if (profile.requiredSections.length > 0) {
    for (const req of profile.requiredSections) {
      const found = sectionHeadings.some((h) => matchesSectionRequirement(h, req));
      if (!found) missingSections.push(req);
    }

    if (missingSections.length === 0) {
      structureChecks.push({
        id: "required_sections",
        label: "Required SOP Sections",
        status: "PASS",
        detail: `All ${profile.requiredSections.length} expected sections are present.`,
      });
    } else {
      structureChecks.push({
        id: "required_sections",
        label: "Required SOP Sections",
        status: "NEEDS_ATTENTION",
        detail: `Missing: ${missingSections.join(", ")}.`,
      });
      for (const missing of missingSections) {
        structureIssues.push({
          id: `missing-section-${normalizeHeadingKey(missing)}`,
          category: "structure",
          severity: "warning",
          title: `Missing "${missing}" section`,
          whatIsWrong: `Your SOP does not include a clear heading for "${missing}", which is expected for ${profile.sopType} statements.`,
          whyItMatters: "Admissions committees scan for clear narrative milestones; missing core sections can leave key questions unanswered.",
          affectedSection: missing,
          suggestedFix: `Add a "${missing}" section with grounded details from your background.`,
          aiAction: "add_missing_section",
          aiTargetSection: missing,
          requiresUserInfo: wordCount < 60,
          missingInfoPrompt: `Before drafting "${missing}", share any specific facts, courses, or experiences you want included so nothing is fabricated.`,
        });
      }
    }
  } else {
    structureChecks.push({
      id: "required_sections",
      label: "Required SOP Sections",
      status: "NOT_VERIFIED",
      detail: "Unable to verify — no required sections specified in Format Requirements.",
    });
  }

  // 1b. Empty or incomplete sections
  const emptySections = sections.filter(
    (s) => s.headingNode && (s.wordCount < 15 || /\[.*?(insert|add|todo|tbd).*?\]/i.test(s.plainText)),
  );
  if (emptySections.length === 0 && sections.length > 0) {
    structureChecks.push({
      id: "section_completeness",
      label: "Section Completeness",
      status: "PASS",
      detail: "Every section contains developed content with no placeholder text.",
    });
  } else if (emptySections.length > 0) {
    structureChecks.push({
      id: "section_completeness",
      label: "Section Completeness",
      status: "NEEDS_ATTENTION",
      detail: `${emptySections.length} section(s) appear empty or incomplete: ${emptySections.map((s) => s.title).join(", ")}.`,
    });
    for (const sec of emptySections) {
      const isConclusion = /^(conclusion|closing|summary)$/i.test(sec.title.trim());
      structureIssues.push({
        id: `empty-section-${normalizeHeadingKey(sec.title)}`,
        category: "structure",
        severity: "warning",
        title: `Incomplete section: "${sec.title}"`,
        whatIsWrong: `The "${sec.title}" section only has ${sec.wordCount} word(s) or contains placeholder markers.`,
        whyItMatters: "Thin or unfinished sections signal an incomplete draft to reviewers.",
        affectedSection: sec.title,
        suggestedFix: `Expand "${sec.title}" with concrete evidence or remove the unused heading.`,
        aiAction: "expand_section",
        aiTargetSection: sec.title,
        requiresUserInfo: !isConclusion && wordCount < 60,
        missingInfoPrompt: !isConclusion && wordCount < 60
          ? `Share your real experiences, motivations, or goals for "${sec.title}" so we replace the placeholder without fabricating facts.`
          : undefined,
      });
    }
  }

  // 1c. Duplicate headings
  const seenHeadings = new Map<string, string>();
  const duplicateHeadings: string[] = [];
  for (const h of sectionHeadings) {
    const key = normalizeHeadingKey(h);
    if (seenHeadings.has(key)) {
      duplicateHeadings.push(h);
    } else {
      seenHeadings.set(key, h);
    }
  }
  if (duplicateHeadings.length > 0) {
    structureChecks.push({
      id: "duplicate_headings",
      label: "Unique Section Headings",
      status: "NEEDS_ATTENTION",
      detail: `Duplicate heading(s) found: ${duplicateHeadings.join(", ")}.`,
    });
    structureIssues.push({
      id: "duplicate-headings",
      category: "structure",
      severity: "warning",
      title: "Duplicate section headings",
      whatIsWrong: `Repeated heading(s): ${duplicateHeadings.join(", ")}.`,
      whyItMatters: "Duplicate headings confuse document structure and make the narrative feel repetitive.",
      suggestedFix: "Merge the repeated sections or rename one heading to reflect its distinct focus.",
      aiAction: "fix_structure",
    });
  } else {
    structureChecks.push({
      id: "duplicate_headings",
      label: "Unique Section Headings",
      status: "PASS",
      detail: "No duplicate section headings detected.",
    });
  }

  // 1d. Logical order check (Introduction first, Conclusion last)
  let orderStatus: SopValidationStatus = "PASS";
  let orderDetail = "Section flow follows a logical narrative order.";
  if (sectionHeadings.length >= 2) {
    const introIdx = sectionHeadings.findIndex((h) => matchesSectionRequirement(h, "Introduction"));
    const conclIdx = sectionHeadings.findIndex((h) => matchesSectionRequirement(h, "Conclusion"));
    if (introIdx > 0) {
      orderStatus = "NEEDS_ATTENTION";
      orderDetail = `"${sectionHeadings[introIdx]}" appears after "${sectionHeadings[0]}".`;
      structureIssues.push({
        id: "intro-order",
        category: "structure",
        severity: "warning",
        title: "Introduction is not the opening section",
        whatIsWrong: `Your "${sectionHeadings[introIdx]}" heading appears at position ${introIdx + 1} instead of the start.`,
        whyItMatters: "Opening with your hook and thesis immediately establishes direction for admissions readers.",
        affectedSection: sectionHeadings[introIdx],
        suggestedFix: "Move the Introduction section to the beginning of the SOP.",
        aiAction: "fix_structure",
      });
    }
    if (conclIdx !== -1 && conclIdx < sectionHeadings.length - 1) {
      orderStatus = "NEEDS_ATTENTION";
      orderDetail = `"${sectionHeadings[conclIdx]}" appears before the final section.`;
      structureIssues.push({
        id: "conclusion-order",
        category: "structure",
        severity: "warning",
        title: "Conclusion is not the final section",
        whatIsWrong: `"${sectionHeadings[conclIdx]}" appears before "${sectionHeadings[sectionHeadings.length - 1]}".`,
        whyItMatters: "A conclusion should synthesize your narrative at the end of the document.",
        affectedSection: sectionHeadings[conclIdx],
        suggestedFix: "Move the Conclusion to the end of the SOP.",
        aiAction: "fix_structure",
      });
    }
  } else if (sectionHeadings.length === 0 && wordCount > 80) {
    orderStatus = "NEEDS_ATTENTION";
    orderDetail = "No section headings detected — document is unstructured prose.";
    structureIssues.push({
      id: "no-headings",
      category: "structure",
      severity: "warning",
      title: "Document lacks clear section headings",
      whatIsWrong: "Your SOP has no section headings to separate Introduction, Background, Motivation, and Conclusion.",
      whyItMatters: "Structured headings improve scannability and help verify all required topics are covered.",
      suggestedFix: "Organize the draft into clear H2 section headings without altering your facts.",
      aiAction: "fix_structure",
    });
  }
  structureChecks.push({
    id: "section_order",
    label: "Logical Section Order",
    status: orderStatus,
    detail: orderDetail,
  });

  // 1e. Repeated paragraphs across sections
  const seenParas = new Set<string>();
  let repeatedParaCount = 0;
  for (const p of paragraphNodes) {
    const norm = runsToPlainText(p.runs).toLowerCase().replace(/\s+/g, " ");
    if (norm.length > 60) {
      if (seenParas.has(norm)) repeatedParaCount++;
      else seenParas.add(norm);
    }
  }
  if (repeatedParaCount > 0) {
    structureChecks.push({
      id: "repeated_content",
      label: "No Repeated Content",
      status: "NEEDS_ATTENTION",
      detail: `${repeatedParaCount} duplicate paragraph(s) found.`,
    });
    structureIssues.push({
      id: "repeated-paragraphs",
      category: "structure",
      severity: "warning",
      title: "Repeated paragraph detected",
      whatIsWrong: `Found ${repeatedParaCount} paragraph(s) duplicated verbatim in the document.`,
      whyItMatters: "Duplicate paragraphs waste word count and suggest an editing oversight.",
      suggestedFix: "Remove or consolidate the duplicated paragraph.",
      aiAction: "check_repetition",
    });
  }

  // =========================================================================
  // 2. FORMATTING
  // =========================================================================
  const formattingChecks: SopValidationCheckItem[] = [];
  const formattingIssues: SopValidationIssue[] = [];

  // 2a. Paragraph separation (no wall-of-text)
  const giantParagraphs = paragraphNodes.filter((p) => {
    const words = runsToPlainText(p.runs).split(/\s+/).filter(Boolean).length;
    return words > 210;
  });
  if (paragraphNodes.length === 0 && wordCount > 0) {
    formattingChecks.push({
      id: "paragraph_separation",
      label: "Paragraph Separation",
      status: "NEEDS_ATTENTION",
      detail: "No standard paragraphs detected.",
    });
  } else if (giantParagraphs.length > 0) {
    formattingChecks.push({
      id: "paragraph_separation",
      label: "Paragraph Separation",
      status: "NEEDS_ATTENTION",
      detail: `${giantParagraphs.length} paragraph(s) exceed 210 words and look like a dense wall of text.`,
    });
    formattingIssues.push({
      id: "wall-of-text",
      category: "formatting",
      severity: "warning",
      title: "Overly dense paragraph(s) detected",
      whatIsWrong: `${giantParagraphs.length} paragraph(s) exceed 210 words without a break.`,
      whyItMatters: "Long unbroken blocks reduce readability for admissions reviewers.",
      suggestedFix: "Split long paragraphs into focused 80–140 word paragraphs.",
      aiAction: "improve_clarity",
    });
  } else {
    formattingChecks.push({
      id: "paragraph_separation",
      label: "Paragraph Separation",
      status: "PASS",
      detail: `${paragraphNodes.length} well-separated paragraph(s).`,
    });
  }

  // 2b. Heading hierarchy consistency
  const hasH3BeforeH1OrH2 = (() => {
    let seenMainHeading = false;
    for (const h of headingNodes) {
      if (h.type === "heading") seenMainHeading = true;
      if (h.type === "subheading" && !seenMainHeading) return true;
    }
    return false;
  })();

  if (hasH3BeforeH1OrH2) {
    formattingChecks.push({
      id: "heading_hierarchy",
      label: "Heading Hierarchy",
      status: "NEEDS_ATTENTION",
      detail: "A subheading (H3) appears before any main section heading (H1/H2).",
    });
    formattingIssues.push({
      id: "heading-hierarchy",
      category: "formatting",
      severity: "info",
      title: "Inconsistent heading hierarchy",
      whatIsWrong: "A subheading (H3) appears before a main heading (H1/H2).",
      whyItMatters: "Consistent heading levels preserve clean outlines in PDF/DOCX exports.",
      suggestedFix: "Promote the top-level subheading to H2 or add a parent H2 heading.",
      aiAction: "fix_structure",
    });
  } else {
    formattingChecks.push({
      id: "heading_hierarchy",
      label: "Heading Hierarchy",
      status: "PASS",
      detail: headingNodes.length > 0
        ? `${headingNodes.length} heading(s) follow a valid hierarchy.`
        : "No hierarchy violations.",
    });
  }

  // 2c. Blank lines / HTML artifacts / unclosed formatting
  const hasDoubleBreaks = /(<p>\s*(<br\s*\/?>)?\s*<\/p>\s*){3,}/i.test(rawHtml);
  if (hasDoubleBreaks) {
    formattingChecks.push({
      id: "whitespace_spacing",
      label: "Paragraph Spacing",
      status: "NEEDS_ATTENTION",
      detail: "Multiple consecutive blank lines detected.",
    });
    formattingIssues.push({
      id: "extra-blank-lines",
      category: "formatting",
      severity: "info",
      title: "Excessive blank lines",
      whatIsWrong: "The document contains 3 or more consecutive empty paragraph breaks.",
      whyItMatters: "Extra blank lines can create awkward gaps or unintended page breaks on export.",
      suggestedFix: "Remove extra empty lines between paragraphs.",
    });
  } else {
    formattingChecks.push({
      id: "whitespace_spacing",
      label: "Paragraph Spacing",
      status: "PASS",
      detail: "Consistent paragraph spacing with no excessive blank gaps.",
    });
  }

  // 2d. Font, Size, Line Spacing, Margins (honest verification!)
  const hasTypographyRules =
    Boolean(profile.fontFamily) ||
    Boolean(profile.fontSizePt) ||
    Boolean(profile.lineSpacing) ||
    Boolean(profile.marginInches);

  if (!hasTypographyRules) {
    formattingChecks.push({
      id: "typography_layout",
      label: "Font, Size, Line Spacing & Margins",
      status: "NOT_VERIFIED",
      detail:
        "Unable to verify — university-specific typography/margin rules were not specified in your Format Requirements Profile. Standard clean export defaults (11pt, 1.15 spacing, 1\" margins) will be used.",
    });
  } else {
    const specs: string[] = [];
    if (profile.fontFamily) specs.push(`Font: ${profile.fontFamily}`);
    if (profile.fontSizePt) specs.push(`Size: ${profile.fontSizePt}pt`);
    if (profile.lineSpacing) specs.push(`Line spacing: ${profile.lineSpacing}`);
    if (profile.marginInches) specs.push(`Margins: ${profile.marginInches}"`);
    formattingChecks.push({
      id: "typography_layout",
      label: "Font, Size, Line Spacing & Margins",
      status: "PASS",
      detail: `Configured for export (${specs.join(" · ")}).`,
    });
  }

  // =========================================================================
  // 3. WORD & PAGE LIMITS
  // =========================================================================
  const wordChecks: SopValidationCheckItem[] = [];
  const wordIssues: SopValidationIssue[] = [];
  let wordCountStatus: SopFormatValidationReport["wordCountStatus"] = "NO_LIMIT_SET";

  if (profile.maxWordCount && wordCount > profile.maxWordCount) {
    wordCountStatus = "OVER_MAX";
    const overBy = wordCount - profile.maxWordCount;
    wordChecks.push({
      id: "word_limit",
      label: "Word Count Limit",
      status: "NEEDS_ATTENTION",
      detail: `${wordCount} words (${overBy} words over the ${profile.maxWordCount}-word maximum).`,
    });
    wordIssues.push({
      id: "over-word-limit",
      category: "word_count",
      severity: "error",
      title: `Exceeds maximum word limit by ${overBy} words`,
      whatIsWrong: `Current length is ${wordCount} words, which exceeds the ${profile.maxWordCount}-word limit.`,
      whyItMatters: "Many admissions portals truncate or penalize statements that exceed strict word limits.",
      suggestedFix: "Use \"Reduce to Required Word Limit\" to tighten phrasing while preserving headings, lists, and personal facts.",
      aiAction: "reduce_to_word_limit",
    });
  } else if (profile.minWordCount && wordCount < profile.minWordCount) {
    wordCountStatus = "UNDER_MIN";
    const underBy = profile.minWordCount - wordCount;
    wordChecks.push({
      id: "word_limit",
      label: "Word Count Minimum",
      status: "NEEDS_ATTENTION",
      detail: `${wordCount} words (${underBy} words below the recommended ${profile.minWordCount}-word minimum).`,
    });
    wordIssues.push({
      id: "under-word-limit",
      category: "word_count",
      severity: "warning",
      title: `Below recommended length by ${underBy} words`,
      whatIsWrong: `Current length is ${wordCount} words (recommended minimum: ${profile.minWordCount} words).`,
      whyItMatters: "An overly brief SOP may leave your academic motivation, fit, or goals underdeveloped.",
      suggestedFix: "Add concrete details to your Background or Program Fit sections using your own experiences.",
      aiAction: "expand_section",
      requiresUserInfo: true,
      missingInfoPrompt: "Share specific courses, projects, or faculty/program details you want expanded.",
    });
  } else if (profile.maxWordCount || profile.minWordCount) {
    wordCountStatus = "WITHIN_LIMIT";
    wordChecks.push({
      id: "word_limit",
      label: "Word Count Range",
      status: "PASS",
      detail: `${wordCount} words (within ${profile.minWordCount ?? 0}–${profile.maxWordCount ?? "∞"} word range).`,
    });
  } else {
    wordChecks.push({
      id: "word_limit",
      label: "Word Count Range",
      status: "NOT_VERIFIED",
      detail: `${wordCount} words (no target word limit configured).`,
    });
  }

  if (profile.pageLimit) {
    if (estimatedPages > profile.pageLimit) {
      wordChecks.push({
        id: "page_limit",
        label: "Estimated Page Limit",
        status: "NEEDS_ATTENTION",
        detail: `~${estimatedPages} pages estimated, exceeding the ${profile.pageLimit}-page limit.`,
      });
      wordIssues.push({
        id: "over-page-limit",
        category: "word_count",
        severity: "warning",
        title: `Estimated length (~${estimatedPages} pages) exceeds ${profile.pageLimit}-page limit`,
        whatIsWrong: `At ~${wordsPerPage} words per page, your ${wordCount}-word draft will likely span ${estimatedPages} pages.`,
        whyItMatters: "Strict page limits are enforced by many graduate admissions committees.",
        suggestedFix: "Condense verbose sections so the exported PDF/DOCX fits within the page limit.",
        aiAction: "reduce_to_word_limit",
      });
    } else {
      wordChecks.push({
        id: "page_limit",
        label: "Estimated Page Limit",
        status: "PASS",
        detail: `~${estimatedPages} page(s) estimated (within ${profile.pageLimit}-page limit).`,
      });
    }
  } else {
    wordChecks.push({
      id: "page_limit",
      label: "Page Limit",
      status: "NOT_VERIFIED",
      detail: `~${estimatedPages} page(s) estimated (no explicit page limit specified).`,
    });
  }

  // =========================================================================
  // 4. WRITING QUALITY
  // =========================================================================
  const qualityChecks: SopValidationCheckItem[] = [];
  const qualityIssues: SopValidationIssue[] = [];

  const clichePatterns = [
    /since (my )?childhood/i,
    /ever since i was (a )?(kid|child|young)/i,
    /passionate since/i,
    /dream university/i,
    /prestigious institution/i,
    /needless to say/i,
    /in today'?s fast-paced world/i,
  ];
  const matchedCliches = clichePatterns
    .map((re) => plainText.match(re)?.[0])
    .filter((m): m is string => Boolean(m));

  if (matchedCliches.length > 0) {
    qualityChecks.push({
      id: "cliche_check",
      label: "Originality & Tone",
      status: "NEEDS_ATTENTION",
      detail: `Found generic phrase(s): "${matchedCliches.join('", "')}".`,
    });
    qualityIssues.push({
      id: "cliches-detected",
      category: "writing_quality",
      severity: "warning",
      title: "Generic admissions clichés detected",
      whatIsWrong: `Phrases like "${matchedCliches[0]}" sound formulaic to admissions readers.`,
      whyItMatters: "Replacing generic openings/praise with specific turning points and evidence makes your SOP memorable.",
      suggestedFix: "Replace cliché phrasing with concrete academic or professional evidence.",
      aiAction: "make_professional",
    });
  } else {
    qualityChecks.push({
      id: "cliche_check",
      label: "Originality & Tone",
      status: "PASS",
      detail: "No common admissions clichés detected.",
    });
  }

  // Long sentences check
  const sentences = plainText.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const longSentences = sentences.filter((s) => s.split(/\s+/).length > 45);
  if (longSentences.length >= 2) {
    qualityChecks.push({
      id: "sentence_clarity",
      label: "Sentence Clarity",
      status: "NEEDS_ATTENTION",
      detail: `${longSentences.length} sentences exceed 45 words.`,
    });
    qualityIssues.push({
      id: "long-sentences",
      category: "writing_quality",
      severity: "info",
      title: "Overly long sentences reduce clarity",
      whatIsWrong: `${longSentences.length} sentences exceed 45 words.`,
      whyItMatters: "Crisp, varied sentence lengths keep complex technical or career narratives easy to follow.",
      suggestedFix: "Run \"Improve Clarity\" on dense paragraphs to split complex sentences.",
      aiAction: "improve_clarity",
    });
  } else {
    qualityChecks.push({
      id: "sentence_clarity",
      label: "Sentence Clarity",
      status: "PASS",
      detail: "Sentence lengths are balanced and readable.",
    });
  }

  // Target university/program mention check
  if (profile.targetUniversity.trim()) {
    const mentionsUni = plainText.toLowerCase().includes(profile.targetUniversity.trim().toLowerCase());
    if (!mentionsUni && wordCount > 100) {
      qualityChecks.push({
        id: "program_specificity",
        label: "University & Program Specificity",
        status: "NEEDS_ATTENTION",
        detail: `Target university "${profile.targetUniversity}" is not explicitly mentioned in the draft.`,
      });
      qualityIssues.push({
        id: "missing-university-mention",
        category: "writing_quality",
        severity: "warning",
        title: `Target university "${profile.targetUniversity}" not mentioned`,
        whatIsWrong: "Your draft does not explicitly reference your target university by name.",
        whyItMatters: "Committees look for tailored alignment rather than a generic, reusable statement.",
        suggestedFix: `Tailor your Motivation / Program Fit section specifically to ${profile.targetUniversity}${profile.targetProgram ? ` (${profile.targetProgram})` : ""}.`,
        aiAction: "strengthen_alignment",
      });
    } else {
      qualityChecks.push({
        id: "program_specificity",
        label: "University & Program Specificity",
        status: "PASS",
        detail: `Draft explicitly references ${profile.targetUniversity}.`,
      });
    }
  } else {
    qualityChecks.push({
      id: "program_specificity",
      label: "University & Program Specificity",
      status: "NOT_VERIFIED",
      detail: "Unable to verify — no target university set in Format Requirements Profile.",
    });
  }

  // Placeholder detection (BLOCKING ERROR before final export)
  const placeholderPatterns: Array<{ label: string; re: RegExp }> = [
    { label: "your target institution", re: /\byour target institution\b/i },
    { label: "the this program", re: /\bthe this program\b/i },
    {
      label: "unresolved program placeholder (this program)",
      re: /\bapplying to (?:the )?this program\b|\bmake the most of (?:the )?this program\b/i,
    },
    { label: "bracketed placeholder ([...])", re: /\[(insert|add|your|todo|tbd)[^\]]*\]/i },
    { label: "TBD / TODO marker", re: /\b(TBD|TODO)\b/ },
    { label: "lorem ipsum", re: /\blorem ipsum\b/i },
  ];
  const detectedPlaceholders = placeholderPatterns
    .filter((p) => p.re.test(plainText))
    .map((p) => p.label);

  if (detectedPlaceholders.length > 0) {
    qualityChecks.push({
      id: "placeholder_detection",
      label: "No Unresolved Placeholders",
      status: "NEEDS_ATTENTION",
      detail: `Blocked: unresolved placeholder text found (${detectedPlaceholders.join(", ")}).`,
    });
    qualityIssues.push({
      id: "unresolved-placeholders",
      category: "writing_quality",
      severity: "error",
      title: "Unresolved placeholder text detected",
      whatIsWrong: `Found generic placeholder phrase(s): ${detectedPlaceholders.join(", ")}.`,
      whyItMatters: "Submitting an SOP with unresolved placeholders signals an incomplete draft and will hurt your application.",
      suggestedFix: "Replace all placeholder phrases with your actual target university, program, field, and personal details before exporting.",
      requiresUserInfo: true,
      missingInfoPrompt: "Provide your real target university, program, or missing details to replace placeholders.",
      aiAction: "strengthen_alignment",
    });
  } else {
    qualityChecks.push({
      id: "placeholder_detection",
      label: "No Unresolved Placeholders",
      status: "PASS",
      detail: "No unresolved placeholder text detected.",
    });
  }

  // Grammar & awkward construction detection
  const grammarMatches: string[] = [];
  if (/\bthe\s+this\b/i.test(plainText)) grammarMatches.push('"the this"');
  if (/\b(a\s+an|an\s+a)\b/i.test(plainText)) grammarMatches.push("mismatched article (a/an)");
  const dupWordMatch = plainText.match(/\b(the|this|to|in|at|of|for|and|is|are)\s+\1\b/i);
  if (dupWordMatch) grammarMatches.push(`duplicated word ("${dupWordMatch[0]}")`);

  if (grammarMatches.length > 0) {
    qualityChecks.push({
      id: "grammar_construction",
      label: "Grammar & Sentence Construction",
      status: "NEEDS_ATTENTION",
      detail: `Detected awkward construction(s): ${grammarMatches.join(", ")}.`,
    });
    qualityIssues.push({
      id: "awkward-grammar",
      category: "writing_quality",
      severity: "error",
      title: "Awkward grammar or duplicated words detected",
      whatIsWrong: `Found ${grammarMatches.join(", ")} in the document.`,
      whyItMatters: "Grammatical errors and duplicated words distract admissions committees.",
      suggestedFix: "Run Fix Grammar to clean up article usage and duplicated words.",
      aiAction: "fix_grammar",
    });
  } else {
    qualityChecks.push({
      id: "grammar_construction",
      label: "Grammar & Sentence Construction",
      status: "PASS",
      detail: "No duplicated words or broken article constructions detected.",
    });
  }

  // =========================================================================
  // ASSEMBLE GROUPS & SUMMARY
  // =========================================================================
  const groups: SopValidationGroup[] = [
    {
      key: "structure",
      label: "Document Structure",
      status: worstStatus(structureChecks.map((c) => c.status)),
      summary:
        structureIssues.length === 0
          ? "Required sections and logical order look solid."
          : `${structureIssues.length} structure item(s) need attention.`,
      checks: structureChecks,
      issues: structureIssues,
    },
    {
      key: "formatting",
      label: "Formatting",
      status: worstStatus(formattingChecks.map((c) => c.status)),
      summary:
        formattingIssues.length === 0
          ? "Paragraphs, headings, and spacing are clean."
          : `${formattingIssues.length} formatting item(s) need attention.`,
      checks: formattingChecks,
      issues: formattingIssues,
    },
    {
      key: "word_count",
      label: "Word & Page Limits",
      status: worstStatus(wordChecks.map((c) => c.status)),
      summary: `${wordCount} words · ~${estimatedPages} page(s)`,
      checks: wordChecks,
      issues: wordIssues,
    },
    {
      key: "writing_quality",
      label: "Writing Quality",
      status: worstStatus(qualityChecks.map((c) => c.status)),
      summary:
        qualityIssues.length === 0
          ? "Clear, personalized, and cliché-free prose."
          : `${qualityIssues.length} writing quality item(s) flagged.`,
      checks: qualityChecks,
      issues: qualityIssues,
    },
  ];

  const allChecks = groups.flatMap((g) => g.checks);
  const allIssues = groups.flatMap((g) => g.issues);
  const blockingErrors = allIssues.filter(
    (iss) =>
      iss.id === "unresolved-placeholders" ||
      iss.id === "awkward-grammar" ||
      (iss.severity === "error" && iss.category !== "word_count"),
  );
  const warnings = allIssues.filter((iss) => !blockingErrors.includes(iss));
  const passCount = allChecks.filter((c) => c.status === "PASS").length;
  const attentionCount = allChecks.filter((c) => c.status === "NEEDS_ATTENTION").length;
  const notVerifiedCount = allChecks.filter((c) => c.status === "NOT_VERIFIED").length;
  const totalIssues = allIssues.length;

  return {
    validatedAt: new Date().toISOString(),
    overallStatus: worstStatus(groups.map((g) => g.status)),
    wordCount,
    estimatedPages,
    minWordCount: profile.minWordCount,
    maxWordCount: profile.maxWordCount,
    requiredWordCount: profile.requiredWordCount,
    pageLimit: profile.pageLimit,
    wordCountStatus,
    profile,
    groups,
    blockingErrors,
    warnings,
    totalIssues,
    passCount,
    attentionCount,
    notVerifiedCount,
  };
}
