"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { FadeIn } from "@/components/ui/motion";
import type { ParsedResumePayload } from "@/lib/resume/parser";
import { mapParsedResumeToDraft } from "@/components/resume/studio/mappers";
import type { StudioDraftData } from "@/components/resume/studio/types";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx"];

interface StudioUploadStepProps {
  onBack: () => void;
  onExtracted: (draft: StudioDraftData) => void;
  onSwitchToManual: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function StudioUploadStep({
  onBack,
  onExtracted,
  onSwitchToManual,
}: StudioUploadStepProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [consent, setConsent] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isScannedError, setIsScannedError] = useState(false);

  const validateAndSelectFile = (file: File) => {
    setErrorMsg(null);
    setIsScannedError(false);

    const lower = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!hasValidExt) {
      setErrorMsg(
        "Unsupported file format. Please upload a PDF or DOCX resume."
      );
      return;
    }

    if (file.size === 0) {
      setErrorMsg("This file appears to be empty. Please choose another file.");
      return;
    }

    if (file.size > MAX_BYTES) {
      setErrorMsg(
        `File exceeds the 5 MB limit (${formatFileSize(file.size)}). Please compress or upload a smaller file.`
      );
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSelectFile(file);
  };

  const handleExtract = async () => {
    setErrorMsg(null);
    setIsScannedError(false);

    if (!consent) {
      setErrorMsg(
        "Please accept the data processing consent checkbox before extracting your resume."
      );
      return;
    }

    if (mode === "file" && !selectedFile) {
      setErrorMsg("Please select a PDF, DOCX, or TXT resume file first.");
      return;
    }

    if (mode === "paste" && pastedText.trim().length < 20) {
      setErrorMsg("Please paste at least 20 characters of your resume text.");
      return;
    }

    setIsExtracting(true);
    setProgressLabel(
      mode === "file"
        ? "Uploading file and extracting text..."
        : "Structuring pasted resume sections..."
    );

    try {
      const formData = new FormData();
      formData.append("consent", "true");
      if (mode === "file" && selectedFile) {
        formData.append("file", selectedFile);
      } else {
        formData.append("pastedText", pastedText.trim());
      }

      const res = await fetch("/api/resumes/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        if (data?.code === "SCANNED_PDF" || data?.isScanned) {
          setIsScannedError(true);
        }
        setErrorMsg(
          data?.error || "We could not extract text from this file. Please try another format."
        );
        return;
      }

      setProgressLabel("Organizing sections for your review...");
      const parsed: ParsedResumePayload = data.parsed || data.parsedPayload;
      const draft = mapParsedResumeToDraft(parsed, {
        fileName: data.fileName || selectedFile?.name || "Pasted Resume Text",
        fileSize: selectedFile?.size || pastedText.trim().length,
        documentId: data.documentId || null,
        format: data.format || "txt",
      });

      onExtracted(draft);
    } catch {
      setErrorMsg(
        "Network error while uploading your resume. Please check your connection and retry."
      );
    } finally {
      setIsExtracting(false);
    }
  };

  // Screen 4 — Dedicated Extraction Loading View
  if (isExtracting) {
    return (
      <FadeIn className="rounded-3xl border border-[#E8D8D2] bg-white p-8 sm:p-12 shadow-sm text-center max-w-2xl mx-auto space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF9F7] border border-[#E8D2CE]">
          <Loader2 className="h-7 w-7 animate-spin text-[#7A0F1F]" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#2B1B1B]">
            Reading your resume
          </h2>
          <p className="text-sm text-[#604B49]">
            {progressLabel || "Extracting contact details, experience, education, and skills..."}
          </p>
        </div>
        <div className="mx-auto max-w-sm h-2 rounded-full bg-[#FFF9F7] border border-[#E8D8D2] overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-[#7A0F1F] animate-pulse" />
        </div>
        <p className="text-xs text-[#604B49]">
          We never invent missing sections — you will review everything next.
        </p>
      </FadeIn>
    );
  }

  return (
    <FadeIn className="rounded-3xl border border-[#E8D8D2] bg-white p-6 sm:p-8 shadow-sm max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F0E1DE] pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2B1B1B]">
            Upload Existing Resume
          </h1>
          <p className="text-sm text-[#604B49] mt-1">
            Upload a digital PDF or DOCX file (up to 5 MB) so you can review and refine every section.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E8D8D2] bg-[#FFF9F7] p-1 self-start">
          <button
            type="button"
            onClick={() => {
              setMode("file");
              setErrorMsg(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === "file"
                ? "bg-white text-[#7A0F1F] shadow-2xs"
                : "text-[#604B49] hover:text-[#2B1B1B]"
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("paste");
              setErrorMsg(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === "paste"
                ? "bg-white text-[#7A0F1F] shadow-2xs"
                : "text-[#604B49] hover:text-[#2B1B1B]"
            }`}
          >
            Paste Text
          </button>
        </div>
      </div>

      {mode === "file" ? (
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) validateAndSelectFile(file);
            }}
          />

          {!selectedFile ? (
            <div
              role="button"
              tabIndex={0}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors cursor-pointer ${
                isDragging
                  ? "border-[#7A0F1F] bg-[#FFF9F7]"
                  : "border-[#D8C5B8] bg-[#FFF9F7]/50 hover:border-[#7A0F1F]"
              }`}
            >
              <UploadCloud className="mx-auto h-10 w-10 text-[#7A0F1F] mb-3" />
              <p className="text-base font-bold text-[#2B1B1B]">
                Drag and drop your resume here
              </p>
              <p className="text-sm text-[#604B49] mt-1">
                Supports PDF and DOCX • Maximum 5 MB
              </p>
              <span className="mt-4 inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl border border-[#D8C5B8] bg-white text-sm font-semibold text-[#2B1B1B] hover:border-[#7A0F1F]">
                Browse Files
              </span>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E8D8D2] bg-[#FFF9F7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white border border-[#E8D8D2]">
                  <FileText className="h-5 w-5 text-[#7A0F1F]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#2B1B1B] truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-[#604B49]">
                    {formatFileSize(selectedFile.size)} • Ready to extract
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8C5B8] bg-white text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setErrorMsg(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-rose-200 bg-white text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <label
            htmlFor="studio-paste-resume"
            className="block text-sm font-bold text-[#2B1B1B]"
          >
            Paste your resume text
          </label>
          <textarea
            id="studio-paste-resume"
            rows={8}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Paste your existing resume content here (contact info, education, experience, skills)..."
            className="w-full rounded-2xl border border-[#D8C5B8] bg-[#FFF9F7]/40 p-4 text-sm text-[#2B1B1B] focus:outline-none focus:ring-2 focus:ring-[#7A0F1F]/30 focus:border-[#7A0F1F]"
          />
        </div>
      )}

      {/* Consent Checkbox */}
      <label className="flex items-start gap-3 rounded-2xl border border-[#E8D8D2] bg-[#FFF9F7]/60 p-4 cursor-pointer">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            if (e.target.checked) setErrorMsg(null);
          }}
          className="mt-1 h-4 w-4 accent-[#7A0F1F] rounded cursor-pointer"
        />
        <span className="text-xs sm:text-sm text-[#604B49] leading-relaxed">
          <strong className="text-[#2B1B1B]">Data processing consent:</strong>{" "}
          I consent to CareerEdge extracting text from my resume so I can review, edit, and build a new version. Files are stored privately to my account.
        </span>
      </label>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <p>{errorMsg}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pl-7">
            <button
              type="button"
              onClick={handleExtract}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-rose-300 text-xs font-bold text-rose-800 hover:bg-rose-100 cursor-pointer"
            >
              Retry
            </button>
            {isScannedError && (
              <button
                type="button"
                onClick={() => {
                  setMode("paste");
                  setErrorMsg(null);
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-[#D8C5B8] text-xs font-bold text-[#2B1B1B] cursor-pointer"
              >
                Switch to Paste Text
              </button>
            )}
            <button
              type="button"
              onClick={onSwitchToManual}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
            >
              Enter details manually instead
            </button>
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#F0E1DE]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#D8C5B8] text-sm font-semibold text-[#2B1B1B] hover:bg-[#FFF9F7] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-[#604B49]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            Private to your account
          </span>
          <button
            type="button"
            onClick={handleExtract}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-sm font-bold shadow-xs cursor-pointer"
          >
            <span>Extract &amp; Review</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </FadeIn>
  );
}
