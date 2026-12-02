"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
} from "lucide-react";
import { ACADEMIC_DOMAINS } from "@/lib/constants/domains";
import {
  createEmptyStudioDraft,
  isTechnicalDomain,
  type StudioDraftData,
} from "@/components/resume/studio/types";

type FormSectionKey =
  | "personal"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "certifications"
  | "achievements";

const FORM_SECTIONS: Array<{
  key: FormSectionKey;
  label: string;
  optional?: boolean;
  helper: string;
}> = [
  {
    key: "personal",
    label: "Personal Information",
    helper: "Your name and contact details so employers can reach you.",
  },
  {
    key: "summary",
    label: "Professional Summary",
    helper: "Your target role, field, and a short 2–3 sentence introduction.",
  },
  {
    key: "experience",
    label: "Work Experience",
    optional: true,
    helper: "Internships, part-time jobs, clinical rotations, or volunteer roles.",
  },
  {
    key: "education",
    label: "Education",
    helper: "Your college degree, specialization, and graduation year.",
  },
  {
    key: "skills",
    label: "Skills",
    helper: "Relevant tools, domain skills, and strengths.",
  },
  {
    key: "projects",
    label: "Projects",
    optional: true,
    helper: "Coursework, capstones, research, or practical casework.",
  },
  {
    key: "certifications",
    label: "Certifications",
    optional: true,
    helper: "Verified courses, licenses, or professional credentials.",
  },
  {
    key: "achievements",
    label: "Achievements",
    optional: true,
    helper: "Awards, scholarships, hackathons, or academic honors.",
  },
];

const EXPERIENCE_LEVELS: StudioDraftData["career"]["experienceLevel"][] = [
  "Fresher / Student",
  "Junior (0-2 yrs)",
  "Mid-Level (2-5 yrs)",
  "Senior (5+ yrs)",
];

function splitCommaList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

interface StudioCreateFormProps {
  initialDraft?: StudioDraftData;
  onBack: () => void;
  onComplete: (draft: StudioDraftData) => void;
}

export function StudioCreateForm({
  initialDraft,
  onBack,
  onComplete,
}: StudioCreateFormProps) {
  const [draft, setDraft] = useState<StudioDraftData>(
    () => initialDraft || createEmptyStudioDraft("MANUAL_ENTRY")
  );
  const [activeKey, setActiveKey] = useState<FormSectionKey>("personal");
  const [techSkillsText, setTechSkillsText] = useState(
    draft.skills.technical.join(", ")
  );
  const [profSkillsText, setProfSkillsText] = useState(
    draft.skills.professional.join(", ")
  );
  const [toolsText, setToolsText] = useState(draft.skills.tools.join(", "));
  const [domainSkillsText, setDomainSkillsText] = useState(
    draft.skills.domainSpecific.join(", ")
  );
  const [achievementInput, setAchievementInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const showTech = isTechnicalDomain(draft.career.targetIndustry);
  const activeIdx = FORM_SECTIONS.findIndex((s) => s.key === activeKey);
  const activeMeta = FORM_SECTIONS[activeIdx] || FORM_SECTIONS[0];

  const isFilled = (key: FormSectionKey): boolean => {
    switch (key) {
      case "personal":
        return Boolean(draft.personal.fullName.trim());
      case "summary":
        return Boolean(draft.career.targetJobTitle.trim() || draft.career.summary.trim());
      case "experience":
        return draft.experience.length > 0;
      case "education":
        return draft.education.length > 0;
      case "skills":
        return Boolean(
          techSkillsText.trim() ||
            profSkillsText.trim() ||
            toolsText.trim() ||
            domainSkillsText.trim()
        );
      case "projects":
        return draft.projects.length > 0;
      case "certifications":
        return draft.certifications.length > 0;
      case "achievements":
        return draft.achievements.length > 0;
    }
  };

  const completedCount = FORM_SECTIONS.filter((s) => isFilled(s.key)).length;

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.personal.fullName.trim()) {
      setActiveKey("personal");
      setValidationError(
        "Please enter your full name in Personal Information before continuing."
      );
      return;
    }

    setValidationError(null);
    onComplete({
      ...draft,
      skills: {
        technical: splitCommaList(techSkillsText),
        professional: splitCommaList(profSkillsText),
        tools: splitCommaList(toolsText),
        domainSpecific: splitCommaList(domainSkillsText),
        source: "MANUAL_ENTRY",
      },
    });
  };

  const goNextSection = () => {
    if (activeKey === "personal" && !draft.personal.fullName.trim()) {
      setValidationError("Please enter your full name before moving to the next section.");
      return;
    }
    setValidationError(null);
    if (activeIdx < FORM_SECTIONS.length - 1) {
      setActiveKey(FORM_SECTIONS[activeIdx + 1].key);
    }
  };

  return (
    <form
      onSubmit={handleFinish}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-5xl mx-auto"
    >
      {/* Left Section Navigation */}
      <aside className="lg:col-span-4 rounded-2xl border border-[#e6d8cc] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-[#2B1B1B]">
            Resume sections
          </span>
          <span className="text-xs font-medium text-[#604B49]">
            {completedCount} of {FORM_SECTIONS.length} filled
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#f8efe7] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#7A0F1F] transition-all"
            style={{ width: `${Math.round((completedCount / FORM_SECTIONS.length) * 100)}%` }}
          />
        </div>

        <ul className="space-y-1 pt-1">
          {FORM_SECTIONS.map((sec) => {
            const isCurrent = sec.key === activeKey;
            const filled = isFilled(sec.key);
            return (
              <li key={sec.key}>
                <button
                  type="button"
                  onClick={() => {
                    setValidationError(null);
                    setActiveKey(sec.key);
                  }}
                  className={`w-full flex items-center justify-between gap-2 min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                    isCurrent
                      ? "bg-[#7A0F1F] text-white"
                      : "text-[#2B1B1B] hover:bg-[#f8efe7]"
                  }`}
                >
                  <span className="truncate">
                    {sec.label}
                    {sec.optional ? " (optional)" : ""}
                  </span>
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

      {/* Active Section Form */}
      <div className="lg:col-span-8 rounded-2xl border border-[#e6d8cc] bg-white p-5 sm:p-6 space-y-6">
        <div className="border-b border-[#efe4da] pb-4">
          <h1 className="text-xl font-bold text-[#2B1B1B]">
            {activeMeta.label}
          </h1>
          <p className="text-xs text-[#604B49] mt-1">{activeMeta.helper}</p>
        </div>

        {/* 1. Personal Information */}
        {activeKey === "personal" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="create-full-name" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Full Name <span className="text-[#7A0F1F]">*</span>
              </label>
              <input
                id="create-full-name"
                type="text"
                value={draft.personal.fullName}
                onChange={(e) => {
                  setValidationError(null);
                  setDraft((d) => ({
                    ...d,
                    personal: { ...d.personal, fullName: e.target.value },
                  }));
                }}
                placeholder="e.g. Aarav Mehta"
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
              />
            </div>

            <div>
              <label htmlFor="create-email" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Email (optional)
              </label>
              <input
                id="create-email"
                type="email"
                value={draft.personal.email}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    personal: { ...d.personal, email: e.target.value },
                  }))
                }
                placeholder="you@example.com"
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
              />
            </div>

            <div>
              <label htmlFor="create-phone" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Phone Number (optional)
              </label>
              <input
                id="create-phone"
                type="tel"
                value={draft.personal.phone}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    personal: { ...d.personal, phone: e.target.value },
                  }))
                }
                placeholder="+91 98765 43210"
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
              />
            </div>

            <div>
              <label htmlFor="create-location" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Location (optional)
              </label>
              <input
                id="create-location"
                type="text"
                value={draft.personal.location}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    personal: { ...d.personal, location: e.target.value },
                  }))
                }
                placeholder="City, Country"
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
              />
            </div>

            <div>
              <label htmlFor="create-linkedin" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                LinkedIn URL (optional)
              </label>
              <input
                id="create-linkedin"
                type="url"
                value={draft.personal.linkedinUrl}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    personal: { ...d.personal, linkedinUrl: e.target.value },
                  }))
                }
                placeholder="https://linkedin.com/in/your-profile"
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
              />
            </div>

            <div>
              <label htmlFor="create-portfolio" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Portfolio URL (optional)
              </label>
              <input
                id="create-portfolio"
                type="url"
                value={draft.personal.portfolioUrl}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    personal: { ...d.personal, portfolioUrl: e.target.value },
                  }))
                }
                placeholder="https://yourportfolio.com"
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
              />
            </div>

            {showTech && (
              <div className="sm:col-span-2">
                <label htmlFor="create-github" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  GitHub URL (optional)
                </label>
                <input
                  id="create-github"
                  type="url"
                  value={draft.personal.githubUrl}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      personal: { ...d.personal, githubUrl: e.target.value },
                    }))
                  }
                  placeholder="https://github.com/username"
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm text-[#2B1B1B] focus:outline-none focus:border-[#7A0F1F]"
                />
              </div>
            )}
          </div>
        )}

        {/* 2. Professional Summary */}
        {activeKey === "summary" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="create-target-role" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  Target Job Title
                </label>
                <input
                  id="create-target-role"
                  type="text"
                  value={draft.career.targetJobTitle}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      career: { ...d.career, targetJobTitle: e.target.value },
                    }))
                  }
                  placeholder="e.g. Junior Data Analyst"
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="create-industry" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  Career Field
                </label>
                <select
                  id="create-industry"
                  value={draft.career.targetIndustry}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      career: { ...d.career, targetIndustry: e.target.value },
                    }))
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] bg-white px-3 text-sm"
                >
                  {ACADEMIC_DOMAINS.map((domain) => (
                    <option key={domain} value={domain}>
                      {domain}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="create-level" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  Experience Level
                </label>
                <select
                  id="create-level"
                  value={draft.career.experienceLevel}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      career: {
                        ...d.career,
                        experienceLevel: e.target.value as StudioDraftData["career"]["experienceLevel"],
                      },
                    }))
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] bg-white px-3 text-sm"
                >
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="create-summary" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Professional Summary (optional)
              </label>
              <textarea
                id="create-summary"
                rows={4}
                value={draft.career.summary}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    career: { ...d.career, summary: e.target.value },
                  }))
                }
                placeholder="Write 2–3 sentences about your education, key skills, and the type of role you are looking for..."
                className="w-full rounded-xl border border-[#d8c5b8] p-3.5 text-sm leading-relaxed focus:outline-none focus:border-[#7A0F1F]"
              />
            </div>
          </div>
        )}

        {/* 3. Work Experience */}
        {activeKey === "experience" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    experience: [
                      ...d.experience,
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
                  }))
                }
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add experience
              </button>
            </div>

            {draft.experience.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-6 text-center text-xs text-[#604B49]">
                No experience added yet. Students and freshers can skip this section.
              </p>
            ) : (
              draft.experience.map((exp, idx) => (
                <div key={exp.id} className="rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/40 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#604B49]">Experience #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          experience: d.experience.filter((item) => item.id !== exp.id),
                        }))
                      }
                      className="inline-flex items-center gap-1 text-rose-700 hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      placeholder="Company / Organization"
                      value={exp.company}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          experience: d.experience.map((item) =>
                            item.id === exp.id ? { ...item, company: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Role / Title"
                      value={exp.title}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          experience: d.experience.map((item) =>
                            item.id === exp.id ? { ...item, title: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Duration (e.g. Jun 2025 – Present)"
                      value={exp.duration}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          experience: d.experience.map((item) =>
                            item.id === exp.id ? { ...item, duration: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Key responsibilities & outcomes (one per line)..."
                    value={exp.responsibilities}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        experience: d.experience.map((item) =>
                          item.id === exp.id ? { ...item, responsibilities: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[#d8c5b8] bg-white p-2.5 text-sm"
                  />
                </div>
              ))
            )}
          </div>
        )}

        {/* 4. Education */}
        {activeKey === "education" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    education: [
                      ...d.education,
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
                  }))
                }
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add education
              </button>
            </div>
            {draft.education.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-6 text-center text-xs text-[#604B49]">
                No education added yet. Click <strong>Add education</strong> above.
              </p>
            ) : (
              draft.education.map((edu, idx) => (
                <div key={edu.id} className="rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/40 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#604B49]">Education #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          education: d.education.filter((item) => item.id !== edu.id),
                        }))
                      }
                      className="inline-flex items-center gap-1 text-rose-700 hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Degree (e.g. B.Tech, B.Sc. Nursing, B.Com)"
                      value={edu.degree}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          education: d.education.map((item) =>
                            item.id === edu.id ? { ...item, degree: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="College / University"
                      value={edu.institution}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          education: d.education.map((item) =>
                            item.id === edu.id ? { ...item, institution: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Specialization / Major"
                      value={edu.specialization}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          education: d.education.map((item) =>
                            item.id === edu.id ? { ...item, specialization: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Graduation Year (e.g. 2026)"
                      value={edu.graduationYear}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          education: d.education.map((item) =>
                            item.id === edu.id ? { ...item, graduationYear: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 5. Skills */}
        {activeKey === "skills" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {showTech && (
              <div>
                <label htmlFor="create-tech-skills" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                  Technical Skills
                </label>
                <input
                  id="create-tech-skills"
                  type="text"
                  value={techSkillsText}
                  onChange={(e) => setTechSkillsText(e.target.value)}
                  placeholder="e.g. TypeScript, React, SQL, Python"
                  className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm"
                />
              </div>
            )}
            <div>
              <label htmlFor="create-domain-skills" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Domain Skills
              </label>
              <input
                id="create-domain-skills"
                type="text"
                value={domainSkillsText}
                onChange={(e) => setDomainSkillsText(e.target.value)}
                placeholder={
                  showTech
                    ? "e.g. System Design, REST APIs"
                    : "e.g. Patient Triage, Financial Auditing, Legal Research"
                }
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="create-prof-skills" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Professional Skills
              </label>
              <input
                id="create-prof-skills"
                type="text"
                value={profSkillsText}
                onChange={(e) => setProfSkillsText(e.target.value)}
                placeholder="e.g. Communication, Teamwork"
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="create-tools" className="block text-xs font-semibold text-[#2B1B1B] mb-1">
                Tools &amp; Software
              </label>
              <input
                id="create-tools"
                type="text"
                value={toolsText}
                onChange={(e) => setToolsText(e.target.value)}
                placeholder="e.g. Excel, Figma, Git"
                className="w-full min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {/* 6. Projects */}
        {activeKey === "projects" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    projects: [
                      ...d.projects,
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
                  }))
                }
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add project
              </button>
            </div>
            {draft.projects.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-6 text-center text-xs text-[#604B49]">
                No projects added yet (optional).
              </p>
            ) : (
              draft.projects.map((prj, idx) => (
                <div key={prj.id} className="rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/40 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#604B49]">Project #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          projects: d.projects.filter((item) => item.id !== prj.id),
                        }))
                      }
                      className="inline-flex items-center gap-1 text-rose-700 hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Project / Case Study Name"
                      value={prj.name}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          projects: d.projects.map((item) =>
                            item.id === prj.id ? { ...item, name: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Tools / Methods used"
                      value={prj.tools}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          projects: d.projects.map((item) =>
                            item.id === prj.id ? { ...item, tools: e.target.value } : item
                          ),
                        }))
                      }
                      className="min-h-[40px] rounded-lg border border-[#d8c5b8] bg-white px-3 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="What did you build, research, or deliver?"
                    value={prj.description}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        projects: d.projects.map((item) =>
                          item.id === prj.id ? { ...item, description: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[#d8c5b8] bg-white p-2.5 text-sm"
                  />
                </div>
              ))
            )}
          </div>
        )}

        {/* 7. Certifications */}
        {activeKey === "certifications" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    certifications: [
                      ...d.certifications,
                      {
                        id: `cert_${Date.now()}`,
                        name: "",
                        issuer: "",
                        date: "",
                        source: "MANUAL_ENTRY",
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#7A0F1F] hover:bg-[#FFF8F0] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add certification
              </button>
            </div>
            {draft.certifications.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#d8c5b8] bg-[#FFF8F0]/40 p-6 text-center text-xs text-[#604B49]">
                No certifications added yet (optional).
              </p>
            ) : (
              draft.certifications.map((cert) => (
                <div key={cert.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Certification Name"
                    value={cert.name}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        certifications: d.certifications.map((c) =>
                          c.id === cert.id ? { ...c, name: e.target.value } : c
                        ),
                      }))
                    }
                    className="sm:col-span-5 min-h-[40px] rounded-lg border border-[#d8c5b8] px-3 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Issuing Organization"
                    value={cert.issuer}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        certifications: d.certifications.map((c) =>
                          c.id === cert.id ? { ...c, issuer: e.target.value } : c
                        ),
                      }))
                    }
                    className="sm:col-span-4 min-h-[40px] rounded-lg border border-[#d8c5b8] px-3 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Year"
                    value={cert.date}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        certifications: d.certifications.map((c) =>
                          c.id === cert.id ? { ...c, date: e.target.value } : c
                        ),
                      }))
                    }
                    className="sm:col-span-2 min-h-[40px] rounded-lg border border-[#d8c5b8] px-3 text-sm"
                  />
                  <button
                    type="button"
                    aria-label="Remove certification"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        certifications: d.certifications.filter((c) => c.id !== cert.id),
                      }))
                    }
                    className="sm:col-span-1 min-h-[40px] flex items-center justify-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* 8. Achievements */}
        {activeKey === "achievements" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                aria-label="Add an achievement"
                type="text"
                value={achievementInput}
                onChange={(e) => setAchievementInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const clean = achievementInput.trim();
                    if (clean) {
                      setDraft((d) => ({ ...d, achievements: [...d.achievements, clean] }));
                      setAchievementInput("");
                    }
                  }
                }}
                placeholder="e.g. Dean's Merit List 2025, 1st Place College Case Competition"
                className="flex-1 min-h-[44px] rounded-xl border border-[#d8c5b8] px-3.5 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = achievementInput.trim();
                  if (clean) {
                    setDraft((d) => ({ ...d, achievements: [...d.achievements, clean] }));
                    setAchievementInput("");
                  }
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#7A0F1F] text-white text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
            {draft.achievements.length > 0 && (
              <ul className="space-y-2">
                {draft.achievements.map((ach, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#e6d8cc] bg-[#FFF8F0]/50 px-3.5 py-2.5 text-sm"
                  >
                    <span>{ach}</span>
                    <button
                      type="button"
                      aria-label="Remove achievement"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          achievements: d.achievements.filter((_, idx) => idx !== i),
                        }))
                      }
                      className="text-rose-700 hover:underline text-xs cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {validationError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
          >
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#efe4da]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                if (activeIdx > 0) setActiveKey(FORM_SECTIONS[activeIdx - 1].key);
                else onBack();
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#d8c5b8] text-xs font-semibold text-[#2B1B1B] hover:bg-[#f8efe7] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {activeIdx > 0 ? "Previous section" : "Back"}
            </button>

            {activeIdx < FORM_SECTIONS.length - 1 && (
              <button
                type="button"
                onClick={goNextSection}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#d8c5b8] bg-[#FFF8F0] text-xs font-semibold text-[#2B1B1B] hover:border-[#7A0F1F] cursor-pointer"
              >
                <span>Next section</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-sm font-semibold cursor-pointer"
          >
            <span>Continue to Review</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </form>
  );
}
