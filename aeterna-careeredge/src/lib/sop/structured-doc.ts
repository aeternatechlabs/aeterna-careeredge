import type { SopDocNode, SopInlineRun, SopPreservationCheck } from "./types";

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function makeNodeId(prefix: string, idx: number): string {
  return `${prefix}-${idx}`;
}

/**
 * Parse inline HTML or Markdown formatting into SopInlineRun[].
 * Preserves bold, italic, underline, and links.
 */
export function parseInlineRuns(raw: string): SopInlineRun[] {
  const normalized = decodeHtmlEntities(raw.replace(/<br\s*\/?>/gi, " "));
  const runs: SopInlineRun[] = [];

  // Tokenize HTML inline tags and Markdown emphasis
  const tokenRegex =
    /(<\/?(?:strong|b|em|i|u|a)(?:\s+[^>]*)?>|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_)/gi;

  let bold = false;
  let italic = false;
  let underline = false;
  let href: string | undefined;
  let lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      const text = normalized.slice(lastIndex, match.index).replace(/<[^>]+>/g, "");
      if (text) {
        runs.push({
          text,
          ...(bold ? { bold: true } : {}),
          ...(italic ? { italic: true } : {}),
          ...(underline ? { underline: true } : {}),
          ...(href ? { href } : {}),
        });
      }
    }

    const token = match[0];
    const lower = token.toLowerCase();

    if (lower.startsWith("<strong") || lower === "<b>" || lower.startsWith("<b ")) {
      bold = true;
    } else if (lower === "</strong>" || lower === "</b>") {
      bold = false;
    } else if (lower.startsWith("<em") || lower === "<i>" || lower.startsWith("<i ")) {
      italic = true;
    } else if (lower === "</em>" || lower === "</i>") {
      italic = false;
    } else if (lower.startsWith("<u")) {
      underline = true;
    } else if (lower === "</u>") {
      underline = false;
    } else if (lower.startsWith("<a")) {
      const hrefMatch = token.match(/href=["']([^"']+)["']/i);
      href = hrefMatch?.[1];
    } else if (lower === "</a>") {
      href = undefined;
    } else if ((token.startsWith("**") && token.endsWith("**")) || (token.startsWith("__") && token.endsWith("__"))) {
      runs.push({
        text: token.slice(2, -2),
        bold: true,
        ...(italic ? { italic: true } : {}),
        ...(underline ? { underline: true } : {}),
      });
    } else if ((token.startsWith("*") && token.endsWith("*")) || (token.startsWith("_") && token.endsWith("_"))) {
      runs.push({
        text: token.slice(1, -1),
        ...(bold ? { bold: true } : {}),
        italic: true,
        ...(underline ? { underline: true } : {}),
      });
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    const tail = normalized.slice(lastIndex).replace(/<[^>]+>/g, "");
    if (tail) {
      runs.push({
        text: tail,
        ...(bold ? { bold: true } : {}),
        ...(italic ? { italic: true } : {}),
        ...(underline ? { underline: true } : {}),
        ...(href ? { href } : {}),
      });
    }
  }

  // Merge adjacent identical runs and drop empty whitespace-only noise if unneeded
  const merged: SopInlineRun[] = [];
  for (const run of runs) {
    if (!run.text) continue;
    const prev = merged[merged.length - 1];
    if (
      prev &&
      Boolean(prev.bold) === Boolean(run.bold) &&
      Boolean(prev.italic) === Boolean(run.italic) &&
      Boolean(prev.underline) === Boolean(run.underline) &&
      prev.href === run.href
    ) {
      prev.text += run.text;
    } else {
      merged.push(run);
    }
  }

  return merged.length > 0 ? merged : [{ text: "" }];
}

export function runsToPlainText(runs: SopInlineRun[]): string {
  return runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim();
}

export function runsToHtml(runs: SopInlineRun[]): string {
  return runs
    .map((run) => {
      let html = escapeHtml(run.text);
      if (run.bold) html = `<strong>${html}</strong>`;
      if (run.italic) html = `<em>${html}</em>`;
      if (run.underline) html = `<u>${html}</u>`;
      if (run.href) html = `<a href="${escapeHtml(run.href)}" target="_blank" rel="noopener noreferrer">${html}</a>`;
      return html;
    })
    .join("");
}

/**
 * Convert HTML from contentEditable or AI output into SopDocNode[].
 */
export function htmlToStructuredNodes(html: string): SopDocNode[] {
  const cleaned = html
    .replace(/\r\n/g, "\n")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();

  if (!cleaned) return [];

  // If there are no block HTML tags, delegate to markdown/plain-text parser
  if (!/<(h[1-6]|p|div|ul|ol|li|blockquote)\b/i.test(cleaned)) {
    return markdownOrHtmlToNodes(cleaned);
  }

  const nodes: SopDocNode[] = [];
  const blockRegex =
    /<(h1|h2|h3|h4|p|div|ul|ol|blockquote)(?:\s+[^>]*)?>([\s\S]*?)<\/\1>/gi;

  let lastIndex = 0;
  let idx = 0;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(cleaned)) !== null) {
    // Capture any loose text between tags
    const between = cleaned.slice(lastIndex, match.index).replace(/<[^>]+>/g, "").trim();
    if (between) {
      for (const extra of markdownOrHtmlToNodes(between)) {
        nodes.push({ ...extra, id: makeNodeId(extra.type, idx++) } as SopDocNode);
      }
    }

    const tag = match[1].toLowerCase();
    const inner = match[2];

    if (tag === "h1" || tag === "h2") {
      const runs = parseInlineRuns(inner);
      if (runsToPlainText(runs)) {
        nodes.push({
          id: makeNodeId("heading", idx++),
          type: "heading",
          level: tag === "h1" ? 1 : 2,
          runs,
        });
      }
    } else if (tag === "h3" || tag === "h4") {
      const runs = parseInlineRuns(inner);
      if (runsToPlainText(runs)) {
        nodes.push({
          id: makeNodeId("subheading", idx++),
          type: "subheading",
          level: 3,
          runs,
        });
      }
    } else if (tag === "ul" || tag === "ol") {
      const items: SopInlineRun[][] = [];
      const liRegex = /<li(?:\s+[^>]*)?>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      while ((liMatch = liRegex.exec(inner)) !== null) {
        const runs = parseInlineRuns(liMatch[1]);
        if (runsToPlainText(runs)) {
          items.push(runs);
        }
      }
      if (items.length > 0) {
        nodes.push({
          id: makeNodeId(tag === "ul" ? "bullet_list" : "numbered_list", idx++),
          type: tag === "ul" ? "bullet_list" : "numbered_list",
          items,
        });
      }
    } else if (tag === "blockquote") {
      const runs = parseInlineRuns(inner);
      if (runsToPlainText(runs)) {
        nodes.push({
          id: makeNodeId("blockquote", idx++),
          type: "blockquote",
          runs,
        });
      }
    } else {
      // <p> or <div>: if inner contains <br><br> treat as multiple paragraphs
      const parts = inner.split(/<br\s*\/?>\s*<br\s*\/?>/gi);
      for (const part of parts) {
        const runs = parseInlineRuns(part);
        const plain = runsToPlainText(runs);
        if (!plain) continue;
        // Detect if user typed markdown heading inside a <p>
        const mdHeading = plain.match(/^(#{1,3})\s+(.+)$/);
        if (mdHeading) {
          const level = mdHeading[1].length;
          const headingRuns = parseInlineRuns(part.replace(/^#{1,3}\s+/, ""));
          if (level <= 2) {
            nodes.push({
              id: makeNodeId("heading", idx++),
              type: "heading",
              level: level as 1 | 2,
              runs: headingRuns,
            });
          } else {
            nodes.push({
              id: makeNodeId("subheading", idx++),
              type: "subheading",
              level: 3,
              runs: headingRuns,
            });
          }
        } else {
          nodes.push({
            id: makeNodeId("paragraph", idx++),
            type: "paragraph",
            runs,
          });
        }
      }
    }

    lastIndex = blockRegex.lastIndex;
  }

  const tail = cleaned.slice(lastIndex).replace(/<[^>]+>/g, "").trim();
  if (tail) {
    for (const extra of markdownOrHtmlToNodes(tail)) {
      nodes.push({ ...extra, id: makeNodeId(extra.type, idx++) } as SopDocNode);
    }
  }

  return nodes;
}

/**
 * Parse Markdown, HTML, or plain text into structured SopDocNode[].
 */
export function markdownOrHtmlToNodes(raw: string): SopDocNode[] {
  const normalized = (raw || "").replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  if (/<(h[1-6]|p|div|ul|ol|li|blockquote)\b/i.test(normalized)) {
    return htmlToStructuredNodes(normalized);
  }

  const lines = normalized.split("\n");
  const nodes: SopDocNode[] = [];
  let idx = 0;
  let paragraphLines: string[] = [];
  let currentListType: "bullet_list" | "numbered_list" | null = null;
  let currentListItems: SopInlineRun[][] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const joined = paragraphLines.join(" ").trim();
    if (joined) {
      nodes.push({
        id: makeNodeId("paragraph", idx++),
        type: "paragraph",
        runs: parseInlineRuns(joined),
      });
    }
    paragraphLines = [];
  };

  const flushList = () => {
    if (!currentListType || currentListItems.length === 0) {
      currentListType = null;
      currentListItems = [];
      return;
    }
    nodes.push({
      id: makeNodeId(currentListType, idx++),
      type: currentListType,
      items: currentListItems,
    });
    currentListType = null;
    currentListItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      flushParagraph();
      flushList();
      const level = hMatch[1].length;
      if (level <= 2) {
        nodes.push({
          id: makeNodeId("heading", idx++),
          type: "heading",
          level: level as 1 | 2,
          runs: parseInlineRuns(hMatch[2]),
        });
      } else {
        nodes.push({
          id: makeNodeId("subheading", idx++),
          type: "subheading",
          level: 3,
          runs: parseInlineRuns(hMatch[2]),
        });
      }
      continue;
    }

    // Bullet list
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      if (currentListType && currentListType !== "bullet_list") flushList();
      currentListType = "bullet_list";
      currentListItems.push(parseInlineRuns(bulletMatch[1]));
      continue;
    }

    // Numbered list
    const numMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (numMatch) {
      flushParagraph();
      if (currentListType && currentListType !== "numbered_list") flushList();
      currentListType = "numbered_list";
      currentListItems.push(parseInlineRuns(numMatch[1]));
      continue;
    }

    // Blockquote
    const quoteMatch = line.match(/^>\s+(.+)$/);
    if (quoteMatch) {
      flushParagraph();
      flushList();
      nodes.push({
        id: makeNodeId("blockquote", idx++),
        type: "blockquote",
        runs: parseInlineRuns(quoteMatch[1]),
      });
      continue;
    }

    // Plain title-case standalone short line as heading if it looks like a section header (e.g. "Introduction", "Conclusion")
    flushList();
    paragraphLines.push(line);
  }

  flushParagraph();
  flushList();

  return nodes;
}

/**
 * Render SopDocNode[] into clean HTML suitable for contentEditable and comparison views.
 */
export function structuredNodesToHtml(nodes: SopDocNode[]): string {
  if (nodes.length === 0) return "<p><br></p>";

  return nodes
    .map((node) => {
      switch (node.type) {
        case "heading": {
          const tag = node.level === 1 ? "h1" : "h2";
          return `<${tag}>${runsToHtml(node.runs)}</${tag}>`;
        }
        case "subheading":
          return `<h3>${runsToHtml(node.runs)}</h3>`;
        case "paragraph":
          return `<p>${runsToHtml(node.runs)}</p>`;
        case "bullet_list":
          return `<ul>${node.items.map((item) => `<li>${runsToHtml(item)}</li>`).join("")}</ul>`;
        case "numbered_list":
          return `<ol>${node.items.map((item) => `<li>${runsToHtml(item)}</li>`).join("")}</ol>`;
        case "blockquote":
          return `<blockquote>${runsToHtml(node.runs)}</blockquote>`;
      }
    })
    .join("");
}

/**
 * Convert SopDocNode[] into readable structured Markdown/plain text for word counting & AI prompts.
 */
export function structuredNodesToMarkdown(nodes: SopDocNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "heading":
          return `${node.level === 1 ? "#" : "##"} ${runsToPlainText(node.runs)}`;
        case "subheading":
          return `### ${runsToPlainText(node.runs)}`;
        case "paragraph":
          return runsToPlainText(node.runs);
        case "bullet_list":
          return node.items.map((item) => `- ${runsToPlainText(item)}`).join("\n");
        case "numbered_list":
          return node.items.map((item, i) => `${i + 1}. ${runsToPlainText(item)}`).join("\n");
        case "blockquote":
          return `> ${runsToPlainText(node.runs)}`;
      }
    })
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Convert SopDocNode[] into pure plain text (without markdown hashes) for word counting.
 */
export function structuredNodesToPlainText(nodes: SopDocNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "heading":
        case "subheading":
        case "paragraph":
        case "blockquote":
          return runsToPlainText(node.runs);
        case "bullet_list":
        case "numbered_list":
          return node.items.map((item) => runsToPlainText(item)).join("\n");
      }
    })
    .filter(Boolean)
    .join("\n\n");
}

export function countNodeWords(nodes: SopDocNode[]): number {
  const plain = structuredNodesToPlainText(nodes).trim();
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

export interface SopParsedSection {
  title: string;
  headingNode?: SopDocNode;
  nodes: SopDocNode[];
  html: string;
  plainText: string;
  wordCount: number;
}

/**
 * Group document nodes into logical sections based on headings.
 */
export function extractSectionsFromNodes(nodes: SopDocNode[]): SopParsedSection[] {
  const sections: SopParsedSection[] = [];
  let currentTitle = "Opening";
  let currentHeading: SopDocNode | undefined;
  let currentNodes: SopDocNode[] = [];

  const pushCurrent = () => {
    if (currentHeading || currentNodes.length > 0) {
      const allNodes = currentHeading ? [currentHeading, ...currentNodes] : currentNodes;
      sections.push({
        title: currentTitle,
        headingNode: currentHeading,
        nodes: currentNodes,
        html: structuredNodesToHtml(allNodes),
        plainText: structuredNodesToPlainText(currentNodes),
        wordCount: countNodeWords(currentNodes),
      });
    }
  };

  for (const node of nodes) {
    if (node.type === "heading") {
      pushCurrent();
      currentTitle = runsToPlainText(node.runs) || "Untitled Section";
      currentHeading = node;
      currentNodes = [];
    } else {
      currentNodes.push(node);
    }
  }
  pushCurrent();

  return sections;
}

/**
 * Replace only the specified section in the node list while leaving all other sections untouched.
 */
export function replaceSectionInNodes(
  nodes: SopDocNode[],
  targetSectionTitle: string,
  replacementNodes: SopDocNode[],
): { updatedNodes: SopDocNode[]; replaced: boolean } {
  const targetLower = targetSectionTitle.trim().toLowerCase();
  const sections = extractSectionsFromNodes(nodes);
  let replaced = false;
  const result: SopDocNode[] = [];

  for (const sec of sections) {
    if (!replaced && sec.title.trim().toLowerCase() === targetLower) {
      replaced = true;
      const hasHeading = replacementNodes.some((n) => n.type === "heading");
      if (hasHeading) {
        result.push(...replacementNodes);
      } else {
        if (sec.headingNode) result.push(sec.headingNode);
        result.push(...replacementNodes);
      }
    } else {
      if (sec.headingNode) result.push(sec.headingNode);
      result.push(...sec.nodes);
    }
  }

  return { updatedNodes: result, replaced };
}

/**
 * Validate that applying an AI suggestion preserved document structure (Part 1.4).
 */
export function validatePostApplyPreservation(
  beforeNodes: SopDocNode[],
  afterNodes: SopDocNode[],
  scope: "selection" | "section" | "full_document",
): SopPreservationCheck {
  const countStats = (list: SopDocNode[]) => ({
    paragraphs: list.filter((n) => n.type === "paragraph").length,
    headings: list.filter((n) => n.type === "heading" || n.type === "subheading").length,
    lists: list.filter((n) => n.type === "bullet_list" || n.type === "numbered_list").length,
    words: countNodeWords(list),
  });

  const before = countStats(beforeNodes);
  const after = countStats(afterNodes);
  const warnings: string[] = [];

  if (before.paragraphs > 1 && after.paragraphs <= 1 && scope !== "selection") {
    warnings.push(
      `Paragraph separation was collapsed (${before.paragraphs} paragraphs became ${after.paragraphs}).`,
    );
  }

  if (before.headings > 0 && after.headings === 0 && scope !== "selection") {
    warnings.push(
      `All ${before.headings} section heading(s) were removed.`,
    );
  } else if (before.headings > 0 && after.headings < before.headings && scope === "full_document") {
    warnings.push(
      `Heading count dropped from ${before.headings} to ${after.headings}.`,
    );
  }

  if (before.lists > 0 && after.lists < before.lists && scope === "full_document") {
    warnings.push(
      `List structure count changed from ${before.lists} to ${after.lists}.`,
    );
  }

  return {
    passed: warnings.length === 0,
    scope,
    beforeParagraphs: before.paragraphs,
    afterParagraphs: after.paragraphs,
    beforeHeadings: before.headings,
    afterHeadings: after.headings,
    beforeLists: before.lists,
    afterLists: after.lists,
    beforeWords: before.words,
    afterWords: after.words,
    warnings,
  };
}
