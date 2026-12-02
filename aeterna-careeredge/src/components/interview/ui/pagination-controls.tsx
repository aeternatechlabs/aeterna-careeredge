"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  ariaLabel?: string;
  compact?: boolean;
  className?: string;
}

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

/** Accessible pagination bar shared across roadmap library and resource lists. */
export function PaginationControls({
  currentPage,
  totalPages,
  onPageChange,
  ariaLabel = "Pagination",
  compact = false,
  className = "",
}: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  const btnSize = compact ? "min-h-[34px] px-2.5" : "min-h-[40px] px-3";
  const pageSize = compact ? "min-w-[34px] min-h-[34px] px-2" : "min-w-[40px] min-h-[40px] px-2.5";

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#E6D6CE] ${className}`}
    >
      <p className="text-xs text-[#59413F]">
        Page <strong className="text-[#2B1B1B]">{currentPage}</strong> of{" "}
        <strong className="text-[#2B1B1B]">{totalPages}</strong>
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className={`inline-flex items-center gap-1 ${btnSize} rounded-xl border border-[#D8C5B8] bg-white text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Prev
        </button>

        {getPageNumbers(currentPage, totalPages).map((entry, idx) =>
          entry === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-1.5 text-xs text-[#765F5D]"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === currentPage ? "page" : undefined}
              className={`${pageSize} rounded-xl border text-xs font-semibold cursor-pointer ${
                entry === currentPage
                  ? "bg-[#7A0F1F] text-white border-[#7A0F1F]"
                  : "bg-white text-[#2B1B1B] border-[#D8C5B8] hover:border-[#7A0F1F]"
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className={`inline-flex items-center gap-1 ${btnSize} rounded-xl border border-[#D8C5B8] bg-white text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
