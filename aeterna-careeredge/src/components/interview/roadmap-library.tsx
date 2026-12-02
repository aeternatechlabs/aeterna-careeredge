"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  BookOpen,
  Search,
} from "lucide-react";
import { PaginationControls } from "@/components/interview/ui/pagination-controls";
import {
  ROADMAP_CATALOG,
  ROADMAP_CATEGORY_GROUPS,
  getCategoryCounts,
  type RoadmapCatalogItem,
} from "@/lib/interview/roadmap-catalog";
import type { InterviewKitSummary } from "@/lib/interview/types";
import { StatusBadge } from "@/components/interview/ui/status-badge";

interface RoadmapLibraryProps {
  kits: InterviewKitSummary[];
  activeKit: {
    id: string;
    jobTitle: string;
    companyName?: string | null;
    domain?: string | null;
  } | null;
  activeKitPercent: number | null;
  activeTopicTitle: string | null;
  publishedResourceStats?: Record<string, { free: number; paid: number }>;
  onSelectKit: (kitId: string) => void;
}

function getInitialParam(name: string, fallback = ""): string {
  if (typeof window === "undefined") return fallback;
  return new URLSearchParams(window.location.search).get(name) ?? fallback;
}

function updateQueryParam(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (value && value !== "ALL") {
      url.searchParams.set(key, value);
    } else {
      url.searchParams.delete(key);
    }
    window.history.replaceState({}, "", url.toString());
  } catch {}
}

const PAGE_SIZE = 18;

export function RoadmapLibrary({
  kits,
  activeKit,
  activeKitPercent,
  activeTopicTitle,
  publishedResourceStats = {},
  onSelectKit,
}: RoadmapLibraryProps) {
  const [search, setSearch] = useState(() => getInitialParam("q", ""));
  const [selectedCategory, setSelectedCategory] = useState(() =>
    getInitialParam("category", "ALL")
  );
  const [levelFilter, setLevelFilter] = useState(() =>
    getInitialParam("level", "ALL")
  );
  const [statusFilter, setStatusFilter] = useState(() =>
    getInitialParam("status", "ALL")
  );
  const [page, setPage] = useState(() => {
    const parsed = Number.parseInt(getInitialParam("page", "1"), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  });
  const resultsTopRef = useRef<HTMLDivElement>(null);

  const categoryCounts = useMemo(() => getCategoryCounts(ROADMAP_CATALOG), []);

  const enrichedCatalog = useMemo(() => {
    return ROADMAP_CATALOG.map((item) => {
      const matchingKit = kits.find(
        (k) =>
          k.jobTitle.toLowerCase() === item.title.toLowerCase() ||
          (Boolean(item.isStarterPathway) &&
            (k.domain || "").toLowerCase() === item.primaryDomain.toLowerCase())
      );
      const resStats = publishedResourceStats[item.slug] || { free: 0, paid: 0 };

      return {
        ...item,
        matchingKitId: matchingKit?.id,
        progressPct: 0,
        progressStatus: "Not Started" as "Completed" | "In Progress" | "Not Started",
        freeCount: resStats.free,
        paidCount: resStats.paid,
      };
    });
  }, [kits, publishedResourceStats]);

  const summary = useMemo(() => {
    const total = enrichedCatalog.length;
    const available = enrichedCatalog.filter(
      (i) => i.availability === "AVAILABLE"
    ).length;
    const comingSoon = total - available;
    const inProgress = enrichedCatalog.filter(
      (i) => i.progressStatus === "In Progress"
    ).length;
    const completed = enrichedCatalog.filter(
      (i) => i.progressStatus === "Completed"
    ).length;
    return { total, available, comingSoon, inProgress, completed };
  }, [enrichedCatalog]);

  const query = search.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return enrichedCatalog.filter((item) => {
      if (
        selectedCategory !== "ALL" &&
        !item.categories.includes(selectedCategory)
      ) {
        return false;
      }
      if (levelFilter !== "ALL" && item.difficulty !== levelFilter) {
        return false;
      }
      if (statusFilter === "AVAILABLE" && item.availability !== "AVAILABLE") {
        return false;
      }
      if (statusFilter === "COMING_SOON" && item.availability !== "COMING_SOON") {
        return false;
      }
      if (statusFilter === "IN_PROGRESS" && item.progressStatus !== "In Progress") {
        return false;
      }
      if (statusFilter === "COMPLETED" && item.progressStatus !== "Completed") {
        return false;
      }
      if (statusFilter === "FREE_RESOURCES" && item.freeCount === 0) {
        return false;
      }
      if (statusFilter === "PAID_RESOURCES" && item.paidCount === 0) {
        return false;
      }
      if (query) {
        const hay = `${item.title} ${item.description} ${item.primaryDomain} ${item.categories.join(" ")} ${item.keywords.join(" ")}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [enrichedCatalog, selectedCategory, levelFilter, statusFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedItems = useMemo(
    () => filteredItems.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredItems, startIndex]
  );

  const resetPage = () => {
    setPage(1);
    updateQueryParam("page", "");
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(nextPage, totalPages));
    setPage(clamped);
    updateQueryParam("page", clamped > 1 ? String(clamped) : "");
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    updateQueryParam("q", val);
    resetPage();
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    updateQueryParam("category", cat);
    resetPage();
  };

  const handleLevelChange = (lvl: string) => {
    setLevelFilter(lvl);
    updateQueryParam("level", lvl);
    resetPage();
  };

  const handleStatusChange = (st: string) => {
    setStatusFilter(st);
    updateQueryParam("status", st);
    resetPage();
  };

  const clearAllFilters = () => {
    setSearch("");
    setSelectedCategory("ALL");
    setLevelFilter("ALL");
    setStatusFilter("ALL");
    updateQueryParam("q", "");
    updateQueryParam("category", "ALL");
    updateQueryParam("level", "ALL");
    updateQueryParam("status", "ALL");
    resetPage();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E6D6CE] pb-5">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#2B1B1B] tracking-tight">
            Career &amp; Interview Roadmaps
          </h1>
          <p className="text-sm text-[#59413F]">
            Explore {summary.total} structured learning paths across technology, business, design, and academic fields.
          </p>
        </div>
      </header>

      {/* Summary Counts Strip */}
      <div
        data-testid="library-summary-strip"
        className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[#E6D6CE] bg-white px-4 py-3 text-xs font-semibold text-[#59413F]"
      >
        <span>
          <strong className="text-[#2B1B1B]">{summary.total}</strong> total roadmaps
        </span>
        <span>
          <strong className="text-emerald-800">{summary.available}</strong> available
        </span>
        <span>
          <strong className="text-[#7A0F1F]">{summary.comingSoon}</strong> coming soon
        </span>
        <span>
          <strong className="text-[#2B1B1B]">{summary.inProgress}</strong> in progress
        </span>
        <span>
          <strong className="text-[#2B1B1B]">{summary.completed}</strong> completed
        </span>
      </div>

      {/* Mobile Horizontally Scrollable Category Chips (< lg) */}
      <div className="lg:hidden space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#59413F]">
          Categories
        </p>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleCategoryChange("ALL")}
            className={`shrink-0 min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              selectedCategory === "ALL"
                ? "bg-[#7A0F1F] text-white border-[#7A0F1F]"
                : "bg-white text-[#2B1B1B] border-[#D8C5B8]"
            }`}
          >
            All ({summary.total})
          </button>
          {ROADMAP_CATEGORY_GROUPS.flatMap((g) => g.categories).map((cat) => {
            const count = categoryCounts.get(cat) || 0;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`shrink-0 min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#7A0F1F] text-white border-[#7A0F1F]"
                    : "bg-white text-[#59413F] border-[#D8C5B8]"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Layout: Left Category Sidebar (Desktop) + Right Search/Filters/Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
        {/* Left Category Sidebar (Desktop 1024px+) */}
        <aside
          aria-label="Roadmap categories"
          className="hidden lg:block rounded-xl border border-[#E6D6CE] bg-white p-2.5 space-y-0.5 sticky top-4 max-h-[calc(100vh-6rem)] overflow-y-auto"
        >
          <button
            type="button"
            onClick={() => handleCategoryChange("ALL")}
            className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
              selectedCategory === "ALL"
                ? "bg-[#F8EFE7] text-[#2B1B1B] font-bold"
                : "text-[#59413F] hover:bg-[#FFF8F0]"
            }`}
          >
            <span>All Roadmaps</span>
            <span className="text-[11px] text-[#765F5D]">{summary.total}</span>
          </button>

          {ROADMAP_CATEGORY_GROUPS.flatMap((g) => g.categories).map((cat) => {
            const count = categoryCounts.get(cat) || 0;
            if (count === 0) return null;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? "bg-[#7A0F1F] text-white font-semibold"
                    : "text-[#59413F] hover:bg-[#FFF8F0] hover:text-[#2B1B1B]"
                }`}
              >
                <span className="truncate">{cat}</span>
                <span
                  className={`text-[11px] shrink-0 ${
                    active ? "text-[#F2B63D]" : "text-[#907D79]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Right: Search, Filters & Responsive Roadmap Cards */}
        <div className="min-w-0 space-y-5">
          {/* Search + Optional Filters */}
          <div className="rounded-xl border border-[#E6D6CE] bg-white p-3.5 space-y-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#7A0F1F] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search roadmaps by title, category, or keyword..."
                aria-label="Search roadmaps"
                className="w-full min-h-[44px] rounded-xl border border-[#D8C5B8] bg-[#FFF8F0]/40 pl-10 pr-4 text-sm text-[#2B1B1B] placeholder:text-[#907D79] focus:border-[#7A0F1F] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                aria-label="Filter by difficulty level"
                value={levelFilter}
                onChange={(e) => handleLevelChange(e.target.value)}
                className="min-h-[44px] rounded-xl border border-[#D8C5B8] bg-white px-3 text-xs font-semibold text-[#2B1B1B]"
              >
                <option value="ALL">All Levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>

              <select
                aria-label="Filter by availability or progress"
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="min-h-[44px] rounded-xl border border-[#D8C5B8] bg-white px-3 text-xs font-semibold text-[#2B1B1B]"
              >
                <option value="ALL">All Statuses</option>
                <option value="AVAILABLE">Available Now ({summary.available})</option>
                <option value="COMING_SOON">Coming Soon ({summary.comingSoon})</option>
                <option value="IN_PROGRESS">In Progress ({summary.inProgress})</option>
                <option value="COMPLETED">Completed ({summary.completed})</option>
                <option value="FREE_RESOURCES">Has Free Resources</option>
                <option value="PAID_RESOURCES">Has Paid Resources</option>
              </select>
            </div>
          </div>

          {/* Results Count */}
          <div
            ref={resultsTopRef}
            className="flex items-center justify-between gap-2 text-xs text-[#59413F]"
          >
            <span>
              {filteredItems.length === 0 ? (
                <>
                  Showing <strong className="text-[#2B1B1B]">0</strong> of {summary.total} roadmaps
                </>
              ) : (
                <>
                  Showing{" "}
                  <strong className="text-[#2B1B1B]">
                    {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, filteredItems.length)}
                  </strong>{" "}
                  of <strong className="text-[#2B1B1B]">{filteredItems.length}</strong> roadmaps
                </>
              )}
              {selectedCategory !== "ALL" ? ` in ${selectedCategory}` : ""}
            </span>
            {(query || selectedCategory !== "ALL" || levelFilter !== "ALL" || statusFilter !== "ALL") && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          {/* Cards Grid (1 col mobile, 2 col tablet, 3 col desktop) */}
          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-[#E6D6CE] bg-white p-8 text-center space-y-3">
              <p className="font-heading text-base font-bold text-[#2B1B1B]">
                No roadmaps match your filters
              </p>
              <p className="text-xs text-[#59413F]">
                Try clearing your search or selecting another category to browse all {summary.total} roadmaps.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#7A0F1F] text-xs font-bold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
              >
                Clear search &amp; filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedItems.map((item) => (
                  <RoadmapCard
                    key={item.slug}
                    item={item}
                    onOpenKit={onSelectKit}
                  />
                ))}
              </div>

              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                ariaLabel="Roadmap library pagination"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function RoadmapCard({
  item,
  onOpenKit,
}: {
  item: RoadmapCatalogItem & {
    matchingKitId?: string;
    progressPct: number;
    progressStatus: "Completed" | "In Progress" | "Not Started";
    freeCount: number;
    paidCount: number;
  };
  onOpenKit: (kitId: string) => void;
}) {
  const isAvailable = item.availability === "AVAILABLE";

  const content = (
    <div className="h-full rounded-xl border border-[#E6D6CE] bg-white hover:border-[#7A0F1F] p-4 flex flex-col justify-between gap-4 transition-colors">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isAvailable
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-[#FFF8F0] text-[#765F5D] border border-[#E6D6CE]"
            }`}
          >
            {isAvailable ? "Available" : "Coming Soon"}
          </span>

          {item.difficulty && (
            <span className="rounded-md bg-[#FFF0C7]/70 px-2 py-0.5 text-[10px] font-semibold text-[#4C0915]">
              {item.difficulty.charAt(0) + item.difficulty.slice(1).toLowerCase()}
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="font-heading text-sm font-bold text-[#2B1B1B] leading-snug">
            {item.title}
          </h3>
          <p className="text-xs text-[#59413F] line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#765F5D]">
          <span>{item.categories[0] || item.primaryDomain}</span>
          {isAvailable && item.topicCount > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-[#2B1B1B]">
              <BookOpen className="w-3 h-3 text-[#7A0F1F]" />
              {item.topicCount} topics
            </span>
          )}
        </div>

        {(item.freeCount > 0 || item.paidCount > 0) && (
          <div className="flex flex-wrap gap-1.5 text-[10px] font-medium">
            {item.freeCount > 0 && (
              <span className="rounded bg-emerald-50 text-emerald-800 px-1.5 py-0.5">
                {item.freeCount} Free
              </span>
            )}
            {item.paidCount > 0 && (
              <span className="rounded bg-amber-50 text-amber-900 px-1.5 py-0.5">
                {item.paidCount} Paid
              </span>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2 pt-2 border-t border-[#F0E4DA]">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <StatusBadge
            tone={
              item.progressStatus === "Completed"
                ? "completed"
                : item.progressStatus === "In Progress"
                  ? "in_progress"
                  : "available"
            }
            label={item.progressStatus}
          />
          <span className="font-semibold text-[#59413F]">{item.progressPct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#FFF8F0] border border-[#E6D6CE] overflow-hidden">
          <div
            className="h-full bg-[#7A0F1F] transition-all"
            style={{ width: `${item.progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18 }}
      className="h-full"
    >
      <Link
        href={`/interview-prep/roadmaps/${encodeURIComponent(item.slug)}`}
        className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A0F1F] rounded-xl"
      >
        {content}
      </Link>
    </motion.div>
  );
}
