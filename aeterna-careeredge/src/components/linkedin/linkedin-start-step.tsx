"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  PenLine,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { ParsedLinkedInProfile } from "@/lib/linkedin/parser";

interface LinkedInStartStepProps {
  hasExistingData: boolean;
  isConnected: boolean;
  linkedInName?: string | null;
  isOidcConfigured: boolean;
  onDisconnect: () => Promise<void>;
  onStartManual: () => void;
  onImported: (parsed: ParsedLinkedInProfile) => void;
}

const GRID_TILES = [
  { id: "lt1", col: 1, row: 1, delay: 0.1 },
  { id: "lt2", col: 3, row: 1, delay: 0.7 },
  { id: "lt3", col: 5, row: 2, delay: 1.3 },
  { id: "lt4", col: 2, row: 3, delay: 0.4 },
  { id: "lt5", col: 4, row: 4, delay: 1.0 },
  { id: "lt6", col: 1, row: 5, delay: 1.6 },
  { id: "lt7", col: 3, row: 6, delay: 0.9 },
  { id: "lt8", col: 5, row: 5, delay: 0.2 },
];

export function LinkedInStartStep({
  hasExistingData,
  isConnected,
  linkedInName,
  isOidcConfigured,
  onDisconnect,
  onStartManual,
  onImported,
}: LinkedInStartStepProps) {
  const prefersReducedMotion = useReducedMotion();
  const [showImport, setShowImport] = useState(false);
  const [importMode, setImportMode] = useState<"PDF" | "TEXT">("PDF");
  const [rawText, setRawText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  async function handleTextImport(e: React.FormEvent) {
    e.preventDefault();
    if (!rawText.trim()) {
      setImportError("Please paste your LinkedIn profile text first.");
      return;
    }
    setImporting(true);
    setImportError(null);
    try {
      const res = await fetch("/api/linkedin/import-text", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read profile text.");
      setShowImport(false);
      setRawText("");
      onImported(data.parsed);
    } catch (err) {
      setImportError((err as Error).message || "Import failed.");
    } finally {
      setImporting(false);
    }
  }

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setImportError("Please upload a PDF file exported from LinkedIn.");
      return;
    }
    setImporting(true);
    setImportError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/linkedin/import-pdf", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read this PDF.");
      setShowImport(false);
      onImported(data.parsed);
    } catch (err) {
      setImportError((err as Error).message || "PDF import failed.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="LinkedIn Builder Welcome"
        className="relative w-full min-h-[calc(100vh-8.5rem)] rounded-2xl border border-[#E8D8D2] bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left Hero Column — Clean Editorial + Animated Geometric Tile Grid */}
        <div className="relative lg:col-span-6 flex flex-col justify-center px-6 py-12 sm:px-10 lg:px-14 overflow-hidden bg-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "linear-gradient(to right, #F2E7E2 1px, transparent 1px), linear-gradient(to bottom, #F2E7E2 1px, transparent 1px)",
              backgroundSize: "72px 72px",
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid grid-cols-6 grid-rows-6"
          >
            {GRID_TILES.map((tile) => (
              <motion.div
                key={tile.id}
                style={{
                  gridColumnStart: tile.col,
                  gridRowStart: tile.row,
                }}
                initial={{ opacity: 0.15 }}
                animate={
                  prefersReducedMotion
                    ? { opacity: 0.25 }
                    : { opacity: [0.15, 0.55, 0.15] }
                }
                transition={{
                  duration: 4.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: tile.delay,
                }}
                className="m-2 rounded-lg bg-[#f8efe7] border border-[#E8D8D2]/50"
              />
            ))}
          </div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="relative z-10 max-w-xl space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#2B1B1B] px-3 py-1.5 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5 text-[#F2B63D]" />
              <span>LinkedIn Profile Builder</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#2B1B1B] leading-[1.12]">
                Build a Recruiter-Ready LinkedIn Profile
              </h1>
              <p className="text-sm sm:text-base text-[#604B49] leading-relaxed max-w-md">
                Organize your experience, refine your headline and About section with AI, preview your profile, and copy the final text straight into LinkedIn.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartManual}
                className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <PenLine className="h-4 w-4" />
                <span>{hasExistingData ? "Continue to Profile Info" : "Start Manually"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setImportError(null);
                  setShowImport(true);
                }}
                className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl border border-[#D8C5B8] bg-white hover:bg-[#f8efe7] text-[#2B1B1B] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Upload className="h-4 w-4 text-[#7A0F1F]" />
                <span>Import PDF or Text</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#604B49]">
              <span>Takes ~5 minutes • No fabricated claims</span>

              {isConnected ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Connected ({linkedInName || "LinkedIn"})
                  </span>
                  <button
                    type="button"
                    disabled={disconnecting}
                    onClick={async () => {
                      setDisconnecting(true);
                      try {
                        await onDisconnect();
                      } finally {
                        setDisconnecting(false);
                      }
                    }}
                    className="font-semibold text-[#604B49] hover:text-[#7A0F1F] underline cursor-pointer"
                  >
                    {disconnecting ? "Disconnecting..." : "Disconnect"}
                  </button>
                </div>
              ) : isOidcConfigured ? (
                <a
                  href="/api/auth/oauth/linkedin"
                  className="font-semibold text-[#7A0F1F] hover:underline"
                >
                  Verify identity with LinkedIn →
                </a>
              ) : null}
            </div>
          </motion.div>
        </div>

        {/* Right Dark Showcase Column — LinkedIn Profile Preview Mockup */}
        <div className="relative lg:col-span-6 bg-[#2B1B1B] pt-8 pl-6 sm:pt-12 sm:pl-10 lg:pt-14 lg:pl-12 flex flex-col justify-end overflow-hidden">
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { opacity: [0.35, 0.55, 0.35], scale: [1, 1.06, 1] }
            }
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#7A0F1F]/50 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage: "radial-gradient(#F2B63D 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: "easeOut" }}
            className="relative z-10 w-full h-full min-h-[380px] rounded-tl-2xl border-t border-l border-white/15 bg-white shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Window Chrome */}
            <div className="flex items-center justify-between border-b border-[#E8D8D2] bg-[#FFF8F0] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E8D8D2]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#F2B63D]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#7A0F1F]" />
              </div>
              <span className="text-[11px] font-medium text-[#604B49]">
                LinkedIn Profile Preview & AI Polish
              </span>
            </div>

            <div className="flex-1 grid grid-cols-12 min-h-0">
              {/* Left Section Checklist */}
              <div className="col-span-5 sm:col-span-4 border-r border-[#E8D8D2] bg-[#FFF8F0]/50 p-3.5 space-y-3">
                <div className="space-y-1.5 border-b border-[#E8D8D2] pb-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#604B49]">
                    Profile Check
                  </p>
                  <div className="flex items-center justify-between text-xs font-bold text-[#2B1B1B]">
                    <span>Recruiter Fit</span>
                    <span className="text-emerald-700">Strong</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E8D8D2] overflow-hidden">
                    <div className="h-full w-4/5 rounded-full bg-emerald-600" />
                  </div>
                </div>

                <div className="space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between font-semibold text-[#2B1B1B]">
                    <span>Headline</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  </div>
                  <div className="flex items-center justify-between font-semibold text-[#2B1B1B]">
                    <span>About Summary</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  </div>
                  <div className="rounded-lg border border-[#E8D8D2] bg-white p-2 space-y-1.5">
                    <p className="font-semibold text-[#2B1B1B]">Top Skills</p>
                    <div className="flex flex-wrap gap-1">
                      {["Python", "SQL", "Power BI"].map((skill) => (
                        <span
                          key={skill}
                          className="rounded border border-[#D8C5B8] bg-[#FFF8F0] px-1.5 py-0.5 text-[10px] font-medium text-[#2B1B1B]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between font-semibold text-[#2B1B1B]">
                    <span>Experience</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  </div>
                </div>
              </div>

              {/* Right LinkedIn Profile Card Mockup */}
              <div className="col-span-7 sm:col-span-8 bg-white overflow-hidden flex flex-col">
                <div className="h-16 bg-gradient-to-r from-[#4c0915] via-[#7A0F1F] to-[#2B1B1B] relative">
                  <div className="absolute -bottom-6 left-5 h-12 w-12 rounded-full border-2 border-white bg-[#f8efe7] flex items-center justify-center text-xs font-bold text-[#7A0F1F]">
                    AS
                  </div>
                </div>
                <div className="pt-8 px-5 pb-5 space-y-3.5">
                  <div>
                    <p className="text-base font-bold text-[#2B1B1B]">
                      Ananya Sharma
                    </p>
                    <p className="text-[11px] font-medium text-[#604B49] leading-snug">
                      Final-Year CS Student • Full-Stack Developer (React, TypeScript, PostgreSQL)
                    </p>
                    <p className="text-[10px] text-[#8E7A74] mt-0.5">
                      Bengaluru, India • Open to SDE & Analyst roles
                    </p>
                  </div>

                  <div className="border-t border-[#E8D8D2] pt-2.5 space-y-1">
                    <p className="text-xs font-bold text-[#2B1B1B]">About</p>
                    <p className="text-[11px] text-[#604B49] leading-relaxed">
                      I build reliable, user-focused web applications and data tools. Recently interned at Aeterna Tech where I improved API response times and shipped React dashboards.
                    </p>
                  </div>

                  <div className="border-t border-[#E8D8D2] pt-2.5 space-y-1">
                    <p className="text-xs font-bold text-[#2B1B1B]">Experience</p>
                    <p className="text-[11px] font-semibold text-[#2B1B1B]">
                      Software Engineering Intern
                    </p>
                    <p className="text-[10px] text-[#604B49]">
                      Aeterna Tech • May 2025 – Aug 2025
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Clean Import Modal */}
      {showImport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Import LinkedIn Profile"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#e6d8cc] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#efe4da] pb-3">
              <h3 className="text-base font-bold text-[#2B1B1B]">
                Import LinkedIn Profile
              </h3>
              <button
                type="button"
                aria-label="Close import dialog"
                onClick={() => setShowImport(false)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#604B49] hover:bg-[#f8efe7] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setImportMode("PDF");
                  setImportError(null);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  importMode === "PDF"
                    ? "bg-[#7A0F1F] text-white"
                    : "bg-[#f8efe7] text-[#604B49]"
                }`}
              >
                Upload LinkedIn PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportMode("TEXT");
                  setImportError(null);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  importMode === "TEXT"
                    ? "bg-[#7A0F1F] text-white"
                    : "bg-[#f8efe7] text-[#604B49]"
                }`}
              >
                Paste Profile Text
              </button>
            </div>

            {importError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
              >
                {importError}
              </div>
            )}

            {importMode === "PDF" ? (
              <div className="space-y-4">
                <label className="block rounded-xl border-2 border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-6 text-center cursor-pointer hover:border-[#7A0F1F]">
                  <FileText className="mx-auto h-7 w-7 text-[#7A0F1F]" />
                  <p className="mt-2 text-xs font-bold text-[#2B1B1B]">
                    Choose your LinkedIn PDF export
                  </p>
                  <p className="mt-1 text-xs text-[#604B49]">
                    On LinkedIn, open your profile → More → Save to PDF (max 5 MB).
                  </p>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handlePdfUpload}
                    disabled={importing}
                    className="sr-only"
                  />
                  <span className="mt-3 inline-flex items-center justify-center min-h-[40px] px-4 rounded-xl border border-[#d8c5b8] bg-white text-xs font-semibold text-[#2B1B1B]">
                    Browse PDF
                  </span>
                </label>

                {importing && (
                  <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#7A0F1F]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Reading your LinkedIn PDF...</span>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleTextImport} className="space-y-3">
                <label htmlFor="linkedin-paste-text" className="block text-xs font-semibold text-[#2B1B1B]">
                  Paste your LinkedIn profile text
                </label>
                <textarea
                  id="linkedin-paste-text"
                  rows={7}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste your headline, about section, experience, education, and skills..."
                  className="w-full rounded-xl border border-[#d8c5b8] p-3 text-xs text-[#2B1B1B] focus:border-[#7A0F1F] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImport(false)}
                    className="min-h-[40px] px-4 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#604B49] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={importing}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Import Profile</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
