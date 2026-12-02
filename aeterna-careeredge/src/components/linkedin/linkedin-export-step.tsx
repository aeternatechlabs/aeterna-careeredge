"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { LinkedInBuilderData } from "@/components/linkedin/types";

interface LinkedInExportStepProps {
  data: LinkedInBuilderData;
  onSaveToPassport: (headline: string, about: string) => Promise<{ ok: boolean; error?: string }>;
  onBack: () => void;
}

export function LinkedInExportStep({
  data,
  onSaveToPassport,
  onBack,
}: LinkedInExportStepProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const experienceCopyText = data.experiences
    .map(
      (e) =>
        `${e.title} — ${e.company}${e.duration ? ` (${e.duration})` : ""}${
          e.description ? `\n${e.description}` : ""
        }`
    )
    .join("\n\n");

  const skillsCopyText = data.skills.join(", ");

  const copySection = (key: string, text: string) => {
    if (!text.trim()) return;
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveNotice(null);
    try {
      const res = await onSaveToPassport(data.headline, data.about);
      if (res.ok) {
        setSaveNotice({
          type: "ok",
          text: "Headline and About saved to your Career Passport.",
        });
      } else {
        setSaveNotice({
          type: "err",
          text: res.error || "Could not save to Career Passport.",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const copyBlocks = [
    { key: "headline", label: "Headline", text: data.headline },
    { key: "about", label: "About section", text: data.about },
    { key: "experience", label: "Experience", text: experienceCopyText },
    { key: "skills", label: "Skills", text: skillsCopyText },
  ];

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-[#e6d8cc] bg-white p-6 sm:p-8 space-y-6">
      <div className="border-b border-[#efe4da] pb-4 space-y-1">
        <h2 className="text-xl font-bold text-[#2B1B1B]">
          Save &amp; apply to LinkedIn
        </h2>
        <p className="text-xs text-[#604B49]">
          Save your headline and summary to CareerEdge, then copy each section below into your LinkedIn profile.
        </p>
      </div>

      {/* Save to Career Passport */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/60 p-4">
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-[#2B1B1B]">
            Save to Career Passport
          </p>
          <p className="text-xs text-[#604B49]">
            Updates your CareerEdge headline and summary for future resumes and interview prep.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-xs font-semibold disabled:opacity-50 shrink-0 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ShieldCheck className="h-4 w-4" />
          )}
          <span>{saving ? "Saving..." : "Save to Career Passport"}</span>
        </button>
      </div>

      {saveNotice && (
        <div
          role={saveNotice.type === "err" ? "alert" : "status"}
          className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2 ${
            saveNotice.type === "ok"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
              : "bg-rose-50 border border-rose-200 text-rose-900"
          }`}
        >
          {saveNotice.type === "ok" && (
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          )}
          <span>{saveNotice.text}</span>
        </div>
      )}

      {/* Copyable Sections */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#2B1B1B]">
          Copy sections for LinkedIn
        </h3>

        {copyBlocks.map((block) => (
          <div
            key={block.key}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#e6d8cc] p-4"
          >
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-bold text-[#2B1B1B]">{block.label}</p>
              <p className="text-xs text-[#604B49] line-clamp-2">
                {block.text.trim() || "Not filled yet"}
              </p>
            </div>
            <button
              type="button"
              disabled={!block.text.trim()}
              onClick={() => copySection(block.key, block.text)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#d8c5b8] bg-white hover:border-[#7A0F1F] text-xs font-semibold text-[#2B1B1B] disabled:opacity-40 shrink-0 cursor-pointer"
            >
              {copiedKey === block.key ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Honest Disclosure about LinkedIn Auto-Publishing */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#e6d8cc] bg-[#f8efe7]/60 p-4 text-xs text-[#604B49]">
        <Info className="h-4 w-4 text-[#7A0F1F] shrink-0 mt-0.5" />
        <p>
          CareerEdge does not auto-edit your live LinkedIn profile. Open LinkedIn and paste your copied sections directly.
        </p>
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#efe4da]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#2B1B1B] hover:bg-[#f8efe7] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Preview
        </button>

        <a
          href="https://www.linkedin.com/in/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl border border-[#7A0F1F] text-[#7A0F1F] hover:bg-[#FFF8F0] text-xs font-bold"
        >
          <span>Open LinkedIn</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
