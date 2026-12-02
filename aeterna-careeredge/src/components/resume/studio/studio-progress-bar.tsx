"use client";

import React from "react";
import { Check } from "lucide-react";

export type WorkflowStepKey = "information" | "template" | "review" | "build";

const STEPS: Array<{ key: WorkflowStepKey; label: string }> = [
  { key: "information", label: "Information" },
  { key: "template", label: "Template" },
  { key: "review", label: "Review" },
  { key: "build", label: "Build" },
];

interface StudioProgressBarProps {
  currentStep: WorkflowStepKey;
  onBackToWelcome?: () => void;
}

export function StudioProgressBar({
  currentStep,
  onBackToWelcome,
}: StudioProgressBarProps) {
  const currentIdx = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E8D8D2] bg-white px-4 py-3 shadow-2xs">
      <nav aria-label="Resume Studio progress" className="flex items-center flex-wrap gap-2">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentIdx;
          const isCurrent = idx === currentIdx;

          return (
            <React.Fragment key={step.key}>
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    isCompleted
                      ? "bg-emerald-600 text-white"
                      : isCurrent
                        ? "bg-[#7A0F1F] text-white"
                        : "bg-[#FFF9F7] border border-[#D8C5B8] text-[#604B49]"
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <span
                  className={`text-xs sm:text-sm font-semibold ${
                    isCurrent
                      ? "text-[#2B1B1B]"
                      : isCompleted
                        ? "text-emerald-700"
                        : "text-[#604B49]"
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <span aria-hidden="true" className="text-[#D8C5B8] text-xs px-1">
                  →
                </span>
              )}
            </React.Fragment>
          );
        })}
      </nav>

      {onBackToWelcome && (
        <button
          type="button"
          onClick={onBackToWelcome}
          className="self-start sm:self-auto min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold text-[#604B49] hover:text-[#7A0F1F] hover:bg-[#FFF9F7] transition-colors cursor-pointer"
        >
          Back to Start
        </button>
      )}
    </div>
  );
}
