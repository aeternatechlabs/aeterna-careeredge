"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  FolderOpen,
  Sparkles,
  Upload,
} from "lucide-react";

export type StudioStartMode = "create" | "upload" | "passport";

interface StudioWelcomeProps {
  savedCount: number;
  onStart: (mode: StudioStartMode) => void;
  onOpenSavedResumes: () => void;
}

const GRID_TILES = [
  { id: "t1", col: 1, row: 1, delay: 0.1 },
  { id: "t2", col: 3, row: 1, delay: 0.7 },
  { id: "t3", col: 5, row: 2, delay: 1.3 },
  { id: "t4", col: 2, row: 3, delay: 0.4 },
  { id: "t5", col: 4, row: 4, delay: 1.0 },
  { id: "t6", col: 1, row: 5, delay: 1.6 },
  { id: "t7", col: 3, row: 6, delay: 0.9 },
  { id: "t8", col: 5, row: 5, delay: 0.2 },
];

export function StudioWelcome({
  savedCount,
  onStart,
  onOpenSavedResumes,
}: StudioWelcomeProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-label="Resume Studio Welcome"
      className="relative w-full min-h-[calc(100vh-8.5rem)] rounded-2xl border border-[#E8D8D2] bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Hero Column — Clean Editorial + Animated Geometric Tile Grid */}
      <div className="relative lg:col-span-6 flex flex-col justify-center px-6 py-12 sm:px-10 lg:px-14 overflow-hidden bg-white">
        {/* Subtle Animated Geometric Square Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(to right, #F2E7E2 1px, transparent 1px), linear-gradient(to bottom, #F2E7E2 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />

        {/* Animated Accent Squares */}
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

        {/* Hero Copy & Primary Actions */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="relative z-10 max-w-xl space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-lg bg-[#2B1B1B] px-3 py-1.5 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5 text-[#F2B63D]" />
            <span>AI Resume Studio</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#2B1B1B] leading-[1.12]">
              AI-Powered Resume Studio for Your Career Growth
            </h1>
            <p className="text-sm sm:text-base text-[#604B49] leading-relaxed max-w-md">
              Start fresh or upload your existing resume, choose a recruiter-ready template, and refine every section with ChatGPT-style AI guidance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onStart("create")}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Create New Resume</span>
            </button>

            <button
              type="button"
              onClick={() => onStart("upload")}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl border border-[#D8C5B8] bg-white hover:bg-[#f8efe7] text-[#2B1B1B] text-sm font-semibold transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4 text-[#7A0F1F]" />
              <span>Upload Resume</span>
            </button>
          </div>

          {/* Clean Secondary Actions */}
          <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-semibold text-[#604B49]">
            <button
              type="button"
              onClick={() => onStart("passport")}
              className="inline-flex items-center gap-1.5 hover:text-[#7A0F1F] transition-colors cursor-pointer"
            >
              <span>Prefill from Career Passport</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {savedCount > 0 && (
              <button
                type="button"
                onClick={onOpenSavedResumes}
                className="inline-flex items-center gap-1.5 hover:text-[#7A0F1F] transition-colors cursor-pointer"
              >
                <FolderOpen className="h-3.5 w-3.5 text-[#7A0F1F]" />
                <span>Saved Resumes ({savedCount})</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>

      {/* Right Dark Showcase Column — Live Resume & Review Preview Mockup */}
      <div className="relative lg:col-span-6 bg-[#2B1B1B] pt-8 pl-6 sm:pt-12 sm:pl-10 lg:pt-14 lg:pl-12 flex flex-col justify-end overflow-hidden">
        {/* Subtle Animated Ambient Glow */}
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
            backgroundImage:
              "radial-gradient(#F2B63D 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Browser Window Mockup */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: "easeOut" }}
          className="relative z-10 w-full h-full min-h-[380px] rounded-tl-2xl border-t border-l border-white/15 bg-white shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Window Chrome Dots */}
          <div className="flex items-center justify-between border-b border-[#E8D8D2] bg-[#FFF8F0] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E8D8D2]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#F2B63D]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#7A0F1F]" />
            </div>
            <span className="text-[11px] font-medium text-[#604B49]">
              Live Preview & Quality Review
            </span>
          </div>

          {/* Preview Body: Left Review Checklist + Right Resume Sheet */}
          <div className="flex-1 grid grid-cols-12 min-h-0">
            {/* Mini Review Column */}
            <div className="col-span-5 sm:col-span-4 border-r border-[#E8D8D2] bg-[#FFF8F0]/50 p-3.5 space-y-3">
              <div className="space-y-1.5 border-b border-[#E8D8D2] pb-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#604B49]">
                  Review
                </p>
                <div className="flex items-center justify-between text-xs font-bold text-[#2B1B1B]">
                  <span>ATS Ready</span>
                  <span className="text-emerald-700">Good</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E8D8D2] overflow-hidden">
                  <div className="h-full w-4/5 rounded-full bg-emerald-600" />
                </div>
              </div>

              <div className="space-y-2.5 text-[11px]">
                <div className="flex items-center justify-between font-semibold text-[#2B1B1B]">
                  <span>Structure</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                </div>

                <div className="rounded-lg border border-[#E8D8D2] bg-white p-2 space-y-1.5">
                  <p className="font-semibold text-[#2B1B1B]">Skills</p>
                  <p className="text-[10px] text-[#604B49] leading-snug">
                    Add relevant skills from your experience:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {["TypeScript", "React", "SQL"].map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-[#D8C5B8] bg-[#FFF8F0] px-1.5 py-0.5 text-[10px] font-medium text-[#2B1B1B]"
                      >
                        {skill} +
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between font-semibold text-[#2B1B1B]">
                  <span>Contact Info</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                </div>

                <div className="flex items-center justify-between font-semibold text-[#2B1B1B]">
                  <span>Experience</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                </div>
              </div>
            </div>

            {/* Mini Resume Document Sheet */}
            <div className="col-span-7 sm:col-span-8 p-4 sm:p-5 bg-white space-y-4 overflow-hidden">
              <div className="space-y-1.5 border-b border-[#E8D8D2] pb-3">
                <p className="text-lg sm:text-xl font-bold text-[#2B1B1B]">
                  Ananya Sharma
                </p>
                <div className="grid grid-cols-2 gap-1 text-[10px] text-[#604B49]">
                  <span>ananya.sharma@email.com</span>
                  <span>+91 98765 43210</span>
                  <span>Bengaluru, India</span>
                  <span>linkedin.com/in/ananya</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-[#7A0F1F]">
                  Professional Summary
                </p>
                <p className="text-[11px] text-[#2B1B1B] leading-relaxed">
                  Computer Science graduate experienced in building full-stack web applications with React, TypeScript, and PostgreSQL. Focused on clean architecture and measurable performance.
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#7A0F1F]">
                  Experience
                </p>
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#2B1B1B]">
                      Software Engineering Intern
                    </span>
                    <span className="text-[10px] text-[#604B49]">
                      2025
                    </span>
                  </div>
                  <p className="text-[10px] font-medium text-[#604B49]">
                    Aeterna Tech Solutions
                  </p>
                  <ul className="list-disc pl-3.5 space-y-0.5 text-[10px] text-[#2B1B1B]">
                    <li>Built reusable dashboard components and REST APIs.</li>
                    <li>Reduced page load latency by 28% via query caching.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
