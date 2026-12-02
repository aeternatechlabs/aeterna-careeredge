"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Briefcase,
  Check,
  CheckCircle2,
  Copy,
  Download,
  History,
  Loader2,
  Maximize2,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  DEFAULT_STYLE_CONFIG,
  RESUME_TEMPLATES,
  getTemplatePreset,
} from "@/lib/resume/templates";
import type {
  FullResumeData,
  ResumeSection,
  ResumeTemplateId,
  SectionType,
} from "@/lib/resume/types";
import { ResumePreview } from "@/app/resume/builder/components/resume-preview";
import { VersionHistoryModal } from "@/app/resume/builder/components/version-history-modal";
import type { ResumeAssistSuggestion } from "@/app/api/resume/studio/assist/route";
import {
  buildFriendlyStudioError,
  StudioErrorModal,
  type StudioPopupError,
} from "@/components/resume/studio/studio-error-modal";
import { evaluateResumeQuality } from "@/components/resume/studio/studio-quality-checks";

const SUGGESTED_PROMPTS = [
  "Improve my professional summary.",
  "Make my experience sound more impactful.",
  "Improve my project descriptions.",
  "Optimize my resume for ATS readability.",
  "Highlight my strongest skills.",
  "Make my resume suitable for a fresher role.",
  "Tailor my resume to a specific job description.",
  "Shorten my resume to one page.",
];

const GALLERY_TEMPLATE_IDS: ResumeTemplateId[] = [
  "ats-classic",
  "standard-modern",
  "minimal-elegant",
  "graduate-fresher",
  "tech-minimal",
  "creative-portfolio",
  "academic-clinical",
  "corporate-professional",
];

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  suggestions?: ResumeAssistSuggestion[];
  decisionById?: Record<string, "applied" | "rejected">;
  missingQualifications?: string[];
  isError?: boolean;
  promptForRetry?: string;
}

interface StudioWorkspaceProps {
  resumeId: string;
  initialTitle: string;
  initialData: FullResumeData;
  onExitToSaved: () => void;
}

export function StudioWorkspace({
  resumeId,
  initialTitle,
  initialData,
  onExitToSaved,
}: StudioWorkspaceProps) {
  const [title, setTitle] = useState(initialTitle);
  const [resumeData, setResumeData] = useState<FullResumeData>(initialData);
  const [undoStack, setUndoStack] = useState<FullResumeData[]>([]);
  const [redoStack, setRedoStack] = useState<FullResumeData[]>([]);

  const [saveState, setSaveState] = useState<"saved" | "saving" | "unsaved" | "error">("saved");
  const [activeSectionKey, setActiveSectionKey] = useState<string>("contact");
  const [rightPanelTab, setRightPanelTab] = useState<"ai" | "checks">("ai");
  const [mobileTab, setMobileTab] = useState<"sections" | "preview" | "ai">("preview");
  const [zoom, setZoom] = useState(65);
  const [isFullPreview, setIsFullPreview] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [isSavingVersion, setIsSavingVersion] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [versionNotice, setVersionNotice] = useState<string | null>(null);
  const [popupError, setPopupError] = useState<StudioPopupError | null>(null);

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    try {
      if (saveState === "unsaved") {
        await persistResume(title, resumeData);
      }
      const res = await fetch(`/api/resumes/${resumeId}/export-pdf`, {
        credentials: "include",
      });
      const contentType = res.headers.get("content-type") || "";
      if (res.ok && contentType.includes("application/pdf")) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        const safeName = (title || "resume").replace(/[^a-zA-Z0-9_-]+/g, "_");
        link.download = `${safeName}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        return;
      }
      const data = await res.json().catch(() => null);
      if (res.ok && data?.fallback === "CLIENT_PRINT" && data?.printUrl) {
        window.open(data.printUrl, "_blank", "noopener,noreferrer");
        return;
      }
      setPopupError(
        buildFriendlyStudioError(res.status, {
          error: data?.error || "Could not export PDF right now. Please try again.",
        })
      );
    } catch {
      setPopupError(
        buildFriendlyStudioError(500, {
          error: "Network error while exporting PDF. Please try again.",
        })
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const qualityChecks = useMemo(() => evaluateResumeQuality(resumeData), [resumeData]);
  const attentionCount = useMemo(
    () => qualityChecks.filter((c) => c.status === "attention").length,
    [qualityChecks]
  );

  const selectedSection = useMemo(
    () => resumeData.sections.find((s) => s.id === activeSectionKey) ?? null,
    [resumeData.sections, activeSectionKey]
  );

  const jumpToSection = (target?: SectionType | "contact") => {
    if (!target || target === "contact") {
      setActiveSectionKey("contact");
    } else {
      const found = resumeData.sections.find((s) => s.type === target);
      if (found) setActiveSectionKey(found.id);
    }
    setMobileTab("sections");
  };

  // AI Assistant state
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: "intro",
      role: "assistant",
      content:
        "Your resume is ready! I'm your AI resume assistant. Tell me what you'd like to improve, and I'll help you make your experience clearer, stronger, and more relevant to your career goals.",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [showJdBox, setShowJdBox] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idCounterRef = useRef(0);
  const nextId = (prefix: string) => `${prefix}_${++idCounterRef.current}`;

  const commitDataChange = (nextData: FullResumeData) => {
    setUndoStack((prev) => [...prev.slice(-19), resumeData]);
    setRedoStack([]);
    setResumeData(nextData);
    setSaveState("unsaved");
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, resumeData]);
    setUndoStack((u) => u.slice(0, -1));
    setResumeData(prev);
    setSaveState("unsaved");
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, resumeData]);
    setRedoStack((r) => r.slice(0, -1));
    setResumeData(next);
    setSaveState("unsaved");
  };

  const persistResume = async (targetTitle = title, targetData = resumeData) => {
    setSaveState("saving");
    try {
      const res = await fetch(`/api/resumes/${resumeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: targetTitle.trim() || "My Resume",
          targetRole: targetData.targetRole || null,
          templateId: targetData.style.templateId,
          structuredData: JSON.stringify(targetData),
          styleData: JSON.stringify(targetData.style),
        }),
      });
      setSaveState(res.ok ? "saved" : "error");
    } catch {
      setSaveState("error");
    }
  };

  const handleSaveVersionSnapshot = async () => {
    setIsSavingVersion(true);
    setVersionNotice(null);
    try {
      await persistResume(title, resumeData);
      const res = await fetch(`/api/resumes/${resumeId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          versionName: `Snapshot • ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
          changeNote: "Saved from AI Resume Studio",
        }),
      });
      setVersionNotice(res.ok ? "Version snapshot saved ✓" : "Could not save version snapshot.");
    } catch {
      setVersionNotice("Network error saving version.");
    } finally {
      setIsSavingVersion(false);
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    const res = await fetch(`/api/resumes/${resumeId}/versions/${versionId}/restore`, {
      method: "POST",
      credentials: "include",
    });
    const data = await res.json();
    if (res.ok && data?.resume?.structuredData) {
      try {
        const parsed = JSON.parse(data.resume.structuredData) as FullResumeData;
        commitDataChange(parsed);
        setShowVersions(false);
        setVersionNotice("Restored previous version ✓");
      } catch {
        setVersionNotice("Restored version could not be parsed.");
      }
    }
  };

  // Debounced autosave whenever resumeData or title changes
  useEffect(() => {
    if (saveState !== "unsaved") return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      void persistResume(title, resumeData);
    }, 1200);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeData, title, saveState]);

  const handleToggleFitToOnePage = () => {
    const nextFit = !Boolean(resumeData.style.page?.fitToOnePage);
    commitDataChange({
      ...resumeData,
      style: {
        ...resumeData.style,
        spacing: nextFit
          ? { ...resumeData.style.spacing, margins: "compact", sectionSpacing: 10, lineHeight: 1.3 }
          : { ...resumeData.style.spacing, margins: "standard", sectionSpacing: 16, lineHeight: 1.45 },
        page: {
          ...resumeData.style.page,
          fitToOnePage: nextFit,
        },
      },
    });
  };

  const handleTemplateSwitch = (newTemplateId: ResumeTemplateId) => {
    const preset = getTemplatePreset(newTemplateId);
    const nextData: FullResumeData = {
      ...resumeData,
      style: {
        ...DEFAULT_STYLE_CONFIG,
        ...resumeData.style,
        ...preset,
        templateId: newTemplateId,
        colors: {
          ...DEFAULT_STYLE_CONFIG.colors,
          ...(preset.colors || {}),
        },
        fonts: {
          ...DEFAULT_STYLE_CONFIG.fonts,
          ...(preset.fonts || {}),
        },
        fontSizes: {
          ...DEFAULT_STYLE_CONFIG.fontSizes,
          ...(preset.fontSizes || {}),
        },
        spacing: {
          ...DEFAULT_STYLE_CONFIG.spacing,
          ...(preset.spacing || {}),
        },
        layout: {
          ...DEFAULT_STYLE_CONFIG.layout,
          ...(preset.layout || {}),
        },
      },
    };
    commitDataChange(nextData);
  };

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || isSending) return;

    if (clean.toLowerCase().includes("job description") && !jobDescription.trim()) {
      setShowJdBox(true);
    }

    const userMsg: ChatTurn = {
      id: nextId("u"),
      role: "user",
      content: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setIsSending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/resume/studio/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        signal: controller.signal,
        body: JSON.stringify({
          resumeData,
          prompt: clean,
          jobDescription,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data?.ok) {
        const friendly = buildFriendlyStudioError(res.status, data, () => void sendPrompt(clean));
        setPopupError(friendly);
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("err"),
            role: "assistant",
            content: friendly.message,
            isError: true,
            promptForRetry: clean,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextId("a"),
          role: "assistant",
          content: data.assistantMessage,
          suggestions: data.suggestions || [],
          decisionById: {},
          missingQualifications: data.missingQualifications || [],
        },
      ]);
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("stop"),
            role: "assistant",
            content: "Generation stopped.",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("err"),
            role: "assistant",
            content: "Network error reaching AI assistant. Please retry.",
            isError: true,
            promptForRetry: clean,
          },
        ]);
      }
    } finally {
      abortRef.current = null;
      setIsSending(false);
    }
  };

  const applySuggestion = (msgId: string, sug: ResumeAssistSuggestion) => {
    const nextSections = resumeData.sections.map((sec) => {
      if (sec.id !== sug.sectionId) return sec;
      return {
        ...sec,
        entries: sec.entries.map((ent) => {
          if (sug.entryId && ent.id !== sug.entryId) return ent;
          if (sug.bulletId) {
            return {
              ...ent,
              bullets: ent.bullets.map((b) =>
                b.id === sug.bulletId ? { ...b, text: sug.suggestedText } : b
              ),
            };
          }
          if (sec.type === "summary" || ent.text !== undefined) {
            return { ...ent, text: sug.suggestedText };
          }
          return ent;
        }),
      };
    });

    commitDataChange({ ...resumeData, sections: nextSections });
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, decisionById: { ...(m.decisionById || {}), [sug.id]: "applied" } }
          : m
      )
    );
  };

  const rejectSuggestion = (msgId: string, sugId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, decisionById: { ...(m.decisionById || {}), [sugId]: "rejected" } }
          : m
      )
    );
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= resumeData.sections.length) return;
    const next = [...resumeData.sections];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    commitDataChange({ ...resumeData, sections: next });
  };

  const addCustomSection = () => {
    const newSec: ResumeSection = {
      id: nextId("sec_custom"),
      type: "custom" as SectionType,
      customTitle: "Additional Highlights",
      visible: true,
      entries: [
        {
          id: nextId("ent_custom"),
          title: "New Entry",
          subtitle: "",
          bullets: [],
          provenance: "STUDENT_INPUT",
        },
      ],
    };
    commitDataChange({
      ...resumeData,
      sections: [...resumeData.sections, newSec],
    });
    setActiveSectionKey(newSec.id);
  };

  return (
    <div className="space-y-4">
      {/* Compact Workspace Top Toolbar */}
      <div className="rounded-xl border border-[#E8D8D2] bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onExitToSaved}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8C5B8] text-xs font-semibold text-[#2B1B1B] hover:bg-[#f8efe7] cursor-pointer"
          >
            All Resumes
          </button>

          <input
            aria-label="Resume name"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSaveState("unsaved");
            }}
            className="min-h-[38px] w-44 sm:w-60 rounded-lg border border-transparent hover:border-[#D8C5B8] focus:border-[#7A0F1F] bg-[#FFF8F0]/70 px-3 text-sm font-bold text-[#2B1B1B] focus:outline-none"
          />

          <span className="text-xs font-medium text-[#604B49]">
            {saveState === "saving" && "Saving..."}
            {saveState === "saved" && "Saved ✓"}
            {saveState === "unsaved" && "Unsaved"}
            {saveState === "error" && "Save failed"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            aria-label="Undo"
            title="Undo"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#D8C5B8] text-[#2B1B1B] hover:bg-[#f8efe7] disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            aria-label="Redo"
            title="Redo"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#D8C5B8] text-[#2B1B1B] hover:bg-[#f8efe7] disabled:opacity-40 cursor-pointer"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <select
            aria-label="Switch template"
            value={resumeData.style.templateId}
            onChange={(e) => handleTemplateSwitch(e.target.value as ResumeTemplateId)}
            className="min-h-[38px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs font-semibold text-[#2B1B1B]"
          >
            {GALLERY_TEMPLATE_IDS.map((id) => (
              <option key={id} value={id}>
                {RESUME_TEMPLATES[id]?.name || id}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleToggleFitToOnePage}
            aria-pressed={Boolean(resumeData.style.page?.fitToOnePage)}
            className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              resumeData.style.page?.fitToOnePage
                ? "border-[#7A0F1F] bg-[#7A0F1F] text-white"
                : "border-[#D8C5B8] bg-white text-[#2B1B1B] hover:border-[#7A0F1F]"
            }`}
          >
            <span>Fit to 1 Page</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullPreview(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8C5B8] bg-white text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Preview resume</span>
          </button>

          <button
            type="button"
            onClick={() => void persistResume()}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8C5B8] bg-[#FFF8F0] text-xs font-semibold text-[#7A0F1F] hover:border-[#7A0F1F] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSaveVersionSnapshot()}
            disabled={isSavingVersion}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8C5B8] bg-white text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] disabled:opacity-50 cursor-pointer"
          >
            {isSavingVersion ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">Save Version</span>
          </button>

          <button
            type="button"
            onClick={() => setShowVersions(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8C5B8] bg-white text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Versions</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
          >
            {isExportingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>{isExportingPdf ? "Exporting..." : "Download PDF"}</span>
          </button>
        </div>
      </div>

      {/* Mobile Tab Bar (< lg) */}
      <div className="flex lg:hidden items-center gap-1 rounded-xl border border-[#E8D8D2] bg-white p-1">
        {[
          { key: "sections" as const, label: "Sections" },
          { key: "preview" as const, label: "Live Preview" },
          {
            key: "ai" as const,
            label: attentionCount > 0 ? `AI & Checks (${attentionCount})` : "AI & Checks",
          },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setMobileTab(t.key)}
            className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
              mobileTab === t.key
                ? "bg-[#7A0F1F] text-white"
                : "text-[#604B49] hover:text-[#2B1B1B]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Main 3-Column Editorial Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT SIDEBAR (3 cols): Sections Navigation & Inline Section Editor */}
        <aside
          aria-label="Resume Sections"
          className={`lg:col-span-3 flex flex-col rounded-xl border border-[#E8D8D2] bg-white overflow-hidden lg:h-[calc(100vh-13.5rem)] lg:min-h-[680px] ${
            mobileTab === "sections" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#E8D8D2] bg-[#FFF8F0] px-3.5 py-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#604B49]">
              Sections
            </h2>
            <button
              type="button"
              onClick={addCustomSection}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A0F1F] hover:text-[#4c0915] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Section
            </button>
          </div>

          {/* Section List */}
          <div className="border-b border-[#E8D8D2] p-2 space-y-1 max-h-52 overflow-y-auto bg-[#FFF8F0]/40">
            <button
              type="button"
              onClick={() => setActiveSectionKey("contact")}
              className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                activeSectionKey === "contact"
                  ? "bg-[#7A0F1F] text-white"
                  : "text-[#2B1B1B] hover:bg-[#f8efe7]"
              }`}
            >
              <span>Personal Information</span>
              <span className={`text-[10px] ${activeSectionKey === "contact" ? "text-white/80" : "text-[#604B49]"}`}>
                Required
              </span>
            </button>

            {resumeData.sections.map((sec, sIdx) => {
              const isSelected = activeSectionKey === sec.id;
              return (
                <div
                  key={sec.id}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors ${
                    isSelected
                      ? "bg-[#7A0F1F] text-white"
                      : "text-[#2B1B1B] hover:bg-[#f8efe7]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSectionKey(sec.id)}
                    className="flex-1 text-left text-xs font-semibold truncate cursor-pointer"
                  >
                    {sec.customTitle}
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${sec.customTitle} up`}
                    onClick={() => moveSection(sIdx, -1)}
                    disabled={sIdx === 0}
                    className={`p-1 rounded disabled:opacity-30 cursor-pointer ${
                      isSelected ? "hover:bg-white/15" : "hover:bg-white"
                    }`}
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${sec.customTitle} down`}
                    onClick={() => moveSection(sIdx, 1)}
                    disabled={sIdx === resumeData.sections.length - 1}
                    className={`p-1 rounded disabled:opacity-30 cursor-pointer ${
                      isSelected ? "hover:bg-white/15" : "hover:bg-white"
                    }`}
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${sec.customTitle}`}
                    onClick={() => {
                      const remaining = resumeData.sections.filter((item) => item.id !== sec.id);
                      commitDataChange({
                        ...resumeData,
                        sections: remaining,
                      });
                      if (activeSectionKey === sec.id) {
                        setActiveSectionKey(remaining[0]?.id ?? "contact");
                      }
                    }}
                    className={`p-1 rounded cursor-pointer ${
                      isSelected ? "hover:bg-white/15 text-white" : "text-rose-700 hover:bg-rose-50"
                    }`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Inline Editor for Selected Section */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {activeSectionKey === "contact" || !selectedSection ? (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-[#2B1B1B]">
                  Contact Details
                </h3>
                <div className="space-y-2">
                  <input
                    aria-label="Edit contact name"
                    type="text"
                    value={resumeData.contactInfo.name}
                    onChange={(e) =>
                      commitDataChange({
                        ...resumeData,
                        contactInfo: { ...resumeData.contactInfo, name: e.target.value },
                      })
                    }
                    placeholder="Full Name"
                    className="w-full min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs text-[#2B1B1B]"
                  />
                  <input
                    aria-label="Edit contact email"
                    type="email"
                    value={resumeData.contactInfo.email}
                    onChange={(e) =>
                      commitDataChange({
                        ...resumeData,
                        contactInfo: { ...resumeData.contactInfo, email: e.target.value },
                      })
                    }
                    placeholder="Email"
                    className="w-full min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs text-[#2B1B1B]"
                  />
                  <input
                    aria-label="Edit contact phone"
                    type="tel"
                    value={resumeData.contactInfo.phone}
                    onChange={(e) =>
                      commitDataChange({
                        ...resumeData,
                        contactInfo: { ...resumeData.contactInfo, phone: e.target.value },
                      })
                    }
                    placeholder="Phone"
                    className="w-full min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs text-[#2B1B1B]"
                  />
                  <input
                    aria-label="Edit contact location"
                    type="text"
                    value={resumeData.contactInfo.location}
                    onChange={(e) =>
                      commitDataChange({
                        ...resumeData,
                        contactInfo: { ...resumeData.contactInfo, location: e.target.value },
                      })
                    }
                    placeholder="City, Country"
                    className="w-full min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs text-[#2B1B1B]"
                  />
                  <input
                    aria-label="Edit LinkedIn URL"
                    type="text"
                    value={resumeData.contactInfo.linkedinUrl || ""}
                    onChange={(e) =>
                      commitDataChange({
                        ...resumeData,
                        contactInfo: { ...resumeData.contactInfo, linkedinUrl: e.target.value },
                      })
                    }
                    placeholder="LinkedIn URL (optional)"
                    className="w-full min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs text-[#2B1B1B]"
                  />
                  <input
                    aria-label="Edit portfolio or GitHub URL"
                    type="text"
                    value={resumeData.contactInfo.githubUrl || ""}
                    onChange={(e) =>
                      commitDataChange({
                        ...resumeData,
                        contactInfo: { ...resumeData.contactInfo, githubUrl: e.target.value },
                      })
                    }
                    placeholder="GitHub / Portfolio (optional)"
                    className="w-full min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs text-[#2B1B1B]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    aria-label={`Section title for ${selectedSection.customTitle}`}
                    type="text"
                    value={selectedSection.customTitle}
                    onChange={(e) =>
                      commitDataChange({
                        ...resumeData,
                        sections: resumeData.sections.map((item) =>
                          item.id === selectedSection.id
                            ? { ...item, customTitle: e.target.value }
                            : item
                        ),
                      })
                    }
                    className="flex-1 min-h-[36px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs font-bold text-[#7A0F1F]"
                  />
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => {
                      setRightPanelTab("ai");
                      setMobileTab("ai");
                      void sendPrompt(
                        `Improve my ${selectedSection.customTitle} section to be clearer and more impactful.`
                      );
                    }}
                    className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg border border-[#D8C5B8] bg-[#FFF8F0] text-[11px] font-semibold text-[#7A0F1F] hover:border-[#7A0F1F] disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Sparkles className="h-3 w-3" />
                    Improve
                  </button>
                </div>

                {selectedSection.entries.map((ent, entIdx) => (
                  <div
                    key={ent.id}
                    className="rounded-lg border border-[#E8D8D2] bg-[#FFF8F0]/50 p-2.5 space-y-2"
                  >
                    {selectedSection.type === "summary" ? (
                      <textarea
                        rows={5}
                        aria-label="Edit summary text"
                        value={ent.text || ""}
                        onChange={(e) =>
                          commitDataChange({
                            ...resumeData,
                            sections: resumeData.sections.map((s) =>
                              s.id === selectedSection.id
                                ? {
                                    ...s,
                                    entries: s.entries.map((x) =>
                                      x.id === ent.id ? { ...x, text: e.target.value } : x
                                    ),
                                  }
                                : s
                            ),
                          })
                        }
                        placeholder="Write 2–3 concise sentences highlighting your background and target role..."
                        className="w-full rounded-lg border border-[#D8C5B8] bg-white p-2.5 text-xs leading-relaxed text-[#2B1B1B]"
                      />
                    ) : (
                      <>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-semibold text-[#604B49]">
                            Entry {entIdx + 1}
                          </span>
                          {selectedSection.entries.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                commitDataChange({
                                  ...resumeData,
                                  sections: resumeData.sections.map((s) =>
                                    s.id === selectedSection.id
                                      ? { ...s, entries: s.entries.filter((x) => x.id !== ent.id) }
                                      : s
                                  ),
                                })
                              }
                              className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={ent.title || ""}
                          placeholder="Title / Skill / Role"
                          onChange={(e) =>
                            commitDataChange({
                              ...resumeData,
                              sections: resumeData.sections.map((s) =>
                                s.id === selectedSection.id
                                  ? {
                                      ...s,
                                      entries: s.entries.map((x) =>
                                        x.id === ent.id ? { ...x, title: e.target.value } : x
                                      ),
                                    }
                                  : s
                              ),
                            })
                          }
                          className="w-full min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs font-semibold text-[#2B1B1B]"
                        />
                        <input
                          type="text"
                          value={ent.subtitle || ""}
                          placeholder="Organization / Category / Issuer"
                          onChange={(e) =>
                            commitDataChange({
                              ...resumeData,
                              sections: resumeData.sections.map((s) =>
                                s.id === selectedSection.id
                                  ? {
                                      ...s,
                                      entries: s.entries.map((x) =>
                                        x.id === ent.id ? { ...x, subtitle: e.target.value } : x
                                      ),
                                    }
                                  : s
                              ),
                            })
                          }
                          className="w-full min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs text-[#2B1B1B]"
                        />

                        {ent.bullets.map((b) => (
                          <input
                            key={b.id}
                            type="text"
                            value={b.text}
                            placeholder="Achievement or responsibility..."
                            onChange={(e) =>
                              commitDataChange({
                                ...resumeData,
                                sections: resumeData.sections.map((s) =>
                                  s.id === selectedSection.id
                                    ? {
                                        ...s,
                                        entries: s.entries.map((x) =>
                                          x.id === ent.id
                                            ? {
                                                ...x,
                                                bullets: x.bullets.map((bl) =>
                                                  bl.id === b.id ? { ...bl, text: e.target.value } : bl
                                                ),
                                              }
                                            : x
                                        ),
                                      }
                                    : s
                                ),
                              })
                            }
                            className="w-full min-h-[34px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs text-[#2B1B1B]"
                          />
                        ))}

                        {selectedSection.type !== "skills" && (
                          <button
                            type="button"
                            onClick={() =>
                              commitDataChange({
                                ...resumeData,
                                sections: resumeData.sections.map((s) =>
                                  s.id === selectedSection.id
                                    ? {
                                        ...s,
                                        entries: s.entries.map((x) =>
                                          x.id === ent.id
                                            ? {
                                                ...x,
                                                bullets: [
                                                  ...x.bullets,
                                                  {
                                                    id: nextId("bul"),
                                                    text: "",
                                                    provenance: "STUDENT_INPUT",
                                                    isApproved: true,
                                                  },
                                                ],
                                              }
                                            : x
                                        ),
                                      }
                                    : s
                                ),
                              })
                            }
                            className="text-[11px] font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
                          >
                            + Add bullet
                          </button>
                        )}
                      </>
                    )}
                  </div>
                ))}

                {selectedSection.type !== "summary" && (
                  <button
                    type="button"
                    onClick={() =>
                      commitDataChange({
                        ...resumeData,
                        sections: resumeData.sections.map((s) =>
                          s.id === selectedSection.id
                            ? {
                                ...s,
                                entries: [
                                  ...s.entries,
                                  {
                                    id: nextId("ent"),
                                    title: "",
                                    subtitle: "",
                                    bullets: [],
                                    provenance: "STUDENT_INPUT",
                                  },
                                ],
                              }
                            : s
                        ),
                      })
                    }
                    className="w-full min-h-[36px] rounded-lg border border-dashed border-[#D8C5B8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
                  >
                    + Add {selectedSection.customTitle} entry
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER PANEL (5 cols): Live A4 Document Preview */}
        <section
          aria-label="Resume Preview"
          className={`lg:col-span-5 rounded-xl border border-[#E8D8D2] bg-white overflow-hidden flex flex-col lg:h-[calc(100vh-13.5rem)] lg:min-h-[680px] ${
            mobileTab === "preview" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#E8D8D2] bg-[#FFF8F0] px-4 py-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#604B49]">
              Live Preview
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(55, z - 10))}
                className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg border border-[#D8C5B8] bg-white text-[#2B1B1B] cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-semibold text-[#604B49] w-10 text-center">
                {zoom}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(115, z + 10))}
                className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg border border-[#D8C5B8] bg-white text-[#2B1B1B] cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto p-4 bg-[#f8efe7]"
            style={{
              backgroundImage: "radial-gradient(#D8C5B8 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          >
            <ResumePreview data={resumeData} zoom={zoom} />
          </div>
        </section>

        {/* RIGHT SIDEBAR (4 cols): AI Assistant & Quality Checks */}
        <aside
          aria-label="AI Assistant and Quality Checks"
          className={`lg:col-span-4 flex flex-col rounded-xl border border-[#E8D8D2] bg-white overflow-hidden lg:h-[calc(100vh-13.5rem)] lg:min-h-[680px] ${
            mobileTab === "ai" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Tab Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[#E8D8D2] bg-[#FFF8F0] px-3 py-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-[#E8D8D2] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setRightPanelTab("ai")}
                className={`min-h-[32px] px-3 rounded-md text-xs font-semibold cursor-pointer ${
                  rightPanelTab === "ai"
                    ? "bg-[#7A0F1F] text-white"
                    : "text-[#604B49] hover:text-[#2B1B1B]"
                }`}
              >
                AI Assistant
              </button>
              <button
                type="button"
                onClick={() => setRightPanelTab("checks")}
                className={`min-h-[32px] px-3 rounded-md text-xs font-semibold cursor-pointer ${
                  rightPanelTab === "checks"
                    ? "bg-[#7A0F1F] text-white"
                    : "text-[#604B49] hover:text-[#2B1B1B]"
                }`}
              >
                Quality Checks{attentionCount > 0 ? ` (${attentionCount})` : ""}
              </button>
            </div>

            {rightPanelTab === "ai" && (
              <button
                type="button"
                onClick={() => setShowJdBox((v) => !v)}
                className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-[#D8C5B8] bg-white text-[11px] font-semibold text-[#7A0F1F] cursor-pointer"
              >
                <Briefcase className="h-3 w-3" />
                {showJdBox ? "Hide JD" : "Add JD"}
              </button>
            )}
          </div>

          {rightPanelTab === "checks" ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <p className="text-xs text-[#604B49]">
                Practical checks based on your current resume content. Fix items marked for attention before exporting.
              </p>
              {qualityChecks.map((check) => (
                <div
                  key={check.id}
                  className={`rounded-xl border p-3.5 space-y-1.5 ${
                    check.status === "pass"
                      ? "border-[#E8D8D2] bg-[#FFF8F0]/50"
                      : "border-amber-200 bg-amber-50/70"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {check.status === "pass" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 space-y-1">
                      <p className="text-xs font-bold text-[#2B1B1B]">{check.title}</p>
                      <p className="text-xs text-[#604B49] leading-relaxed">
                        {check.explanation}
                      </p>
                      {check.status === "attention" && check.targetSection && (
                        <button
                          type="button"
                          onClick={() => jumpToSection(check.targetSection)}
                          className="text-xs font-semibold text-[#7A0F1F] hover:underline cursor-pointer pt-0.5"
                        >
                          Jump to section →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {showJdBox && (
                <div className="border-b border-[#E8D8D2] bg-[#FFF8F0]/60 p-3 space-y-1.5">
                  <label htmlFor="workspace-jd" className="block text-[11px] font-semibold text-[#2B1B1B]">
                    Target Job Description (optional)
                  </label>
                  <textarea
                    id="workspace-jd"
                    rows={3}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the job description here, then ask to tailor your resume..."
                    className="w-full rounded-lg border border-[#D8C5B8] bg-white p-2 text-xs text-[#2B1B1B]"
                  />
                </div>
              )}

              {/* Conversation History */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[94%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        msg.role === "user"
                          ? "bg-[#7A0F1F] text-white"
                          : msg.isError
                            ? "bg-rose-50 border border-rose-200 text-rose-900"
                            : "bg-[#FFF8F0] border border-[#E8D8D2] text-[#2B1B1B]"
                      }`}
                    >
                      <p>{msg.content}</p>

                      {msg.role === "assistant" && msg.id !== "intro" && !msg.isError && (
                        <div className="mt-2 flex items-center gap-3 text-[11px] text-[#604B49]">
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(msg.content);
                              setCopiedId(msg.id);
                              setTimeout(() => setCopiedId(null), 1500);
                            }}
                            className="inline-flex items-center gap-1 hover:text-[#7A0F1F] cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                            {copiedId === msg.id ? "Copied" : "Copy"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const lastUser = [...messages]
                                .reverse()
                                .find((m) => m.role === "user");
                              if (lastUser) void sendPrompt(lastUser.content);
                            }}
                            className="inline-flex items-center gap-1 hover:text-[#7A0F1F] cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Regenerate
                          </button>
                        </div>
                      )}

                      {msg.isError && msg.promptForRetry && (
                        <button
                          type="button"
                          onClick={() => void sendPrompt(msg.promptForRetry!)}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-800 cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Retry
                        </button>
                      )}
                    </div>

                    {msg.missingQualifications && msg.missingQualifications.length > 0 && (
                      <div className="mt-2 w-[94%] rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
                        <p className="font-semibold flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5 text-amber-700" />
                          Job requirements not yet in your resume (not fabricated):
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {msg.missingQualifications.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Before/After Suggestion Diff Cards */}
                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="mt-2 w-[94%] space-y-2">
                        {msg.suggestions.map((sug) => {
                          const decision = msg.decisionById?.[sug.id];
                          return (
                            <div
                              key={sug.id}
                              className="rounded-xl border border-[#E8D8D2] bg-white p-3 space-y-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#7A0F1F]">
                                  {sug.sectionTitle}
                                </span>
                                {decision && (
                                  <span
                                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                      decision === "applied"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {decision === "applied" ? "Accepted ✓" : "Rejected"}
                                  </span>
                                )}
                              </div>

                              {sug.originalText && (
                                <div className="rounded-lg bg-rose-50/70 p-2 text-slate-600 line-through">
                                  {sug.originalText}
                                </div>
                              )}
                              <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2 text-[#2B1B1B]">
                                {sug.suggestedText}
                              </div>
                              <p className="text-[11px] text-[#604B49]">
                                <strong>Why:</strong> {sug.reason}
                              </p>

                              {!decision && (
                                <div className="flex items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => applySuggestion(msg.id, sug)}
                                    className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-lg bg-[#7A0F1F] hover:bg-[#4c0915] text-white font-semibold cursor-pointer"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Accept suggestion
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => rejectSuggestion(msg.id, sug.id)}
                                    className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-lg border border-[#D8C5B8] text-[#2B1B1B] hover:bg-[#f8efe7] font-semibold cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}

                {isSending && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E8D8D2] bg-[#FFF8F0] px-3.5 py-2.5 text-xs font-medium text-[#604B49]">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#7A0F1F]" />
                      Drafting truthful improvements...
                    </span>
                    <button
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D8C5B8] bg-white px-2 py-1 text-xs font-semibold text-[#7A0F1F] cursor-pointer"
                    >
                      <Square className="h-3 w-3" />
                      Stop
                    </button>
                  </div>
                )}
              </div>

              {/* Suggested Prompts */}
              <div className="border-t border-[#E8D8D2] bg-[#FFF8F0]/60 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendPrompt(p)}
                    className="shrink-0 min-h-[32px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#2B1B1B] hover:border-[#7A0F1F] hover:text-[#7A0F1F] disabled:opacity-40 cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Chat Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendPrompt(chatInput);
                }}
                className="border-t border-[#E8D8D2] bg-white p-3 flex items-center gap-2"
              >
                <input
                  aria-label="Ask AI to improve your resume"
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={
                    selectedSection
                      ? `Ask about ${selectedSection.customTitle}...`
                      : "Ask e.g. 'Rewrite my summary for a junior data analyst role'"
                  }
                  className="flex-1 min-h-[40px] rounded-lg border border-[#D8C5B8] px-3 text-xs text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isSending}
                  aria-label="Send prompt"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-[#7A0F1F] hover:bg-[#4c0915] text-white disabled:opacity-40 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </aside>
      </div>

      {/* Clean Error Popup Modal */}
      <StudioErrorModal error={popupError} onClose={() => setPopupError(null)} />

      {/* Version History Modal */}
      <VersionHistoryModal
        resumeId={resumeId}
        isOpen={showVersions}
        onClose={() => setShowVersions(false)}
        onRestoreVersion={handleRestoreVersion}
      />

      {versionNotice && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900">
          {versionNotice}
        </div>
      )}

      {/* Full-Screen Preview Modal */}
      {isFullPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full resume preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 sm:p-6"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E8D8D2] bg-[#FFF8F0] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E8D8D2] bg-white px-5 py-3.5">
              <span className="text-sm font-bold text-[#2B1B1B]">
                {title} — Full Preview
              </span>
              <button
                type="button"
                aria-label="Close full preview"
                onClick={() => setIsFullPreview(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8C5B8] bg-white text-[#2B1B1B] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-8">
              <div className="mx-auto max-w-[820px] rounded-xl bg-white p-6 sm:p-10 shadow-sm border border-[#E8D8D2]">
                <ResumePreview data={resumeData} isPrintMode />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
