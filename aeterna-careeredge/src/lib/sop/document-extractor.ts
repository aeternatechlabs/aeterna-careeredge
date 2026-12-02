import zlib from "node:zlib";
import {
  countNodeWords,
  markdownOrHtmlToNodes,
  parseInlineRuns,
  structuredNodesToHtml,
  structuredNodesToPlainText,
} from "./structured-doc";
import type { SopDocNode, SopInlineRun } from "./types";

export interface SopExtractionReport {
  sourceFormat: "pdf" | "docx" | "txt" | "md";
  pages?: number;
  headingsDetected: number;
  paragraphsDetected: number;
  listsDetected: number;
  boldItalicRunsDetected: number;
  isScannedPdf: boolean;
  warnings: string[];
  metadata?: {
    title?: string;
    author?: string;
  };
}

export interface SopExtractionResult {
  nodes: SopDocNode[];
  html: string;
  plainText: string;
  wordCount: number;
  report: SopExtractionReport;
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${idx}`;
}

function countFormattingStats(nodes: SopDocNode[]) {
  let headingsDetected = 0;
  let paragraphsDetected = 0;
  let listsDetected = 0;
  let boldItalicRunsDetected = 0;

  for (const n of nodes) {
    if (n.type === "heading" || n.type === "subheading") {
      headingsDetected++;
      boldItalicRunsDetected += n.runs.filter((r) => r.bold || r.italic).length;
    } else if (n.type === "paragraph" || n.type === "blockquote") {
      paragraphsDetected++;
      boldItalicRunsDetected += n.runs.filter((r) => r.bold || r.italic).length;
    } else if (n.type === "bullet_list" || n.type === "numbered_list") {
      listsDetected++;
      for (const item of n.items) {
        boldItalicRunsDetected += item.filter((r) => r.bold || r.italic).length;
      }
    }
  }
  return { headingsDetected, paragraphsDetected, listsDetected, boldItalicRunsDetected };
}

// ============================================================================
// 1. PURE-NODE DOCX (ZIP) EXTRACTOR
// ============================================================================

function readZipEntries(buf: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid DOCX archive: ZIP central directory not found.");
  }

  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cursor = cdOffset;

  for (let i = 0; i < totalEntries && cursor + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) break;
    const compressionMethod = buf.readUInt16LE(cursor + 10);
    const compressedSize = buf.readUInt32LE(cursor + 20);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);

    const fileName = buf.subarray(cursor + 46, cursor + 46 + nameLen).toString("utf8");
    cursor += 46 + nameLen + extraLen + commentLen;

    if (localHeaderOffset + 30 > buf.length) continue;
    if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;

    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = Math.min(buf.length, dataStart + compressedSize);
    const compressedSlice = buf.subarray(dataStart, dataEnd);

    if (compressionMethod === 0) {
      entries.set(fileName, compressedSlice);
    } else if (compressionMethod === 8) {
      try {
        entries.set(fileName, zlib.inflateRawSync(compressedSlice));
      } catch {
        // Ignore corrupt optional entry
      }
    }
  }

  return entries;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function parseDocxParagraphRuns(pXml: string): SopInlineRun[] {
  const runs: SopInlineRun[] = [];
  const runRegex = /<w:r(?:\s[^>]*)?>([\s\S]*?)<\/w:r>/g;
  let match: RegExpExecArray | null;

  while ((match = runRegex.exec(pXml)) !== null) {
    const rXml = match[1];
    const rPrMatch = rXml.match(/<w:rPr>([\s\S]*?)<\/w:rPr>/);
    const rPr = rPrMatch ? rPrMatch[1] : "";

    const bold = /<w:b(?:\s+w:val="(?:true|1)")?\s*\/>/i.test(rPr) && !/<w:b\s+w:val="(?:false|0)"/i.test(rPr);
    const italic = /<w:i(?:\s+w:val="(?:true|1)")?\s*\/>/i.test(rPr) && !/<w:i\s+w:val="(?:false|0)"/i.test(rPr);
    const underline = /<w:u\s+w:val="(?!none)[^"]+"/i.test(rPr);

    const textPieces: string[] = [];
    const tRegex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\s*\/>/g;
    let tMatch: RegExpExecArray | null;
    while ((tMatch = tRegex.exec(rXml)) !== null) {
      if (tMatch[0].startsWith("<w:tab")) textPieces.push(" ");
      else if (tMatch[0].startsWith("<w:br")) textPieces.push(" ");
      else if (tMatch[1] !== undefined) textPieces.push(decodeXmlEntities(tMatch[1]));
    }

    const text = textPieces.join("");
    if (!text) continue;

    const prev = runs[runs.length - 1];
    if (
      prev &&
      Boolean(prev.bold) === bold &&
      Boolean(prev.italic) === italic &&
      Boolean(prev.underline) === underline
    ) {
      prev.text += text;
    } else {
      runs.push({
        text,
        ...(bold ? { bold: true } : {}),
        ...(italic ? { italic: true } : {}),
        ...(underline ? { underline: true } : {}),
      });
    }
  }

  return runs;
}

function parseDocxNumberingMap(numberingXml: string | undefined): Map<string, "bullet" | "numbered"> {
  const map = new Map<string, "bullet" | "numbered">();
  if (!numberingXml) return map;

  const abstractFormats = new Map<string, "bullet" | "numbered">();
  const absRegex = /<w:abstractNum\b[^>]*w:abstractNumId="([^"]+)"[^>]*>([\s\S]*?)<\/w:abstractNum>/g;
  let m: RegExpExecArray | null;
  while ((m = absRegex.exec(numberingXml)) !== null) {
    const absId = m[1];
    const body = m[2];
    const isBullet = /<w:numFmt\s+w:val="bullet"/i.test(body);
    abstractFormats.set(absId, isBullet ? "bullet" : "numbered");
  }

  const numRegex = /<w:num\b[^>]*w:numId="([^"]+)"[^>]*>[\s\S]*?<w:abstractNumId\s+w:val="([^"]+)"[\s\S]*?<\/w:num>/g;
  while ((m = numRegex.exec(numberingXml)) !== null) {
    const numId = m[1];
    const absId = m[2];
    map.set(numId, abstractFormats.get(absId) || "bullet");
  }
  return map;
}

function extractFromDocxBuffer(buf: Buffer): {
  nodes: SopDocNode[];
  warnings: string[];
  metadata?: { title?: string; author?: string };
} {
  const entries = readZipEntries(buf);
  const docEntry = entries.get("word/document.xml");
  if (!docEntry) {
    throw new Error("DOCX file is missing word/document.xml.");
  }

  const docXml = docEntry.toString("utf8");
  const numXml = entries.get("word/numbering.xml")?.toString("utf8");
  const coreXml = entries.get("docProps/core.xml")?.toString("utf8");
  const numMap = parseDocxNumberingMap(numXml);

  const titleMatch = coreXml?.match(/<dc:title>([\s\S]*?)<\/dc:title>/i);
  const authorMatch = coreXml?.match(/<dc:creator>([\s\S]*?)<\/dc:creator>/i);
  const metadata =
    titleMatch || authorMatch
      ? {
          ...(titleMatch?.[1]?.trim() ? { title: decodeXmlEntities(titleMatch[1].trim()) } : {}),
          ...(authorMatch?.[1]?.trim() ? { author: decodeXmlEntities(authorMatch[1].trim()) } : {}),
        }
      : undefined;

  const nodes: SopDocNode[] = [];
  let idx = 0;
  let activeListType: "bullet_list" | "numbered_list" | null = null;
  let activeListItems: SopInlineRun[][] = [];

  const flushList = () => {
    if (activeListType && activeListItems.length > 0) {
      nodes.push({
        id: makeId(activeListType, idx++),
        type: activeListType,
        items: activeListItems,
      });
    }
    activeListType = null;
    activeListItems = [];
  };

  const pRegex = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
  let match: RegExpExecArray | null;
  while ((match = pRegex.exec(docXml)) !== null) {
    const pXml = match[1];
    const runs = parseDocxParagraphRuns(pXml);
    const plain = runs.map((r) => r.text).join("").trim();
    if (!plain) continue;

    const pPrMatch = pXml.match(/<w:pPr>([\s\S]*?)<\/w:pPr>/);
    const pPr = pPrMatch ? pPrMatch[1] : "";
    const pStyleMatch = pPr.match(/<w:pStyle\s+w:val="([^"]+)"/i);
    const pStyle = (pStyleMatch?.[1] || "").toLowerCase();

    const numIdMatch = pPr.match(/<w:numId\s+w:val="([^"]+)"/i);
    const hasNumPr = /<w:numPr>/i.test(pPr) && numIdMatch && numIdMatch[1] !== "0";

    if (hasNumPr && numIdMatch) {
      const listKind = numMap.get(numIdMatch[1]) === "numbered" ? "numbered_list" : "bullet_list";
      if (activeListType && activeListType !== listKind) flushList();
      activeListType = listKind;
      activeListItems.push(runs);
      continue;
    }

    flushList();

    if (pStyle.includes("title") || pStyle === "heading1" || pStyle === "1") {
      nodes.push({ id: makeId("heading", idx++), type: "heading", level: 1, runs });
    } else if (pStyle === "heading2" || pStyle === "2" || pStyle.includes("subtitle")) {
      nodes.push({ id: makeId("heading", idx++), type: "heading", level: 2, runs });
    } else if (pStyle === "heading3" || pStyle === "3") {
      nodes.push({ id: makeId("subheading", idx++), type: "subheading", level: 3, runs });
    } else if (/^quote|intensequote/i.test(pStyle)) {
      nodes.push({ id: makeId("blockquote", idx++), type: "blockquote", runs });
    } else if (
      plain.length <= 75 &&
      !/[.!?]$/.test(plain) &&
      runs.every((r) => r.bold || !r.text.trim())
    ) {
      nodes.push({ id: makeId("heading", idx++), type: "heading", level: 2, runs });
    } else {
      nodes.push({ id: makeId("paragraph", idx++), type: "paragraph", runs });
    }
  }

  flushList();

  return {
    nodes,
    warnings: [],
    metadata,
  };
}

// ============================================================================
// 2. LAYOUT-AWARE PDF EXTRACTOR (using pdfjs via unpdf getDocumentProxy)
// ============================================================================

interface PdfVisualLine {
  page: number;
  y: number;
  x: number;
  height: number;
  text: string;
  runs: SopInlineRun[];
}

async function extractFromPdfBuffer(buf: Buffer): Promise<{
  nodes: SopDocNode[];
  pages: number;
  isScannedPdf: boolean;
  warnings: string[];
}> {
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const numPages = pdf.numPages || 1;
  const allLines: PdfVisualLine[] = [];
  let totalChars = 0;

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const items = (textContent.items || []) as Array<{
      str?: string;
      transform?: number[];
      height?: number;
      fontName?: string;
    }>;

    // Group items onto visual lines by Y coordinate (within 3pt tolerance)
    const rawItems = items
      .filter((it) => typeof it.str === "string" && it.str.length > 0 && Array.isArray(it.transform))
      .map((it) => ({
        str: it.str!,
        x: it.transform![4] || 0,
        y: it.transform![5] || 0,
        height: Math.abs(it.height || it.transform![0] || 11),
        fontName: String(it.fontName || ""),
      }));

    totalChars += rawItems.reduce((acc, it) => acc + it.str.trim().length, 0);

    // Sort top-to-bottom (Y descending), left-to-right (X ascending)
    rawItems.sort((a, b) => {
      if (Math.abs(a.y - b.y) > 3.2) return b.y - a.y;
      return a.x - b.x;
    });

    const pageLines: Array<typeof rawItems> = [];
    for (const item of rawItems) {
      const lastLine = pageLines[pageLines.length - 1];
      if (lastLine && Math.abs(lastLine[0].y - item.y) <= 3.2) {
        lastLine.push(item);
      } else {
        pageLines.push([item]);
      }
    }

    for (const lineItems of pageLines) {
      lineItems.sort((a, b) => a.x - b.x);
      const runs: SopInlineRun[] = [];
      let lineText = "";
      let prevEnd = -1;

      for (const it of lineItems) {
        const isBold = /bold|black|heavy|semibold/i.test(it.fontName);
        const isItalic = /italic|oblique/i.test(it.fontName);
        const needsSpace =
          prevEnd >= 0 &&
          it.x - prevEnd > it.height * 0.22 &&
          !lineText.endsWith(" ") &&
          !it.str.startsWith(" ");

        const chunk = (needsSpace ? " " : "") + it.str;
        lineText += chunk;
        prevEnd = it.x + it.str.length * (it.height * 0.45);

        const prevRun = runs[runs.length - 1];
        if (prevRun && Boolean(prevRun.bold) === isBold && Boolean(prevRun.italic) === isItalic) {
          prevRun.text += chunk;
        } else {
          runs.push({
            text: chunk,
            ...(isBold ? { bold: true } : {}),
            ...(isItalic ? { italic: true } : {}),
          });
        }
      }

      const trimmed = lineText.trim();
      if (!trimmed) continue;
      const avgHeight =
        lineItems.reduce((acc, it) => acc + it.height, 0) / Math.max(1, lineItems.length);

      allLines.push({
        page: pageNum,
        y: lineItems[0].y,
        x: lineItems[0].x,
        height: avgHeight,
        text: trimmed,
        runs,
      });
    }
  }

  if (totalChars < 30 || allLines.length === 0) {
    return {
      nodes: [],
      pages: numPages,
      isScannedPdf: true,
      warnings: [
        "This PDF appears to be scanned or image-based (no selectable text layer found). No local OCR engine is available on the server — please upload a text-based PDF/DOCX or paste the OCR text into the editor to review and format it.",
      ],
    };
  }

  // Compute median body font height
  const heights = allLines.map((l) => l.height).sort((a, b) => a - b);
  const medianHeight = heights[Math.floor(heights.length / 2)] || 11;

  // Compute typical line spacing gap
  const gaps: number[] = [];
  for (let i = 1; i < allLines.length; i++) {
    if (allLines[i].page === allLines[i - 1].page) {
      const gap = allLines[i - 1].y - allLines[i].y;
      if (gap > 4 && gap < medianHeight * 3.5) gaps.push(gap);
    }
  }
  gaps.sort((a, b) => a - b);
  const normalLineGap = gaps[Math.floor(gaps.length / 2)] || medianHeight * 1.35;

  const nodes: SopDocNode[] = [];
  let idx = 0;
  let paraRuns: SopInlineRun[] = [];
  let activeListType: "bullet_list" | "numbered_list" | null = null;
  let activeListItems: SopInlineRun[][] = [];

  const flushParagraph = () => {
    if (paraRuns.length === 0) return;
    const joined = paraRuns.map((r) => r.text).join(" ").replace(/\s+/g, " ").trim();
    if (joined) {
      nodes.push({
        id: makeId("paragraph", idx++),
        type: "paragraph",
        runs: parseInlineRuns(joined),
      });
    }
    paraRuns = [];
  };

  const flushList = () => {
    if (activeListType && activeListItems.length > 0) {
      nodes.push({
        id: makeId(activeListType, idx++),
        type: activeListType,
        items: activeListItems,
      });
    }
    activeListType = null;
    activeListItems = [];
  };

  const warnings: string[] = [];

  for (let i = 0; i < allLines.length; i++) {
    const line = allLines[i];
    const prev = i > 0 ? allLines[i - 1] : null;
    const isPageBreak = prev !== null && line.page !== prev.page;
    const yGap = prev && !isPageBreak ? prev.y - line.y : 0;

    // Detect bullet or numbered list item
    const bulletMatch = line.text.match(/^[•*▪◦\-]\s+(.+)$/);
    const numMatch = line.text.match(/^(\d+[.)])\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      if (activeListType && activeListType !== "bullet_list") flushList();
      activeListType = "bullet_list";
      activeListItems.push(parseInlineRuns(bulletMatch[1]));
      continue;
    }
    if (numMatch) {
      flushParagraph();
      if (activeListType && activeListType !== "numbered_list") flushList();
      activeListType = "numbered_list";
      activeListItems.push(parseInlineRuns(numMatch[2]));
      continue;
    }

    // Detect heading by font size or bold standalone short line
    const isLargerFont = line.height >= medianHeight * 1.14;
    const allBold = line.runs.every((r) => r.bold || !r.text.trim());
    const looksLikeHeading =
      (isLargerFont || (allBold && line.text.length <= 72)) &&
      line.text.length <= 90 &&
      !/[.!?]$/.test(line.text);

    if (looksLikeHeading) {
      flushParagraph();
      flushList();
      if (line.height >= medianHeight * 1.32) {
        nodes.push({ id: makeId("heading", idx++), type: "heading", level: 1, runs: line.runs });
      } else {
        nodes.push({ id: makeId("heading", idx++), type: "heading", level: 2, runs: line.runs });
      }
      continue;
    }

    flushList();

    // Paragraph boundary if Y gap exceeds 1.42x normal line gap or page break after sentence end
    const prevEndedSentence = prev ? /[.!?:"']$/.test(prev.text) : false;
    if (
      paraRuns.length > 0 &&
      (yGap > normalLineGap * 1.42 || (isPageBreak && prevEndedSentence))
    ) {
      flushParagraph();
    }

    paraRuns.push(...line.runs);
  }

  flushParagraph();
  flushList();

  return {
    nodes,
    pages: numPages,
    isScannedPdf: false,
    warnings,
  };
}

// ============================================================================
// 3. UNIFIED ENTRY POINT
// ============================================================================

export async function extractStructuredSopFromFile(
  buffer: Buffer,
  fileName: string,
): Promise<SopExtractionResult> {
  const ext = fileName.includes(".")
    ? fileName.split(".").pop()!.toLowerCase()
    : "txt";

  if (ext === "pdf") {
    const pdfRes = await extractFromPdfBuffer(buffer);
    const stats = countFormattingStats(pdfRes.nodes);
    const html = structuredNodesToHtml(pdfRes.nodes);
    const plainText = structuredNodesToPlainText(pdfRes.nodes);
    return {
      nodes: pdfRes.nodes,
      html,
      plainText,
      wordCount: countNodeWords(pdfRes.nodes),
      report: {
        sourceFormat: "pdf",
        pages: pdfRes.pages,
        ...stats,
        isScannedPdf: pdfRes.isScannedPdf,
        warnings: pdfRes.warnings,
      },
    };
  }

  if (ext === "docx") {
    const docxRes = extractFromDocxBuffer(buffer);
    const stats = countFormattingStats(docxRes.nodes);
    const html = structuredNodesToHtml(docxRes.nodes);
    const plainText = structuredNodesToPlainText(docxRes.nodes);
    return {
      nodes: docxRes.nodes,
      html,
      plainText,
      wordCount: countNodeWords(docxRes.nodes),
      report: {
        sourceFormat: "docx",
        ...stats,
        isScannedPdf: false,
        warnings: docxRes.warnings,
        metadata: docxRes.metadata,
      },
    };
  }

  const rawText = buffer.toString("utf8").trim();
  const nodes = markdownOrHtmlToNodes(rawText);
  const stats = countFormattingStats(nodes);
  return {
    nodes,
    html: structuredNodesToHtml(nodes),
    plainText: structuredNodesToPlainText(nodes),
    wordCount: countNodeWords(nodes),
    report: {
      sourceFormat: ext === "md" ? "md" : "txt",
      ...stats,
      isScannedPdf: false,
      warnings: [],
    },
  };
}
