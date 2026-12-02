"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  List,
  Lock,
  Network,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { PaginationControls } from "@/components/interview/ui/pagination-controls";
import type {
  FlagshipRoadmapData,
  FlagshipTopicDef,
  RoadmapMilestoneDef,
  TopicGroupDef,
} from "@/lib/interview/roadmaps/types";
import { getRoadmapBySlug, type RoadmapCatalogItem } from "@/lib/interview/roadmap-catalog";
import {
  RoadmapMockInterviewTab,
  RoadmapQuestionsStarTab,
  RoadmapStudyPlanTab,
} from "./roadmap-interview-prep-tabs";

interface PublishedTopicResource {
  id: string;
  title: string;
  provider: string;
  url: string;
  resourceType: string;
  accessClassification: string;
  verificationStatus: string;
  estimatedMinutes: number | null;
  sourceCategory?: string | null;
  accessRequirements?: string | null;
  topicKey: string | null;
  topicSlug: string | null;
  topicTags?: string[];
}

interface CatalogRoadmapViewerProps {
  catalogItem: RoadmapCatalogItem;
  roadmapData: FlagshipRoadmapData;
  publishedResources: PublishedTopicResource[];
}

type CatalogTab = "ROADMAP" | "QUESTIONS_STAR" | "MOCK_INTERVIEW" | "STUDY_PLAN" | "RESOURCES";

const CATALOG_TABS: readonly { key: CatalogTab; label: string }[] = [
  { key: "ROADMAP", label: "Roadmap" },
  { key: "QUESTIONS_STAR", label: "Questions & STAR" },
  { key: "MOCK_INTERVIEW", label: "Mock Interview" },
  { key: "STUDY_PLAN", label: "Study Plan" },
  { key: "RESOURCES", label: "Resources" },
];

const FREE_ACCESS = new Set([
  "COMPLETELY_FREE",
  "FREE_ACCOUNT_REQUIRED",
  "FREE_WITH_PAID_CERT",
]);

const ACCESS_LABELS: Record<string, string> = {
  COMPLETELY_FREE: "Completely Free",
  FREE_ACCOUNT_REQUIRED: "Free Account Required",
  FREE_WITH_PAID_CERT: "Free Content • Paid Cert",
  FREEMIUM: "Freemium",
  PAID: "Paid",
  UNVERIFIED: "Unverified",
};

const FORMAT_LABELS: Record<string, string> = {
  OFFICIAL_DOCS: "Official docs",
  FREE_COURSE: "Course",
  VIDEO: "Video",
  ARTICLE: "Article",
  INTERACTIVE: "Interactive",
  PRACTICE: "Practice",
  OPEN_SOURCE: "Open source",
  STANDARDS: "Standards",
};

const TOPIC_RESOURCE_PAGE_SIZE = 6;
const CATALOG_RESOURCES_PAGE_SIZE = 18;

export function CatalogRoadmapViewer({
  catalogItem,
  roadmapData,
  publishedResources,
}: CatalogRoadmapViewerProps) {
  const [activeTab, setActiveTab] = useState<CatalogTab>("ROADMAP");
  const [viewMode, setViewMode] = useState<"DIAGRAM" | "LIST">("DIAGRAM");
  const [selectedKey, setSelectedKey] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const t = new URLSearchParams(window.location.search).get("topic");
      if (t) {
        const match = roadmapData.topics.find((x) => x.slug === t || x.key === t);
        if (match) return match.key;
      }
    }
    return roadmapData.topics[0]?.key ?? null;
  });
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return Boolean(new URLSearchParams(window.location.search).get("topic"));
    }
    return false;
  });
  const [drawerTab, setDrawerTab] = useState<"RESOURCES" | "OBJECTIVES">("RESOURCES");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [diagramZoom, setDiagramZoom] = useState<number>(1);
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({});
  const progressStorageKey = `ce_roadmap_progress_${roadmapData.slug}`;
  const [completedTopics, setCompletedTopics] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(progressStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const toggleTopicCompleted = (key: string) => {
    setCompletedTopics((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(progressStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };
  const completedCount = roadmapData.topics.filter((t) => completedTopics[t.key]).length;
  const progressPct =
    roadmapData.topics.length > 0
      ? Math.round((completedCount / roadmapData.topics.length) * 100)
      : 0;
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const drawerBodyRef = useRef<HTMLDivElement | null>(null);
  const resourcesSectionRef = useRef<HTMLElement | null>(null);
  const [resourcePage, setResourcePage] = useState(1);
  const [catalogResourcesPage, setCatalogResourcesPage] = useState(1);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (drawerOpen && drawerBodyRef.current) {
      drawerBodyRef.current.scrollTop = 0;
    }
  }, [drawerOpen, selectedKey, drawerTab]);

  const selectTopic = (key: string) => {
    setSelectedKey(key);
    setDrawerOpen(true);
    setDrawerTab("RESOURCES");
    setResourcePage(1);
    const topic = roadmapData.topics.find((t) => t.key === key);
    if (typeof window !== "undefined" && topic) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("topic", topic.slug);
        window.history.replaceState({}, "", url.toString());
      } catch {}
    }
  };

  const selectedTopic: FlagshipTopicDef | null = useMemo(
    () => roadmapData.topics.find((t) => t.key === selectedKey) ?? null,
    [roadmapData.topics, selectedKey]
  );

  const selectedPrereqs = useMemo(() => {
    if (!selectedTopic) return [];
    return selectedTopic.prerequisites
      .map((pk) => roadmapData.topics.find((t) => t.key === pk))
      .filter((t): t is FlagshipTopicDef => Boolean(t));
  }, [roadmapData.topics, selectedTopic]);

  const relatedItems = useMemo(
    () =>
      (catalogItem.relatedSlugs || [])
        .map((s) => getRoadmapBySlug(s))
        .filter((x): x is RoadmapCatalogItem => Boolean(x)),
    [catalogItem.relatedSlugs]
  );

  // Group topics into 3-column spine rows per phase: Left Groups — Core Spine — Right Groups + Milestones
  const phaseSections = useMemo(() => {
    const topicByKey = new Map(roadmapData.topics.map((t) => [t.key, t]));
    const allGroups = roadmapData.groups ?? [];
    const allMilestones = roadmapData.milestones ?? [];

    return roadmapData.phases.map((ph) => {
      const phaseTopics = roadmapData.topics.filter(
        (t) => t.phaseIndex === ph.orderIndex
      );
      const coreTopics = phaseTopics.filter((t) => t.nodeType === "core");
      const branchTopics = phaseTopics.filter((t) => t.nodeType !== "core");
      const phaseGroups = allGroups.filter((g) => g.phaseIndex === ph.orderIndex);
      const phaseMilestones = allMilestones.filter((m) => m.phaseIndex === ph.orderIndex);

      const groupedTopicKeys = new Set<string>(
        phaseGroups.flatMap((g) => g.topicKeys)
      );
      const assignedBranches = new Set<string>();
      const assignedGroups = new Set<string>();

      const rows = coreTopics.map((core) => {
        const coreGroups = phaseGroups.filter(
          (g) => !assignedGroups.has(g.id) && g.anchorTopicKey === core.key
        );
        coreGroups.forEach((g) => assignedGroups.add(g.id));

        const resolveGroup = (g: TopicGroupDef) => ({
          ...g,
          topics: g.topicKeys
            .map((k) => topicByKey.get(k))
            .filter((t): t is FlagshipTopicDef => Boolean(t)),
        });

        const leftGroups = coreGroups.filter((g) => g.side === "left").map(resolveGroup);
        const rightGroups = coreGroups.filter((g) => g.side !== "left").map(resolveGroup);

        const branches = branchTopics.filter(
          (b) =>
            !groupedTopicKeys.has(b.key) &&
            !assignedBranches.has(b.key) &&
            b.prerequisites.includes(core.key)
        );
        branches.forEach((b) => assignedBranches.add(b.key));

        const milestones = phaseMilestones.filter((m) => m.afterTopicKey === core.key);

        return { core, leftGroups, rightGroups, branches, milestones };
      });

      // Attach any unanchored phase groups or branches to the last core row
      if (rows.length > 0) {
        const lastRow = rows[rows.length - 1];
        const remainingGroups = phaseGroups.filter((g) => !assignedGroups.has(g.id));
        for (const g of remainingGroups) {
          const resolved = {
            ...g,
            topics: g.topicKeys
              .map((k) => topicByKey.get(k))
              .filter((t): t is FlagshipTopicDef => Boolean(t)),
          };
          if (g.side === "left") lastRow.leftGroups.push(resolved);
          else lastRow.rightGroups.push(resolved);
        }
        const unassigned = branchTopics.filter(
          (b) => !groupedTopicKeys.has(b.key) && !assignedBranches.has(b.key)
        );
        lastRow.branches.push(...unassigned);
      }

      return {
        phase: ph,
        rows,
        allTopics: phaseTopics,
      };
    });
  }, [roadmapData]);

  const topicResources = useMemo(() => {
    if (!selectedTopic) {
      return { recommended: [], paid: [], free: [], totalCount: 0, totalPages: 1, currentPage: 1 };
    }
    const matched = publishedResources.filter(
      (r) =>
        r.topicKey === selectedTopic.key ||
        r.topicSlug === selectedTopic.slug ||
        r.topicTags?.includes(selectedTopic.key)
    );
    const recommendedAll = matched.filter((r) => r.sourceCategory === "RECOMMENDED");
    const freeAll = matched.filter(
      (r) => r.sourceCategory !== "RECOMMENDED" && FREE_ACCESS.has(r.accessClassification)
    );
    const paidAll = matched.filter(
      (r) => r.sourceCategory !== "RECOMMENDED" && !FREE_ACCESS.has(r.accessClassification)
    );
    const ordered = [
      ...recommendedAll.map((item) => ({ group: "recommended" as const, item })),
      ...paidAll.map((item) => ({ group: "paid" as const, item })),
      ...freeAll.map((item) => ({ group: "free" as const, item })),
    ];
    const totalPages = Math.max(1, Math.ceil(ordered.length / TOPIC_RESOURCE_PAGE_SIZE));
    const currentPage = Math.min(resourcePage, totalPages);
    const start = (currentPage - 1) * TOPIC_RESOURCE_PAGE_SIZE;
    const slice = ordered.slice(start, start + TOPIC_RESOURCE_PAGE_SIZE);
    return {
      recommended: slice.filter((x) => x.group === "recommended").map((x) => x.item),
      paid: slice.filter((x) => x.group === "paid").map((x) => x.item),
      free: slice.filter((x) => x.group === "free").map((x) => x.item),
      totalCount: ordered.length,
      totalPages,
      currentPage,
    };
  }, [publishedResources, selectedTopic, resourcePage]);

  return (
    <div className="space-y-4">
      {/* Clean Roadmap Header */}
      <div className="bg-white rounded-xl border border-[#E6D6CE] px-5 pt-4 pb-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/interview-prep"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#59413F] hover:text-[#7A0F1F]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Roadmaps</span>
          </Link>
        </div>

        <div className="space-y-1">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#2B1B1B]">
            {roadmapData.title}
          </h1>
          <p className="text-sm text-[#59413F]">{roadmapData.description}</p>
        </div>

        {/* Live Animated Progress Bar */}
        <div className="rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/60 px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#2B1B1B]">
            <span>
              {completedCount} of {roadmapData.topics.length} topics mastered
            </span>
            <span className="text-[#7A0F1F]">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white border border-[#E6D6CE] overflow-hidden">
            <motion.div
              className="h-full bg-[#7A0F1F]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ type: "spring", stiffness: 220, damping: 26 }}
            />
          </div>
        </div>

        {/* Underline Tabs */}
        <div
          role="tablist"
          aria-label="Roadmap sections"
          className="flex items-center gap-5 overflow-x-auto pt-2 border-t border-[#F0E4DA]"
        >
          {CATALOG_TABS.map(({ key, label }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(key)}
                className={`min-h-[42px] py-2 text-xs sm:text-sm font-semibold border-b-2 shrink-0 transition-colors cursor-pointer ${
                  active
                    ? "border-[#7A0F1F] text-[#2B1B1B]"
                    : "border-transparent text-[#59413F] hover:text-[#2B1B1B]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Info Banner + Collapsible "What is [Roadmap]?" */}
      <div className="rounded-xl border border-[#E6D6CE] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFF8E6] px-4 py-2.5 border-b border-[#F2B63D]/40 text-xs">
          <span className="font-medium text-[#2B1B1B]">
            <strong>{roadmapData.topics.length}</strong> topics across{" "}
            <strong>{roadmapData.phases.length}</strong> phases &bull; Click any topic to open curated resources
          </span>
          <div className="inline-flex rounded-lg border border-[#D8C5B8] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("DIAGRAM")}
              className={`min-h-[32px] px-2.5 rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                viewMode === "DIAGRAM" ? "bg-[#7A0F1F] text-white" : "text-[#59413F]"
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Diagram</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("LIST")}
              className={`min-h-[32px] px-2.5 rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                viewMode === "LIST" ? "bg-[#7A0F1F] text-white" : "text-[#59413F]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAboutOpen((v) => !v)}
          className="w-full min-h-[42px] px-4 py-2 flex items-center justify-between text-xs font-semibold text-[#2B1B1B] hover:bg-[#FFF8F0]/60 cursor-pointer"
        >
          <span>What is a {roadmapData.title}?</span>
          {aboutOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {aboutOpen && (
          <div className="px-4 pb-3 pt-1 text-xs text-[#59413F] border-t border-[#F0E4DA]">
            {roadmapData.description}
          </div>
        )}
      </div>

      {/* Tab 1: Clean Full-Page Flowchart Diagram (NO minimap, NO zoom/pan box!) */}
      {activeTab === "ROADMAP" && (
        <>
          {viewMode === "DIAGRAM" ? (
            <div className="rounded-xl border border-[#E6D6CE] bg-white p-4 sm:p-6 space-y-6">
              {/* Top Legend, Related Roadmaps & Zoom Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F0E4DA]">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#2B1B1B]">
                    <span className="w-3.5 h-3.5 rounded bg-[#F2B63D] border-2 border-[#2B1B1B]" />
                    Core Topic
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#2B1B1B]">
                    <span className="w-3.5 h-3.5 rounded bg-[#FFF8E6] border border-[#7A0F1F]" />
                    Subtopic
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#59413F]">
                    <span className="w-3.5 h-3.5 rounded bg-white border border-dashed border-[#7A0F1F]" />
                    Optional
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#59413F]">
                    <Lock className="w-3.5 h-3.5 text-[#7A0F1F]" />
                    Prerequisite order
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {relatedItems.length > 0 && (
                    <div className="hidden xl:flex items-center gap-1.5 text-xs mr-2">
                      <span className="font-semibold text-[#59413F]">Related:</span>
                      {relatedItems.slice(0, 3).map((rel) => (
                        <Link
                          key={rel.slug}
                          href={`/interview-prep/roadmaps/${encodeURIComponent(rel.slug)}`}
                          className="rounded-md border border-[#E6D6CE] bg-[#FFF8F0] px-2 py-1 text-[11px] font-semibold text-[#7A0F1F] hover:border-[#7A0F1F]"
                        >
                          {rel.title}
                        </Link>
                      ))}
                    </div>
                  )}
                  <div className="hidden md:inline-flex items-center rounded-lg border border-[#D8C5B8] bg-[#FFF8F0] p-0.5 text-[11px] font-semibold">
                    {[0.8, 0.9, 1, 1.1].map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setDiagramZoom(z)}
                        className={`px-2 py-1 rounded cursor-pointer ${
                          diagramZoom === z
                            ? "bg-[#7A0F1F] text-white"
                            : "text-[#59413F] hover:text-[#2B1B1B]"
                        }`}
                      >
                        {Math.round(z * 100)}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Centered 3-Column Grouped Flowchart Canvas */}
              <div className="overflow-x-auto pb-2">
                <div
                  className="space-y-10 mx-auto transition-transform origin-top"
                  style={
                    diagramZoom !== 1
                      ? { transform: `scale(${diagramZoom})`, width: `${100 / diagramZoom}%` }
                      : undefined
                  }
                >
                  {phaseSections.map(({ phase, rows }, pIdx) => (
                    <section key={phase.orderIndex} className="space-y-5">
                      {/* Phase Banner */}
                      <div className="flex flex-col items-center text-center gap-1">
                        <span className="rounded-md bg-[#7A0F1F] text-[#F2B63D] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                          Phase {phase.orderIndex}
                        </span>
                        <h2 className="font-heading text-base sm:text-lg font-bold text-[#2B1B1B]">
                          {phase.title}
                        </h2>
                        <p className="text-xs text-[#59413F] max-w-xl">{phase.description}</p>
                      </div>

                      {/* Rows: Left Groups — Dotted — Gold Core Spine — Dotted — Right Groups */}
                      <div className="space-y-0">
                        {rows.map(({ core, leftGroups, rightGroups, branches, milestones }, rIdx) => {
                          const isCoreSelected = core.key === selectedKey && drawerOpen;
                          const isLastRow =
                            pIdx === phaseSections.length - 1 && rIdx === rows.length - 1;
                          const effectiveRightGroups =
                            rightGroups.length === 0 && branches.length > 0
                              ? [
                                  {
                                    id: `${core.key}-branches`,
                                    title: "Related Topics",
                                    phaseIndex: phase.orderIndex,
                                    side: "right" as const,
                                    columns: (branches.length >= 4 ? 2 : 1) as 1 | 2,
                                    topicKeys: branches.map((b) => b.key),
                                    topics: branches,
                                  },
                                ]
                              : rightGroups;

                          const renderTopicBtn = (t: FlagshipTopicDef) => {
                            const isSel = t.key === selectedKey && drawerOpen;
                            const isOpt = t.nodeType === "optional";
                            const isDone = Boolean(completedTopics[t.key]);
                            return (
                              <motion.button
                                key={t.key}
                                type="button"
                                whileHover={{ y: -2, scale: 1.01 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => selectTopic(t.key)}
                                className={`min-h-[44px] w-full rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                                  isSel
                                    ? "bg-[#FFF0C7] border-2 border-[#7A0F1F]"
                                    : isDone
                                      ? "bg-emerald-50/80 border border-emerald-400 hover:border-emerald-600"
                                      : isOpt
                                        ? "bg-white border border-dashed border-[#7A0F1F]/65 hover:border-[#7A0F1F] hover:bg-[#FFF8E6]"
                                        : "bg-[#FFF8E6] border border-[#7A0F1F]/70 hover:border-[#7A0F1F] hover:bg-[#FFF0C7]/75"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[11px] font-bold text-[#2B1B1B] leading-snug">
                                    {t.title}
                                  </span>
                                  <CheckCircle2
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      isDone ? "text-emerald-700" : "text-[#7A0F1F]/45"
                                    }`}
                                  />
                                </div>
                                <div className="text-[10px] font-medium text-[#59413F] mt-0.5">
                                  {isDone ? "Completed" : isOpt ? "Optional" : "Topic"} &bull; ~{t.estimatedMinutes}m
                                </div>
                              </motion.button>
                            );
                          };

                          const renderGroupCard = (
                            grp: TopicGroupDef & { topics: FlagshipTopicDef[] }
                          ) => (
                            <div
                              key={grp.id}
                              className="rounded-xl border-2 border-[#2B1B1B] bg-[#FFFDF9] p-3 space-y-2 shadow-xs"
                            >
                              <div className="flex items-center justify-between gap-2 border-b border-[#E6D6CE] pb-1.5">
                                <span className="text-xs font-bold text-[#2B1B1B]">
                                  {grp.title}
                                </span>
                                <span className="text-[10px] font-semibold text-[#7A0F1F]">
                                  {grp.topics.length}
                                </span>
                              </div>
                              <div
                                className={`grid gap-2 ${
                                  grp.columns === 2 || grp.topics.length >= 4
                                    ? "grid-cols-1 sm:grid-cols-2"
                                    : "grid-cols-1"
                                }`}
                              >
                                {grp.topics.map(renderTopicBtn)}
                              </div>
                            </div>
                          );

                          return (
                            <div key={core.key} className="space-y-0">
                              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_28px_210px_28px_minmax(0,1fr)] items-center gap-3 lg:gap-0">
                                {/* Left Grouped Containers (order-2 on mobile so core comes first) */}
                                <div className="order-2 lg:order-1 space-y-3 pl-4 lg:pl-0 border-l-2 border-dotted border-[#7A0F1F] lg:border-l-0">
                                  {leftGroups.map(renderGroupCard)}
                                </div>

                                {/* Left Dotted Connector */}
                                <div className="hidden lg:flex lg:order-2 items-center">
                                  {leftGroups.length > 0 && (
                                    <div className="w-full border-t-2 border-dotted border-[#7A0F1F]" />
                                  )}
                                </div>

                                {/* Center Gold Core Node */}
                                <div className="order-1 lg:order-3">
                                  <motion.button
                                    type="button"
                                    whileHover={{ y: -2, scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => selectTopic(core.key)}
                                    className={`w-full min-h-[54px] rounded-lg px-3.5 py-2.5 text-center font-heading text-xs sm:text-sm font-bold text-[#2B1B1B] transition-colors cursor-pointer shadow-xs ${
                                      isCoreSelected
                                        ? "bg-[#F2B63D] border-2 border-[#7A0F1F] ring-2 ring-[#7A0F1F]/25"
                                        : completedTopics[core.key]
                                          ? "bg-[#F2B63D] border-2 border-emerald-700 ring-2 ring-emerald-500/20"
                                          : "bg-[#F2B63D] border-2 border-[#2B1B1B] hover:bg-[#eab034]"
                                    }`}
                                  >
                                    <div className="flex items-center justify-center gap-1.5">
                                      <span>{core.title}</span>
                                      {completedTopics[core.key] && (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                                      )}
                                    </div>
                                    <div className="text-[10px] font-semibold text-[#4C0915] mt-0.5">
                                      Core &bull; ~{core.estimatedMinutes} min
                                    </div>
                                  </motion.button>
                                </div>

                                {/* Right Dotted Connector */}
                                <div className="hidden lg:flex lg:order-4 items-center">
                                  {effectiveRightGroups.length > 0 && (
                                    <div className="w-full border-t-2 border-dotted border-[#7A0F1F]" />
                                  )}
                                </div>

                                {/* Right Grouped Containers */}
                                <div className="order-3 lg:order-5 space-y-3 pl-4 lg:pl-0 border-l-2 border-dotted border-[#7A0F1F] lg:border-l-0">
                                  {effectiveRightGroups.map(renderGroupCard)}
                                </div>
                              </div>

                              {/* Inline Milestone Callout Card(s) */}
                              {milestones.map((ms: RoadmapMilestoneDef) => {
                                const isExpanded = Boolean(expandedMilestones[ms.id]);
                                return (
                                  <div key={ms.id} className="flex flex-col items-center py-2">
                                    <div className="w-0.5 h-4 bg-[#7A0F1F]" />
                                    <div className="w-full max-w-md rounded-xl border border-[#D8C5B8] bg-[#FFF8F0] p-4 text-center space-y-2.5 shadow-xs">
                                      <p className="text-xs font-bold text-[#2B1B1B]">{ms.title}</p>
                                      <p className="text-[11px] text-[#59413F] leading-relaxed">
                                        {ms.description}
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedMilestones((prev) => ({
                                            ...prev,
                                            [ms.id]: !prev[ms.id],
                                          }))
                                        }
                                        className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[#E9DDD4] hover:bg-[#DFCFC3] text-[11px] font-bold text-[#2B1B1B] cursor-pointer"
                                      >
                                        {isExpanded ? "Hide Ideas" : ms.ctaLabel}
                                      </button>
                                      {isExpanded && (
                                        <ul className="text-left space-y-1.5 pt-2 border-t border-[#E6D6CE] text-[11px] text-[#2B1B1B]">
                                          {ms.projectIdeas.map((idea) => (
                                            <li key={idea} className="flex items-start gap-1.5">
                                              <Sparkles className="w-3.5 h-3.5 text-[#7A0F1F] shrink-0 mt-0.5" />
                                              <span>{idea}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                    </div>
                                    {!isLastRow && <div className="w-0.5 h-4 bg-[#7A0F1F]" />}
                                  </div>
                                );
                              })}

                              {/* Solid Vertical Spine Connector */}
                              {!isLastRow && milestones.length === 0 && (
                                <div className="flex justify-center py-1">
                                  <div className="w-0.5 h-8 bg-[#7A0F1F]" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {phaseSections.map(({ phase, allTopics }) => (
                <div key={phase.orderIndex} className="rounded-xl border border-[#E6D6CE] bg-white p-4 space-y-2.5">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#7A0F1F]">
                      Phase {phase.orderIndex}
                    </span>
                    <h2 className="font-heading text-sm font-bold text-[#2B1B1B]">{phase.title}</h2>
                  </div>
                  <div className="space-y-2">
                    {allTopics.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => selectTopic(t.key)}
                        className={`w-full min-h-[44px] text-left rounded-lg border p-3 flex items-center justify-between gap-2 cursor-pointer ${
                          t.key === selectedKey
                            ? "border-[#7A0F1F] bg-[#FFF8F0]"
                            : "border-[#E6D6CE] bg-white hover:border-[#7A0F1F]"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#2B1B1B]">{t.title}</p>
                          <p className="text-[11px] text-[#59413F] truncate">{t.description}</p>
                        </div>
                        <span className="text-[11px] font-semibold text-[#7A0F1F] shrink-0">
                          ~{t.estimatedMinutes}m
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Tabs 2, 3, 4: Interactive Interview Prep Workspace */}
      <AnimatePresence mode="wait">
        {activeTab === "QUESTIONS_STAR" && (
          <motion.div
            key="QUESTIONS_STAR"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <RoadmapQuestionsStarTab roadmapData={roadmapData} />
          </motion.div>
        )}
        {activeTab === "MOCK_INTERVIEW" && (
          <motion.div
            key="MOCK_INTERVIEW"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <RoadmapMockInterviewTab roadmapData={roadmapData} />
          </motion.div>
        )}
        {activeTab === "STUDY_PLAN" && (
          <motion.div
            key="STUDY_PLAN"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <RoadmapStudyPlanTab
              roadmapData={roadmapData}
              completedTopics={completedTopics}
              onToggleTopic={toggleTopicCompleted}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tab 5: Curated Published Resources */}
      {activeTab === "RESOURCES" && (() => {
        const totalCatalogResourcePages = Math.max(
          1,
          Math.ceil(publishedResources.length / CATALOG_RESOURCES_PAGE_SIZE)
        );
        const currentCatalogResourcePage = Math.min(
          catalogResourcesPage,
          totalCatalogResourcePages
        );
        const catalogResourceStart =
          (currentCatalogResourcePage - 1) * CATALOG_RESOURCES_PAGE_SIZE;
        const paginatedCatalogResources = publishedResources.slice(
          catalogResourceStart,
          catalogResourceStart + CATALOG_RESOURCES_PAGE_SIZE
        );
        return (
          <section
            ref={resourcesSectionRef}
            className="rounded-xl border border-[#E6D6CE] bg-white p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold text-[#2B1B1B]">
                Published Resources ({publishedResources.length})
              </h2>
              {publishedResources.length > CATALOG_RESOURCES_PAGE_SIZE && (
                <span className="text-xs font-semibold text-[#59413F]">
                  Showing{" "}
                  <strong className="text-[#2B1B1B]">
                    {catalogResourceStart + 1}–
                    {Math.min(
                      catalogResourceStart + CATALOG_RESOURCES_PAGE_SIZE,
                      publishedResources.length
                    )}
                  </strong>{" "}
                  of {publishedResources.length}
                </span>
              )}
            </div>
            {publishedResources.length === 0 ? (
              <p className="text-xs text-[#59413F]">
                No published resources linked to this domain yet.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {paginatedCatalogResources.map((r) => (
                    <a
                      key={r.id}
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-[#E6D6CE] p-3.5 hover:border-[#7A0F1F] flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs font-bold text-[#2B1B1B] break-words">{r.title}</p>
                        <p className="text-[11px] text-[#59413F]">{r.provider}</p>
                        <span className="inline-block rounded bg-[#FFF8F0] border border-[#E6D6CE] px-1.5 py-0.5 text-[10px] font-semibold text-[#59413F]">
                          {ACCESS_LABELS[r.accessClassification] || "Unverified"}
                        </span>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[#7A0F1F] shrink-0" />
                    </a>
                  ))}
                </div>
                <PaginationControls
                  currentPage={currentCatalogResourcePage}
                  totalPages={totalCatalogResourcePages}
                  onPageChange={(next) => {
                    setCatalogResourcesPage(next);
                    resourcesSectionRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  ariaLabel="Published roadmap resources pagination"
                />
              </>
            )}
          </section>
        );
      })()}

      {/* FAQ Section */}
      {roadmapData.faq.length > 0 && (
        <section className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-3">
          <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
            About This Roadmap
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#59413F]">
            {roadmapData.faq.map((item) => (
              <div key={item.q} className="rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/40 p-3 space-y-1">
                <p className="font-bold text-[#2B1B1B]">{item.q}</p>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Slide-Over Right Topic Drawer (portaled to body so PageTransition transform never shifts fixed positioning) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {drawerOpen && selectedTopic && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 z-50 flex justify-end bg-[#2B1B1B]/45"
                onClick={() => setDrawerOpen(false)}
              >
                <motion.aside
                  role="dialog"
                  aria-modal="true"
                  aria-label={selectedTopic.title}
                  initial={{ x: "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "100%" }}
                  transition={{ type: "spring", damping: 28, stiffness: 260 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full sm:w-[480px] h-full bg-white shadow-2xl border-l border-[#E6D6CE] flex flex-col overflow-hidden"
                >
            <div className="flex items-center justify-between gap-2 border-b border-[#E6D6CE] px-5 py-3">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#FFF8F0] p-0.5 border border-[#E6D6CE]">
                <button
                  type="button"
                  onClick={() => setDrawerTab("RESOURCES")}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer ${
                    drawerTab === "RESOURCES"
                      ? "bg-[#2B1B1B] text-white"
                      : "text-[#59413F]"
                  }`}
                >
                  Resources
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("OBJECTIVES")}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-semibold cursor-pointer ${
                    drawerTab === "OBJECTIVES"
                      ? "bg-[#2B1B1B] text-white"
                      : "text-[#59413F]"
                  }`}
                >
                  Objectives
                </button>
              </div>

              <button
                type="button"
                aria-label="Close topic drawer"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#D8C5B8] text-[#2B1B1B] hover:bg-[#FFF8F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div ref={drawerBodyRef} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              <div className="space-y-2">
                <h2 className="font-heading text-2xl font-bold text-[#2B1B1B]">
                  {selectedTopic.title}
                </h2>
                <p className="text-sm text-[#59413F] leading-relaxed">
                  {selectedTopic.description}
                </p>
              </div>

              {drawerTab === "OBJECTIVES" ? (
                <div className="space-y-4">
                  {selectedTopic.learningObjectives.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#2B1B1B]">Learning Objectives</p>
                      <ul className="space-y-1.5 text-xs text-[#59413F]">
                        {selectedTopic.learningObjectives.map((obj) => (
                          <li key={obj} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedPrereqs.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-[#E6D6CE] bg-[#FFF8F0]/50 p-3.5">
                      <p className="text-xs font-bold text-[#2B1B1B]">Prerequisites</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedPrereqs.map((pre) => (
                          <button
                            key={pre.key}
                            type="button"
                            onClick={() => selectTopic(pre.key)}
                            className="min-h-[36px] px-3 py-1 rounded-lg border border-[#D8C5B8] bg-white text-xs font-semibold text-[#7A0F1F] hover:border-[#7A0F1F] cursor-pointer"
                          >
                            {pre.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {topicResources.recommended.length === 0 &&
                  topicResources.paid.length === 0 &&
                  topicResources.free.length === 0 ? (
                    <p className="text-xs text-[#765F5D] rounded-xl border border-[#E6D6CE] bg-[#FFF8F0]/50 p-4">
                      No resources added yet.
                    </p>
                  ) : (
                    <>
                      {topicResources.recommended.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border-2 border-[#F2B63D] bg-white p-4 space-y-2.5"
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#B87C00]">
                            <Star className="w-3.5 h-3.5 fill-[#F2B63D] text-[#F2B63D]" />
                            <span>Recommended &bull; Official resource</span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#2B1B1B] break-words">
                                {r.title}
                              </p>
                              <p className="text-xs text-[#59413F]">
                                {r.provider}
                                {r.estimatedMinutes ? ` • ${r.estimatedMinutes} mins` : ""}
                              </p>
                            </div>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[38px] px-3.5 rounded-lg bg-[#F2B63D] hover:bg-[#e0a62d] text-[#2B1B1B] text-xs font-bold inline-flex items-center gap-1 shrink-0"
                            >
                              <span>Start</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      ))}

                      {topicResources.paid.length > 0 && (
                        <div className="rounded-xl border border-[#E6D6CE] bg-white p-4 space-y-2.5">
                          <p className="text-xs font-bold text-[#7A0F1F] inline-flex items-center gap-1.5">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Premium Resources</span>
                          </p>
                          <div className="space-y-2">
                            {topicResources.paid.map((r) => (
                              <div key={r.id} className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="rounded bg-[#FFF0C7] px-2 py-0.5 text-[10px] font-bold text-[#4C0915]">
                                  {FORMAT_LABELS[r.resourceType] || r.resourceType}
                                </span>
                                <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                  {ACCESS_LABELS[r.accessClassification] || "Paid"}
                                </span>
                                <a
                                  href={r.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-[#2B1B1B] underline hover:text-[#7A0F1F] break-words"
                                >
                                  {r.title}
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {topicResources.free.length > 0 && (
                        <div className="rounded-xl border border-[#E6D6CE] bg-white p-4 space-y-2.5">
                          <p className="text-xs font-bold text-emerald-800 inline-flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Free Resources</span>
                          </p>
                          <div className="space-y-2">
                            {topicResources.free.map((r) => (
                              <div key={r.id} className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="rounded bg-[#FFF0C7] px-2 py-0.5 text-[10px] font-bold text-[#4C0915]">
                                  {FORMAT_LABELS[r.resourceType] || r.resourceType}
                                </span>
                                <a
                                  href={r.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-[#2B1B1B] underline hover:text-[#7A0F1F] break-words"
                                >
                                  {r.title}
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <PaginationControls
                        currentPage={topicResources.currentPage}
                        totalPages={topicResources.totalPages}
                        onPageChange={setResourcePage}
                        ariaLabel="Topic resources pagination"
                        compact
                      />
                    </>
                  )}
                </div>
              )}
              <div className="pt-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => toggleTopicCompleted(selectedTopic.key)}
                  className={`w-full min-h-[44px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    completedTopics[selectedTopic.key]
                      ? "bg-emerald-700 hover:bg-emerald-800 text-white"
                      : "bg-[#7A0F1F] hover:bg-[#4C0915] text-white"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {completedTopics[selectedTopic.key]
                      ? "Topic Completed (Click to Undo)"
                      : "Mark Topic as Completed"}
                  </span>
                </motion.button>
              </div>
            </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
