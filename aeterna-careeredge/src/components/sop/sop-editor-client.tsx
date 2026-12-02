"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Bold,
  Check,
  CheckCircle2,
  ChevronDown,
  Columns2,
  Download,
  Eye,
  Heading2,
  History,
  Italic,
  List,
  ListOrdered,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Underline,
  Undo2,
  Wand2,
  Wrench,
  X,
} from "lucide-react";
import type {
  SopFixAllItem,
  SopFixAllPlan,
  SopFormattingRepairPlan,
} from "@/lib/sop/formatting-repair";
import {
  getDefaultFormatRequirementsProfile,
  SOP_AI_ACTIONS,
  SOP_STRUCTURE_TEMPLATES,
  type SopAiActionId,
  type SopFormatRequirementsProfile,
  type SopFormatValidationReport,
  type SopOutlineSection,
  type SopPreservationCheck,
  type SopQualityReport,
  type SopStatus,
  type SopType,
} from "@/lib/sop/types";
import {
  extractSectionsFromNodes,
  markdownOrHtmlToNodes,
  replaceSectionInNodes,
  structuredNodesToHtml,
} from "@/lib/sop/structured-doc";
import { validateSopDocument } from "@/lib/sop/format-validator";

interface SopVersionItem {
  id: string;
  versionNumber: number;
  content: string;
  wordCount: number;
  note: string | null;
  createdAt: string;
}

interface SopDocumentDetail {
  id: string;
  title: string;
  targetUniversity: string | null;
  targetProgram: string | null;
  country: string | null;
  wordLimit: number;
  sopType: string;
  status: string;
  draftContent: string;
  feedback: string | null;
  updatedAt: string;
  requirementsProfile?: SopFormatRequirementsProfile | null;
}

function stripHtmlToPlain(html: string): string {
  return html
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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function toEditorHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "<p><br></p>";
  const nodes = markdownOrHtmlToNodes(trimmed);
  if (nodes.length > 0) {
    return structuredNodesToHtml(nodes);
  }
  return `<p>${escapeHtml(trimmed)}</p>`;
}

function countWords(text: string): number {
  const plain = stripHtmlToPlain(text);
  return plain ? plain.split(/\s+/).length : 0;
}

const SELECTION_ACTIONS = new Set<SopAiActionId>([
  "improve_writing",
  "rewrite_paragraph",
  "make_professional",
  "simplify_language",
  "expand_section",
  "shorten_section",
  "improve_clarity",
  "fix_grammar",
]);

export function SopEditorClient({
  initialSop,
  initialVersions,
}: {
  initialSop: SopDocumentDetail;
  initialVersions: SopVersionItem[];
}) {
  const [title, setTitle] = useState(initialSop.title);
  const [targetUniversity, setTargetUniversity] = useState(initialSop.targetUniversity || "");
  const [targetProgram, setTargetProgram] = useState(initialSop.targetProgram || "");
  const [status, setStatus] = useState<SopStatus>((initialSop.status as SopStatus) || "DRAFT");
  const [wordLimit, setWordLimit] = useState(initialSop.wordLimit || 1000);
  const [content, setContent] = useState(() => toEditorHtml(initialSop.draftContent || ""));
  const [versions, setVersions] = useState<SopVersionItem[]>(initialVersions);

  // Collapsible sidebars & mobile pane
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [mobilePane, setMobilePane] = useState<"OUTLINE" | "EDITOR" | "ASSISTANT">("EDITOR");
  const [exportOpen, setExportOpen] = useState(false);

  // Undo / Redo
  const [history, setHistory] = useState<string[]>(() => [
    toEditorHtml(initialSop.draftContent || ""),
  ]);
  const [historyIdx, setHistoryIdx] = useState(0);

  // Autosave
  const [saveState, setSaveState] = useState<"SAVED" | "SAVING" | "ERROR">("SAVED");
  const [lastSavedAt, setLastSavedAt] = useState(initialSop.updatedAt);
  const skipFirstAutosave = useRef(true);

  // Editor ref & selection tracking (zero-cursor-jump WYSIWYG)
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastAppliedExternalHtml = useRef<string>(toEditorHtml(initialSop.draftContent || ""));
  const [selectedPlainText, setSelectedPlainText] = useState("");
  const savedRangeRef = useRef<Range | null>(null);
  const [activeOutlineIdx, setActiveOutlineIdx] = useState(0);

  // AI Assistant & Quality Review
  const [rightTab, setRightTab] = useState<"AI" | "QUALITY">("AI");
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState<SopAiActionId | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<{
    action: SopAiActionId;
    original: string;
    suggested: string;
    originalHtml?: string;
    suggestedHtml?: string;
    explanation: string;
    preservationCheck?: SopPreservationCheck;
    start: number;
    end: number;
    isFullDoc: boolean;
    isSectionReplace?: boolean;
    sectionTitle?: string;
  } | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [requirementsProfile, setRequirementsProfile] = useState<SopFormatRequirementsProfile>(() => {
    if (initialSop.requirementsProfile) return initialSop.requirementsProfile;
    return getDefaultFormatRequirementsProfile(
      ((initialSop.sopType as SopType) || "MASTERS"),
      initialSop.wordLimit,
      initialSop.targetUniversity || "",
      initialSop.targetProgram || "",
      initialSop.country || "",
    );
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const [validationReport, setValidationReport] = useState<SopFormatValidationReport | null>(null);
  const [preExportModal, setPreExportModal] = useState<{
    format: "pdf" | "docx";
    report: SopFormatValidationReport;
  } | null>(null);
  const [missingInfoModal, setMissingInfoModal] = useState<{
    action: SopAiActionId;
    sectionTitle?: string;
    prompt: string;
    note: string;
  } | null>(null);
  const [repairPlan, setRepairPlan] = useState<SopFormattingRepairPlan | null>(null);
  const [repairBusy, setRepairBusy] = useState(false);
  const [fixAllPlan, setFixAllPlan] = useState<SopFixAllPlan | null>(null);
  const [fixAllBusy, setFixAllBusy] = useState(false);
  const [fixAllSelected, setFixAllSelected] = useState<string[]>([]);
  const [ignoredFixIds, setIgnoredFixIds] = useState<string[]>([]);
  const [fixedIds, setFixedIds] = useState<string[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sessionHistory, setSessionHistory] = useState<
    Array<{ action: string; outcome: "Accepted" | "Rejected"; time: string }>
  >([]);

  const [analyzing, setAnalyzing] = useState(false);
  const [exporting, setExporting] = useState<"pdf" | "docx" | "txt" | null>(null);
  const [qualityReport, setQualityReport] = useState<SopQualityReport | null>(() => {
    if (!initialSop.feedback) return null;
    try {
      return JSON.parse(initialSop.feedback) as SopQualityReport;
    } catch {
      return null;
    }
  });

  const outline: SopOutlineSection[] = useMemo(() => {
    const t = (initialSop.sopType as SopType) || "MASTERS";
    return SOP_STRUCTURE_TEMPLATES[t] || SOP_STRUCTURE_TEMPLATES.MASTERS;
  }, [initialSop.sopType]);

  const activeSectionKey = outline[Math.min(activeOutlineIdx, outline.length - 1)]?.key || "";
  const plainContent = useMemo(() => stripHtmlToPlain(content), [content]);
  const wordCount = useMemo(() => countWords(content), [content]);
  const charCount = plainContent.length;
  const selectedText = selectedPlainText;

  // Sync DOM only when content changes externally (Undo/Redo/AI/Version restore)
  useEffect(() => {
    if (!editorRef.current) return;
    if (lastAppliedExternalHtml.current !== content && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content;
    }
    lastAppliedExternalHtml.current = content;
  }, [content]);

  useEffect(() => {
    if (editorRef.current && !editorRef.current.innerHTML) {
      editorRef.current.innerHTML = content;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pushHistory = (nextHtml: string, updateDom = true) => {
    if (updateDom && editorRef.current && editorRef.current.innerHTML !== nextHtml) {
      editorRef.current.innerHTML = nextHtml;
    }
    lastAppliedExternalHtml.current = nextHtml;
    setContent(nextHtml);
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIdx + 1);
      if (sliced[sliced.length - 1] === nextHtml) return sliced;
      const updated = [...sliced, nextHtml].slice(-50);
      setHistoryIdx(updated.length - 1);
      return updated;
    });
  };

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    const nextHtml = history[nextIdx];
    if (editorRef.current) editorRef.current.innerHTML = nextHtml;
    lastAppliedExternalHtml.current = nextHtml;
    setContent(nextHtml);
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    const nextHtml = history[nextIdx];
    if (editorRef.current) editorRef.current.innerHTML = nextHtml;
    lastAppliedExternalHtml.current = nextHtml;
    setContent(nextHtml);
  };

  const persistSave = async (snapshotNote?: string, overrideContent?: string) => {
    setSaveState("SAVING");
    try {
      const res = await fetch(`/api/sop/${encodeURIComponent(initialSop.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          targetUniversity: targetUniversity || null,
          targetProgram: targetProgram || null,
          status,
          wordLimit,
          draftContent: overrideContent !== undefined ? overrideContent : content,
          saveVersionNote: snapshotNote,
          requirementsProfile,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      const data = await res.json();
      setSaveState("SAVED");
      setLastSavedAt(data.sop?.updatedAt || new Date().toISOString());
      if (snapshotNote) {
        const reload = await fetch(`/api/sop/${encodeURIComponent(initialSop.id)}`);
        if (reload.ok) {
          const d = await reload.json();
          if (Array.isArray(d.versions)) setVersions(d.versions);
        }
      }
    } catch {
      setSaveState("ERROR");
    }
  };

  useEffect(() => {
    if (skipFirstAutosave.current) {
      skipFirstAutosave.current = false;
      return;
    }
    setSaveState("SAVING");
    const timer = setTimeout(() => {
      void persistSave();
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, title, targetUniversity, targetProgram, status, wordLimit]);

  const handleSelectText = () => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!el.contains(range.commonAncestorContainer)) return;

    const text = sel.toString();
    setSelectedPlainText(text);
    savedRangeRef.current = text.trim() ? range.cloneRange() : null;

    // Detect active paragraph index for left outline highlight
    const blocks = Array.from(el.children);
    let node: Node | null = range.startContainer;
    while (node && node.parentNode !== el) {
      node = node.parentNode;
    }
    if (node) {
      const idx = blocks.indexOf(node as Element);
      if (idx >= 0) setActiveOutlineIdx(idx);
    }
  };

  const applyFormat = (mode: "bold" | "italic" | "underline" | "heading" | "ul" | "ol") => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    if (mode === "bold") document.execCommand("bold");
    else if (mode === "italic") document.execCommand("italic");
    else if (mode === "underline") document.execCommand("underline");
    else if (mode === "heading") document.execCommand("formatBlock", false, "h3");
    else if (mode === "ul") document.execCommand("insertUnorderedList");
    else if (mode === "ol") document.execCommand("insertOrderedList");

    pushHistory(el.innerHTML, false);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!(e.metaKey || e.ctrlKey)) return;
    const k = e.key.toLowerCase();
    if (k === "b") {
      e.preventDefault();
      applyFormat("bold");
    } else if (k === "i") {
      e.preventDefault();
      applyFormat("italic");
    } else if (k === "z" && !e.shiftKey) {
      e.preventDefault();
      handleUndo();
    } else if ((k === "z" && e.shiftKey) || k === "y") {
      e.preventDefault();
      handleRedo();
    }
  };

  const jumpToSection = (sectionIndex: number) => {
    const el = editorRef.current;
    if (!el) return;
    const blocks = Array.from(el.children) as HTMLElement[];
    const target = blocks[sectionIndex];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      setActiveOutlineIdx(sectionIndex);
      setMobilePane("EDITOR");
    } else {
      el.focus();
      setMobilePane("EDITOR");
    }
  };

  const handleRunAiAction = async (
    action: SopAiActionId,
    sectionHint?: string,
    overrideText?: string,
    userContextNote?: string,
  ) => {
    setAiBusy(action);
    setAiError(null);
    setRightTab("AI");
    setRightOpen(true);
    setMobilePane("ASSISTANT");

    // Capture rich HTML of selection if a DOM range is active so bold/italic/lists/headings survive
    let selectionHtml = "";
    if (!overrideText && savedRangeRef.current) {
      const container = document.createElement("div");
      container.appendChild(savedRangeRef.current.cloneContents());
      selectionHtml = container.innerHTML.trim();
    }

    const hasSelection = Boolean(overrideText ? savedRangeRef.current : selectedPlainText.trim());
    let matchedSectionHtml = "";
    if (!hasSelection && sectionHint && action !== "add_missing_section") {
      const sections = extractSectionsFromNodes(markdownOrHtmlToNodes(content));
      const matched = sections.find(
        (s) => s.title.trim().toLowerCase() === sectionHint.trim().toLowerCase(),
      );
      if (matched?.html) matchedSectionHtml = matched.html;
    }

    const isSectionReplace = Boolean(matchedSectionHtml);
    const targetSlice =
      overrideText ||
      selectionHtml ||
      selectedPlainText.trim() ||
      matchedSectionHtml ||
      content;
    const scope =
      action === "add_missing_section" || isSectionReplace
        ? "section"
        : hasSelection
        ? "selection"
        : "full_document";

    try {
      const res = await fetch(`/api/sop/${encodeURIComponent(initialSop.id)}/ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          selectedText: targetSlice,
          fullContent: content,
          sectionTitle: sectionHint,
          scope,
          userContextNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI request failed.");

      setAiSuggestion({
        action,
        original: data.original,
        suggested: data.suggested,
        originalHtml: data.originalHtml,
        suggestedHtml: data.suggestedHtml,
        explanation: data.explanation,
        preservationCheck: data.preservationCheck,
        start: 0,
        end: 0,
        isFullDoc: !hasSelection && !isSectionReplace,
        isSectionReplace,
        sectionTitle: sectionHint,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to run AI action.");
    } finally {
      setAiBusy(null);
    }
  };

  const handleAcceptSuggestion = () => {
    if (!aiSuggestion) return;
    setAiError(null);
    const htmlPayload = aiSuggestion.suggestedHtml || toEditorHtml(aiSuggestion.suggested);

    try {
      if (aiSuggestion.action === "add_missing_section") {
        // Insert before Conclusion if present so Conclusion remains the final section
        const conclMatch = content.match(/<h[1-3][^>]*>\s*(?:Conclusion|Closing|Summary)\s*<\/h[1-3]>/i);
        const nextHtml =
          conclMatch && conclMatch.index !== undefined
            ? `${content.slice(0, conclMatch.index)}${htmlPayload}${content.slice(conclMatch.index)}`
            : `${content.trim()}${htmlPayload}`;
        pushHistory(nextHtml, true);
      } else if (aiSuggestion.isSectionReplace && aiSuggestion.sectionTitle) {
        const replaced = replaceSectionInNodes(
          markdownOrHtmlToNodes(content),
          aiSuggestion.sectionTitle,
          markdownOrHtmlToNodes(htmlPayload),
        );
        const nextHtml = replaced.replaced
          ? structuredNodesToHtml(replaced.updatedNodes)
          : htmlPayload;
        void persistSave(`Auto-snapshot before updating ${aiSuggestion.sectionTitle}`, content);
        pushHistory(nextHtml, true);
      } else if (
        !aiSuggestion.isFullDoc &&
        savedRangeRef.current &&
        editorRef.current &&
        editorRef.current.contains(savedRangeRef.current.commonAncestorContainer)
      ) {
        let rangeApplied = false;
        try {
          const range = savedRangeRef.current;
          range.deleteContents();
          const temp = document.createElement("div");
          temp.innerHTML = htmlPayload;
          const frag = document.createDocumentFragment();
          if (temp.childElementCount === 1 && temp.firstElementChild?.tagName === "P") {
            const innerNodes = Array.from(temp.firstElementChild.childNodes);
            for (const n of innerNodes) frag.appendChild(n);
          } else {
            while (temp.firstChild) frag.appendChild(temp.firstChild);
          }
          range.insertNode(frag);
          pushHistory(editorRef.current.innerHTML, false);
          rangeApplied = true;
        } catch {
          rangeApplied = false;
        }
        if (!rangeApplied) {
          // Safe fallback if DOM selection spanned incompatible nodes
          const origHtml = aiSuggestion.originalHtml || "";
          if (origHtml && content.includes(origHtml)) {
            pushHistory(content.replace(origHtml, htmlPayload), true);
          } else {
            pushHistory(htmlPayload, true);
          }
        }
      } else if (!aiSuggestion.isFullDoc && aiSuggestion.originalHtml && content.includes(aiSuggestion.originalHtml)) {
        // Fallback when selection range was detached before clicking Accept
        pushHistory(content.replace(aiSuggestion.originalHtml, htmlPayload), true);
      } else {
        // Preserve a version snapshot of the previous content before applying full-document rewrite
        void persistSave("Auto-snapshot before AI document update", content);
        pushHistory(htmlPayload, true);
      }

      const label = SOP_AI_ACTIONS.find((a) => a.id === aiSuggestion.action)?.label || aiSuggestion.action;
      setSessionHistory((prev) => [
        { action: label, outcome: "Accepted", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
        ...prev.slice(0, 5),
      ]);
      setAiSuggestion(null);
      setCompareOpen(false);
      setSelectedPlainText("");
      savedRangeRef.current = null;
      setAppliedNotice("Applied revision to your SOP.");
      setTimeout(() => setAppliedNotice(null), 3500);
      // Refresh local format validation immediately so status counters reflect the edit
      const latestHtml = editorRef.current?.innerHTML || htmlPayload;
      if (validationReport) {
        setValidationReport(
          validateSopDocument(markdownOrHtmlToNodes(latestHtml), latestHtml, requirementsProfile),
        );
      }
    } catch (err) {
      setAiError(
        err instanceof Error
          ? `Could not apply suggestion: ${err.message}`
          : "Could not apply suggestion cleanly. Please try again.",
      );
    }
  };

  const handleRejectSuggestion = () => {
    if (!aiSuggestion) return;
    const label = SOP_AI_ACTIONS.find((a) => a.id === aiSuggestion.action)?.label || aiSuggestion.action;
    setSessionHistory((prev) => [
      { action: label, outcome: "Rejected", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
      ...prev.slice(0, 5),
    ]);
    setAiSuggestion(null);
  };

  const handleRunQualityAnalysis = async () => {
    setAnalyzing(true);
    setAiError(null);
    setRightTab("QUALITY");
    setRightOpen(true);
    setMobilePane("ASSISTANT");
    try {
      const res = await fetch(`/api/sop/${encodeURIComponent(initialSop.id)}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftContent: content,
          requirementsProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Format & quality check failed.");
      setValidationReport(data.validationReport);
      setQualityReport(data.qualityReport);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Format & quality check failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRequestExport = (format: "pdf" | "docx" | "txt") => {
    setExportOpen(false);
    if (format === "txt") {
      void handleExport("txt");
      return;
    }
    const nodes = markdownOrHtmlToNodes(content);
    const report = validateSopDocument(nodes, content, requirementsProfile);
    setValidationReport(report);
    setPreExportModal({ format, report });
  };

  const handleOpenFixFormatting = async () => {
    setRepairBusy(true);
    setAiError(null);
    try {
      const res = await fetch(
        `/api/sop/${encodeURIComponent(initialSop.id)}/repair-formatting`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ draftContent: content, requirementsProfile }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Formatting analysis failed.");
      setRepairPlan(data.plan);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Formatting analysis failed.");
    } finally {
      setRepairBusy(false);
    }
  };

  const handleApplyFormattingRepair = () => {
    if (!repairPlan || !repairPlan.hasRepairs) {
      setRepairPlan(null);
      return;
    }
    void persistSave("Auto-snapshot before Fix Formatting");
    pushHistory(repairPlan.repairedHtml, true);
    setSessionHistory((prev) => [
      {
        action: "Fix Formatting",
        outcome: "Accepted",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev.slice(0, 5),
    ]);
    setRepairPlan(null);
  };

  const handleOpenFixAll = async () => {
    setFixAllBusy(true);
    setAiError(null);
    try {
      const res = await fetch(`/api/sop/${encodeURIComponent(initialSop.id)}/fix-all`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftContent: content, requirementsProfile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Fix All analysis failed.");
      const plan = data.plan as SopFixAllPlan;
      setFixAllPlan(plan);
      setFixAllSelected(
        plan.items
          .filter(
            (i) =>
              i.status === "NEEDS_ATTENTION" &&
              (i.autoFixable || (Boolean(i.aiAction) && !i.requiresUserInfo)),
          )
          .map((i) => i.id),
      );
      setFixedIds([]);
      setIgnoredFixIds([]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Fix All analysis failed.");
    } finally {
      setFixAllBusy(false);
    }
  };

  const handleApplySingleFix = async (item: SopFixAllItem) => {
    if (item.requiresUserInfo) {
      setFixAllPlan(null);
      setMissingInfoModal({
        action: item.aiAction || "add_missing_section",
        sectionTitle: item.aiTargetSection,
        prompt:
          item.missingInfoPrompt ||
          "Provide your real background details so no facts are fabricated.",
        note: "",
      });
      return;
    }

    if (item.autoFixable || item.aiAction) {
      setFixAllBusy(true);
      try {
        const res = await fetch(`/api/sop/${encodeURIComponent(initialSop.id)}/fix-all`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draftContent: content,
            requirementsProfile,
            applySelectedIds: [item.id],
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to apply fix.");
        if (data.applied?.updatedHtml) {
          void persistSave(`Auto-snapshot before ${item.title}`);
          pushHistory(data.applied.updatedHtml, true);
          setFixedIds((prev) => [...prev, item.id]);
          setFixAllSelected((prev) => prev.filter((id) => id !== item.id));
        }
      } catch (err) {
        setAiError(err instanceof Error ? err.message : "Failed to apply fix.");
      } finally {
        setFixAllBusy(false);
      }
    }
  };

  const handleApplySelectedFixes = async () => {
    if (!fixAllPlan || fixAllSelected.length === 0) return;
    setFixAllBusy(true);
    try {
      const res = await fetch(`/api/sop/${encodeURIComponent(initialSop.id)}/fix-all`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftContent: content,
          requirementsProfile,
          applySelectedIds: fixAllSelected,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to apply selected fixes.");
      if (data.applied?.updatedHtml) {
        void persistSave("Auto-snapshot before Apply All Selected Fixes");
        pushHistory(data.applied.updatedHtml, true);
        setFixedIds((prev) => [...prev, ...(data.applied.appliedIds || [])]);
        setSessionHistory((prev) => [
          {
            action: `Fix All (${(data.applied.appliedIds || []).length} applied)`,
            outcome: "Accepted",
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
          ...prev.slice(0, 5),
        ]);
      }
      setFixAllPlan(null);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to apply selected fixes.");
    } finally {
      setFixAllBusy(false);
    }
  };

  const handleExport = async (format: "pdf" | "docx" | "txt") => {
    setExporting(format);
    setExportOpen(false);
    setAiError(null);
    try {
      await persistSave();
      const res = await fetch(
        `/api/sop/${encodeURIComponent(initialSop.id)}/export?format=${format}`
      );
      if (!res.ok) throw new Error(`Failed to export ${format.toUpperCase()}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const safeName =
        (title || "statement-of-purpose")
          .toLowerCase()
          .replace(/[^a-z0-9-_]+/g, "-")
          .replace(/^-|-$/g, "") || "sop";
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeName}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(null);
    }
  };

  const displayedAiActions = useMemo(() => {
    const hasSel = Boolean(selectedText);
    return SOP_AI_ACTIONS.filter((a) =>
      hasSel ? SELECTION_ACTIONS.has(a.id) : !SELECTION_ACTIONS.has(a.id) || a.id === "improve_writing"
    );
  }, [selectedText]);

  return (
    <div className="min-h-screen bg-[#F5F3F0] text-[#1F1717] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E6DFD8] px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            aria-label={leftOpen ? "Collapse outline panel" : "Expand outline panel"}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[#5C4D4B] hover:bg-[#F5F3F0] cursor-pointer"
          >
            {leftOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <Link
            href="/dashboard/sop-builder"
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5C4D4B] hover:bg-[#F5F3F0] hover:text-[#1F1717] inline-flex items-center gap-1 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Library</span>
          </Link>

          <span className="text-[#DCD3CC] hidden sm:inline">/</span>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Document title"
            className="font-heading text-sm font-semibold text-[#1F1717] bg-transparent border border-transparent hover:border-[#E6DFD8] focus:border-[#7A0F1F] rounded-md px-2 py-1 focus:outline-none min-w-[140px] max-w-[280px]"
          />

          <span className="text-[11px] text-[#7A6B69] hidden md:inline-flex items-center gap-1">
            {saveState === "SAVING" && (
              <>
                <Loader2 className="w-3 h-3 animate-spin text-[#7A0F1F]" /> Saving
              </>
            )}
            {saveState === "SAVED" && (
              <>
                <CheckCircle2 className="w-3 h-3 text-emerald-700" /> Saved{" "}
                {new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </>
            )}
            {saveState === "ERROR" && (
              <button
                type="button"
                onClick={() => void persistSave()}
                className="text-red-700 underline inline-flex items-center gap-1 cursor-pointer"
              >
                <AlertCircle className="w-3 h-3" /> Retry save
              </button>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as SopStatus)}
            aria-label="Document status"
            className="min-h-[32px] rounded-lg border border-[#DCD3CC] bg-white px-2.5 text-xs font-medium text-[#1F1717]"
          >
            <option value="DRAFT">Draft</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="FINAL">Completed</option>
          </select>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            title="Configure SOP Format Requirements"
            className="hidden xl:inline-flex min-h-[32px] px-2.5 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#7A6B69]" />
            <span>Format Rules</span>
          </button>

          <button
            type="button"
            disabled={analyzing}
            onClick={() => void handleRunQualityAnalysis()}
            title="Analyze SOP structure, formatting, word count, and writing quality"
            className="inline-flex min-h-[32px] px-2.5 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {analyzing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7A0F1F]" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-[#7A0F1F]" />
            )}
            <span>Analyze SOP</span>
          </button>

          <button
            type="button"
            disabled={repairBusy}
            onClick={() => void handleOpenFixFormatting()}
            title="Repair paragraph breaks, headings, lists, and spacing without rewriting your story"
            className="inline-flex min-h-[32px] px-2.5 rounded-lg border border-[#7A0F1F]/40 bg-[#FAF9F7] hover:border-[#7A0F1F] text-xs font-medium text-[#7A0F1F] items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {repairBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wrench className="w-3.5 h-3.5" />
            )}
            <span>Fix Formatting</span>
          </button>

          <button
            type="button"
            disabled={fixAllBusy}
            onClick={() => void handleOpenFixAll()}
            title="Review and fix all formatting, structure, writing, and requirement issues"
            className="inline-flex min-h-[32px] px-2.5 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {fixAllBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7A0F1F]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#7A0F1F]" />
            )}
            <span>Fix All Issues</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIdx <= 0}
            title="Undo last change"
            className="hidden sm:inline-flex min-h-[32px] px-2.5 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            title="Preview formatted SOP"
            className="hidden sm:inline-flex min-h-[32px] px-2.5 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#5C4D4B]" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() => void persistSave("Manual checkpoint")}
            className="hidden lg:inline-flex min-h-[32px] px-3 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] items-center cursor-pointer"
          >
            Save Version
          </button>

          {/* Compact Export Menu */}
          <div className="relative">
            <button
              type="button"
              disabled={Boolean(exporting)}
              onClick={() => setExportOpen((v) => !v)}
              className="min-h-[32px] px-3 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Export</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-lg border border-[#E6DFD8] bg-white shadow-md py-1 z-40 text-xs">
                <button
                  type="button"
                  onClick={() => handleRequestExport("pdf")}
                  className="w-full text-left px-3 py-2 hover:bg-[#FAF9F7] text-[#1F1717] font-medium cursor-pointer"
                >
                  Export PDF (.pdf)
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestExport("docx")}
                  className="w-full text-left px-3 py-2 hover:bg-[#FAF9F7] text-[#1F1717] font-medium cursor-pointer"
                >
                  Export Word (.docx)
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestExport("txt")}
                  className="w-full text-left px-3 py-2 hover:bg-[#FAF9F7] text-[#5C4D4B] cursor-pointer"
                >
                  Download Text (.txt)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            aria-label={rightOpen ? "Collapse AI assistant" : "Expand AI assistant"}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[#5C4D4B] hover:bg-[#F5F3F0] cursor-pointer"
          >
            {rightOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Pane Tabs */}
      <div className="lg:hidden bg-white border-b border-[#E6DFD8] px-3 py-2 flex items-center gap-1.5">
        {(["OUTLINE", "EDITOR", "ASSISTANT"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobilePane(tab)}
            className={`flex-1 min-h-[34px] rounded-lg text-xs font-medium cursor-pointer ${
              mobilePane === tab
                ? "bg-[#1F1717] text-white"
                : "bg-[#FAF9F7] text-[#5C4D4B] border border-[#E6DFD8]"
            }`}
          >
            {tab === "OUTLINE" ? "Outline" : tab === "EDITOR" ? "Document" : "AI Assistant"}
          </button>
        ))}
      </div>

      {/* 3-Column Workspace */}
      <div
        className={`flex-1 grid grid-cols-1 ${
          leftOpen && rightOpen
            ? "lg:grid-cols-[240px_minmax(0,1fr)_330px]"
            : leftOpen
              ? "lg:grid-cols-[240px_minmax(0,1fr)]"
              : rightOpen
                ? "lg:grid-cols-[minmax(0,1fr)_330px]"
                : "lg:grid-cols-[minmax(0,1fr)]"
        }`}
      >
        {/* LEFT PANEL — Document Navigation */}
        {(leftOpen || mobilePane === "OUTLINE") && (
          <aside
            className={`border-r border-[#E6DFD8] bg-white p-4 space-y-6 overflow-y-auto ${
              mobilePane === "OUTLINE" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6B69]">
                Document Outline
              </p>
              <nav aria-label="Document outline" className="space-y-0.5">
                {outline.map((sec, idx) => {
                  const paragraphCount = content.split(/<\/p>/i).length - 1;
                  const present = idx < paragraphCount;
                  const isActive = activeSectionKey === sec.key;
                  return (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => jumpToSection(idx)}
                      className={`w-full text-left rounded-lg px-2.5 py-2 text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isActive
                          ? "bg-[#FAF9F7] text-[#7A0F1F] font-semibold border border-[#E6DFD8]"
                          : "text-[#5C4D4B] hover:bg-[#FAF9F7] hover:text-[#1F1717]"
                      }`}
                    >
                      <span className="truncate">{sec.title}</span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          present ? "bg-emerald-600" : "bg-[#DCD3CC]"
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#EFE9E3] text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6B69]">
                Application Target
              </p>
              <input
                type="text"
                value={targetUniversity}
                onChange={(e) => setTargetUniversity(e.target.value)}
                placeholder="University / Institution"
                className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={targetProgram}
                onChange={(e) => setTargetProgram(e.target.value)}
                placeholder="Program / Role"
                className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5 text-xs"
              />
              <label className="block space-y-1">
                <span className="text-[11px] text-[#5C4D4B]">Word Limit</span>
                <input
                  type="number"
                  value={wordLimit}
                  min={250}
                  max={3000}
                  onChange={(e) => setWordLimit(Number(e.target.value) || 1000)}
                  className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5 text-xs"
                />
              </label>
            </div>

            <div className="space-y-2 pt-4 border-t border-[#EFE9E3]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6B69] inline-flex items-center gap-1">
                <History className="w-3.5 h-3.5" /> Versions
              </p>
              {versions.length === 0 ? (
                <p className="text-[11px] text-[#7A6B69]">No saved versions yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {versions.slice(0, 6).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        pushHistory(toEditorHtml(v.content), true);
                        setMobilePane("EDITOR");
                      }}
                      className="w-full text-left rounded-lg border border-[#E6DFD8] hover:border-[#7A0F1F] p-2 text-[11px] space-y-0.5 cursor-pointer"
                    >
                      <div className="flex justify-between font-semibold text-[#1F1717]">
                        <span>v{v.versionNumber}</span>
                        <span>{v.wordCount}w</span>
                      </div>
                      <p className="text-[#5C4D4B] truncate">{v.note || "Snapshot"}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* CENTER PANEL — Focused Paper-Like Document Editor */}
        <main
          className={`p-4 sm:p-8 overflow-y-auto flex flex-col items-center ${
            mobilePane === "EDITOR" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Compact Formatting Toolbar & Metadata */}
          <div className="w-full max-w-[740px] mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6DFD8] bg-white px-3 py-1.5">
            <div className="flex flex-wrap items-center gap-0.5">
              <ToolbarBtn onClick={() => applyFormat("bold")} label="Bold (Ctrl+B)">
                <Bold className="w-3.5 h-3.5" />
              </ToolbarBtn>
              <ToolbarBtn onClick={() => applyFormat("italic")} label="Italic (Ctrl+I)">
                <Italic className="w-3.5 h-3.5" />
              </ToolbarBtn>
              <ToolbarBtn onClick={() => applyFormat("underline")} label="Underline">
                <Underline className="w-3.5 h-3.5" />
              </ToolbarBtn>
              <span className="w-px h-4 bg-[#E6DFD8] mx-1" />
              <ToolbarBtn onClick={() => applyFormat("heading")} label="Section Heading">
                <Heading2 className="w-3.5 h-3.5" />
              </ToolbarBtn>
              <ToolbarBtn onClick={() => applyFormat("ul")} label="Bullet List">
                <List className="w-3.5 h-3.5" />
              </ToolbarBtn>
              <ToolbarBtn onClick={() => applyFormat("ol")} label="Numbered List">
                <ListOrdered className="w-3.5 h-3.5" />
              </ToolbarBtn>
              <span className="w-px h-4 bg-[#E6DFD8] mx-1" />
              <ToolbarBtn onClick={handleUndo} disabled={historyIdx <= 0} label="Undo (Ctrl+Z)">
                <Undo2 className="w-3.5 h-3.5" />
              </ToolbarBtn>
              <ToolbarBtn onClick={handleRedo} disabled={historyIdx >= history.length - 1} label="Redo">
                <Redo2 className="w-3.5 h-3.5" />
              </ToolbarBtn>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-[#5C4D4B] tabular-nums">
              <span className={wordCount > wordLimit ? "text-red-700 font-semibold" : ""}>
                <strong className="text-[#1F1717]">{wordCount}</strong> / {wordLimit} words
              </span>
              <span className="hidden sm:inline">{charCount} chars</span>
            </div>
          </div>

          {/* Paper Surface */}
          <div className="w-full max-w-[740px] bg-white rounded-lg border border-[#E6DFD8] px-6 py-8 sm:px-14 sm:py-12 space-y-5">
            <div className="border-b border-[#EFE9E3] pb-4">
              <h1 className="font-serif text-2xl font-semibold text-[#1F1717] tracking-tight">
                {title}
              </h1>
              {(targetUniversity || targetProgram) && (
                <p className="text-xs text-[#5C4D4B] mt-1">
                  {[targetProgram, targetUniversity].filter(Boolean).join(" — ")}
                </p>
              )}
            </div>

            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label="Statement of Purpose editor"
              onInput={(e) => pushHistory(e.currentTarget.innerHTML, false)}
              onMouseUp={handleSelectText}
              onKeyUp={handleSelectText}
              onKeyDown={handleEditorKeyDown}
              className="w-full min-h-[600px] bg-transparent font-serif text-[15.5px] leading-[1.85] text-[#1F1717] focus:outline-none [&_p]:mb-4 [&_h1]:font-sans [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mt-6 [&_h1]:mb-2 [&_h2]:font-sans [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:font-sans [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-5 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4"
            />
          </div>
        </main>

        {/* RIGHT PANEL — Contextual AI Writing Assistant & Quality Review */}
        {(rightOpen || mobilePane === "ASSISTANT") && (
          <aside
            className={`border-l border-[#E6DFD8] bg-white p-4 space-y-4 overflow-y-auto ${
              mobilePane === "ASSISTANT" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1F1717]">SOP Assistant &amp; Analysis</h2>
              <p className="text-[11px] text-[#5C4D4B]">
                Analyze formatting, apply fixes, and refine paragraphs in one place.
              </p>
            </div>

            {appliedNotice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{appliedNotice}</span>
              </div>
            )}

            {aiError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                {aiError}
              </div>
            )}

            <div className="space-y-4">
              <div className="rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] px-3 py-2 text-[11px] text-[#5C4D4B]">
                {selectedText ? (
                  <span>
                    <strong className="text-[#7A0F1F]">Selection active</strong> ({countWords(selectedText)} words) — actions apply to selection.
                  </span>
                ) : (
                  <span>
                    Document mode. Highlight any paragraph in the editor for selection-specific edits.
                  </span>
                )}
              </div>

              {/* Comparison Preview Card */}
                {aiSuggestion && (
                  <div className="rounded-lg border border-[#7A0F1F]/30 bg-[#FAF9F7] p-3.5 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#7A0F1F] inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> Suggested Revision
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleRunAiAction(
                            aiSuggestion.action,
                            aiSuggestion.sectionTitle,
                            aiSuggestion.original
                          )
                        }
                        className="text-[11px] font-medium text-[#5C4D4B] hover:text-[#1F1717] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Try again
                      </button>
                    </div>
                    <p className="text-[11px] text-[#5C4D4B] leading-relaxed">
                      {aiSuggestion.explanation}
                    </p>
                    <div className="space-y-2">
                      {aiSuggestion.preservationCheck && (
                        <div
                          className={`rounded-md px-2.5 py-1.5 text-[10px] border ${
                            aiSuggestion.preservationCheck.passed
                              ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                              : "border-amber-200 bg-amber-50 text-amber-900"
                          }`}
                        >
                          Structure: {aiSuggestion.preservationCheck.afterParagraphs} para ·{" "}
                          {aiSuggestion.preservationCheck.afterHeadings} headings ·{" "}
                          {aiSuggestion.preservationCheck.afterLists} lists
                          {aiSuggestion.preservationCheck.warnings.length > 0 && (
                            <p className="mt-0.5 font-medium">
                              {aiSuggestion.preservationCheck.warnings[0]}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="rounded-md bg-white border border-[#E6DFD8] p-2.5">
                        <p className="text-[10px] font-semibold uppercase text-[#7A6B69] mb-1">
                          Original
                        </p>
                        {aiSuggestion.originalHtml ? (
                          <div
                            className="text-[11px] text-[#5C4D4B] max-h-28 overflow-y-auto prose prose-xs max-w-none"
                            dangerouslySetInnerHTML={{ __html: aiSuggestion.originalHtml }}
                          />
                        ) : (
                          <p className="text-[11px] text-[#5C4D4B] line-clamp-4 whitespace-pre-wrap">
                            {aiSuggestion.original}
                          </p>
                        )}
                      </div>
                      <div className="rounded-md bg-white border border-emerald-200 p-2.5">
                        <p className="text-[10px] font-semibold uppercase text-emerald-800 mb-1">
                          Suggested revision
                        </p>
                        {aiSuggestion.suggestedHtml ? (
                          <div
                            className="text-[11px] text-[#1F1717] max-h-48 overflow-y-auto prose prose-xs max-w-none"
                            dangerouslySetInnerHTML={{ __html: aiSuggestion.suggestedHtml }}
                          />
                        ) : (
                          <p className="text-[11px] text-[#1F1717] whitespace-pre-wrap max-h-48 overflow-y-auto">
                            {aiSuggestion.suggested}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={handleRejectSuggestion}
                        className="min-h-[34px] rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium text-[#1F1717] cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareOpen(true)}
                        className="min-h-[34px] rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium text-[#1F1717] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Columns2 className="w-3 h-3" /> Compare
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAcceptSuggestion()}
                        className="min-h-[34px] rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                    </div>
                  </div>
                )}

                {/* Unified SOP Analysis & Format Check */}
                <div className="pt-3 border-t border-[#EFE9E3] space-y-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={() => void handleRunQualityAnalysis()}
                      className="flex-1 min-h-[34px] rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {analyzing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {validationReport ? "Re-analyze SOP" : "Analyze SOP"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileOpen(true)}
                      className="min-h-[34px] px-2.5 rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium text-[#1F1717] cursor-pointer"
                      title="Edit Format Requirements"
                    >
                      Rules
                    </button>
                  </div>

                  {validationReport && (
                    <div className="space-y-2.5">
                      <div className="rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] p-3 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#1F1717]">Format &amp; Quality Check</span>
                          <span className="text-[11px] text-[#5C4D4B]">
                            {validationReport.wordCount} words · ~{validationReport.estimatedPages} pg
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[10px]">
                          <span className="rounded bg-emerald-50 text-emerald-800 px-1.5 py-0.5 font-medium">
                            {validationReport.passCount} Pass
                          </span>
                          <span className="rounded bg-amber-50 text-amber-900 px-1.5 py-0.5 font-medium">
                            {validationReport.attentionCount} Needs attention
                          </span>
                          <span className="rounded bg-stone-100 text-stone-700 px-1.5 py-0.5 font-medium">
                            {validationReport.notVerifiedCount} Not verified
                          </span>
                        </div>
                      </div>

                      {validationReport.wordCountStatus === "OVER_MAX" && (
                        <button
                          type="button"
                          disabled={Boolean(aiBusy)}
                          onClick={() => void handleRunAiAction("reduce_to_word_limit")}
                          className="w-full min-h-[34px] rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          Reduce to {validationReport.maxWordCount}-Word Limit
                        </button>
                      )}

                      {validationReport.groups.map((group) => (
                        <div
                          key={group.key}
                          className="rounded-lg border border-[#E6DFD8] p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#1F1717]">{group.label}</span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                group.status === "PASS"
                                  ? "bg-emerald-50 text-emerald-800"
                                  : group.status === "NOT_VERIFIED"
                                  ? "bg-stone-100 text-stone-700"
                                  : "bg-amber-50 text-amber-900"
                              }`}
                            >
                              {group.status === "PASS"
                                ? "Pass"
                                : group.status === "NOT_VERIFIED"
                                ? "Not verified"
                                : "Needs attention"}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5C4D4B]">{group.summary}</p>

                          {group.issues.map((issue) => (
                            <div
                              key={issue.id}
                              className="rounded-md bg-[#FAF9F7] border border-[#E6DFD8] p-2.5 space-y-1"
                            >
                              <p className="text-[11px] font-semibold text-[#1F1717]">{issue.title}</p>
                              <p className="text-[11px] text-[#5C4D4B]">{issue.whatIsWrong}</p>
                              <p className="text-[11px] text-[#1F1717]">Fix: {issue.suggestedFix}</p>
                              {issue.aiAction && (
                                <button
                                  type="button"
                                  disabled={Boolean(aiBusy)}
                                  onClick={() => {
                                    if (issue.requiresUserInfo) {
                                      setMissingInfoModal({
                                        action: issue.aiAction!,
                                        sectionTitle: issue.aiTargetSection,
                                        prompt:
                                          issue.missingInfoPrompt ||
                                          "Share your real details so AI does not fabricate any facts.",
                                        note: "",
                                      });
                                    } else {
                                      void handleRunAiAction(issue.aiAction!, issue.aiTargetSection);
                                    }
                                  }}
                                  className="mt-1 text-[11px] font-medium text-[#7A0F1F] hover:underline cursor-pointer"
                                >
                                  Preview AI Fix &rarr;
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Contextual Action List */}
                <div className="pt-3 border-t border-[#EFE9E3] space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6B69]">
                    Writing Actions
                  </p>
                  {displayedAiActions.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      disabled={Boolean(aiBusy)}
                      onClick={() => void handleRunAiAction(act.id)}
                      className="w-full text-left rounded-lg border border-[#E6DFD8] hover:border-[#7A0F1F] px-3 py-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#1F1717]">{act.label}</span>
                        {aiBusy === act.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7A0F1F]" />
                        ) : (
                          <Wand2 className="w-3.5 h-3.5 text-[#7A6B69]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#5C4D4B] mt-0.5">{act.description}</p>
                    </button>
                  ))}
                </div>

                {sessionHistory.length > 0 && (
                  <div className="pt-3 border-t border-[#EFE9E3] space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6B69]">
                      Session Activity
                    </p>
                    {sessionHistory.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[11px] text-[#5C4D4B]">
                        <span className="truncate">{item.action}</span>
                        <span>{item.outcome} • {item.time}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
          </aside>
        )}
      </div>

      {/* Side-by-Side Compare Changes Modal */}
      {compareOpen && aiSuggestion && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E6DFD8] max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6DFD8] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#1F1717]">Compare Changes Side by Side</h3>
                <p className="text-xs text-[#5C4D4B]">{aiSuggestion.explanation}</p>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#5C4D4B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E6DFD8] overflow-y-auto flex-1">
              <div className="p-5 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6B69]">
                  Original
                </p>
                <div
                  className="text-sm text-[#5C4D4B] prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{
                    __html: aiSuggestion.originalHtml || toEditorHtml(aiSuggestion.original),
                  }}
                />
              </div>
              <div className="p-5 space-y-2 bg-emerald-50/20">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                  Suggested Revision
                </p>
                <div
                  className="text-sm text-[#1F1717] prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{
                    __html: aiSuggestion.suggestedHtml || toEditorHtml(aiSuggestion.suggested),
                  }}
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-[#E6DFD8] flex items-center justify-between gap-3 bg-[#FAF9F7]">
              {aiSuggestion.preservationCheck ? (
                <span className="text-xs text-[#5C4D4B]">
                  {aiSuggestion.preservationCheck.afterParagraphs} paragraphs ·{" "}
                  {aiSuggestion.preservationCheck.afterHeadings} headings ·{" "}
                  {aiSuggestion.preservationCheck.afterLists} lists
                </span>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleRejectSuggestion();
                    setCompareOpen(false);
                  }}
                  className="min-h-[34px] px-3 rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium text-[#1F1717] cursor-pointer"
                >
                  Reject Changes
                </button>
                <button
                  type="button"
                  onClick={() => void handleAcceptSuggestion()}
                  className="min-h-[34px] px-4 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Accept Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Format Requirements Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E6DFD8] max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6DFD8] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#1F1717]">Format Requirements Profile</h3>
                <p className="text-xs text-[#5C4D4B]">
                  Leave university-specific font/margin fields blank if unknown — we never guess or invent rules.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#5C4D4B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Target University</span>
                  <input
                    type="text"
                    value={requirementsProfile.targetUniversity}
                    onChange={(e) =>
                      setRequirementsProfile((p) => ({
                        ...p,
                        targetUniversity: e.target.value,
                        requirementsSource: "custom",
                      }))
                    }
                    placeholder="Not specified"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Target Program</span>
                  <input
                    type="text"
                    value={requirementsProfile.targetProgram}
                    onChange={(e) =>
                      setRequirementsProfile((p) => ({
                        ...p,
                        targetProgram: e.target.value,
                        requirementsSource: "custom",
                      }))
                    }
                    placeholder="Not specified"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Min Words</span>
                  <input
                    type="number"
                    value={requirementsProfile.minWordCount ?? ""}
                    onChange={(e) =>
                      setRequirementsProfile((p) => ({
                        ...p,
                        minWordCount: e.target.value ? Number(e.target.value) : null,
                        requirementsSource: "custom",
                      }))
                    }
                    placeholder="Not specified"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Max Words</span>
                  <input
                    type="number"
                    value={requirementsProfile.maxWordCount ?? ""}
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      setRequirementsProfile((p) => ({
                        ...p,
                        maxWordCount: val,
                        requiredWordCount: val,
                        requirementsSource: "custom",
                      }));
                      if (val) setWordLimit(val);
                    }}
                    placeholder="Not specified"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Page Limit</span>
                  <input
                    type="number"
                    step="0.5"
                    value={requirementsProfile.pageLimit ?? ""}
                    onChange={(e) =>
                      setRequirementsProfile((p) => ({
                        ...p,
                        pageLimit: e.target.value ? Number(e.target.value) : null,
                        requirementsSource: "custom",
                      }))
                    }
                    placeholder="Not specified"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5"
                  />
                </label>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Font</span>
                  <input
                    type="text"
                    value={requirementsProfile.fontFamily ?? ""}
                    onChange={(e) =>
                      setRequirementsProfile((p) => ({
                        ...p,
                        fontFamily: e.target.value.trim() || null,
                        requirementsSource: "custom",
                      }))
                    }
                    placeholder="Not specified"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Size (pt)</span>
                  <input
                    type="number"
                    value={requirementsProfile.fontSizePt ?? ""}
                    onChange={(e) =>
                      setRequirementsProfile((p) => ({
                        ...p,
                        fontSizePt: e.target.value ? Number(e.target.value) : null,
                        requirementsSource: "custom",
                      }))
                    }
                    placeholder="11"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Spacing</span>
                  <input
                    type="number"
                    step="0.05"
                    value={requirementsProfile.lineSpacing ?? ""}
                    onChange={(e) =>
                      setRequirementsProfile((p) => ({
                        ...p,
                        lineSpacing: e.target.value ? Number(e.target.value) : null,
                        requirementsSource: "custom",
                      }))
                    }
                    placeholder="1.15"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#1F1717]">Margin (in)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={requirementsProfile.marginInches ?? ""}
                    onChange={(e) =>
                      setRequirementsProfile((p) => ({
                        ...p,
                        marginInches: e.target.value ? Number(e.target.value) : null,
                        requirementsSource: "custom",
                      }))
                    }
                    placeholder="1.0"
                    className="w-full rounded-lg border border-[#DCD3CC] px-2 py-1.5"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-[#1F1717]">Required Sections (comma-separated)</span>
                <input
                  type="text"
                  value={requirementsProfile.requiredSections.join(", ")}
                  onChange={(e) =>
                    setRequirementsProfile((p) => ({
                      ...p,
                      requiredSections: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                      requirementsSource: "custom",
                    }))
                  }
                  className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-[#1F1717]">Custom Institution Guidelines</span>
                <textarea
                  rows={2}
                  value={requirementsProfile.customInstructions}
                  onChange={(e) =>
                    setRequirementsProfile((p) => ({
                      ...p,
                      customInstructions: e.target.value,
                      requirementsSource: "custom",
                    }))
                  }
                  placeholder="Paste any official prompt or formatting instructions..."
                  className="w-full rounded-lg border border-[#DCD3CC] px-2.5 py-1.5"
                />
              </label>
            </div>
            <div className="px-5 py-3 border-t border-[#E6DFD8] flex justify-end gap-2 bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="min-h-[34px] px-3 rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  void persistSave();
                  void handleRunQualityAnalysis();
                }}
                className="min-h-[34px] px-4 rounded-lg bg-[#7A0F1F] text-white text-xs font-medium cursor-pointer"
              >
                Save &amp; Validate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-Export Format Check & Preview Modal */}
      {preExportModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E6DFD8] max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6DFD8] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#1F1717]">
                  Pre-Export Format Check ({preExportModal.format.toUpperCase()})
                </h3>
                <p className="text-xs text-[#5C4D4B]">
                  {preExportModal.report.wordCount} words · ~{preExportModal.report.estimatedPages} page(s) ·{" "}
                  {preExportModal.report.attentionCount} item(s) need attention
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreExportModal(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#5C4D4B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {preExportModal.report.blockingErrors.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-red-950">
                    Blocking Errors — Must Fix Before Export
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-red-900">
                    {preExportModal.report.blockingErrors.map((err) => (
                      <li key={err.id}>
                        <strong>{err.title}:</strong> {err.whatIsWrong}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {preExportModal.report.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-amber-950">
                    Non-Blocking Warnings &amp; Suggestions
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-amber-900">
                    {preExportModal.report.warnings.slice(0, 5).map((iss) => (
                      <li key={iss.id}>
                        {iss.title}: {iss.whatIsWrong}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] p-6">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6B69] mb-3">
                  Document Export Preview
                </p>
                <h4 className="text-base font-bold text-[#1F1717] mb-1">{title}</h4>
                {(targetProgram || targetUniversity) && (
                  <p className="text-xs text-[#5C4D4B] mb-4">
                    {[targetProgram, targetUniversity].filter(Boolean).join(" • ")}
                  </p>
                )}
                <div
                  className="prose prose-sm max-w-none text-[#1F1717] text-xs leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: content }}
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-[#E6DFD8] flex items-center justify-between bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => {
                  setPreExportModal(null);
                  setRightTab("QUALITY");
                  setRightOpen(true);
                }}
                className="min-h-[34px] px-3 rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium text-[#1F1717] cursor-pointer"
              >
                Fix Issues First
              </button>
              <button
                type="button"
                disabled={preExportModal.report.blockingErrors.length > 0}
                onClick={() => {
                  const fmt = preExportModal.format;
                  setPreExportModal(null);
                  void handleExport(fmt);
                }}
                className="min-h-[34px] px-4 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5" />
                {preExportModal.report.blockingErrors.length > 0
                  ? "Resolve Blocking Errors First"
                  : `Download ${preExportModal.format.toUpperCase()}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Missing User Information Modal (never fabricate facts) */}
      {missingInfoModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E6DFD8] max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#1F1717]">
              Provide Your Real Details{missingInfoModal.sectionTitle ? ` for "${missingInfoModal.sectionTitle}"` : ""}
            </h3>
            <p className="text-xs text-[#5C4D4B]">{missingInfoModal.prompt}</p>
            <textarea
              rows={4}
              value={missingInfoModal.note}
              onChange={(e) =>
                setMissingInfoModal((m) => (m ? { ...m, note: e.target.value } : null))
              }
              placeholder="Enter real courses, projects, goals, or context to include..."
              className="w-full rounded-lg border border-[#DCD3CC] p-2.5 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMissingInfoModal(null)}
                className="min-h-[34px] px-3 rounded-lg border border-[#DCD3CC] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const payload = missingInfoModal;
                  setMissingInfoModal(null);
                  void handleRunAiAction(
                    payload.action,
                    payload.sectionTitle,
                    undefined,
                    payload.note,
                  );
                }}
                className="min-h-[34px] px-4 rounded-lg bg-[#7A0F1F] text-white text-xs font-medium cursor-pointer"
              >
                Draft Preview
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Fix Formatting Plan Modal */}
      {repairPlan && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E6DFD8] max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6DFD8] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#1F1717]">Fix Formatting Plan</h3>
                <p className="text-xs text-[#5C4D4B]">
                  {repairPlan.summary} Your original wording is preserved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRepairPlan(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#5C4D4B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {repairPlan.issues.length === 0 ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                  No structural or paragraph formatting issues were detected. Headings, paragraphs, and spacing are already clean.
                </div>
              ) : (
                <>
                  <div className="rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] p-3 space-y-1.5 text-xs">
                    <p className="font-semibold text-[#1F1717]">
                      Detected Formatting Repairs ({repairPlan.issues.length})
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-[#5C4D4B]">
                      {repairPlan.issues.map((iss) => (
                        <li key={iss.id}>
                          <strong className="text-[#1F1717]">{iss.title}:</strong> {iss.explanation}
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] text-[#7A6B69] pt-1">
                      Before: {repairPlan.beforeStats.paragraphs} paragraphs · {repairPlan.beforeStats.headings} headings · {repairPlan.beforeStats.lists} lists → After: {repairPlan.afterStats.paragraphs} paragraphs · {repairPlan.afterStats.headings} headings · {repairPlan.afterStats.lists} lists
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-lg border border-[#E6DFD8] p-3">
                      <p className="text-[10px] font-semibold uppercase text-[#7A6B69] mb-2">
                        Current Document
                      </p>
                      <div
                        className="prose prose-xs max-w-none text-xs text-[#5C4D4B] max-h-64 overflow-y-auto"
                        dangerouslySetInnerHTML={{ __html: repairPlan.originalHtml }}
                      />
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/20 p-3">
                      <p className="text-[10px] font-semibold uppercase text-emerald-800 mb-2">
                        Repaired Formatting Preview
                      </p>
                      <div
                        className="prose prose-xs max-w-none text-xs text-[#1F1717] max-h-64 overflow-y-auto"
                        dangerouslySetInnerHTML={{ __html: repairPlan.repairedHtml }}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="px-5 py-3 border-t border-[#E6DFD8] flex justify-end gap-2 bg-[#FAF9F7]">
              <button
                type="button"
                onClick={() => setRepairPlan(null)}
                className="min-h-[34px] px-3 rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              {repairPlan.hasRepairs && (
                <button
                  type="button"
                  onClick={handleApplyFormattingRepair}
                  className="min-h-[34px] px-4 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Apply Formatting Repair
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fix All Review Interface Modal */}
      {fixAllPlan && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E6DFD8] max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6DFD8] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#1F1717]">SOP Review &amp; Corrections</h3>
                <p className="text-xs text-[#5C4D4B]">
                  {fixAllPlan.counts.needsAttention} item(s) need attention · {fixAllPlan.counts.unableToVerify} unable to verify · {fixAllPlan.counts.autoFixable} auto-fixable
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFixAllPlan(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#5C4D4B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {(["formatting", "structure", "writing", "requirements"] as const).map((cat) => {
                const catItems = fixAllPlan.items.filter((i) => i.category === cat);
                if (catItems.length === 0) return null;
                const catTitle =
                  cat === "formatting"
                    ? "Formatting"
                    : cat === "structure"
                    ? "Structure"
                    : cat === "writing"
                    ? "Writing"
                    : "Document Requirements";
                return (
                  <div key={cat} className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#7A6B69]">
                      {catTitle}
                    </h4>
                    {catItems.map((item) => {
                      const isFixed = fixedIds.includes(item.id);
                      const isIgnored = ignoredFixIds.includes(item.id);
                      const statusLabel = isFixed
                        ? "Fixed"
                        : isIgnored
                        ? "Ignored"
                        : item.status === "UNABLE_TO_VERIFY"
                        ? "Unable to verify"
                        : "Needs attention";
                      return (
                        <div
                          key={item.id}
                          className="rounded-lg border border-[#E6DFD8] p-3 flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="flex items-start gap-2.5">
                            {(item.autoFixable || (Boolean(item.aiAction) && !item.requiresUserInfo)) &&
                              item.status === "NEEDS_ATTENTION" &&
                              !isFixed &&
                              !isIgnored && (
                              <input
                                type="checkbox"
                                checked={fixAllSelected.includes(item.id)}
                                onChange={(e) =>
                                  setFixAllSelected((prev) =>
                                    e.target.checked
                                      ? [...prev, item.id]
                                      : prev.filter((x) => x !== item.id),
                                  )
                                }
                                className="mt-1 rounded border-[#DCD3CC]"
                              />
                            )}
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#1F1717]">{item.title}</span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                    isFixed
                                      ? "bg-emerald-50 text-emerald-800"
                                      : isIgnored || item.status === "UNABLE_TO_VERIFY"
                                      ? "bg-stone-100 text-stone-700"
                                      : "bg-amber-50 text-amber-900"
                                  }`}
                                >
                                  {statusLabel}
                                </span>
                                <span className="text-[10px] text-[#7A6B69]">
                                  {item.affectedSection}
                                </span>
                              </div>
                              <p className="text-[#5C4D4B]">{item.explanation}</p>
                              <p className="text-[#1F1717]">Suggested: {item.suggestedFix}</p>
                            </div>
                          </div>
                          {!isFixed && !isIgnored && item.status === "NEEDS_ATTENTION" && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setIgnoredFixIds((prev) => [...prev, item.id])}
                                className="px-2.5 py-1 rounded border border-[#DCD3CC] text-[11px] text-[#5C4D4B] cursor-pointer"
                              >
                                Ignore
                              </button>
                              {(item.autoFixable || item.aiAction) && (
                                <button
                                  type="button"
                                  disabled={fixAllBusy}
                                  onClick={() => void handleApplySingleFix(item)}
                                  className="px-2.5 py-1 rounded bg-[#7A0F1F] text-white text-[11px] font-medium cursor-pointer"
                                >
                                  Apply
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="px-5 py-3 border-t border-[#E6DFD8] flex items-center justify-between bg-[#FAF9F7]">
              <span className="text-xs text-[#5C4D4B]">
                An automatic version snapshot is saved before applying fixes.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFixAllPlan(null)}
                  className="min-h-[34px] px-3 rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={fixAllBusy || fixAllSelected.length === 0}
                  onClick={() => void handleApplySelectedFixes()}
                  className="min-h-[34px] px-4 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                >
                  <Check className="w-3.5 h-3.5" /> Apply All Selected Fixes ({fixAllSelected.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clean Document Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E6DFD8] max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6DFD8] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#1F1717]">Document Preview</h3>
                <p className="text-xs text-[#5C4D4B]">{wordCount} words</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#5C4D4B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-8 overflow-y-auto bg-[#FAF9F7]">
              <div className="bg-white border border-[#E6DFD8] p-8 max-w-2xl mx-auto">
                <h2 className="text-lg font-bold text-[#1F1717] mb-1">{title}</h2>
                {(targetProgram || targetUniversity) && (
                  <p className="text-xs text-[#5C4D4B] mb-5">
                    {[targetProgram, targetUniversity].filter(Boolean).join(" • ")}
                  </p>
                )}
                <div
                  className="prose prose-sm max-w-none text-[#1F1717] leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: content }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolbarBtn({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="min-h-[30px] min-w-[30px] rounded-md text-[#5C4D4B] hover:bg-[#F5F3F0] hover:text-[#1F1717] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
    >
      {children}
    </button>
  );
}
