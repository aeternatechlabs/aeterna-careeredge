"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { ACADEMIC_DOMAINS } from "@/lib/constants/domains";
import type {
  LinkedInBuilderData,
  ProfileSectionKey,
} from "@/components/linkedin/types";

const SECTIONS: Array<{
  key: ProfileSectionKey;
  label: string;
  helper: string;
}> = [
  { key: "basic", label: "Basic information", helper: "Your name, target role, and field." },
  { key: "headline", label: "Professional headline", helper: "Appears right under your name in search results." },
  { key: "about", label: "About / Summary", helper: "A short 2–3 paragraph story of your skills and goals." },
  { key: "experience", label: "Experience", helper: "Internships, part-time roles, clinical rotations, or jobs." },
  { key: "education", label: "Education", helper: "Your college degree, branch, and graduation year." },
  { key: "skills", label: "Skills", helper: "Core tools and domain skills recruiters search for." },
  { key: "projects", label: "Projects", helper: "Coursework, capstones, research, or portfolio work." },
  { key: "certifications", label: "Certifications", helper: "Relevant licenses, courses, or verified credentials." },
];

interface LinkedInProfileFormProps {
  data: LinkedInBuilderData;
  activeSection: ProfileSectionKey;
  onSelectSection: (key: ProfileSectionKey) => void;
  onChange: (next: LinkedInBuilderData) => void;
  hasStagedImport: boolean;
  onSaveImportedToPassport: () => Promise<{ ok: boolean; message: string }>;
  onSaveHeadlineAndAbout: (headline: string, about: string) => Promise<{ ok: boolean; error?: string }>;
  onBack: () => void;
  onContinueToImprove: () => void;
}

export function LinkedInProfileForm({
  data,
  activeSection,
  onSelectSection,
  onChange,
  hasStagedImport,
  onSaveImportedToPassport,
  onSaveHeadlineAndAbout,
  onBack,
  onContinueToImprove,
}: LinkedInProfileFormProps) {
  const [skillDraft, setSkillDraft] = useState("");
  const [savingPassport, setSavingPassport] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const isSectionFilled = (key: ProfileSectionKey): boolean => {
    switch (key) {
      case "basic":
        return Boolean(data.basic.name.trim() && data.basic.targetRole.trim());
      case "headline":
        return data.headline.trim().length > 0;
      case "about":
        return data.about.trim().length > 0;
      case "experience":
        return data.experiences.length > 0;
      case "education":
        return data.educations.length > 0;
      case "skills":
        return data.skills.length > 0;
      case "projects":
        return data.projects.length > 0;
      case "certifications":
        return data.certifications.length > 0;
    }
  };

  const completedCount = SECTIONS.filter((s) => isSectionFilled(s.key)).length;
  const activeIdx = SECTIONS.findIndex((s) => s.key === activeSection);
  const activeMeta = SECTIONS[activeIdx] || SECTIONS[0];

  const handleSaveCurrentText = async () => {
    setStatusNotice(null);
    if (activeSection === "headline" && data.headline.length > 220) {
      setStatusNotice({ type: "err", text: "LinkedIn headlines must be 220 characters or fewer." });
      return;
    }
    if (activeSection === "about" && data.about.length > 2600) {
      setStatusNotice({ type: "err", text: "LinkedIn About sections must be 2,600 characters or fewer." });
      return;
    }
    setSavingPassport(true);
    try {
      const res = await onSaveHeadlineAndAbout(data.headline, data.about);
      if (res.ok) {
        setStatusNotice({ type: "ok", text: "Saved to your profile." });
      } else {
        setStatusNotice({ type: "err", text: res.error || "Could not save changes." });
      }
    } finally {
      setSavingPassport(false);
    }
  };

  const handleMergeImported = async () => {
    setSavingPassport(true);
    setStatusNotice(null);
    try {
      const res = await onSaveImportedToPassport();
      setStatusNotice({ type: res.ok ? "ok" : "err", text: res.message });
    } finally {
      setSavingPassport(false);
    }
  };

  const addSkill = () => {
    const clean = skillDraft.trim();
    if (!clean) return;
    if (!data.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      onChange({ ...data, skills: [...data.skills, clean] });
    }
    setSkillDraft("");
  };

  return (
    <div className="space-y-4">
      {hasStagedImport && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#e6d8cc] bg-[#f8efe7]/70 px-4 py-3 text-xs">
          <p className="text-[#2B1B1B]">
            <strong>Imported profile loaded.</strong> Review your sections below, or save imported skills, education, and experience to your Career Passport.
          </p>
          <button
            type="button"
            disabled={savingPassport}
            onClick={() => void handleMergeImported()}
            className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#2B1B1B] hover:bg-[#4c0915] text-white font-semibold disabled:opacity-50 cursor-pointer"
          >
            {savingPassport ? "Saving..." : "Save Imported to Passport"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Section Navigator (Progressive Disclosure) */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#e6d8cc] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[#2B1B1B]">
              Profile sections
            </span>
            <span className="text-xs font-medium text-[#604B49]">
              {completedCount} of {SECTIONS.length} filled
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[#f8efe7] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#7A0F1F] transition-all"
              style={{ width: `${Math.round((completedCount / SECTIONS.length) * 100)}%` }}
            />
          </div>

          <ul className="space-y-1 pt-1">
            {SECTIONS.map((sec) => {
              const isCurrent = sec.key === activeSection;
              const filled = isSectionFilled(sec.key);
              return (
                <li key={sec.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusNotice(null);
                      onSelectSection(sec.key);
                    }}
                    className={`w-full flex items-center justify-between gap-2 min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[#7A0F1F] text-white"
                        : "text-[#2B1B1B] hover:bg-[#f8efe7]"
                    }`}
                  >
                    <span>{sec.label}</span>
                    {filled && (
                      <Check
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isCurrent ? "text-[#F2B63D]" : "text-emerald-600"
                        }`}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Active Section Editor */}
        <div className="lg:col-span-8 rounded-2xl border border-[#e6d8cc] bg-white p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#efe4da] pb-3.5">
            <h2 className="text-lg font-bold text-[#2B1B1B]">
              {activeMeta.label}
            </h2>
            <p className="text-xs text-[#604B49] mt-0.5">{activeMeta.helper}</p>
          </div>

          {/* 1. Basic Information */}
          {activeSection === "basic" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="li-name" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  Full name
                </label>
                <input
                  id="li-name"
                  type="text"
                  value={data.basic.name}
                  onChange={(e) =>
                    onChange({ ...data, basic: { ...data.basic, name: e.target.value } })
                  }
                  placeholder="e.g. Aarav Mehta"
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:border-[#7A0F1F] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="li-location" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  Location
                </label>
                <input
                  id="li-location"
                  type="text"
                  value={data.basic.location}
                  onChange={(e) =>
                    onChange({ ...data, basic: { ...data.basic, location: e.target.value } })
                  }
                  placeholder="e.g. Bengaluru, India"
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:border-[#7A0F1F] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="li-role" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  Target job role
                </label>
                <input
                  id="li-role"
                  type="text"
                  value={data.basic.targetRole}
                  onChange={(e) =>
                    onChange({ ...data, basic: { ...data.basic, targetRole: e.target.value } })
                  }
                  placeholder="e.g. Junior Data Analyst, Staff Nurse"
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:border-[#7A0F1F] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="li-domain" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  Career field
                </label>
                <select
                  id="li-domain"
                  value={data.basic.domain}
                  onChange={(e) =>
                    onChange({ ...data, basic: { ...data.basic, domain: e.target.value } })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] bg-white px-3 text-sm text-[#2B1B1B] focus:border-[#7A0F1F] focus:outline-none"
                >
                  {ACADEMIC_DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* 2. Professional Headline */}
          {activeSection === "headline" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="li-headline" className="text-xs font-semibold text-[#2B1B1B]">
                  Your LinkedIn headline
                </label>
                <span
                  className={`text-xs font-medium ${
                    data.headline.length > 220 ? "text-rose-700 font-bold" : "text-[#604B49]"
                  }`}
                >
                  {data.headline.length} / 220 characters
                </span>
              </div>
              <textarea
                id="li-headline"
                rows={3}
                value={data.headline}
                onChange={(e) => onChange({ ...data, headline: e.target.value })}
                placeholder="e.g. B.Sc. Nursing Graduate | Patient Triage & Acute Care | BLS Certified"
                className="w-full rounded-xl border border-[#d8c5b8] p-3.5 text-sm text-[#2B1B1B] focus:border-[#7A0F1F] focus:outline-none"
              />
              <p className="text-xs text-[#604B49]">
                Simple format: Target Role | Key Skills or Specialty | Degree or Certification.
              </p>
              <button
                type="button"
                disabled={savingPassport}
                onClick={() => void handleSaveCurrentText()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl border border-[#d8c5b8] bg-[#FFF8F0] text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer"
              >
                {savingPassport && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Headline</span>
              </button>
            </div>
          )}

          {/* 3. About / Summary */}
          {activeSection === "about" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="li-about" className="text-xs font-semibold text-[#2B1B1B]">
                  About section
                </label>
                <span
                  className={`text-xs font-medium ${
                    data.about.length > 2600 ? "text-rose-700 font-bold" : "text-[#604B49]"
                  }`}
                >
                  {data.about.length} / 2,600 characters
                </span>
              </div>
              <textarea
                id="li-about"
                rows={7}
                value={data.about}
                onChange={(e) => onChange({ ...data, about: e.target.value })}
                placeholder="Share what you study or do, 2–3 key projects or experiences, and the roles you are looking for..."
                className="w-full rounded-xl border border-[#d8c5b8] p-3.5 text-sm text-[#2B1B1B] leading-relaxed focus:border-[#7A0F1F] focus:outline-none"
              />
              <button
                type="button"
                disabled={savingPassport}
                onClick={() => void handleSaveCurrentText()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl border border-[#d8c5b8] bg-[#FFF8F0] text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer"
              >
                {savingPassport && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save About section</span>
              </button>
            </div>
          )}

          {/* 4. Experience */}
          {activeSection === "experience" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#604B49]">
                  Add jobs, internships, or volunteer roles. You can skip this if you&apos;re a student without formal experience yet.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      experiences: [
                        ...data.experiences,
                        { id: `exp_${Date.now()}`, title: "", company: "", duration: "", description: "" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 shrink-0 min-h-[38px] px-3 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add experience
                </button>
              </div>

              {data.experiences.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-5 text-center text-xs text-[#604B49]">
                  No experience added yet. Click <strong>Add experience</strong> above or move to Education.
                </p>
              ) : (
                data.experiences.map((exp) => (
                  <div key={exp.id} className="rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/40 p-4 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        placeholder="Role title"
                        value={exp.title}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            experiences: data.experiences.map((x) =>
                              x.id === exp.id ? { ...x, title: e.target.value } : x
                            ),
                          })
                        }
                        className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Company / Organization"
                        value={exp.company}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            experiences: data.experiences.map((x) =>
                              x.id === exp.id ? { ...x, company: e.target.value } : x
                            ),
                          })
                        }
                        className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Dates (e.g. 2024 – Present)"
                          value={exp.duration}
                          onChange={(e) =>
                            onChange({
                              ...data,
                              experiences: data.experiences.map((x) =>
                                x.id === exp.id ? { ...x, duration: e.target.value } : x
                              ),
                            })
                          }
                          className="w-full min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                        />
                        <button
                          type="button"
                          aria-label="Remove experience"
                          onClick={() =>
                            onChange({
                              ...data,
                              experiences: data.experiences.filter((x) => x.id !== exp.id),
                            })
                          }
                          className="min-h-[40px] px-2.5 rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="What did you do or deliver in this role?"
                      value={exp.description}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          experiences: data.experiences.map((x) =>
                            x.id === exp.id ? { ...x, description: e.target.value } : x
                          ),
                        })
                      }
                      className="w-full rounded-lg border border-[#d8c5b8] bg-white p-2.5 text-sm"
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* 5. Education */}
          {activeSection === "education" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      educations: [
                        ...data.educations,
                        { id: `edu_${Date.now()}`, degree: "", institution: "", year: "" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add education
                </button>
              </div>
              {data.educations.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-5 text-center text-xs text-[#604B49]">
                  No education added yet. Click <strong>Add education</strong> above.
                </p>
              ) : (
                data.educations.map((edu) => (
                  <div key={edu.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/40 p-3">
                    <input
                      type="text"
                      placeholder="Degree & Major (e.g. B.Tech Computer Science)"
                      value={edu.degree}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          educations: data.educations.map((x) =>
                            x.id === edu.id ? { ...x, degree: e.target.value } : x
                          ),
                        })
                      }
                      className="sm:col-span-5 min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="College / University"
                      value={edu.institution}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          educations: data.educations.map((x) =>
                            x.id === edu.id ? { ...x, institution: e.target.value } : x
                          ),
                        })
                      }
                      className="sm:col-span-4 min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Year"
                      value={edu.year}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          educations: data.educations.map((x) =>
                            x.id === edu.id ? { ...x, year: e.target.value } : x
                          ),
                        })
                      }
                      className="sm:col-span-2 min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <button
                      type="button"
                      aria-label="Remove education"
                      onClick={() =>
                        onChange({
                          ...data,
                          educations: data.educations.filter((x) => x.id !== edu.id),
                        })
                      }
                      className="sm:col-span-1 min-h-[40px] flex items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 6. Skills */}
          {activeSection === "skills" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  aria-label="Add a skill"
                  type="text"
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="Type a skill and press Enter (e.g. Excel, Patient Care, Python)"
                  className="flex-1 min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="min-h-[44px] px-4 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>

              {data.skills.length === 0 ? (
                <p className="text-xs text-[#604B49]">
                  Add 5–10 skills you want recruiters to find on your profile.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {data.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8c5b8] bg-[#f8efe7]/70 px-3 py-1.5 text-xs font-medium text-[#2B1B1B]"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${skill}`}
                        onClick={() =>
                          onChange({
                            ...data,
                            skills: data.skills.filter((s) => s !== skill),
                          })
                        }
                        className="text-[#604B49] hover:text-rose-700 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 7. Projects */}
          {activeSection === "projects" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      projects: [
                        ...data.projects,
                        { id: `prj_${Date.now()}`, title: "", tools: "", description: "" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add project
                </button>
              </div>
              {data.projects.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-5 text-center text-xs text-[#604B49]">
                  No projects added yet (optional).
                </p>
              ) : (
                data.projects.map((prj) => (
                  <div key={prj.id} className="rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/40 p-4 space-y-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Project title"
                        value={prj.title}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            projects: data.projects.map((x) =>
                              x.id === prj.id ? { ...x, title: e.target.value } : x
                            ),
                          })
                        }
                        className="flex-1 min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Tools / Methods"
                        value={prj.tools}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            projects: data.projects.map((x) =>
                              x.id === prj.id ? { ...x, tools: e.target.value } : x
                            ),
                          })
                        }
                        className="flex-1 min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                      />
                      <button
                        type="button"
                        aria-label="Remove project"
                        onClick={() =>
                          onChange({
                            ...data,
                            projects: data.projects.filter((x) => x.id !== prj.id),
                          })
                        }
                        className="min-h-[40px] px-2.5 rounded-lg border border-rose-200 bg-white text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Short summary of what you built or researched..."
                      value={prj.description}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          projects: data.projects.map((x) =>
                            x.id === prj.id ? { ...x, description: e.target.value } : x
                          ),
                        })
                      }
                      className="w-full rounded-lg border border-[#d8c5b8] bg-white p-2.5 text-sm"
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* 8. Certifications */}
          {activeSection === "certifications" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      certifications: [
                        ...data.certifications,
                        { id: `cert_${Date.now()}`, title: "", issuer: "", date: "" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add certification
                </button>
              </div>
              {data.certifications.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-5 text-center text-xs text-[#604B49]">
                  No certifications added yet (optional).
                </p>
              ) : (
                data.certifications.map((cert) => (
                  <div key={cert.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/40 p-3">
                    <input
                      type="text"
                      placeholder="Certification name"
                      value={cert.title}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          certifications: data.certifications.map((x) =>
                            x.id === cert.id ? { ...x, title: e.target.value } : x
                          ),
                        })
                      }
                      className="sm:col-span-5 min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Issuing organization"
                      value={cert.issuer}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          certifications: data.certifications.map((x) =>
                            x.id === cert.id ? { ...x, issuer: e.target.value } : x
                          ),
                        })
                      }
                      className="sm:col-span-4 min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Year"
                      value={cert.date}
                      onChange={(e) =>
                        onChange({
                          ...data,
                          certifications: data.certifications.map((x) =>
                            x.id === cert.id ? { ...x, date: e.target.value } : x
                          ),
                        })
                      }
                      className="sm:col-span-2 min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <button
                      type="button"
                      aria-label="Remove certification"
                      onClick={() =>
                        onChange({
                          ...data,
                          certifications: data.certifications.filter((x) => x.id !== cert.id),
                        })
                      }
                      className="sm:col-span-1 min-h-[40px] flex items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {statusNotice && (
            <div
              role={statusNotice.type === "err" ? "alert" : "status"}
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
                statusNotice.type === "ok"
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                  : "bg-rose-50 border border-rose-200 text-rose-900"
              }`}
            >
              {statusNotice.type === "ok" && <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />}
              <span>{statusNotice.text}</span>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#efe4da]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (activeIdx > 0) onSelectSection(SECTIONS[activeIdx - 1].key);
                  else onBack();
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#2B1B1B] hover:bg-[#f8efe7] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {activeIdx > 0 ? "Previous section" : "Back"}
              </button>

              {activeIdx < SECTIONS.length - 1 && (
                <button
                  type="button"
                  onClick={() => onSelectSection(SECTIONS[activeIdx + 1].key)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#d8c5b8] bg-[#FFF8F0] text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer"
                >
                  <span>Next section</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onContinueToImprove}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Improve with AI</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
