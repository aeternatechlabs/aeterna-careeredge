"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Check,
  Compass,
  GitCompare,
  Loader2,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { StudentLayout } from "@/components/layouts/student-layout";
import { ROLE_CATEGORIES } from "@/lib/role-fit/catalog";
import type {
  ProfileAnalysisInput,
  RoleFitAssessmentItem,
} from "@/lib/role-fit/scoring";

export function RoleFitExplorerClient({
  studentName,
  initialProfile,
  initialCompleteness,
  initialAssessments,
  initialSavedSlugs,
}: {
  studentName: string;
  initialProfile: ProfileAnalysisInput;
  initialCompleteness: number;
  initialAssessments: RoleFitAssessmentItem[];
  initialSavedSlugs: string[];
}) {
  const [profile, setProfile] = useState<ProfileAnalysisInput>(initialProfile);
  const [completeness, setCompleteness] = useState(initialCompleteness);
  const [assessments, setAssessments] = useState<RoleFitAssessmentItem[]>(initialAssessments);
  const [savedSlugs, setSavedSlugs] = useState<string[]>(initialSavedSlugs);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [skillsDraft, setSkillsDraft] = useState(initialProfile.technicalSkills.join(", "));
  const [softDraft, setSoftDraft] = useState(initialProfile.softSkills.join(", "));
  const [analyzing, setAnalyzing] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [industryFilter, setIndustryFilter] = useState("ALL");
  const [savedOnly, setSavedOnly] = useState(false);

  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const allIndustries = useMemo(() => {
    const set = new Set<string>();
    for (const a of assessments) {
      for (const ind of a.role.industries) set.add(ind);
    }
    return Array.from(set).sort();
  }, [assessments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assessments.filter((a) => {
      if (categoryFilter !== "ALL" && a.role.category !== categoryFilter) return false;
      if (levelFilter !== "ALL" && !a.role.experienceLevels.includes(levelFilter as any)) return false;
      if (industryFilter !== "ALL" && !a.role.industries.includes(industryFilter)) return false;
      if (savedOnly && !savedSlugs.includes(a.role.slug)) return false;
      if (q) {
        const hay = [
          a.role.title,
          a.role.category,
          a.role.overview,
          ...a.role.technicalSkills,
          ...a.role.industries,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assessments, categoryFilter, levelFilter, industryFilter, savedOnly, savedSlugs, search]);

  const topRecommended = useMemo(
    () => assessments.slice(0, 3),
    [assessments]
  );

  const handleRunAnalysis = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAnalyzing(true);
    try {
      const tech = skillsDraft
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const soft = softDraft
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/role-fit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...profile,
          technicalSkills: tech,
          softSkills: soft,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profileInput);
        setCompleteness(data.completeness);
        setAssessments(data.assessments);
        setReviewOpen(false);
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleSave = async (slug: string, fitScore: number) => {
    const res = await fetch("/api/role-fit/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleSlug: slug, fitScore }),
    });
    if (res.ok) {
      const data = await res.json();
      setSavedSlugs((prev) =>
        data.saved ? [...prev, slug] : prev.filter((s) => s !== slug)
      );
    }
  };

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  };

  const comparedItems = useMemo(
    () => assessments.filter((a) => compareSlugs.includes(a.role.slug)),
    [assessments, compareSlugs]
  );

  return (
    <StudentLayout userName={studentName}>
      <div className="min-h-screen bg-[#FFFDFB] px-4 py-6 sm:px-8 sm:py-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E6D6CE] pb-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A0F1F]">
                Career Discovery
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#2B1B1B] tracking-tight">
                Explore Your Career Fit
              </h1>
              <p className="text-sm text-[#59413F] max-w-2xl">
                Discover career paths that match your skills, interests, education, and aspirations.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="#role-library"
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[#D8C5B8] bg-white text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] inline-flex items-center"
              >
                Explore All Roles
              </a>
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Analyze My Career Fit
              </button>
            </div>
          </header>

          {/* Summary Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#E6D6CE] bg-white px-4 py-3">
              <p className="text-[11px] font-medium text-[#59413F]">Profile Completeness</p>
              <p className="font-heading text-xl font-bold text-[#2B1B1B] mt-0.5">{completeness}%</p>
            </div>
            <div className="rounded-xl border border-[#E6D6CE] bg-white px-4 py-3">
              <p className="text-[11px] font-medium text-[#59413F]">Skills Identified</p>
              <p className="font-heading text-xl font-bold text-[#2B1B1B] mt-0.5">
                {profile.technicalSkills.length + profile.softSkills.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6D6CE] bg-white px-4 py-3">
              <p className="text-[11px] font-medium text-[#59413F]">Saved Roles</p>
              <p className="font-heading text-xl font-bold text-[#2B1B1B] mt-0.5">
                {savedSlugs.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6D6CE] bg-white px-4 py-3">
              <p className="text-[11px] font-medium text-[#59413F]">Top Recommended Fit</p>
              <p className="font-heading text-sm font-bold text-[#7A0F1F] mt-1 truncate">
                {topRecommended[0]?.role.title || "Explore roles"}
              </p>
            </div>
          </section>

          {/* Transparent Scoring Notice */}
          <div className="rounded-xl border border-[#E6D6CE] bg-[#FFF8F0]/60 px-4 py-3 text-xs text-[#59413F]">
            Fit estimates are calculated transparently from your recorded skills, education, experience, and projects — not as a hiring guarantee.{" "}
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
            >
              Review &amp; edit profile inputs
            </button>
          </div>

          {/* Search & Filters */}
          <div id="role-library" className="rounded-xl border border-[#E6D6CE] bg-white p-3.5 space-y-3">
            <div className="flex flex-col md:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#765F5D] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search roles, skills, or industries..."
                  aria-label="Search career roles"
                  className="w-full min-h-[40px] rounded-xl border border-[#D8C5B8] pl-9 pr-3 text-xs"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="min-h-[40px] rounded-xl border border-[#D8C5B8] bg-white px-3 text-xs font-medium"
              >
                <option value="ALL">All Domains</option>
                {ROLE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                aria-label="Filter by experience level"
                className="min-h-[40px] rounded-xl border border-[#D8C5B8] bg-white px-3 text-xs font-medium"
              >
                <option value="ALL">All Levels</option>
                <option value="Entry Level">Entry Level</option>
                <option value="Mid Level">Mid Level</option>
                <option value="Senior Level">Senior Level</option>
              </select>
              <select
                value={industryFilter}
                onChange={(e) => setIndustryFilter(e.target.value)}
                aria-label="Filter by industry"
                className="min-h-[40px] rounded-xl border border-[#D8C5B8] bg-white px-3 text-xs font-medium"
              >
                <option value="ALL">All Industries</option>
                {allIndustries.map((ind) => (
                  <option key={ind} value={ind}>{ind}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  savedOnly
                    ? "bg-[#7A0F1F] text-white border-[#7A0F1F]"
                    : "bg-white text-[#2B1B1B] border-[#D8C5B8]"
                }`}
              >
                Saved ({savedSlugs.length})
              </button>
            </div>

            {compareSlugs.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF6F2] px-3 py-2 text-xs">
                <span className="text-[#59413F]">
                  Selected for comparison: <strong className="text-[#2B1B1B]">{compareSlugs.length} / 3</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCompareSlugs([])}
                    className="text-[#59413F] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={compareSlugs.length < 2}
                    onClick={() => setCompareOpen(true)}
                    className="min-h-[32px] px-3 rounded-lg bg-[#7A0F1F] text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <GitCompare className="w-3.5 h-3.5" /> Compare Roles
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Roles Grid */}
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-[#E6D6CE] bg-white p-10 text-center space-y-2">
              <Compass className="w-8 h-8 text-[#907D79] mx-auto" />
              <p className="font-heading text-base font-bold text-[#2B1B1B]">No matching roles</p>
              <p className="text-xs text-[#59413F]">Try clearing filters to view all career paths.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((item) => {
                const isSaved = savedSlugs.includes(item.role.slug);
                const isCompared = compareSlugs.includes(item.role.slug);
                return (
                  <article
                    key={item.role.slug}
                    className="rounded-xl border border-[#E6D6CE] bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#7A0F1F]/60 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-[#FAF6F2] border border-[#E6D6CE] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#59413F]">
                          {item.role.category}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            item.fitBand === "Strong Alignment"
                              ? "bg-emerald-50 text-emerald-800"
                              : item.fitBand === "Moderate Alignment"
                                ? "bg-amber-50 text-amber-900"
                                : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {item.fitPercent}% • {item.fitBand}
                        </span>
                      </div>

                      <div>
                        <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                          {item.role.title}
                        </h2>
                        <p className="text-xs text-[#59413F] mt-1 line-clamp-2">
                          {item.role.overview}
                        </p>
                      </div>

                      <p className="text-[11px] text-[#59413F] leading-relaxed">
                        {item.explanation}
                      </p>

                      {item.strongMatches.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.strongMatches.slice(0, 3).map((s) => (
                            <span
                              key={s}
                              className="rounded bg-emerald-50 text-emerald-800 px-1.5 py-0.5 text-[10px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                          {item.missingSkills.slice(0, 2).map((m) => (
                            <span
                              key={m}
                              className="rounded bg-stone-100 text-stone-600 px-1.5 py-0.5 text-[10px]"
                            >
                              + {m}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F0E4DA]">
                      <Link
                        href={`/dashboard/role-fit-explorer/${encodeURIComponent(item.role.slug)}`}
                        className="min-h-[36px] px-3.5 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        Explore Role <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.role.slug)}
                          aria-pressed={isCompared}
                          title="Compare role"
                          className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 ${
                            isCompared
                              ? "border-[#7A0F1F] bg-[#FFF8F0] text-[#7A0F1F]"
                              : "border-[#D8C5B8] text-[#59413F]"
                          }`}
                        >
                          {isCompared && <Check className="w-3 h-3" />}
                          Compare
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleSave(item.role.slug, item.fitPercent)}
                          aria-label={isSaved ? "Unsave role" : "Save role"}
                          className={`min-h-[36px] min-w-[36px] rounded-lg border inline-flex items-center justify-center cursor-pointer ${
                            isSaved
                              ? "border-[#7A0F1F] bg-[#7A0F1F] text-white"
                              : "border-[#D8C5B8] text-[#59413F]"
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Review & Edit Profile Modal */}
        {reviewOpen && (
          <div role="dialog" aria-modal="true" aria-label="Analyze career fit" className="fixed inset-0 z-50 bg-[#2B1B1B]/50 flex items-center justify-center p-4">
            <form onSubmit={handleRunAnalysis} className="bg-white rounded-2xl border border-[#E6D6CE] w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden text-xs">
              <div className="px-6 py-4 border-b border-[#E6D6CE] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#7A0F1F]" />
                  <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                    Review Profile for Career Fit Analysis
                  </h2>
                </div>
                <button type="button" onClick={() => setReviewOpen(false)} aria-label="Close"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-6 overflow-y-auto space-y-3.5">
                <p className="text-[#59413F]">
                  Edit or supplement your current Career Passport details below before scoring role compatibility.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#2B1B1B]">Degree</span>
                    <input value={profile.degree || ""} onChange={(e) => setProfile({ ...profile, degree: e.target.value })} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3" />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#2B1B1B]">Field of Study</span>
                    <input value={profile.fieldOfStudy || ""} onChange={(e) => setProfile({ ...profile, fieldOfStudy: e.target.value })} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3" />
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#2B1B1B]">Technical Skills (comma-separated)</span>
                  <textarea rows={2} value={skillsDraft} onChange={(e) => setSkillsDraft(e.target.value)} className="w-full rounded-xl border border-[#D8C5B8] p-2.5" />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#2B1B1B]">Soft Skills (comma-separated)</span>
                  <input value={softDraft} onChange={(e) => setSoftDraft(e.target.value)} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3" />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#2B1B1B]">Work / Internship Experience</span>
                  <textarea rows={2} value={profile.experienceSummary || ""} onChange={(e) => setProfile({ ...profile, experienceSummary: e.target.value })} className="w-full rounded-xl border border-[#D8C5B8] p-2.5" />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#2B1B1B]">Projects</span>
                  <textarea rows={2} value={profile.projectsSummary || ""} onChange={(e) => setProfile({ ...profile, projectsSummary: e.target.value })} className="w-full rounded-xl border border-[#D8C5B8] p-2.5" />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#2B1B1B]">Career Interests &amp; Preferred Industries</span>
                  <input value={profile.interests || ""} onChange={(e) => setProfile({ ...profile, interests: e.target.value })} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3" />
                </label>
              </div>
              <div className="px-6 py-4 border-t border-[#E6D6CE] flex justify-end gap-2">
                <button type="button" onClick={() => setReviewOpen(false)} className="px-4 py-2 rounded-xl border border-[#D8C5B8] font-semibold">Cancel</button>
                <button type="submit" disabled={analyzing} className="px-5 py-2 rounded-xl bg-[#7A0F1F] text-white font-semibold inline-flex items-center gap-1.5">
                  {analyzing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Run Career Fit Analysis
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Role Comparison Modal */}
        {compareOpen && comparedItems.length >= 2 && (
          <div role="dialog" aria-modal="true" aria-label="Role comparison" className="fixed inset-0 z-50 bg-[#2B1B1B]/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E6D6CE] w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden text-xs">
              <div className="px-6 py-4 border-b border-[#E6D6CE] flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                  Side-by-Side Role Comparison
                </h2>
                <button type="button" onClick={() => setCompareOpen(false)} aria-label="Close"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-6 overflow-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6D6CE]">
                      <th className="py-2.5 pr-4 font-semibold text-[#59413F] w-44">Dimension</th>
                      {comparedItems.map((c) => (
                        <th key={c.role.slug} className="py-2.5 px-3 font-heading text-sm font-bold text-[#2B1B1B]">
                          {c.role.title}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E4DA]">
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#59413F]">Estimated Alignment</td>
                      {comparedItems.map((c) => (
                        <td key={c.role.slug} className="py-3 px-3 font-bold text-[#7A0F1F]">
                          {c.fitPercent}% ({c.fitBand})
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#59413F]">Required Skills</td>
                      {comparedItems.map((c) => (
                        <td key={c.role.slug} className="py-3 px-3 text-[#2B1B1B]">
                          {c.role.technicalSkills.join(", ")}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#59413F]">Your Matched Skills</td>
                      {comparedItems.map((c) => (
                        <td key={c.role.slug} className="py-3 px-3 text-emerald-800 font-medium">
                          {c.strongMatches.length > 0 ? c.strongMatches.join(", ") : "None matched yet"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#59413F]">Skills to Learn</td>
                      {comparedItems.map((c) => (
                        <td key={c.role.slug} className="py-3 px-3 text-[#59413F]">
                          {c.missingSkills.join(", ") || "All core skills covered"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#59413F]">Education Relevance</td>
                      {comparedItems.map((c) => (
                        <td key={c.role.slug} className="py-3 px-3 text-[#59413F]">
                          {c.role.educationBackground}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#59413F]">Career Progression</td>
                      {comparedItems.map((c) => (
                        <td key={c.role.slug} className="py-3 px-3 text-[#59413F]">
                          {c.role.careerProgression.join(" → ")}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
