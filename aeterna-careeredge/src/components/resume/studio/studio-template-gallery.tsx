"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  LayoutTemplate,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { FadeIn } from "@/components/ui/motion";
import { RESUME_TEMPLATES } from "@/lib/resume/templates";
import type { ResumeTemplateId, TemplateDefinition } from "@/lib/resume/types";
import { ResumePreview } from "@/app/resume/builder/components/resume-preview";
import { draftToFullResumeData } from "@/components/resume/studio/mappers";
import type { StudioDraftData } from "@/components/resume/studio/types";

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

interface StudioTemplateGalleryProps {
  draft: StudioDraftData;
  selectedTemplateId: ResumeTemplateId;
  onSelectTemplate: (templateId: ResumeTemplateId) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function StudioTemplateGallery({
  draft,
  selectedTemplateId,
  onSelectTemplate,
  onBack,
  onContinue,
}: StudioTemplateGalleryProps) {
  const [filter, setFilter] = useState<"all" | "ats" | "visual">("all");
  const [previewTemplateId, setPreviewTemplateId] =
    useState<ResumeTemplateId | null>(null);

  const templates = useMemo(() => {
    const list = GALLERY_TEMPLATE_IDS.map((id) => RESUME_TEMPLATES[id]).filter(
      (t): t is TemplateDefinition => Boolean(t)
    );
    if (filter === "ats") return list.filter((t) => t.isAtsSafe);
    if (filter === "visual") return list.filter((t) => !t.isAtsSafe || t.layoutCategory?.includes("Two-Column") || t.layoutCategory?.includes("Executive"));
    return list;
  }, [filter]);

  const selectedDef =
    RESUME_TEMPLATES[selectedTemplateId] || RESUME_TEMPLATES["ats-classic"];

  const previewDef = previewTemplateId
    ? RESUME_TEMPLATES[previewTemplateId]
    : null;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#E8D8D2] bg-white p-6 sm:p-8 shadow-sm space-y-6">
        {/* Header & Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#F0E1DE] pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF9F7] border border-[#E8D2CE] px-3 py-0.5 text-xs font-bold text-[#7A0F1F]">
                <LayoutTemplate className="h-3.5 w-3.5" />
                Template Gallery
              </span>
              <span className="text-xs font-semibold text-[#604B49]">
                Selected: <strong className="text-[#2B1B1B]">{selectedDef?.name}</strong>
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-[#2B1B1B]">
              Choose a Resume Template
            </h1>
            <p className="text-sm text-[#604B49] mt-1">
              Compare layouts side by side using your own details. You can switch templates anytime without losing your information.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E8D8D2] bg-[#FFF9F7] p-1 self-start">
            {[
              { key: "all" as const, label: "All (8)" },
              { key: "ats" as const, label: "ATS-Safe" },
              { key: "visual" as const, label: "Structured / Visual" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === tab.key
                    ? "bg-white text-[#7A0F1F] shadow-2xs border border-[#E8D2CE]"
                    : "text-[#604B49] hover:text-[#2B1B1B]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Template Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {templates.map((tpl, idx) => {
            const isSelected = selectedTemplateId === tpl.id;
            const previewData = draftToFullResumeData(draft, tpl.id, {
              useSampleFallback: true,
            });

            return (
              <FadeIn
                key={tpl.id}
                delay={Math.min(idx * 0.04, 0.25)}
                className={`flex flex-col rounded-2xl border-2 transition-all overflow-hidden bg-white ${
                  isSelected
                    ? "border-[#7A0F1F] ring-2 ring-[#F2B63D]/40 shadow-md"
                    : "border-[#E8D8D2] hover:border-[#7A0F1F]/50 shadow-xs"
                }`}
              >
                {/* Miniature Live Resume Thumbnail */}
                <div className="relative h-64 bg-[#F8F3F0] border-b border-[#E8D8D2] overflow-hidden p-3">
                  <div className="w-full h-full overflow-hidden rounded-lg bg-white shadow-xs border border-slate-200 relative">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none origin-top-left"
                      style={{
                        width: "760px",
                        transform: "scale(0.32)",
                        transformOrigin: "top left",
                      }}
                    >
                      <div className="p-6">
                        <ResumePreview data={previewData} isPrintMode />
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-full bg-[#F2B63D] text-[#2B1B1B] px-2.5 py-1 text-[11px] font-extrabold shadow-sm">
                      <Check className="h-3 w-3" />
                      Selected
                    </span>
                  )}

                  <span
                    className={`absolute bottom-4 left-4 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border shadow-2xs ${
                      tpl.isAtsSafe
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {tpl.atsRating}
                  </span>
                </div>

                {/* Card Metadata & Actions */}
                <div className="flex flex-1 flex-col justify-between p-4 space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-extrabold text-[#2B1B1B]">
                        {tpl.name}
                      </h2>
                    </div>
                    {tpl.layoutCategory && (
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A0F1F]">
                        {tpl.layoutCategory}
                      </p>
                    )}
                    <p className="text-xs text-[#604B49] leading-relaxed">
                      {tpl.description}
                    </p>
                    <p className="text-[11px] text-[#604B49] pt-1">
                      <strong className="text-[#2B1B1B]">Best for:</strong>{" "}
                      {tpl.recommendedFor}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#F0E1DE]">
                    <button
                      type="button"
                      onClick={() => setPreviewTemplateId(tpl.id)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl border border-[#D8C5B8] bg-[#FFF9F7] hover:border-[#7A0F1F] text-xs font-semibold text-[#2B1B1B] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTemplate(tpl.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#7A0F1F] text-white"
                          : "border border-[#7A0F1F] text-[#7A0F1F] hover:bg-[#7A0F1F] hover:text-white"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Selected
                        </>
                      ) : (
                        "Select Template"
                      )}
                    </button>
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#F0E1DE]">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#D8C5B8] text-sm font-semibold text-[#2B1B1B] hover:bg-[#FFF9F7] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Information
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-sm font-bold shadow-xs cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>Continue with {selectedDef?.name}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Screen 7 — Full Template Preview Modal */}
      {previewTemplateId && previewDef && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full preview of ${previewDef.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 sm:p-6"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#E8D8D2] bg-[#FFF9F7] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-[#E8D8D2] bg-white px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[#2B1B1B]">
                    {previewDef.name}
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                      previewDef.isAtsSafe
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    {previewDef.atsRating}
                  </span>
                </div>
                <p className="text-xs text-[#604B49]">
                  {previewDef.recommendedFor}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTemplate(previewTemplateId);
                    setPreviewTemplateId(null);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-xs font-bold cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Select This Template
                </button>
                <button
                  type="button"
                  aria-label="Close template preview"
                  onClick={() => setPreviewTemplateId(null)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8C5B8] bg-white text-[#2B1B1B] hover:bg-[#FFF9F7] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-8">
              <div className="mx-auto max-w-[820px] rounded-2xl bg-white p-6 sm:p-10 shadow-md border border-[#E8D8D2]">
                <ResumePreview
                  data={draftToFullResumeData(draft, previewTemplateId, {
                    useSampleFallback: true,
                  })}
                  isPrintMode
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
