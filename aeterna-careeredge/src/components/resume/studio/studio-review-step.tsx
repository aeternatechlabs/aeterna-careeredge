"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  FileText,
  Fingerprint,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { FadeIn } from "@/components/ui/motion";
import { ACADEMIC_DOMAINS } from "@/lib/constants/domains";
import {
  mapPassportToDraft,
  mergeMissingFromPassport,
  type PassportApiPayload,
} from "@/components/resume/studio/mappers";
import type {
  DataProvenance,
  StudioDraftData,
} from "@/components/resume/studio/types";

interface StudioReviewStepProps {
  draft: StudioDraftData;
  onChange: (next: StudioDraftData) => void;
  onBack: () => void;
  onContinue: (confirmedDraft: StudioDraftData) => void;
}

function ProvenanceBadge({
  source,
  isMissing = false,
}: {
  source: DataProvenance;
  isMissing?: boolean;
}) {
  if (isMissing) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        <AlertTriangle className="h-3 w-3" />
        Missing / Needs Confirmation
      </span>
    );
  }

  if (source === "DOCUMENT_EXTRACTED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
        <FileText className="h-3 w-3" />
        Extracted from Resume
      </span>
    );
  }

  if (source === "PASSPORT_VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
        <Fingerprint className="h-3 w-3" />
        From Career Passport
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#E8D2CE] bg-[#FFF9F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#7A0F1F]">
      <Edit3 className="h-3 w-3" />
      Manually Entered
    </span>
  );
}

export function StudioReviewStep({
  draft,
  onChange,
  onBack,
  onContinue,
}: StudioReviewStepProps) {
  const [isMergingPassport, setIsMergingPassport] = useState(false);
  const [mergeNotice, setMergeNotice] = useState<string | null>(null);
  const [skillsInput, setSkillsInput] = useState(() =>
    [
      ...draft.skills.technical,
      ...draft.skills.domainSpecific,
      ...draft.skills.tools,
      ...draft.skills.professional,
    ].join(", ")
  );

  const handleMergePassport = async () => {
    setIsMergingPassport(true);
    setMergeNotice(null);
    try {
      const res = await fetch("/api/resume/studio/passport", {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data?.passport) {
        setMergeNotice("Could not load Career Passport right now.");
        return;
      }
      const passportDraft = mapPassportToDraft(data.passport as PassportApiPayload);
      const merged = mergeMissingFromPassport(draft, passportDraft);
      onChange(merged);
      setSkillsInput(
        [
          ...merged.skills.technical,
          ...merged.skills.domainSpecific,
          ...merged.skills.tools,
          ...merged.skills.professional,
        ].join(", ")
      );
      setMergeNotice(
        "Empty sections were filled from your Career Passport without overwriting your existing entries."
      );
    } catch {
      setMergeNotice("Network error while fetching Career Passport.");
    } finally {
      setIsMergingPassport(false);
    }
  };

  const commitSkillsAndContinue = () => {
    const parsedSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const updated: StudioDraftData = {
      ...draft,
      skills: {
        ...draft.skills,
        technical: parsedSkills,
        domainSpecific: [],
        tools: [],
        professional: [],
      },
    };
    onChange(updated);
    onContinue(updated);
  };

  const missingPersonal = !draft.personal.fullName.trim() || !draft.personal.email.trim();
  const missingSummary = !draft.career.summary.trim();
  const missingSkills = skillsInput.trim().length === 0;

  return (
    <FadeIn className="rounded-3xl border border-[#E8D8D2] bg-white p-6 sm:p-8 shadow-sm max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0E1DE] pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2B1B1B]">
            Review Your Information
          </h1>
          <p className="text-sm text-[#604B49] mt-1">
            Confirm or edit every detail before choosing your resume template. Nothing is overwritten silently.
          </p>
        </div>

        <button
          type="button"
          onClick={handleMergePassport}
          disabled={isMergingPassport}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#D8C5B8] bg-[#FFF9F7] hover:border-[#7A0F1F] text-xs font-bold text-[#7A0F1F] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isMergingPassport ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Fingerprint className="h-3.5 w-3.5" />
          )}
          Fill Missing from Career Passport
        </button>
      </div>

      {draft.uploadedFileMeta && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-sky-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-sky-700 shrink-0" />
            <span>
              Extracted from <strong>{draft.uploadedFileMeta.fileName}</strong>
            </span>
          </div>
          <span className="uppercase font-bold text-[10px] tracking-wider">
            {draft.uploadedFileMeta.format}
          </span>
        </div>
      )}

      {mergeNotice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
        >
          {mergeNotice}
        </div>
      )}

      {/* Personal Details */}
      <section className="rounded-2xl border border-[#E8D8D2] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#2B1B1B]">
            Personal Information
          </h2>
          <ProvenanceBadge source={draft.personal.source} isMissing={missingPersonal} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="review-full-name" className="block text-xs font-bold text-[#604B49] mb-1">
              Full Name
            </label>
            <input
              id="review-full-name"
              type="text"
              value={draft.personal.fullName}
              onChange={(e) =>
                onChange({
                  ...draft,
                  personal: { ...draft.personal, fullName: e.target.value, source: "MANUAL_ENTRY" },
                })
              }
              placeholder="Your full name"
              className="w-full min-h-[42px] rounded-xl border border-[#D8C5B8] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="review-email" className="block text-xs font-bold text-[#604B49] mb-1">
              Email
            </label>
            <input
              id="review-email"
              type="email"
              value={draft.personal.email}
              onChange={(e) =>
                onChange({
                  ...draft,
                  personal: { ...draft.personal, email: e.target.value, source: "MANUAL_ENTRY" },
                })
              }
              placeholder="you@example.com"
              className="w-full min-h-[42px] rounded-xl border border-[#D8C5B8] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="review-phone" className="block text-xs font-bold text-[#604B49] mb-1">
              Phone
            </label>
            <input
              id="review-phone"
              type="tel"
              value={draft.personal.phone}
              onChange={(e) =>
                onChange({
                  ...draft,
                  personal: { ...draft.personal, phone: e.target.value, source: "MANUAL_ENTRY" },
                })
              }
              placeholder="Phone number"
              className="w-full min-h-[42px] rounded-xl border border-[#D8C5B8] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="review-location" className="block text-xs font-bold text-[#604B49] mb-1">
              Location
            </label>
            <input
              id="review-location"
              type="text"
              value={draft.personal.location}
              onChange={(e) =>
                onChange({
                  ...draft,
                  personal: { ...draft.personal, location: e.target.value, source: "MANUAL_ENTRY" },
                })
              }
              placeholder="City, Country"
              className="w-full min-h-[42px] rounded-xl border border-[#D8C5B8] px-3 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Career Goal & Summary */}
      <section className="rounded-2xl border border-[#E8D8D2] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#2B1B1B]">
            Target Role &amp; Professional Summary
          </h2>
          <ProvenanceBadge source={draft.career.source} isMissing={missingSummary} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="review-target-role" className="block text-xs font-bold text-[#604B49] mb-1">
              Target Job Title
            </label>
            <input
              id="review-target-role"
              type="text"
              value={draft.career.targetJobTitle}
              onChange={(e) =>
                onChange({
                  ...draft,
                  career: { ...draft.career, targetJobTitle: e.target.value, source: "MANUAL_ENTRY" },
                })
              }
              placeholder="e.g. Junior Data Analyst, Staff Nurse"
              className="w-full min-h-[42px] rounded-xl border border-[#D8C5B8] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="review-domain" className="block text-xs font-bold text-[#604B49] mb-1">
              Career Domain
            </label>
            <select
              id="review-domain"
              value={draft.career.targetIndustry}
              onChange={(e) =>
                onChange({
                  ...draft,
                  career: { ...draft.career, targetIndustry: e.target.value, source: "MANUAL_ENTRY" },
                })
              }
              className="w-full min-h-[42px] rounded-xl border border-[#D8C5B8] bg-white px-3 text-sm"
            >
              {ACADEMIC_DOMAINS.map((domain) => (
                <option key={domain} value={domain}>
                  {domain}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="review-summary" className="block text-xs font-bold text-[#604B49] mb-1">
            Professional Summary
          </label>
          <textarea
            id="review-summary"
            rows={3}
            value={draft.career.summary}
            onChange={(e) =>
              onChange({
                ...draft,
                career: { ...draft.career, summary: e.target.value, source: "MANUAL_ENTRY" },
              })
            }
            placeholder="Write a brief 2-3 sentence summary or leave blank to craft with AI in the workspace."
            className="w-full rounded-xl border border-[#D8C5B8] p-3 text-sm"
          />
        </div>
      </section>

      {/* Education */}
      <section className="rounded-2xl border border-[#E8D8D2] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-[#2B1B1B]">
              Education ({draft.education.length})
            </h2>
            <ProvenanceBadge
              source={draft.education[0]?.source || "MANUAL_ENTRY"}
              isMissing={draft.education.length === 0}
            />
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...draft,
                education: [
                  ...draft.education,
                  {
                    id: `edu_${Date.now()}`,
                    degree: "",
                    institution: "",
                    specialization: "",
                    graduationYear: "",
                    achievements: "",
                    source: "MANUAL_ENTRY",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl border border-[#D8C5B8] text-xs font-bold text-[#7A0F1F] hover:bg-[#FFF9F7] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
        {draft.education.map((edu) => (
          <div
            key={edu.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl bg-[#FFF9F7]/60 p-3 border border-[#F0E1DE]"
          >
            <input
              type="text"
              placeholder="Degree"
              value={edu.degree}
              onChange={(e) =>
                onChange({
                  ...draft,
                  education: draft.education.map((item) =>
                    item.id === edu.id ? { ...item, degree: e.target.value, source: "MANUAL_ENTRY" } : item
                  ),
                })
              }
              className="sm:col-span-4 min-h-[40px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="Institution"
              value={edu.institution}
              onChange={(e) =>
                onChange({
                  ...draft,
                  education: draft.education.map((item) =>
                    item.id === edu.id ? { ...item, institution: e.target.value, source: "MANUAL_ENTRY" } : item
                  ),
                })
              }
              className="sm:col-span-5 min-h-[40px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="Year"
              value={edu.graduationYear}
              onChange={(e) =>
                onChange({
                  ...draft,
                  education: draft.education.map((item) =>
                    item.id === edu.id ? { ...item, graduationYear: e.target.value, source: "MANUAL_ENTRY" } : item
                  ),
                })
              }
              className="sm:col-span-2 min-h-[40px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-sm"
            />
            <button
              type="button"
              aria-label="Remove education"
              onClick={() =>
                onChange({
                  ...draft,
                  education: draft.education.filter((item) => item.id !== edu.id),
                })
              }
              className="sm:col-span-1 min-h-[40px] flex items-center justify-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </section>

      {/* Experience */}
      <section className="rounded-2xl border border-[#E8D8D2] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-[#2B1B1B]">
              Experience ({draft.experience.length})
            </h2>
            <ProvenanceBadge source={draft.experience[0]?.source || "MANUAL_ENTRY"} />
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...draft,
                experience: [
                  ...draft.experience,
                  {
                    id: `exp_${Date.now()}`,
                    company: "",
                    title: "",
                    duration: "",
                    responsibilities: "",
                    achievements: "",
                    source: "MANUAL_ENTRY",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl border border-[#D8C5B8] text-xs font-bold text-[#7A0F1F] hover:bg-[#FFF9F7] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
        {draft.experience.length === 0 ? (
          <p className="text-xs text-[#604B49]">
            No experience entries added (optional for students and freshers).
          </p>
        ) : (
          draft.experience.map((exp) => (
            <div
              key={exp.id}
              className="space-y-2 rounded-xl bg-[#FFF9F7]/60 p-3 border border-[#F0E1DE]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Role / Title"
                  value={exp.title}
                  onChange={(e) =>
                    onChange({
                      ...draft,
                      experience: draft.experience.map((item) =>
                        item.id === exp.id ? { ...item, title: e.target.value, source: "MANUAL_ENTRY" } : item
                      ),
                    })
                  }
                  className="sm:col-span-4 min-h-[40px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Company / Organization"
                  value={exp.company}
                  onChange={(e) =>
                    onChange({
                      ...draft,
                      experience: draft.experience.map((item) =>
                        item.id === exp.id ? { ...item, company: e.target.value, source: "MANUAL_ENTRY" } : item
                      ),
                    })
                  }
                  className="sm:col-span-4 min-h-[40px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Duration"
                  value={exp.duration}
                  onChange={(e) =>
                    onChange({
                      ...draft,
                      experience: draft.experience.map((item) =>
                        item.id === exp.id ? { ...item, duration: e.target.value, source: "MANUAL_ENTRY" } : item
                      ),
                    })
                  }
                  className="sm:col-span-3 min-h-[40px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-sm"
                />
                <button
                  type="button"
                  aria-label="Remove experience"
                  onClick={() =>
                    onChange({
                      ...draft,
                      experience: draft.experience.filter((item) => item.id !== exp.id),
                    })
                  }
                  className="sm:col-span-1 min-h-[40px] flex items-center justify-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Key responsibilities..."
                value={exp.responsibilities}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    experience: draft.experience.map((item) =>
                      item.id === exp.id
                        ? { ...item, responsibilities: e.target.value, source: "MANUAL_ENTRY" }
                        : item
                    ),
                  })
                }
                className="w-full rounded-lg border border-[#D8C5B8] bg-white p-2.5 text-sm"
              />
            </div>
          ))
        )}
      </section>

      {/* Projects */}
      <section className="rounded-2xl border border-[#E8D8D2] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-[#2B1B1B]">
              Projects ({draft.projects.length})
            </h2>
            <ProvenanceBadge source={draft.projects[0]?.source || "MANUAL_ENTRY"} />
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...draft,
                projects: [
                  ...draft.projects,
                  {
                    id: `prj_${Date.now()}`,
                    name: "",
                    description: "",
                    tools: "",
                    contributions: "",
                    outcomes: "",
                    source: "MANUAL_ENTRY",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl border border-[#D8C5B8] text-xs font-bold text-[#7A0F1F] hover:bg-[#FFF9F7] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
        {draft.projects.map((prj) => (
          <div
            key={prj.id}
            className="space-y-2 rounded-xl bg-[#FFF9F7]/60 p-3 border border-[#F0E1DE]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                placeholder="Project Name"
                value={prj.name}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    projects: draft.projects.map((item) =>
                      item.id === prj.id ? { ...item, name: e.target.value, source: "MANUAL_ENTRY" } : item
                    ),
                  })
                }
                className="sm:col-span-6 min-h-[40px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Tools / Methods"
                value={prj.tools}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    projects: draft.projects.map((item) =>
                      item.id === prj.id ? { ...item, tools: e.target.value, source: "MANUAL_ENTRY" } : item
                    ),
                  })
                }
                className="sm:col-span-5 min-h-[40px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-sm"
              />
              <button
                type="button"
                aria-label="Remove project"
                onClick={() =>
                  onChange({
                    ...draft,
                    projects: draft.projects.filter((item) => item.id !== prj.id),
                  })
                }
                className="sm:col-span-1 min-h-[40px] flex items-center justify-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={2}
              placeholder="Project description..."
              value={prj.description}
              onChange={(e) =>
                onChange({
                  ...draft,
                  projects: draft.projects.map((item) =>
                    item.id === prj.id ? { ...item, description: e.target.value, source: "MANUAL_ENTRY" } : item
                  ),
                })
              }
              className="w-full rounded-lg border border-[#D8C5B8] bg-white p-2.5 text-sm"
            />
          </div>
        ))}
      </section>

      {/* Skills */}
      <section className="rounded-2xl border border-[#E8D8D2] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#2B1B1B]">
            Skills
          </h2>
          <ProvenanceBadge source={draft.skills.source} isMissing={missingSkills} />
        </div>
        <input
          aria-label="Skills list"
          type="text"
          value={skillsInput}
          onChange={(e) => setSkillsInput(e.target.value)}
          placeholder="Comma-separated skills (e.g. Communication, Data Analysis, React)"
          className="w-full min-h-[44px] rounded-xl border border-[#D8C5B8] px-3.5 text-sm"
        />
      </section>

      {/* Footer Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#F0E1DE]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#D8C5B8] text-sm font-semibold text-[#2B1B1B] hover:bg-[#FFF9F7] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <button
          type="button"
          onClick={commitSkillsAndContinue}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#650B19] text-white text-sm font-bold shadow-xs cursor-pointer"
        >
          <span>Continue to Templates</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </FadeIn>
  );
}
