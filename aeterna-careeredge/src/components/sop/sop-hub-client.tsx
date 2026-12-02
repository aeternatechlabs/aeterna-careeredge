"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Copy,
  FileText,
  LayoutTemplate,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { StudentLayout } from "@/components/layouts/student-layout";
import {
  SOP_TEMPLATES_GALLERY,
  SOP_TYPE_LABELS,
  type SopTemplateGalleryItem,
  type SopType,
} from "@/lib/sop/types";

export interface SopSummaryItem {
  id: string;
  title: string;
  targetUniversity: string | null;
  targetProgram: string | null;
  country: string | null;
  sopType: string;
  status: string;
  wordCount: number | null;
  wordLimit: number | null;
  updatedAt: string;
}

export function SopHubClient({
  studentName,
  initialSops,
}: {
  studentName: string;
  initialSops: SopSummaryItem[];
}) {
  const router = useRouter();
  const [sops, setSops] = useState<SopSummaryItem[]>(initialSops);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "DRAFT" | "IN_REVIEW" | "FINAL">("ALL");
  const [sortBy, setSortBy] = useState<"updated_desc" | "title_asc" | "words_desc">("updated_desc");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modals
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<SopTemplateGalleryItem>(
    SOP_TEMPLATES_GALLERY[0]
  );
  const [renameTarget, setRenameTarget] = useState<SopSummaryItem | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<SopSummaryItem | null>(null);

  // Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadUni, setUploadUni] = useState("");
  const [uploadProg, setUploadProg] = useState("");
  const [uploadType, setUploadType] = useState<SopType>("MASTERS");
  const [uploading, setUploading] = useState(false);

  const filteredSops = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sops.filter((s) => {
      if (statusFilter !== "ALL" && (s.status || "DRAFT") !== statusFilter) return false;
      if (q) {
        const hay = [s.title, s.targetUniversity || "", s.targetProgram || "", s.sopType]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "title_asc") return a.title.localeCompare(b.title);
      if (sortBy === "words_desc") return (b.wordCount || 0) - (a.wordCount || 0);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return list;
  }, [sops, search, statusFilter, sortBy]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setErrorMsg("Please select a .txt, .md, .pdf, or .docx file.");
      return;
    }
    setUploading(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", uploadFile);
      if (uploadTitle.trim()) fd.append("title", uploadTitle.trim());
      if (uploadUni.trim()) fd.append("targetUniversity", uploadUni.trim());
      if (uploadProg.trim()) fd.append("targetProgram", uploadProg.trim());
      fd.append("sopType", uploadType);

      const res = await fetch("/api/sop/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to upload SOP.");
      router.push(`/dashboard/sop-builder/${encodeURIComponent(data.sop.id)}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to upload SOP.");
      setUploading(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    setBusyId(renameTarget.id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/sop/${encodeURIComponent(renameTarget.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: renameValue.trim() }),
      });
      if (!res.ok) throw new Error("Failed to rename SOP.");
      setSops((prev) =>
        prev.map((s) => (s.id === renameTarget.id ? { ...s, title: renameValue.trim() } : s))
      );
      setRenameTarget(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to rename SOP.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/sop/${encodeURIComponent(id)}/duplicate`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to duplicate SOP.");
      setSops((prev) => [data.sop, ...prev]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to duplicate SOP.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/sop/${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete SOP.");
      setSops((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete SOP.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <StudentLayout userName={studentName}>
      <div className="min-h-screen bg-[#FAF9F7] px-4 py-6 sm:px-8 sm:py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Clean Restrained Header */}
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E6DFD8] pb-5">
            <div className="space-y-1">
              <h1 className="font-heading text-2xl sm:text-[28px] font-semibold text-[#1F1717] tracking-tight">
                Statement of Purpose
              </h1>
              <p className="text-sm text-[#5C4D4B] max-w-2xl">
                Create compelling, authentic statements of purpose for your academic and professional applications.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setTemplatesOpen(true)}
                className="min-h-[38px] px-3.5 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-[#5C4D4B]" />
                View Templates
              </button>
              <Link
                href="/dashboard/sop-builder/new"
                className="min-h-[38px] px-4 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Create New SOP
              </Link>
            </div>
          </header>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900 flex items-center justify-between gap-3"
            >
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Quick Creation Strip (Restrained, Minimal) */}
          <section aria-label="Start a document" className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E6DFD8] rounded-xl border border-[#E6DFD8] bg-white overflow-hidden">
            <Link
              href="/dashboard/sop-builder/new?mode=SCRATCH"
              className="p-4 sm:p-5 hover:bg-[#FAF8F6] transition-colors flex items-start gap-3.5 group"
            >
              <div className="w-8 h-8 rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] flex items-center justify-center text-[#1F1717] shrink-0 mt-0.5">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-[#1F1717] group-hover:text-[#7A0F1F] flex items-center gap-1.5">
                  Start from scratch
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </p>
                <p className="text-xs text-[#5C4D4B] leading-relaxed">
                  Create a new SOP using a guided writing workflow.
                </p>
              </div>
            </Link>

            <Link
              href="/dashboard/sop-builder/new?mode=AI"
              className="p-4 sm:p-5 hover:bg-[#FAF8F6] transition-colors flex items-start gap-3.5 group"
            >
              <div className="w-8 h-8 rounded-lg border border-[#7A0F1F]/25 bg-[#7A0F1F]/5 flex items-center justify-center text-[#7A0F1F] shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-[#1F1717] group-hover:text-[#7A0F1F] flex items-center gap-1.5">
                  Generate with AI
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </p>
                <p className="text-xs text-[#5C4D4B] leading-relaxed">
                  Answer guided questions and generate a structured first draft.
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setUploadOpen(true);
              }}
              className="p-4 sm:p-5 hover:bg-[#FAF8F6] transition-colors flex items-start gap-3.5 text-left cursor-pointer group"
            >
              <div className="w-8 h-8 rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] flex items-center justify-center text-[#1F1717] shrink-0 mt-0.5">
                <Upload className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-[#1F1717] group-hover:text-[#7A0F1F] flex items-center gap-1.5">
                  Upload existing SOP
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </p>
                <p className="text-xs text-[#5C4D4B] leading-relaxed">
                  Upload an existing document and continue editing it.
                </p>
              </div>
            </button>
          </section>

          {/* Document Library */}
          <section aria-label="SOP document library" className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1 border-b md:border-b-0 border-[#E6DFD8] pb-2 md:pb-0">
                {(
                  [
                    { id: "ALL", label: "All" },
                    { id: "DRAFT", label: "Drafts" },
                    { id: "IN_REVIEW", label: "In Review" },
                    { id: "FINAL", label: "Completed" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      statusFilter === tab.id
                        ? "bg-[#1F1717] text-white"
                        : "text-[#5C4D4B] hover:bg-white hover:text-[#1F1717]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search & Sort */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#7A6B69] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search documents..."
                    aria-label="Search SOP documents"
                    className="min-h-[36px] w-full sm:w-60 rounded-lg border border-[#DCD3CC] bg-white pl-8 pr-3 text-xs text-[#1F1717] focus:border-[#7A0F1F] focus:outline-none"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort SOP documents"
                  className="min-h-[36px] rounded-lg border border-[#DCD3CC] bg-white px-3 text-xs font-medium text-[#1F1717]"
                >
                  <option value="updated_desc">Last modified</option>
                  <option value="title_asc">Name (A–Z)</option>
                  <option value="words_desc">Word count</option>
                </select>
              </div>
            </div>

            {filteredSops.length === 0 ? (
              <div className="rounded-xl border border-[#E6DFD8] bg-white px-6 py-12 text-center space-y-3">
                <p className="font-heading text-base font-semibold text-[#1F1717]">
                  {sops.length === 0 ? "No SOPs yet" : "No documents match your filters"}
                </p>
                <p className="text-xs text-[#5C4D4B] max-w-md mx-auto">
                  {sops.length === 0
                    ? "Create your first Statement of Purpose and build a strong application narrative."
                    : "Adjust your search or status filter to view other documents."}
                </p>
                {sops.length === 0 && (
                  <div className="pt-1">
                    <Link
                      href="/dashboard/sop-builder/new"
                      className="min-h-[38px] px-4 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create your first SOP
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-[#E6DFD8] bg-white overflow-hidden">
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF9F7] border-b border-[#E6DFD8] text-[11px] font-medium text-[#5C4D4B]">
                      <tr>
                        <th className="px-4 py-2.5">Title</th>
                        <th className="px-4 py-2.5">University / Institution</th>
                        <th className="px-4 py-2.5">Program</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Words</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Modified</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE9E3]">
                      {filteredSops.map((doc) => (
                        <tr key={doc.id} className="hover:bg-[#FAF9F7]/70 transition-colors">
                          <td className="px-4 py-3 font-semibold text-[#1F1717] max-w-[220px] truncate">
                            <Link
                              href={`/dashboard/sop-builder/${encodeURIComponent(doc.id)}`}
                              className="hover:text-[#7A0F1F]"
                            >
                              {doc.title}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-[#5C4D4B] max-w-[160px] truncate">
                            {doc.targetUniversity || "—"}
                          </td>
                          <td className="px-4 py-3 text-[#5C4D4B] max-w-[150px] truncate">
                            {doc.targetProgram || "—"}
                          </td>
                          <td className="px-4 py-3 text-[#5C4D4B]">
                            {SOP_TYPE_LABELS[doc.sopType as SopType] || doc.sopType}
                          </td>
                          <td className="px-4 py-3 text-[#5C4D4B] tabular-nums">
                            {doc.wordCount ?? 0}
                            {doc.wordLimit ? ` / ${doc.wordLimit}` : ""}
                          </td>
                          <td className="px-4 py-3">
                            <StatusPill status={doc.status} />
                          </td>
                          <td className="px-4 py-3 text-[#7A6B69] tabular-nums">
                            {new Date(doc.updatedAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                href={`/dashboard/sop-builder/${encodeURIComponent(doc.id)}`}
                                className="px-2.5 py-1 rounded-md bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-[11px] font-medium"
                              >
                                Open
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  setRenameTarget(doc);
                                  setRenameValue(doc.title);
                                }}
                                title="Rename"
                                aria-label={`Rename ${doc.title}`}
                                className="p-1.5 rounded-md text-[#5C4D4B] hover:bg-[#EFE9E3] hover:text-[#1F1717] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busyId === doc.id}
                                onClick={() => void handleDuplicate(doc.id)}
                                title="Duplicate"
                                aria-label={`Duplicate ${doc.title}`}
                                className="p-1.5 rounded-md text-[#5C4D4B] hover:bg-[#EFE9E3] hover:text-[#1F1717] cursor-pointer disabled:opacity-50"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busyId === doc.id}
                                onClick={() => setDeleteTarget(doc)}
                                title="Delete"
                                aria-label={`Delete ${doc.title}`}
                                className="p-1.5 rounded-md text-[#5C4D4B] hover:bg-red-50 hover:text-red-700 cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile List */}
                <div className="md:hidden divide-y divide-[#EFE9E3]">
                  {filteredSops.map((doc) => (
                    <div key={doc.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/dashboard/sop-builder/${encodeURIComponent(doc.id)}`}
                            className="text-sm font-semibold text-[#1F1717] block truncate"
                          >
                            {doc.title}
                          </Link>
                          <p className="text-xs text-[#5C4D4B] truncate">
                            {[doc.targetUniversity, doc.targetProgram].filter(Boolean).join(" • ") ||
                              SOP_TYPE_LABELS[doc.sopType as SopType] ||
                              "Statement of Purpose"}
                          </p>
                        </div>
                        <StatusPill status={doc.status} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#7A6B69]">
                        <span>
                          {doc.wordCount ?? 0} words • {new Date(doc.updatedAt).toLocaleDateString()}
                        </span>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/sop-builder/${encodeURIComponent(doc.id)}`}
                            className="font-semibold text-[#7A0F1F]"
                          >
                            Open
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleDuplicate(doc.id)}
                            className="font-medium text-[#5C4D4B]"
                          >
                            Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            className="font-medium text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Typography-Led Template Gallery Modal */}
        {templatesOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="SOP Templates"
            className="fixed inset-0 z-50 bg-[#1F1717]/45 flex items-center justify-center p-4"
          >
            <div className="bg-white rounded-xl border border-[#E6DFD8] w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E6DFD8] flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-base font-semibold text-[#1F1717]">
                    SOP Structure Templates
                  </h2>
                  <p className="text-xs text-[#5C4D4B]">
                    Templates organize your section outline without fabricating content.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTemplatesOpen(false)}
                  aria-label="Close templates"
                  className="p-1.5 rounded-lg text-[#5C4D4B] hover:bg-[#FAF9F7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] flex-1 overflow-hidden">
                <div className="border-b md:border-b-0 md:border-r border-[#E6DFD8] p-3 space-y-1 overflow-y-auto">
                  {SOP_TEMPLATES_GALLERY.map((tpl) => (
                    <button
                      key={tpl.sopType}
                      type="button"
                      onClick={() => setPreviewTemplate(tpl)}
                      className={`w-full text-left rounded-lg px-3 py-2.5 text-xs cursor-pointer transition-colors ${
                        previewTemplate.sopType === tpl.sopType
                          ? "bg-[#FAF9F7] border border-[#DCD3CC] font-semibold text-[#1F1717]"
                          : "text-[#5C4D4B] hover:bg-[#FAF9F7]/60"
                      }`}
                    >
                      <p className="truncate">{tpl.name}</p>
                      <p className="text-[11px] text-[#7A6B69] font-normal mt-0.5">{tpl.wordRange}</p>
                    </button>
                  ))}
                </div>

                <div className="p-6 overflow-y-auto space-y-5">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#7A0F1F]">
                      {previewTemplate.wordRange}
                    </span>
                    <h3 className="font-heading text-xl font-semibold text-[#1F1717]">
                      {previewTemplate.name}
                    </h3>
                    <p className="text-xs text-[#5C4D4B] leading-relaxed">
                      {previewTemplate.purpose}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E6DFD8] bg-[#FAF9F7] p-4 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C4D4B]">
                      Recommended Outline Structure
                    </p>
                    <ol className="space-y-1.5 text-xs text-[#1F1717]">
                      {previewTemplate.structure.map((sec, i) => (
                        <li key={sec} className="flex items-center gap-2.5">
                          <span className="w-5 h-5 rounded border border-[#DCD3CC] bg-white text-[11px] font-medium text-[#5C4D4B] inline-flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span>{sec}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <Link
                      href={`/dashboard/sop-builder/new?mode=AI&type=${previewTemplate.sopType}`}
                      className="min-h-[38px] px-4 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      Use Template with AI
                    </Link>
                    <Link
                      href={`/dashboard/sop-builder/new?mode=SCRATCH&type=${previewTemplate.sopType}`}
                      className="min-h-[38px] px-4 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] inline-flex items-center"
                    >
                      Start From Scratch
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Rename Modal */}
        {renameTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Rename SOP"
            className="fixed inset-0 z-50 bg-[#1F1717]/45 flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleRenameSubmit}
              className="bg-white rounded-xl border border-[#E6DFD8] w-full max-w-sm p-5 space-y-4 text-xs"
            >
              <h2 className="font-heading text-base font-semibold text-[#1F1717]">
                Rename Document
              </h2>
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                required
                className="w-full min-h-[38px] rounded-lg border border-[#DCD3CC] px-3 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="min-h-[36px] px-3.5 rounded-lg border border-[#DCD3CC] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === renameTarget.id}
                  className="min-h-[36px] px-4 rounded-lg bg-[#7A0F1F] text-white font-medium"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Upload Modal */}
        {uploadOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Upload Existing SOP"
            className="fixed inset-0 z-50 bg-[#1F1717]/45 flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleUploadSubmit}
              className="bg-white rounded-xl border border-[#E6DFD8] w-full max-w-md p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-semibold text-[#1F1717]">
                  Upload Existing SOP
                </h2>
                <button type="button" onClick={() => setUploadOpen(false)} aria-label="Close">
                  <X className="w-4 h-4 text-[#5C4D4B]" />
                </button>
              </div>
              <label className="space-y-1 block">
                <span className="font-medium text-[#1F1717]">Title (optional)</span>
                <input
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. Fall 2027 Draft"
                  className="w-full min-h-[38px] rounded-lg border border-[#DCD3CC] px-3"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-medium text-[#1F1717]">University</span>
                  <input
                    value={uploadUni}
                    onChange={(e) => setUploadUni(e.target.value)}
                    className="w-full min-h-[38px] rounded-lg border border-[#DCD3CC] px-3"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-[#1F1717]">Program</span>
                  <input
                    value={uploadProg}
                    onChange={(e) => setUploadProg(e.target.value)}
                    className="w-full min-h-[38px] rounded-lg border border-[#DCD3CC] px-3"
                  />
                </label>
              </div>
              <label className="space-y-1 block">
                <span className="font-medium text-[#1F1717]">Template Type</span>
                <select
                  value={uploadType}
                  onChange={(e) => setUploadType(e.target.value as SopType)}
                  className="w-full min-h-[38px] rounded-lg border border-[#DCD3CC] bg-white px-3"
                >
                  {Object.entries(SOP_TYPE_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="font-medium text-[#1F1717]">
                  File (.txt, .md, .pdf, .docx, max 5 MB)
                </span>
                <input
                  type="file"
                  accept=".txt,.md,.pdf,.docx"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-[#5C4D4B]"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="min-h-[36px] px-3.5 rounded-lg border border-[#DCD3CC] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="min-h-[36px] px-4 rounded-lg bg-[#7A0F1F] text-white font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Import &amp; Open Editor
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Delete Confirmation */}
        {deleteTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm delete SOP"
            className="fixed inset-0 z-50 bg-[#1F1717]/45 flex items-center justify-center p-4"
          >
            <div className="bg-white rounded-xl border border-[#E6DFD8] w-full max-w-sm p-5 space-y-4">
              <h2 className="font-heading text-base font-semibold text-[#1F1717]">
                Delete SOP Document?
              </h2>
              <p className="text-xs text-[#5C4D4B]">
                Are you sure you want to permanently delete <strong>{deleteTarget.title}</strong>?
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="min-h-[36px] px-3.5 rounded-lg border border-[#DCD3CC] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === deleteTarget.id}
                  onClick={() => void handleDeleteConfirm()}
                  className="min-h-[36px] px-4 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}

function StatusPill({ status }: { status: string }) {
  if (status === "FINAL") {
    return (
      <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
        Completed
      </span>
    );
  }
  if (status === "IN_REVIEW") {
    return (
      <span className="inline-flex items-center rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-900">
        In Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-[#FAF9F7] border border-[#E6DFD8] px-2 py-0.5 text-[11px] font-medium text-[#5C4D4B]">
      Draft
    </span>
  );
}
