"use client";

import React, { useState, useEffect, useCallback } from "react";
import { StudentLayout } from "@/components/layouts/student-layout";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  InterviewKitSummary,
  InterviewPassportPreviewResult,
  InterviewPrepTheme,
  PreparedInterviewKit,
} from "@/lib/interview/types";
import { RoadmapLibrary } from "@/components/interview/roadmap-library";
import { ResourceCatalogue } from "@/components/interview/resource-catalogue";
import { InteractiveRoadmap } from "@/components/interview/interactive-roadmap";
import { StarPracticePanel } from "@/components/interview/star-practice-panel";
import { MockInterviewPanel } from "@/components/interview/mock-interview-panel";
import { StudyPlanPanel } from "@/components/interview/study-plan-panel";
import { SkeletonList } from "@/components/interview/ui/skeleton-list";
import { StatusBadge } from "@/components/interview/ui/status-badge";
import { Toast } from "@/components/interview/ui/toast";

interface InterviewPrepClientProps {
  studentName: string;
  initialKits?: InterviewKitSummary[];
  initialActiveKit?: PreparedInterviewKit | null;
  passportPreview?: InterviewPassportPreviewResult | null;
  initialJobTitle?: string;
  initialCompany?: string;
  initialDomain?: string;
  initialTab?: "ROADMAP" | "QUESTIONS_STAR" | "MOCK_INTERVIEW" | "STUDY_PLAN" | "RESOURCES";
  initialTopicId?: string;
  initialMode?: "library" | "workspace";
  publishedResourceStats?: Record<string, { free: number; paid: number }>;
}

type WorkspaceTab = "ROADMAP" | "QUESTIONS_STAR" | "MOCK_INTERVIEW" | "STUDY_PLAN" | "RESOURCES";

const WORKSPACE_TABS: readonly { key: WorkspaceTab; label: string }[] = [
  { key: "ROADMAP", label: "Roadmap" },
  { key: "QUESTIONS_STAR", label: "Questions & STAR" },
  { key: "MOCK_INTERVIEW", label: "Mock Interview" },
  { key: "STUDY_PLAN", label: "Study Plan" },
  { key: "RESOURCES", label: "Resources" },
];

export function InterviewPrepClient({
  studentName,
  initialKits,
  initialActiveKit,
  passportPreview: _passportPreview = null,
  initialJobTitle: _initialJobTitle,
  initialCompany: _initialCompany,
  initialDomain: _initialDomain,
  initialTab = "ROADMAP",
  initialTopicId,
  initialMode = "library",
  publishedResourceStats = {},
}: InterviewPrepClientProps) {
  const [kits, setKits] = useState<InterviewKitSummary[]>(initialKits || []);
  const [activeKit, setActiveKit] = useState<PreparedInterviewKit | null>(initialActiveKit || null);
  const [viewMode, setViewMode] = useState<"library" | "workspace">(
    initialMode === "workspace" && initialActiveKit ? "workspace" : "library"
  );
  const [loading, setLoading] = useState(initialKits === undefined);
  const [kitLoading, setKitLoading] = useState(false);
  const [kitError, setKitError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyErrorKey, setCopyErrorKey] = useState<string | null>(null);
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(
    new Set(["q-tech-1", "q-health-1", "q-comm-1"])
  );
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(initialTab);
  const [roadmapPercent, setRoadmapPercent] = useState<number | null>(null);
  const [roadmapDoneCount, setRoadmapDoneCount] = useState<number>(0);
  const [roadmapTotalCount, setRoadmapTotalCount] = useState<number>(0);
  const [nextStepTopic, setNextStepTopic] = useState<string | null>(null);

  const syncUrlParams = useCallback((kitId: string | null, tab: WorkspaceTab, topicId?: string | null) => {
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      if (kitId) {
        url.searchParams.set("kit", kitId);
        url.searchParams.set("tab", tab);
        if (topicId) url.searchParams.set("topic", topicId);
        else url.searchParams.delete("topic");
      } else {
        url.searchParams.delete("kit");
        url.searchParams.delete("tab");
        url.searchParams.delete("topic");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {}
  }, []);

  const handleTabChange = (nextTab: WorkspaceTab) => {
    setWorkspaceTab(nextTab);
    syncUrlParams(activeKit?.id ?? null, nextTab);
  };

  const loadKitDetails = useCallback(
    async (kitId: string) => {
      setKitLoading(true);
      setKitError(null);
      try {
        const res = await fetch(`/api/interview-prep/${kitId}`, { credentials: "include" });
        if (!res.ok) {
          throw new Error("Could not load the selected interview kit.");
        }
        const data = (await res.json()) as PreparedInterviewKit;
        setActiveKit(data);
        syncUrlParams(data.id, workspaceTab);
      } catch (err) {
        setKitError(err instanceof Error ? err.message : "Failed to load kit details");
      } finally {
        setKitLoading(false);
      }
    },
    [syncUrlParams, workspaceTab]
  );

  useEffect(() => {
    if (initialKits !== undefined) return;
    let ignore = false;
    fetch("/api/interview-prep", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data?.kits) {
          setKits(data.kits);
          if (data.kits.length > 0) {
            fetch(`/api/interview-prep/${data.kits[0].id}`, { credentials: "include" })
              .then((r) => (r.ok ? r.json() : null))
              .then((kit) => {
                if (!ignore && kit) setActiveKit(kit);
              });
          }
        }
      })
      .catch((err) => console.error("Error on mount:", err))
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [initialKits]);

  // Fetch active kit roadmap progress summary for header & "Next best step" card
  useEffect(() => {
    if (!activeKit?.id) return;
    let cancelled = false;
    fetch(`/api/interview-prep/${encodeURIComponent(activeKit.id)}/roadmap`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((rm) => {
        if (cancelled || !rm) return;
        if (rm.available && rm.stats) {
          setRoadmapPercent(rm.stats.percentComplete ?? 0);
          setRoadmapDoneCount(rm.stats.completedTopics ?? 0);
          setRoadmapTotalCount(rm.stats.totalTopics ?? 0);
          const nextUncompleted = (rm.phases || [])
            .flatMap((p: { topics?: Array<{ title: string; status: string; unmetPrerequisiteIds?: string[] }> }) => p.topics || [])
            .find((t: { status: string; unmetPrerequisiteIds?: string[] }) => t.status !== "COMPLETED" && (t.unmetPrerequisiteIds?.length ?? 0) === 0);
          setNextStepTopic(nextUncompleted?.title ?? null);
        } else {
          setRoadmapPercent(0);
          setRoadmapDoneCount(0);
          setRoadmapTotalCount(0);
          setNextStepTopic(null);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeKit?.id, workspaceTab]);

  const handleOpenKit = (kitId: string) => {
    setViewMode("workspace");
    setWorkspaceTab("ROADMAP");
    void loadKitDetails(kitId);
  };

  const toggleQuestionExpand = (qId: string) => {
    setExpandedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const copyToClipboard = async (text: string, key: string) => {
    setCopyErrorKey(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard API unavailable");
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      setCopyErrorKey(key);
      setTimeout(() => setCopyErrorKey(null), 3500);
    }
  };

  return (
    <StudentLayout userName={studentName}>
      <div className="min-h-screen bg-[#FFF8F0]/50 p-4 sm:p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {loading ? (
            <SkeletonList count={3} />
          ) : viewMode === "library" || !activeKit ? (
            <RoadmapLibrary
              kits={kits}
              activeKit={activeKit}
              activeKitPercent={roadmapPercent}
              activeTopicTitle={nextStepTopic}
              publishedResourceStats={publishedResourceStats}
              onSelectKit={handleOpenKit}
            />
          ) : (
            <div className="space-y-5">
              {kitError && (
                <Toast type="err" message={kitError} onDismiss={() => setKitError(null)} />
              )}

              {kitLoading ? (
                <SkeletonList count={3} />
              ) : (
                <>
                  {/* Top Bar: <- All Roadmaps, Title, One-line description, Starter roadmap badge */}
                  <div className="bg-white rounded-xl border border-[#E6D6CE] p-4 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode("library");
                          syncUrlParams(null, "ROADMAP", null);
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8C5B8] bg-white hover:bg-[#FFF8F0] text-xs font-semibold text-[#2B1B1B] cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 text-[#7A0F1F]" aria-hidden="true" />
                        <span>All Roadmaps</span>
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone="info" label="Starter roadmap" />
                        {activeKit.domain && (
                          <StatusBadge tone="available" label={activeKit.domain} />
                        )}
                        {activeKit.useCareerPassport && (
                          <StatusBadge tone="completed" label="Career Passport Linked" />
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#2B1B1B]">
                        {activeKit.jobTitle}
                      </h1>
                      <p className="text-sm text-[#59413F]">
                        {[
                          activeKit.companyName
                            ? `Tailored for ${activeKit.companyName}`
                            : "Step-by-step domain preparation pathway",
                          activeKit.targetLevel ? activeKit.targetLevel.replace(/_/g, " ") : null,
                          activeKit.location || null,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    </div>

                    {/* Progress Strip */}
                    <div className="rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/60 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#2B1B1B]">
                        <span>
                          {roadmapDoneCount} of {roadmapTotalCount} topics done
                        </span>
                        <span className="text-[#7A0F1F]">
                          Tracking progress ({roadmapPercent ?? 0}%)
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuenow={roadmapPercent ?? 0}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Roadmap completion progress"
                        className="h-2 w-full rounded-full bg-white border border-[#E6D6CE] overflow-hidden"
                      >
                        <div
                          className="h-full bg-[#7A0F1F] transition-all duration-300"
                          style={{ width: `${roadmapPercent ?? 0}%` }}
                        />
                      </div>
                    </div>

                    {/* 5-Tab Workspace Navigation */}
                    <div
                      role="tablist"
                      aria-label="Interview Prep workspace sections"
                      className="flex items-center gap-2 overflow-x-auto pb-1 pt-2 border-t border-[#EBDDD1]"
                    >
                      {WORKSPACE_TABS.map(({ key, label }) => {
                        const active = workspaceTab === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => handleTabChange(key)}
                            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A0F1F] ${
                              active
                                ? "bg-[#7A0F1F] text-white border-[#7A0F1F]"
                                : "bg-[#FFF8F0] text-[#2B1B1B] border-[#D8C5B8] hover:border-[#7A0F1F]"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Tab Content */}
                  {workspaceTab === "ROADMAP" && (
                    <div className="space-y-6">
                      <InteractiveRoadmap
                        kitId={activeKit.id}
                        domain={activeKit.domain || null}
                        initialTopicId={initialTopicId}
                        onTopicChange={(topicId) =>
                          syncUrlParams(activeKit.id, "ROADMAP", topicId)
                        }
                      />

                      {/* Collapsible "About this roadmap" (Prep Overview content) + Static FAQ */}
                      <div className="rounded-xl border border-[#E6D6CE] bg-white overflow-hidden">
                        <button
                          type="button"
                          aria-expanded={aboutExpanded}
                          onClick={() => setAboutExpanded((v) => !v)}
                          className="w-full min-h-[52px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#FFF8F0]/50 cursor-pointer"
                        >
                          <div>
                            <h2 className="font-heading text-sm sm:text-base font-bold text-[#2B1B1B]">
                              About this roadmap &amp; common interview questions
                            </h2>
                            <p className="text-xs text-[#59413F]">
                              Starter 3-phase pathway with domain question themes and STAR guidance
                            </p>
                          </div>
                          {aboutExpanded ? (
                            <ChevronUp className="w-5 h-5 text-[#59413F] shrink-0" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-[#59413F] shrink-0" />
                          )}
                        </button>

                        {aboutExpanded && (
                          <div className="border-t border-[#E6D6CE] p-5 space-y-6">
                            {activeKit.themes.length === 0 ? (
                              <p className="text-xs text-[#59413F]">
                                No static question themes added for this kit yet.
                              </p>
                            ) : (
                              <div className="space-y-6">
                                {activeKit.themes.map((theme: InterviewPrepTheme, tIdx: number) => (
                                  <div key={tIdx} className="space-y-3">
                                    <div className="border-l-4 border-[#F2B63D] pl-3">
                                      <h4 className="font-heading text-sm font-bold text-[#2B1B1B]">
                                        {theme.themeName}
                                      </h4>
                                      <p className="text-xs text-[#59413F]">{theme.description}</p>
                                    </div>

                                    <div className="divide-y divide-[#EBDDD1] rounded-xl border border-[#EBDDD1] overflow-hidden">
                                      {theme.questions.map((q) => {
                                        const isExpanded = expandedQuestions.has(q.id);
                                        return (
                                          <div key={q.id} className="bg-white">
                                            <button
                                              type="button"
                                              aria-expanded={isExpanded}
                                              onClick={() => toggleQuestionExpand(q.id)}
                                              className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FFF8F0]/60 cursor-pointer"
                                            >
                                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
                                                <StatusBadge
                                                  tone={q.category === "TECHNICAL" ? "info" : "available"}
                                                  label={q.category}
                                                  className="self-start sm:self-center shrink-0"
                                                />
                                                <span className="text-xs sm:text-sm font-bold text-[#2B1B1B]">
                                                  {q.question}
                                                </span>
                                              </div>
                                              <span className="text-[#59413F] shrink-0" aria-hidden="true">
                                                {isExpanded ? (
                                                  <ChevronUp className="w-4 h-4" />
                                                ) : (
                                                  <ChevronDown className="w-4 h-4" />
                                                )}
                                              </span>
                                            </button>

                                            {isExpanded && (
                                              <div className="px-4 pb-4 pt-2 border-t border-[#EBDDD1] bg-[#FFF8F0]/45 space-y-3 text-xs sm:text-sm">
                                                <p className="text-[#59413F]">
                                                  <strong className="text-[#2B1B1B]">Evaluator context: </strong>
                                                  {q.context}
                                                </p>

                                                <div className="rounded-xl border border-[#EBDDD1] bg-white p-3 space-y-2">
                                                  <div className="flex items-center justify-between gap-2">
                                                    <strong className="text-[#2B1B1B] inline-flex items-center gap-1.5 text-xs">
                                                      <Sparkles className="w-3.5 h-3.5 text-[#F2B63D]" aria-hidden="true" />
                                                      <span>Recommended STAR Framework</span>
                                                    </strong>
                                                    <button
                                                      type="button"
                                                      onClick={() => void copyToClipboard(q.responseFramework, q.id)}
                                                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8C5B8] bg-white hover:bg-[#FFF8F0] text-xs font-bold text-[#7A0F1F] inline-flex items-center gap-1.5 cursor-pointer"
                                                    >
                                                      {copiedKey === q.id ? (
                                                        <>
                                                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                                                          <span>Copied</span>
                                                        </>
                                                      ) : copyErrorKey === q.id ? (
                                                        <span className="text-rose-700">Copy blocked</span>
                                                      ) : (
                                                        <>
                                                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                                          <span>Copy</span>
                                                        </>
                                                      )}
                                                    </button>
                                                  </div>
                                                  <p className="text-xs sm:text-sm text-[#2B1B1B] leading-relaxed">
                                                    {q.responseFramework}
                                                  </p>
                                                </div>

                                                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex items-start gap-2 text-emerald-950 text-xs">
                                                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                                                  <div>
                                                    <strong className="block font-semibold">
                                                      Proof Bank Evidence Linkage
                                                    </strong>
                                                    <span>{q.proofBankCitationAdvice}</span>
                                                  </div>
                                                </div>

                                                {q.keyTalkingPoints.length > 0 && (
                                                  <div className="space-y-1 text-xs">
                                                    <strong className="text-[#2B1B1B]">Key points to emphasize:</strong>
                                                    <ul className="list-disc pl-5 space-y-1 text-[#59413F]">
                                                      {q.keyTalkingPoints.map((pt, i) => (
                                                        <li key={i}>{pt}</li>
                                                      ))}
                                                    </ul>
                                                  </div>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Static FAQ */}
                            <div className="border-t border-[#E6D6CE] pt-4 space-y-2">
                              <h3 className="font-heading text-sm font-bold text-[#2B1B1B]">
                                Frequently Asked Questions
                              </h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#59413F]">
                                <div className="rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/40 p-3 space-y-1">
                                  <p className="font-bold text-[#2B1B1B]">How are topics unlocked?</p>
                                  <p>Core entry topics start unlocked. Complete prerequisite topics first to unlock dependent advanced topics.</p>
                                </div>
                                <div className="rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/40 p-3 space-y-1">
                                  <p className="font-bold text-[#2B1B1B]">Are resources curated or AI-generated?</p>
                                  <p>Topic resources come from our pre-stored, admin-reviewed catalogue and show whether each link is free, freemium, or paid.</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {workspaceTab === "QUESTIONS_STAR" && (
                    <StarPracticePanel kitId={activeKit.id} />
                  )}
                  {workspaceTab === "MOCK_INTERVIEW" && (
                    <MockInterviewPanel kitId={activeKit.id} />
                  )}
                  {workspaceTab === "STUDY_PLAN" && (
                    <StudyPlanPanel kitId={activeKit.id} />
                  )}
                  {workspaceTab === "RESOURCES" && (
                    <ResourceCatalogue
                      kitId={activeKit.id}
                      domain={activeKit.domain || null}
                      roleTitle={activeKit.jobTitle || null}
                    />
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
