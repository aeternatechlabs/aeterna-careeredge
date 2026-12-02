"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  LayoutTemplate,
  Loader2,
  Sparkles,
} from "lucide-react";
import { FadeIn } from "@/components/ui/motion";
import { RESUME_TEMPLATES } from "@/lib/resume/templates";
import type { FullResumeData, ResumeTemplateId } from "@/lib/resume/types";
import { draftToFullResumeData } from "@/components/resume/studio/mappers";
import type { StudioDraftData } from "@/components/resume/studio/types";
import {
  buildFriendlyStudioError,
  StudioErrorModal,
  type StudioPopupError,
} from "@/components/resume/studio/studio-error-modal";

interface StudioConfirmStepProps {
  draft: StudioDraftData;
  onEditInfo: () => void;
  onChangeTemplate: () => void;
  onGenerated: (payload: {
    resumeId: string;
    title: string;
    resumeData: FullResumeData;
  }) => void;
}

export function StudioConfirmStep({
  draft,
  onEditInfo,
  onChangeTemplate,
  onGenerated,
}: StudioConfirmStepProps) {
  const [resumeTitle, setResumeTitle] = useState(() =>
    draft.career.targetJobTitle.trim()
      ? `${draft.career.targetJobTitle.trim()} Resume`
      : draft.personal.fullName.trim()
        ? `${draft.personal.fullName.trim()} — Resume`
        : "My Resume"
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [popupError, setPopupError] = useState<StudioPopupError | null>(null);

  const templateId = (draft.selectedTemplateId || "ats-classic") as ResumeTemplateId;
  const tplDef = RESUME_TEMPLATES[templateId] || RESUME_TEMPLATES["ats-classic"];

  const allSkillsCount =
    draft.skills.technical.length +
    draft.skills.domainSpecific.length +
    draft.skills.tools.length +
    draft.skills.professional.length;

  const missingWarnings: string[] = [];
  if (!draft.personal.fullName.trim()) missingWarnings.push("Full Name");
  if (!draft.career.summary.trim()) missingWarnings.push("Professional Summary");
  if (allSkillsCount === 0) missingWarnings.push("Skills");

  const handleGenerate = async () => {
    setIsGenerating(true);
    setPopupError(null);

    try {
      const fullData = draftToFullResumeData(draft, templateId, {
        useSampleFallback: false,
      });
      const finalTitle = resumeTitle.trim() || "My Resume";

      // 1. Create the Resume record in DB
      const createRes = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: finalTitle,
          targetRole: draft.career.targetJobTitle.trim() || null,
          templateId,
          importFromPassport: false,
          domain: draft.career.targetIndustry || "General",
        }),
      });
      const createJson = await createRes.json();
      if (!createRes.ok || !createJson?.resume?.id) {
        setPopupError(
          buildFriendlyStudioError(createRes.status, createJson, handleGenerate)
        );
        setIsGenerating(false);
        return;
      }

      const resumeId = String(createJson.resume.id);

      // 2. Save full structuredData & styleData onto the new Resume record
      const putRes = await fetch(`/api/resumes/${resumeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: finalTitle,
          targetRole: draft.career.targetJobTitle.trim() || null,
          templateId,
          structuredData: JSON.stringify(fullData),
          styleData: JSON.stringify(fullData.style),
        }),
      });
      if (!putRes.ok) {
        const putJson = await putRes.json().catch(() => ({}));
        setPopupError(
          buildFriendlyStudioError(putRes.status, putJson, handleGenerate)
        );
        setIsGenerating(false);
        return;
      }

      onGenerated({
        resumeId,
        title: finalTitle,
        resumeData: fullData,
      });
    } catch {
      setPopupError(
        buildFriendlyStudioError(503, { error: "Network error while building your resume. Please try again." }, handleGenerate)
      );
      setIsGenerating(false);
    }
  };

  // Screen 9 — Resume Generation Loading Screen
  if (isGenerating) {
    return (
      <FadeIn className="rounded-3xl border border-[#E8D8D2] bg-white p-8 sm:p-12 shadow-sm max-w-2xl mx-auto text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF9F7] border border-[#E8D2CE]">
          <Loader2 className="h-7 w-7 animate-spin text-[#7A0F1F]" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#2B1B1B]">
            Building your resume
          </h2>
          <p className="text-sm text-[#604B49]">
            Applying the <strong>{tplDef?.name}</strong> template to your verified information and opening your AI workspace...
          </p>
        </div>
        <div className="mx-auto max-w-sm h-2 rounded-full bg-[#FFF9F7] border border-[#E8D8D2] overflow-hidden">
          <div className="h-full w-3/4 rounded-full bg-[#7A0F1F] animate-pulse" />
        </div>
      </FadeIn>
    );
  }

  return (
    <FadeIn className="rounded-3xl border border-[#E8D8D2] bg-white p-6 sm:p-8 shadow-sm max-w-4xl mx-auto space-y-6">
      <div className="border-b border-[#F0E1DE] pb-4">
        <h1 className="text-2xl font-extrabold text-[#2B1B1B]">
          Confirm &amp; Generate Your Resume
        </h1>
        <p className="text-sm text-[#604B49] mt-1">
          Review your selected template and sections below. Once generated, you can refine everything with AI or edit manually.
        </p>
      </div>

      {/* Resume Name */}
      <div className="space-y-1.5">
        <label htmlFor="confirm-resume-title" className="block text-xs font-bold text-[#2B1B1B]">
          Resume Name
        </label>
        <input
          id="confirm-resume-title"
          type="text"
          value={resumeTitle}
          onChange={(e) => setResumeTitle(e.target.value)}
          placeholder="e.g. Frontend Developer Resume"
          className="w-full min-h-[44px] rounded-xl border border-[#D8C5B8] px-3.5 text-sm font-semibold text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
        />
      </div>

      {/* Selected Template Summary */}
      <div className="rounded-2xl border border-[#E8D8D2] bg-[#FFF9F7] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#E8D2CE]">
            <LayoutTemplate className="h-5 w-5 text-[#7A0F1F]" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#7A0F1F]">
              Selected Template
            </p>
            <p className="text-base font-extrabold text-[#2B1B1B]">
              {tplDef?.name}
            </p>
            <p className="text-xs text-[#604B49]">{tplDef?.description}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onChangeTemplate}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-[#D8C5B8] bg-white text-xs font-bold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer shrink-0"
        >
          Change Template
        </button>
      </div>

      {/* Information Checklist */}
      <div className="rounded-2xl border border-[#E8D8D2] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#2B1B1B]">
            Your Information Summary
          </h2>
          <button
            type="button"
            onClick={onEditInfo}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D8C5B8] text-xs font-bold text-[#7A0F1F] hover:bg-[#FFF9F7] cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Information
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            {
              label: "Personal Info",
              value: draft.personal.fullName || "Not set",
              ready: Boolean(draft.personal.fullName.trim()),
            },
            {
              label: "Target Role",
              value: draft.career.targetJobTitle || draft.career.targetIndustry,
              ready: true,
            },
            {
              label: "Education",
              value: `${draft.education.length} ${draft.education.length === 1 ? "entry" : "entries"}`,
              ready: draft.education.length > 0,
            },
            {
              label: "Experience",
              value: `${draft.experience.length} ${draft.experience.length === 1 ? "entry" : "entries"}`,
              ready: draft.experience.length > 0,
            },
            {
              label: "Projects",
              value: `${draft.projects.length} ${draft.projects.length === 1 ? "entry" : "entries"}`,
              ready: draft.projects.length > 0,
            },
            {
              label: "Skills",
              value: `${allSkillsCount} skills`,
              ready: allSkillsCount > 0,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#F0E1DE] bg-[#FFF9F7]/50 p-3 flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-bold text-[#604B49]">{item.label}</p>
                <p className="font-semibold text-[#2B1B1B] truncate mt-0.5">
                  {item.value}
                </p>
              </div>
              <CheckCircle2
                className={`h-4 w-4 shrink-0 ${
                  item.ready ? "text-emerald-600" : "text-slate-300"
                }`}
              />
            </div>
          ))}
        </div>

        {missingWarnings.length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Optional or recommended fields currently blank:{" "}
              <strong>{missingWarnings.join(", ")}</strong>. You can still generate now and add them in the workspace.
            </span>
          </div>
        )}
      </div>

      <StudioErrorModal error={popupError} onClose={() => setPopupError(null)} />

      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#F0E1DE]">
        <button
          type="button"
          onClick={onChangeTemplate}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#D8C5B8] text-sm font-semibold text-[#2B1B1B] hover:bg-[#FFF9F7] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Templates
        </button>

        <button
          type="button"
          onClick={handleGenerate}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-sm font-bold shadow-xs cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          <span>Generate My Resume</span>
        </button>
      </div>
    </FadeIn>
  );
}
