"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type {
  LinkedInImprovementGoal,
  LinkedInSectionType,
  OptimizedSectionResult,
} from "@/lib/linkedin/optimizer";
import {
  IMPROVEMENT_GOALS,
  type LinkedInBuilderData,
} from "@/components/linkedin/types";

const AI_SECTIONS: Array<{
  id: LinkedInSectionType;
  label: string;
  actionLabel: string;
}> = [
  { id: "HEADLINE", label: "Headline", actionLabel: "Improve headline" },
  { id: "ABOUT", label: "About", actionLabel: "Improve About section" },
  { id: "EXPERIENCE", label: "Experience", actionLabel: "Improve experience" },
  { id: "FEATURED", label: "Projects / Featured", actionLabel: "Suggest featured work" },
];

interface LinkedInAiStepProps {
  data: LinkedInBuilderData;
  savedResults: Record<string, OptimizedSectionResult>;
  onResultReceived: (section: LinkedInSectionType, res: OptimizedSectionResult) => void;
  onApplyText: (section: LinkedInSectionType, text: string) => void;
  onBack: () => void;
  onContinueToPreview: () => void;
}

export function LinkedInAiStep({
  data,
  savedResults,
  onResultReceived,
  onApplyText,
  onBack,
  onContinueToPreview,
}: LinkedInAiStepProps) {
  const [activeSection, setActiveSection] = useState<LinkedInSectionType>("HEADLINE");
  const [selectedGoal, setSelectedGoal] = useState<LinkedInImprovementGoal>("clarity");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [variations, setVariations] = useState<Record<string, number>>({});
  const [editedSuggestions, setEditedSuggestions] = useState<Record<string, string>>({});
  const [acceptedKey, setAcceptedKey] = useState<string | null>(null);
  const [dismissedSections, setDismissedSections] = useState<Set<string>>(new Set());

  const getCurrentText = (sec: LinkedInSectionType): string => {
    if (sec === "HEADLINE") return data.headline;
    if (sec === "ABOUT") return data.about;
    if (sec === "EXPERIENCE") {
      return data.experiences
        .map(
          (e) =>
            `${e.title} at ${e.company}${e.duration ? ` (${e.duration})` : ""}${
              e.description ? `\n${e.description}` : ""
            }`
        )
        .join("\n\n");
    }
    return data.projects
      .map((p) => `${p.title}${p.tools ? ` (${p.tools})` : ""}: ${p.description}`)
      .join("\n");
  };

  const activeMeta = AI_SECTIONS.find((s) => s.id === activeSection) || AI_SECTIONS[0];
  const currentOriginal = getCurrentText(activeSection);
  const activeResult = dismissedSections.has(activeSection)
    ? undefined
    : savedResults[activeSection];
  const suggestedText =
    editedSuggestions[activeSection] ?? activeResult?.improvedText ?? "";

  async function runOptimization(goalToUse: LinkedInImprovementGoal, isRetry = false) {
    setLoading(true);
    setErrorMsg(null);
    setAcceptedKey(null);
    setDismissedSections((prev) => {
      const next = new Set(prev);
      next.delete(activeSection);
      return next;
    });

    const nextVar = isRetry ? (variations[activeSection] || 1) + 1 : 1;

    try {
      const res = await fetch("/api/linkedin/optimize", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sectionType: activeSection,
          currentText: currentOriginal,
          variation: nextVar,
          goal: goalToUse,
          bypassCache: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not generate an improvement right now.");
      }

      setVariations((prev) => ({ ...prev, [activeSection]: nextVar }));
      setEditedSuggestions((prev) => ({
        ...prev,
        [activeSection]: json.result.improvedText,
      }));
      onResultReceived(activeSection, json.result);
    } catch (err) {
      setErrorMsg((err as Error).message || "AI improvement request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#e6d8cc] bg-white p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#efe4da] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#2B1B1B]">
            Improve your profile with AI
          </h2>
          <p className="text-xs text-[#604B49] mt-0.5">
            Pick a section, choose what you want to improve, and compare the suggestion before using it. We never invent fake experience or metrics.
          </p>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {AI_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => {
                setActiveSection(sec.id);
                setErrorMsg(null);
                setAcceptedKey(null);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === sec.id
                  ? "bg-[#7A0F1F] text-white"
                  : "bg-[#f8efe7] text-[#604B49] hover:text-[#2B1B1B]"
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      {/* Improvement Goal Selector */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-[#2B1B1B]">
          How should AI improve your {activeMeta.label.toLowerCase()}?
        </span>
        <div className="flex flex-wrap gap-2">
          {IMPROVEMENT_GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGoal(g.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                selectedGoal === g.id
                  ? "border-[#7A0F1F] bg-[#FFF8F0] text-[#7A0F1F] font-semibold"
                  : "border-[#e6d8cc] bg-white text-[#604B49] hover:border-[#7A0F1F]/50"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Side-by-Side Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Original Content */}
        <div className="rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#2B1B1B]">
              Current {activeMeta.label}
            </span>
          </div>

          <div className="min-h-[150px] rounded-lg border border-[#efe4da] bg-white p-3.5 text-xs text-[#2B1B1B] whitespace-pre-wrap leading-relaxed">
            {currentOriginal.trim() ? (
              currentOriginal
            ) : (
              <span className="text-[#604B49]">
                No content entered yet for this section. Click &quot;{activeMeta.actionLabel}&quot; to draft one from your saved skills and background.
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void runOptimization(selectedGoal, false)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Improving...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>{activeMeta.actionLabel}</span>
              </>
            )}
          </button>
        </div>

        {/* Suggested Content */}
        <div className="rounded-xl border border-[#e6d8cc] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#2B1B1B]">
              Suggested version
            </span>
            {acceptedKey === activeSection && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Applied
              </span>
            )}
          </div>

          {activeResult ? (
            <>
              <textarea
                aria-label={`Suggested ${activeMeta.label}`}
                rows={activeSection === "HEADLINE" ? 4 : 7}
                value={suggestedText}
                onChange={(e) =>
                  setEditedSuggestions((prev) => ({
                    ...prev,
                    [activeSection]: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-[#d8c5b8] p-3 text-xs text-[#2B1B1B] leading-relaxed focus:border-[#7A0F1F] focus:outline-none"
              />

              <p className="text-xs text-[#604B49] leading-relaxed">
                <strong className="text-[#2B1B1B]">Why this helps:</strong>{" "}
                {activeResult.whyBetter}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onApplyText(activeSection, suggestedText);
                    setAcceptedKey(activeSection);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-xs font-semibold cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Use this version
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDismissedSections((prev) => new Set([...prev, activeSection]))
                  }
                  className="min-h-[40px] px-3.5 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#604B49] hover:bg-[#f8efe7] cursor-pointer"
                >
                  Keep original
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void runOptimization(selectedGoal, true)}
                  className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#7A0F1F] hover:bg-[#f8efe7] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </div>
            </>
          ) : (
            <div className="min-h-[180px] flex flex-col items-center justify-center rounded-lg border border-dashed border-[#e6d8cc] bg-[#FFF8F0]/30 p-6 text-center">
              <p className="text-xs font-semibold text-[#2B1B1B]">
                No suggestion generated yet
              </p>
              <p className="text-xs text-[#604B49] mt-1 max-w-xs">
                Select an improvement goal above and click <strong>{activeMeta.actionLabel}</strong>.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#efe4da]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#2B1B1B] hover:bg-[#f8efe7] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Profile Info
        </button>

        <button
          type="button"
          onClick={onContinueToPreview}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-sm font-semibold cursor-pointer"
        >
          <span>Preview profile</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
