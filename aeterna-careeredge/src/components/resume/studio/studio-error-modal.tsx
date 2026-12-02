"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Crown,
  LogIn,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";

export type StudioErrorKind =
  | "quota"
  | "auth"
  | "rate_limit"
  | "validation"
  | "general";

export interface StudioPopupError {
  title: string;
  message: string;
  kind: StudioErrorKind;
  actionLabel?: string;
  actionHref?: string;
  onRetry?: () => void;
}

export function buildFriendlyStudioError(
  status: number,
  data: Record<string, unknown> | null | undefined,
  onRetry?: () => void
): StudioPopupError {
  const rawError = typeof data?.error === "string" ? data.error : "";
  const code = typeof data?.code === "string" ? data.code : "";

  if (status === 402 || code === "QUOTA_EXHAUSTED") {
    return {
      kind: "quota",
      title: "Monthly Plan Limit Reached",
      message:
        rawError ||
        "You have reached your current plan's monthly limit for this feature. Upgrade your plan to unlock higher limits.",
      actionLabel: "View Plans & Upgrade",
      actionHref: "/pricing",
    };
  }

  if (status === 401) {
    return {
      kind: "auth",
      title: "Session Expired",
      message: "Please sign in again to save and edit your resumes.",
      actionLabel: "Sign In",
      actionHref: "/login?next=/resume/studio",
    };
  }

  if (status === 429 || /rate_limit|rate limit/i.test(rawError)) {
    return {
      kind: "rate_limit",
      title: "AI Assistant Temporarily Busy",
      message:
        "Our AI service received too many requests at once. Please wait a few seconds and try again.",
      onRetry,
    };
  }

  if (status === 422) {
    return {
      kind: "validation",
      title: "Could Not Read This File",
      message:
        rawError ||
        "Please check that your file is a digital PDF or DOCX under 5 MB.",
      onRetry,
    };
  }

  // Strip raw JSON/stack noise if any leaked into error strings
  const cleanMsg =
    rawError && !rawError.trim().startsWith("{") && rawError.length < 240
      ? rawError
      : "We could not complete that action right now. Please try again in a moment.";

  return {
    kind: "general",
    title: "Something Went Wrong",
    message: cleanMsg,
    onRetry,
  };
}

interface StudioErrorModalProps {
  error: StudioPopupError | null;
  onClose: () => void;
}

export function StudioErrorModal({ error, onClose }: StudioErrorModalProps) {
  if (!error) return null;

  const isQuota = error.kind === "quota";
  const isAuth = error.kind === "auth";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-error-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#E8D8D2] bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                isQuota
                  ? "bg-amber-50 border border-amber-200 text-amber-700"
                  : isAuth
                    ? "bg-[#FFF9F7] border border-[#E8D2CE] text-[#7A0F1F]"
                    : "bg-rose-50 border border-rose-200 text-rose-700"
              }`}
            >
              {isQuota ? (
                <Crown className="h-5 w-5" />
              ) : isAuth ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>
            <h2
              id="studio-error-title"
              className="text-lg font-extrabold text-[#2B1B1B]"
            >
              {error.title}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close error popup"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-[#604B49] hover:bg-[#FFF9F7] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm text-[#604B49] leading-relaxed">
          {error.message}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F0E1DE]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D8C5B8] text-xs font-semibold text-[#2B1B1B] hover:bg-[#FFF9F7] cursor-pointer"
          >
            Dismiss
          </button>

          {error.onRetry && (
            <button
              type="button"
              onClick={() => {
                const retryFn = error.onRetry;
                onClose();
                retryFn?.();
              }}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </button>
          )}

          {error.actionHref && error.actionLabel && (
            <Link
              href={error.actionHref}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-xs font-bold"
            >
              {isQuota ? (
                <Crown className="h-3.5 w-3.5 text-[#F2B63D]" />
              ) : (
                <LogIn className="h-3.5 w-3.5" />
              )}
              <span>{error.actionLabel}</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
