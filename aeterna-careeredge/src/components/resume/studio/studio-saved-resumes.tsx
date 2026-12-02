"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Edit3,
  FileText,
  FolderOpen,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { FadeIn } from "@/components/ui/motion";
import { RESUME_TEMPLATES } from "@/lib/resume/templates";
import type { FullResumeData } from "@/lib/resume/types";
import type { SavedResumeSummary } from "@/app/resume/studio/studio-client";
import {
  buildFriendlyStudioError,
  StudioErrorModal,
  type StudioPopupError,
} from "@/components/resume/studio/studio-error-modal";

interface StudioSavedResumesProps {
  resumes: SavedResumeSummary[];
  onResumesChange: (next: SavedResumeSummary[]) => void;
  onCreateNew: () => void;
  onOpenInWorkspace: (payload: {
    resumeId: string;
    title: string;
    resumeData: FullResumeData;
  }) => void;
}

export function StudioSavedResumes({
  resumes,
  onResumesChange,
  onCreateNew,
  onOpenInWorkspace,
}: StudioSavedResumesProps) {
  const [search, setSearch] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] =
    useState<SavedResumeSummary | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [popupError, setPopupError] = useState<StudioPopupError | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return resumes;
    const q = search.toLowerCase();
    return resumes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.targetRole && r.targetRole.toLowerCase().includes(q)) ||
        r.templateId.toLowerCase().includes(q)
    );
  }, [resumes, search]);

  const handleOpen = async (item: SavedResumeSummary) => {
    setOpeningId(item.id);
    setPopupError(null);
    try {
      const res = await fetch(`/api/resumes/${item.id}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data?.resume) {
        setPopupError(buildFriendlyStudioError(res.status, data, () => void handleOpen(item)));
        return;
      }
      const parsed = JSON.parse(data.resume.structuredData) as FullResumeData;
      onOpenInWorkspace({
        resumeId: item.id,
        title: data.resume.title || item.title,
        resumeData: parsed,
      });
    } catch {
      setPopupError(buildFriendlyStudioError(503, { error: "Failed to load resume data for workspace." }));
    } finally {
      setOpeningId(null);
    }
  };

  const handleDuplicate = async (item: SavedResumeSummary) => {
    setDuplicatingId(item.id);
    setPopupError(null);
    try {
      const res = await fetch(`/api/resumes/${item.id}/duplicate`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data?.resume) {
        const created: SavedResumeSummary = {
          id: data.resume.id,
          title: data.resume.title,
          targetRole: data.resume.targetRole,
          templateId: data.resume.templateId,
          atsScore: data.resume.atsScore,
          createdAt: data.resume.createdAt || new Date().toISOString(),
          updatedAt: data.resume.updatedAt || new Date().toISOString(),
        };
        onResumesChange([created, ...resumes]);
      } else {
        setPopupError(buildFriendlyStudioError(res.status, data));
      }
    } catch {
      setPopupError(buildFriendlyStudioError(503, { error: "Network error duplicating resume." }));
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleRenameSubmit = async (id: string) => {
    const clean = renameValue.trim();
    if (!clean) {
      setRenamingId(null);
      return;
    }
    try {
      const res = await fetch(`/api/resumes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title: clean }),
      });
      if (res.ok) {
        onResumesChange(
          resumes.map((r) =>
            r.id === id
              ? { ...r, title: clean, updatedAt: new Date().toISOString() }
              : r
          )
        );
      }
    } finally {
      setRenamingId(null);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDeleteItem) return;
    const targetId = confirmDeleteItem.id;
    setDeletingId(targetId);
    setPopupError(null);
    try {
      const res = await fetch(`/api/resumes/${targetId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        onResumesChange(resumes.filter((r) => r.id !== targetId));
        setConfirmDeleteItem(null);
      } else {
        setPopupError(buildFriendlyStudioError(res.status, { error: "Failed to delete resume." }));
      }
    } catch {
      setPopupError(buildFriendlyStudioError(503, { error: "Network error deleting resume." }));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <FadeIn className="space-y-6">
      <div className="rounded-3xl border border-[#E8D8D2] bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0E1DE] pb-5">
          <div>
            <h1 className="text-2xl font-extrabold text-[#2B1B1B]">
              Saved Resumes
            </h1>
            <p className="text-sm text-[#604B49] mt-1">
              Manage tailored resumes for different roles, reopen any version in the AI Workspace, or download a PDF.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-sm font-bold shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>New Resume</span>
          </button>
        </div>

        {/* Search */}
        {resumes.length > 0 && (
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#604B49]" />
            <input
              aria-label="Search saved resumes"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, target role, or template..."
              className="w-full min-h-[44px] rounded-xl border border-[#D8C5B8] bg-[#FFF9F7]/40 pl-10 pr-4 text-sm text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
            />
          </div>
        )}

        <StudioErrorModal error={popupError} onClose={() => setPopupError(null)} />

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8C5B8] bg-[#FFF9F7]/50 p-10 text-center space-y-3">
            <FolderOpen className="mx-auto h-10 w-10 text-[#7A0F1F]/60" />
            <p className="text-base font-bold text-[#2B1B1B]">
              {resumes.length === 0
                ? "No saved resumes yet"
                : "No resumes match your search"}
            </p>
            <p className="text-sm text-[#604B49] max-w-md mx-auto">
              {resumes.length === 0
                ? "Create a new resume from scratch, upload an existing PDF/DOCX, or prefill from your Career Passport."
                : "Try clearing your search filter to see all saved resumes."}
            </p>
            {resumes.length === 0 && (
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-2 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-sm font-bold cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Create Your First Resume
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => {
              const tplName =
                RESUME_TEMPLATES[item.templateId]?.name || item.templateId;
              const isRenaming = renamingId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E8D8D2] bg-white p-5 shadow-2xs hover:border-[#7A0F1F]/50 transition-colors space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF9F7] border border-[#E8D2CE]">
                        <FileText className="h-4 w-4 text-[#7A0F1F]" />
                      </div>
                      <span className="rounded-full bg-[#FFF9F7] border border-[#E8D2CE] px-2.5 py-0.5 text-[11px] font-semibold text-[#7A0F1F]">
                        {tplName}
                      </span>
                    </div>

                    {isRenaming ? (
                      <div className="flex items-center gap-1.5 pt-1">
                        <input
                          aria-label="New resume name"
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleRenameSubmit(item.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                          className="flex-1 min-h-[38px] rounded-lg border border-[#7A0F1F] px-2.5 text-sm font-bold"
                          autoFocus
                        />
                        <button
                          type="button"
                          aria-label="Save name"
                          onClick={() => void handleRenameSubmit(item.id)}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg bg-[#7A0F1F] text-white cursor-pointer"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <h2 className="text-base font-extrabold text-[#2B1B1B] truncate">
                          {item.title}
                        </h2>
                        <button
                          type="button"
                          aria-label={`Rename ${item.title}`}
                          onClick={() => {
                            setRenamingId(item.id);
                            setRenameValue(item.title);
                          }}
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-[#604B49] hover:text-[#7A0F1F] hover:bg-[#FFF9F7] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <p className="text-xs text-[#604B49] truncate">
                      {item.targetRole || "General Resume"} • Updated{" "}
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#F0E1DE]">
                    <button
                      type="button"
                      onClick={() => void handleOpen(item)}
                      disabled={openingId === item.id}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {openingId === item.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>Open in AI Studio</span>
                    </button>

                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={`/api/resumes/${item.id}/export-pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1 min-h-[38px] px-2.5 rounded-xl border border-[#D8C5B8] bg-[#FFF9F7] text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PDF
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(item)}
                        disabled={duplicatingId === item.id}
                        aria-label={`Duplicate ${item.title}`}
                        className="inline-flex items-center justify-center gap-1 min-h-[38px] px-3 rounded-xl border border-[#D8C5B8] bg-white text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer disabled:opacity-50"
                      >
                        {duplicatingId === item.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Duplicate
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => setConfirmDeleteItem(item)}
                        className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm Delete Dialog */}
      {confirmDeleteItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete resume"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E8D8D2] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-extrabold text-[#2B1B1B]">
                Delete Resume?
              </h2>
              <button
                type="button"
                aria-label="Close delete dialog"
                onClick={() => setConfirmDeleteItem(null)}
                className="p-1 text-[#604B49] hover:text-[#2B1B1B] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-[#604B49]">
              Are you sure you want to permanently delete{" "}
              <strong className="text-[#2B1B1B]">{confirmDeleteItem.title}</strong>?
              This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteItem(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D8C5B8] text-xs font-semibold text-[#2B1B1B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteConfirmed()}
                disabled={deletingId === confirmDeleteItem.id}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {deletingId === confirmDeleteItem.id ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </FadeIn>
  );
}
