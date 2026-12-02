"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Award,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Lightbulb,
  MessageSquare,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { FlagshipRoadmapData } from "@/lib/interview/roadmaps/types";

interface StarDraft {
  situation: string;
  task: string;
  action: string;
  result: string;
}

export function RoadmapQuestionsStarTab({ roadmapData }: { roadmapData: FlagshipRoadmapData }) {
  const storageKey = `ce_roadmap_star_${roadmapData.slug}`;
  const questions = useMemo(() => {
    const coreTopics = roadmapData.topics.filter((t) => t.nodeType === "core").slice(0, 4);
    return [
      ...coreTopics.map((t, i) => ({
        id: `tech-${t.key}`,
        type: i === 0 ? "Foundational" : "Technical / Applied",
        prompt: `Walk me through ${t.title} in ${roadmapData.title}. What key trade-offs or pitfalls matter most in real work?`,
        focus: t.description,
        cue: t.learningObjectives[0] || `Explain core mechanics, trade-offs, and a real example from ${t.title}.`,
      })),
      {
        id: `star-challenge-${roadmapData.slug}`,
        type: "Behavioral (STAR)",
        prompt: `Tell me about a challenging ${roadmapData.title} problem you solved. How did you diagnose it and measure the outcome?`,
        focus: "Highlight specific actions you owned, trade-offs weighed, and measurable results.",
        cue: "Quantify the before/after impact (latency, conversion, bugs prevented, or time saved).",
      },
      {
        id: `star-collab-${roadmapData.slug}`,
        type: "Behavioral (STAR)",
        prompt: `Describe a time you had to align stakeholders or teammates on a difficult ${roadmapData.title} decision.`,
        focus: "Focus on communication, data/evidence used, and how you resolved disagreement.",
        cue: "Show empathy for the other perspective and how shared goals drove the final call.",
      },
    ];
  }, [roadmapData]);

  const [selectedId, setSelectedId] = useState(questions[0]?.id ?? "");
  const [drafts, setDrafts] = useState<Record<string, StarDraft>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as Record<string, StarDraft>) : {};
    } catch {
      return {};
    }
  });
  const [showCue, setShowCue] = useState(false);
  const [copied, setCopied] = useState(false);

  const currentQ = questions.find((q) => q.id === selectedId) ?? questions[0];
  const currentDraft: StarDraft = drafts[currentQ?.id ?? ""] ?? {
    situation: "",
    task: "",
    action: "",
    result: "",
  };

  const filledSections = (["situation", "task", "action", "result"] as const).filter(
    (k) => currentDraft[k].trim().length >= 8
  ).length;
  const starPct = Math.round((filledSections / 4) * 100);

  const updateField = (field: keyof StarDraft, val: string) => {
    if (!currentQ) return;
    const next = {
      ...drafts,
      [currentQ.id]: { ...currentDraft, [field]: val },
    };
    setDrafts(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const copyDraft = async () => {
    const text = `Question: ${currentQ?.prompt}\n\nSituation: ${currentDraft.situation}\nTask: ${currentDraft.task}\nAction: ${currentDraft.action}\nResult: ${currentDraft.result}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-5">
      <div className="rounded-xl border border-[#E6D6CE] bg-white p-4 space-y-2.5">
        <h2 className="font-heading text-sm font-bold text-[#2B1B1B]">
          Interview Prompts ({questions.length})
        </h2>
        <div className="space-y-2">
          {questions.map((q) => {
            const active = q.id === currentQ?.id;
            const d = drafts[q.id];
            const hasContent = Boolean(d?.situation || d?.action || d?.result);
            return (
              <motion.button
                key={q.id}
                type="button"
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  setSelectedId(q.id);
                  setShowCue(false);
                }}
                className={`w-full text-left rounded-lg border p-3 space-y-1 cursor-pointer transition-colors ${
                  active
                    ? "border-[#7A0F1F] bg-[#FFF8F0] shadow-xs"
                    : "border-[#E6D6CE] bg-white hover:border-[#7A0F1F]/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A0F1F]">
                    {q.type}
                  </span>
                  {hasContent && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
                </div>
                <p className="text-xs font-semibold text-[#2B1B1B] line-clamp-2">{q.prompt}</p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {currentQ && (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQ.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0E4DA] pb-3">
              <div className="space-y-1 max-w-2xl">
                <span className="inline-block rounded bg-[#FFF0C7] px-2 py-0.5 text-[10px] font-bold uppercase text-[#4C0915]">
                  {currentQ.type}
                </span>
                <h3 className="font-heading text-lg font-bold text-[#2B1B1B]">{currentQ.prompt}</h3>
                <p className="text-xs text-[#59413F]">{currentQ.focus}</p>
              </div>

              <div className="min-w-[140px] rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/70 px-3 py-2 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#2B1B1B]">
                  <span>STAR Meter</span>
                  <span className="text-[#7A0F1F]">{filledSections}/4</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white border border-[#E6D6CE] overflow-hidden">
                  <motion.div
                    className="h-full bg-[#7A0F1F]"
                    initial={false}
                    animate={{ width: `${starPct}%` }}
                    transition={{ type: "spring", stiffness: 240, damping: 24 }}
                  />
                </div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowCue((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#F2B63D]" />
                <span>{showCue ? "Hide Coach Cue" : "Show Coach Cue"}</span>
              </button>
              <AnimatePresence>
                {showCue && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <p className="mt-2 rounded-lg border border-[#F2B63D]/60 bg-[#FFF0C7]/35 px-3 py-2 text-xs text-[#4C0915]">
                      {currentQ.cue}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(
                [
                  ["situation", "S — Situation", "Set the context, team, scale, or constraint..."],
                  ["task", "T — Task", "What were you specifically responsible for?"],
                  ["action", "A — Action", "What concrete steps & trade-offs did you execute?"],
                  ["result", "R — Result", "What measurable impact or outcome did this achieve?"],
                ] as const
              ).map(([field, label, placeholder]) => (
                <label key={field} className="space-y-1.5 block">
                  <span className="text-xs font-bold text-[#2B1B1B]">{label}</span>
                  <textarea
                    rows={4}
                    value={currentDraft[field]}
                    onChange={(e) => updateField(field, e.target.value)}
                    placeholder={placeholder}
                    className="w-full rounded-lg border border-[#D8C5B8] bg-[#FFF8F0]/35 px-3 py-2 text-xs text-[#2B1B1B] placeholder:text-[#907D79] focus:outline-none focus:border-[#7A0F1F]"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="text-[11px] text-[#765F5D]">
                Drafts auto-save locally for {roadmapData.title}.
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={copyDraft}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#D8C5B8] hover:border-[#7A0F1F] text-xs font-semibold text-[#2B1B1B] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#7A0F1F]" />
                <span>{copied ? "Copied!" : "Copy STAR Answer"}</span>
              </motion.button>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

export function RoadmapMockInterviewTab({ roadmapData }: { roadmapData: FlagshipRoadmapData }) {
  const [focus, setFocus] = useState<"ALL" | "CORE" | "BEHAVIORAL">("ALL");
  const [stage, setStage] = useState<"LOBBY" | "ACTIVE" | "SUMMARY">("LOBBY");
  const [qIdx, setQIdx] = useState(0);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [rubric, setRubric] = useState<Record<string, boolean>>({});
  const [confidence, setConfidence] = useState<Record<number, number>>({});
  const [seconds, setSeconds] = useState(0);

  const deck = useMemo(() => {
    const cores = roadmapData.topics.filter((t) => t.nodeType === "core").slice(0, 4);
    const tech = cores.map((t) => ({
      category: t.phaseTitle,
      question: `Explain ${t.title} and how you would apply it to a production ${roadmapData.title} challenge.`,
      hint: t.learningObjectives[0] || t.description,
    }));
    const behav = [
      {
        category: "Behavioral STAR",
        question: `Tell me about a time you had to learn a complex ${roadmapData.title} concept quickly under a deadline.`,
        hint: "Use Situation, Task, Action, and measurable Result.",
      },
      {
        category: "Trade-off & Communication",
        question: `How do you explain technical or analytical trade-offs in ${roadmapData.title} to non-specialist stakeholders?`,
        hint: "Give a concrete example focusing on business impact.",
      },
    ];
    if (focus === "CORE") return tech;
    if (focus === "BEHAVIORAL") return behav;
    return [...tech.slice(0, 3), ...behav];
  }, [roadmapData, focus]);

  useEffect(() => {
    if (stage !== "ACTIVE") return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [stage]);

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  if (stage === "LOBBY") {
    return (
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-[#E6D6CE] bg-white p-6 space-y-5"
      >
        <div className="space-y-1">
          <h2 className="font-heading text-lg font-bold text-[#2B1B1B]">
            {roadmapData.title} Mock Interview Simulator
          </h2>
          <p className="text-sm text-[#59413F]">
            Practice answering one question at a time with a live timer, structured notes, confidence ratings, and a session readiness summary.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["ALL", "Balanced Mix (5 Qs)"],
              ["CORE", "Core Domain Only"],
              ["BEHAVIORAL", "Behavioral STAR"],
            ] as const
          ).map(([val, label]) => (
            <motion.button
              key={val}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setFocus(val)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                focus === val
                  ? "bg-[#7A0F1F] text-white border-[#7A0F1F]"
                  : "bg-white text-[#2B1B1B] border-[#D8C5B8] hover:border-[#7A0F1F]"
              }`}
            >
              {label}
            </motion.button>
          ))}
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            setQIdx(0);
            setSeconds(0);
            setStage("ACTIVE");
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#4C0915] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 text-[#F2B63D]" />
          <span>Start Timed Session ({deck.length} Questions)</span>
        </motion.button>
      </motion.section>
    );
  }

  if (stage === "SUMMARY") {
    const rubricChecked = Object.values(rubric).filter(Boolean).length;
    const maxRubric = deck.length * 3;
    const readinessPct = Math.round((rubricChecked / Math.max(1, maxRubric)) * 100);
    return (
      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-xl border border-[#F2B63D] bg-white p-6 space-y-5 text-center"
      >
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF0C7] text-[#7A0F1F] mx-auto">
          <Award className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-bold text-[#2B1B1B]">
            Mock Session Complete!
          </h2>
          <p className="text-xs text-[#59413F]">
            {deck.length} questions practiced in {formatTime(seconds)} &bull; Rubric Score: {readinessPct}%
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => setStage("LOBBY")}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[#7A0F1F] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#F2B63D]" />
          <span>Practice Another Round</span>
        </motion.button>
      </motion.section>
    );
  }

  const current = deck[qIdx];

  return (
    <section className="rounded-xl border border-[#E6D6CE] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E4DA] pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded bg-[#7A0F1F] text-[#F2B63D] px-2.5 py-0.5 text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F2B63D] animate-pulse" />
            Question {qIdx + 1} of {deck.length}
          </span>
          <span className="text-xs font-semibold text-[#59413F]">{current?.category}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2B1B1B]">
            <Clock className="w-3.5 h-3.5 text-[#7A0F1F]" />
            {formatTime(seconds)}
          </span>
          <button
            type="button"
            onClick={() => setStage("LOBBY")}
            className="text-xs font-semibold text-[#7A0F1F] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Stepper bar */}
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${deck.length}, minmax(0, 1fr))` }}>
        {deck.map((_, idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full transition-colors ${
              idx <= qIdx ? "bg-[#7A0F1F]" : "bg-[#F0E4DA]"
            }`}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={qIdx}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <h3 className="font-heading text-lg font-bold text-[#2B1B1B]">{current?.question}</h3>
            <p className="text-xs text-[#59413F] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F2B63D] shrink-0" />
              <span>Hint: {current?.hint}</span>
            </p>
          </div>

          <textarea
            rows={5}
            value={notes[qIdx] ?? ""}
            onChange={(e) => setNotes((prev) => ({ ...prev, [qIdx]: e.target.value }))}
            placeholder="Jot down your structured answer bullet points or practice aloud before moving on..."
            className="w-full rounded-xl border border-[#D8C5B8] bg-[#FFF8F0]/35 p-3 text-xs text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/50 p-3.5 space-y-2">
              <p className="text-xs font-bold text-[#2B1B1B]">Self-Check Rubric</p>
              <div className="flex flex-wrap gap-2 text-xs">
                {["Stated clear structure", "Explained trade-offs", "Gave concrete example"].map((item) => {
                  const key = `${qIdx}:${item}`;
                  const checked = Boolean(rubric[key]);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setRubric((prev) => ({ ...prev, [key]: !prev[key] }))}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                        checked
                          ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                          : "bg-white border-[#D8C5B8] text-[#59413F]"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/50 p-3.5 space-y-2">
              <p className="text-xs font-bold text-[#2B1B1B]">Confidence Rating</p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setConfidence((prev) => ({ ...prev, [qIdx]: score }))}
                    className={`h-8 w-8 rounded-lg border text-xs font-bold cursor-pointer ${
                      confidence[qIdx] === score
                        ? "bg-[#F2B63D] border-[#2B1B1B] text-[#2B1B1B]"
                        : "bg-white border-[#D8C5B8] text-[#59413F]"
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          disabled={qIdx === 0}
          onClick={() => setQIdx((i) => Math.max(0, i - 1))}
          className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#D8C5B8] text-xs font-semibold disabled:opacity-40 cursor-pointer"
        >
          Previous
        </button>
        {qIdx < deck.length - 1 ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setQIdx((i) => i + 1)}
            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#7A0F1F] text-white text-xs font-bold cursor-pointer"
          >
            Next Question
          </motion.button>
        ) : (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setStage("SUMMARY")}
            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Finish Session</span>
          </motion.button>
        )}
      </div>
    </section>
  );
}

export function RoadmapStudyPlanTab({
  roadmapData,
  completedTopics,
  onToggleTopic,
}: {
  roadmapData: FlagshipRoadmapData;
  completedTopics: Record<string, boolean>;
  onToggleTopic: (key: string) => void;
}) {
  const [filter, setFilter] = useState<"ALL" | "REMAINING" | "DONE">("ALL");

  const total = roadmapData.topics.length;
  const doneCount = roadmapData.topics.filter((t) => completedTopics[t.key]).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E6D6CE] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#2B1B1B]">
          <span>
            Study Checklist: {doneCount} of {total} topics completed
          </span>
          <span className="text-[#7A0F1F]">{pct}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#FFF8F0] border border-[#E6D6CE] overflow-hidden">
          <motion.div
            className="h-full bg-[#7A0F1F]"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 220, damping: 26 }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {(
            [
              ["ALL", `All (${total})`],
              ["REMAINING", `Remaining (${total - doneCount})`],
              ["DONE", `Completed (${doneCount})`],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                filter === val
                  ? "bg-[#7A0F1F] text-white border-[#7A0F1F]"
                  : "bg-[#FFF8F0] text-[#59413F] border-[#E6D6CE]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {roadmapData.phases.map((ph) => {
        const phaseTopics = roadmapData.topics.filter((t) => t.phaseIndex === ph.orderIndex);
        const visibleTopics = phaseTopics.filter((t) => {
          const isDone = Boolean(completedTopics[t.key]);
          if (filter === "REMAINING") return !isDone;
          if (filter === "DONE") return isDone;
          return true;
        });
        if (visibleTopics.length === 0) return null;

        return (
          <section
            key={ph.orderIndex}
            className="rounded-xl border border-[#E6D6CE] bg-white p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#7A0F1F]">
                  Phase {ph.orderIndex}
                </span>
                <h3 className="font-heading text-sm font-bold text-[#2B1B1B]">{ph.title}</h3>
              </div>
              <span className="text-xs font-semibold text-[#59413F]">
                {phaseTopics.filter((t) => completedTopics[t.key]).length}/{phaseTopics.length} done
              </span>
            </div>

            <div className="space-y-2">
              {visibleTopics.map((t) => {
                const isDone = Boolean(completedTopics[t.key]);
                return (
                  <motion.button
                    key={t.key}
                    type="button"
                    layout
                    whileTap={{ scale: 0.99 }}
                    onClick={() => onToggleTopic(t.key)}
                    className={`w-full text-left rounded-lg border p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isDone
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-[#E6D6CE] bg-white hover:border-[#7A0F1F]"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#907D79] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-bold ${
                            isDone ? "line-through text-[#59413F]" : "text-[#2B1B1B]"
                          }`}
                        >
                          {t.title}
                        </p>
                        <p className="text-[11px] text-[#59413F] truncate">{t.description}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#7A0F1F] shrink-0">
                      ~{t.estimatedMinutes}m
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
