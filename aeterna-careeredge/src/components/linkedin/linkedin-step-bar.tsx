"use client";

import React from "react";
import { Check } from "lucide-react";
import type { LinkedInStep } from "@/components/linkedin/types";

const STEPS: Array<{ id: LinkedInStep; label: string }> = [
  { id: "start", label: "Start" },
  { id: "profile", label: "Profile Info" },
  { id: "improve", label: "Improve with AI" },
  { id: "preview", label: "Preview" },
  { id: "export", label: "Save & Copy" },
];

interface LinkedInStepBarProps {
  currentStep: LinkedInStep;
  onStepChange: (step: LinkedInStep) => void;
}

export function LinkedInStepBar({
  currentStep,
  onStepChange,
}: LinkedInStepBarProps) {
  const activeIdx = STEPS.findIndex((s) => s.id === currentStep);

  return (
    <nav
      aria-label="LinkedIn Builder steps"
      className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-[#e6d8cc] bg-white px-3 py-2.5"
    >
      {STEPS.map((step, idx) => {
        const isCurrent = step.id === currentStep;
        const isDone = idx < activeIdx;

        return (
          <React.Fragment key={step.id}>
            <button
              type="button"
              onClick={() => onStepChange(step.id)}
              aria-current={isCurrent ? "step" : undefined}
              className={`inline-flex shrink-0 items-center gap-2 min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isCurrent
                  ? "bg-[#7A0F1F] text-white"
                  : isDone
                    ? "text-[#2B1B1B] hover:bg-[#f8efe7]"
                    : "text-[#604B49] hover:bg-[#f8efe7] hover:text-[#2B1B1B]"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  isCurrent
                    ? "bg-white/20 text-white"
                    : isDone
                      ? "bg-emerald-600 text-white"
                      : "bg-[#f8efe7] text-[#604B49]"
                }`}
              >
                {isDone ? <Check className="h-3 w-3" /> : idx + 1}
              </span>
              <span>{step.label}</span>
            </button>
            {idx < STEPS.length - 1 && (
              <span aria-hidden="true" className="text-[#d4c2b4] text-xs px-0.5">
                /
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
