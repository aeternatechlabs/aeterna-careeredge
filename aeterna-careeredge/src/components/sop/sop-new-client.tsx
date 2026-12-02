"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { StudentLayout } from "@/components/layouts/student-layout";
import { SOP_TYPE_LABELS, type SopIntakeData, type SopType } from "@/lib/sop/types";

const STEPS = [
  "Application Details",
  "Academic Background",
  "Experience & Achievements",
  "Motivation & Goals",
  "Review & Generate",
];

export function SopNewClient({
  studentName,
  initialMode,
  initialType,
  hasResumes,
}: {
  studentName: string;
  initialMode: "AI" | "SCRATCH";
  initialType: SopType;
  hasResumes: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState<"AI" | "SCRATCH" | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [importing, setImporting] = useState(false);
  const [importPreview, setImportPreview] = useState<Record<string, string> | null>(null);

  const [expItems, setExpItems] = useState<Array<{ role: string; organization: string; impact: string }>>([
    { role: "", organization: "", impact: "" },
  ]);
  const [projItems, setProjItems] = useState<Array<{ title: string; summary: string }>>([
    { title: "", summary: "" },
  ]);

  const [intake, setIntake] = useState<SopIntakeData>({
    title: "",
    targetUniversity: "",
    country: "",
    degreeLevel:
      initialType === "UNDERGRAD"
        ? "Bachelor's"
        : initialType === "PHD"
          ? "PhD"
          : initialType === "MBA"
            ? "MBA"
            : "Master's",
    targetProgram: "",
    fieldOfStudy: "",
    intake: "Fall 2027",
    wordLimit: initialType === "INTERNSHIP" ? 600 : initialType === "PHD" ? 1200 : 1000,
    deadline: "",
    sopType: initialType,
    sopPurpose: "",
    fullName: studentName,
    currentEducation: "",
    institution: "",
    graduationYear: "",
    academicAchievements: "",
    relevantSubjects: "",
    projects: "",
    researchExperience: "",
    internships: "",
    professionalExperience: "",
    certifications: "",
    extracurriculars: "",
    whyThisField: "",
    whyThisProgram: "",
    whyThisUniversity: "",
    relevantPersonalExperiences: "",
    academicInterests: "",
    shortTermGoals: "",
    longTermGoals: "",
    futureContribution: "",
    academicChallenges: "",
    careerTransitions: "",
    additionalResearchInterests: "",
    leadershipExperiences: "",
    personalCircumstances: "",
  });

  const handleLoadImportPreview = async () => {
    setImporting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/sop/import-profile");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load CareerEdge profile.");
      setImportPreview(data.imported || {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load profile.");
    } finally {
      setImporting(false);
    }
  };

  const applyImportPreview = () => {
    if (!importPreview) return;
    setIntake((prev) => ({
      ...prev,
      ...Object.fromEntries(Object.entries(importPreview).filter(([, v]) => Boolean(v))),
    }));
    setImportPreview(null);
  };

  const handleCreate = async (mode: "AI" | "SCRATCH") => {
    setErrorMsg(null);
    if (mode === "AI") {
      const missing: string[] = [];
      if (!intake.targetUniversity.trim()) missing.push("Target University / Institution");
      if (!intake.targetProgram.trim() && !intake.fieldOfStudy.trim()) {
        missing.push("Target Program or Field of Study");
      }
      if (missing.length > 0) {
        setErrorMsg(
          `Please provide ${missing.join(" and ")} before generating your SOP so no placeholder text is inserted.`,
        );
        return;
      }
    }
    setSubmitting(mode);
    const mergedExp = [
      intake.professionalExperience,
      ...expItems
        .filter((e) => e.role.trim() || e.organization.trim())
        .map((e) => `${e.role}${e.organization ? ` at ${e.organization}` : ""}${e.impact ? `: ${e.impact}` : ""}`),
    ]
      .filter(Boolean)
      .join("; ");

    const mergedProj = [
      intake.projects,
      ...projItems
        .filter((p) => p.title.trim())
        .map((p) => `${p.title}${p.summary ? `: ${p.summary}` : ""}`),
    ]
      .filter(Boolean)
      .join("; ");

    try {
      const res = await fetch("/api/sop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          title:
            intake.title.trim() ||
            [intake.targetProgram, intake.targetUniversity].filter(Boolean).join(" — ") ||
            "Statement of Purpose",
          sopType: intake.sopType,
          intake: {
            ...intake,
            professionalExperience: mergedExp,
            projects: mergedProj,
            experienceItems: expItems.filter((e) => e.role.trim() || e.organization.trim()),
            projectItems: projItems.filter((p) => p.title.trim()),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create SOP.");
      router.push(`/dashboard/sop-builder/${encodeURIComponent(data.sop.id)}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create SOP.");
      setSubmitting(null);
    }
  };

  const missingWarnings: string[] = [];
  if (!intake.targetUniversity.trim()) missingWarnings.push("Target university or organization is empty.");
  if (!intake.targetProgram.trim()) missingWarnings.push("Program or role name is empty.");
  if (!intake.whyThisField.trim() && !intake.whyThisUniversity.trim()) {
    missingWarnings.push("Motivation & alignment answers are brief — adding specifics improves your draft.");
  }

  return (
    <StudentLayout userName={studentName}>
      <div className="min-h-screen bg-[#FAF9F7] px-4 py-6 sm:px-8 sm:py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/dashboard/sop-builder"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C4D4B] hover:text-[#1F1717]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to SOP Library
            </Link>
            <span className="text-xs font-medium text-[#7A6B69]">
              {initialMode === "AI" ? "Guided AI Workflow" : "Structured Workflow"}
            </span>
          </div>

          <header className="space-y-1">
            <h1 className="font-heading text-2xl font-semibold text-[#1F1717] tracking-tight">
              Create Statement of Purpose
            </h1>
            <p className="text-xs text-[#5C4D4B]">
              Step {step + 1} of {STEPS.length} — {STEPS[step]}
            </p>
          </header>

          {/* Progress Stepper */}
          <nav aria-label="Creation steps" className="grid grid-cols-5 gap-1.5">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(idx)}
                className="text-left space-y-1.5 cursor-pointer group"
              >
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    idx <= step ? "bg-[#7A0F1F]" : "bg-[#E6DFD8]"
                  }`}
                />
                <p
                  className={`text-[11px] truncate ${
                    idx === step
                      ? "font-semibold text-[#1F1717]"
                      : "text-[#7A6B69] group-hover:text-[#1F1717]"
                  }`}
                >
                  {idx + 1}. {label}
                </p>
              </button>
            ))}
          </nav>

          {errorMsg && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
              {errorMsg}
            </div>
          )}

          {/* Step Body */}
          <div className="rounded-xl border border-[#E6DFD8] bg-white p-6 space-y-5 text-xs">
            {step === 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="SOP Title" value={intake.title} onChange={(v) => setIntake({ ...intake, title: v })} placeholder="e.g. ETH Zurich MSc CS SOP" />
                <label className="space-y-1 block">
                  <span className="font-medium text-[#1F1717]">Application Type</span>
                  <select
                    value={intake.sopType}
                    onChange={(e) => setIntake({ ...intake, sopType: e.target.value as SopType })}
                    className="w-full min-h-[38px] rounded-lg border border-[#DCD3CC] bg-white px-3"
                  >
                    {Object.entries(SOP_TYPE_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>{l}</option>
                    ))}
                  </select>
                </label>
                <Input label="University / Institution Name" value={intake.targetUniversity} onChange={(v) => setIntake({ ...intake, targetUniversity: v })} placeholder="e.g. Technical University of Munich" />
                <Input label="Country" value={intake.country} onChange={(v) => setIntake({ ...intake, country: v })} placeholder="e.g. Germany" />
                {intake.sopType !== "INTERNSHIP" && (
                  <Input label="Degree Level" value={intake.degreeLevel} onChange={(v) => setIntake({ ...intake, degreeLevel: v })} placeholder="e.g. Master's / PhD / MBA" />
                )}
                <Input label={intake.sopType === "INTERNSHIP" ? "Target Role / Team" : "Program"} value={intake.targetProgram} onChange={(v) => setIntake({ ...intake, targetProgram: v })} placeholder="e.g. M.Sc. Computer Science" />
                <Input label="Field of Study" value={intake.fieldOfStudy} onChange={(v) => setIntake({ ...intake, fieldOfStudy: v })} placeholder="e.g. Distributed Systems" />
                <Input label="Intake / Term" value={intake.intake} onChange={(v) => setIntake({ ...intake, intake: v })} placeholder="e.g. Fall 2027" />
                <Input label="Word Limit" type="number" value={String(intake.wordLimit)} onChange={(v) => setIntake({ ...intake, wordLimit: Number(v) || 1000 })} />
                <Input label="Application Deadline" type="date" value={intake.deadline} onChange={(v) => setIntake({ ...intake, deadline: v })} />
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] p-3">
                  <p className="text-[#5C4D4B]">
                    Pull verified academic details without inventing qualifications.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={importing}
                      onClick={() => void handleLoadImportPreview()}
                      className="min-h-[34px] px-3 rounded-lg border border-[#7A0F1F] text-[#7A0F1F] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Import from my CareerEdge profile
                    </button>
                    {hasResumes && (
                      <button
                        type="button"
                        disabled={importing}
                        onClick={() => void handleLoadImportPreview()}
                        className="min-h-[34px] px-3 rounded-lg border border-[#DCD3CC] bg-white text-[#1F1717] font-medium cursor-pointer"
                      >
                        Extract from my resume
                      </button>
                    )}
                  </div>
                </div>

                {importPreview && (
                  <div className="rounded-lg border border-[#7A0F1F]/30 bg-[#FAF9F7] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-[#1F1717]">Review Imported Profile Data</p>
                      <button type="button" onClick={() => setImportPreview(null)} className="text-[#5C4D4B] hover:underline">
                        Dismiss
                      </button>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#5C4D4B]">
                      {Object.entries(importPreview).map(([k, v]) =>
                        v ? (
                          <div key={k}>
                            <dt className="font-semibold text-[#1F1717] capitalize">{k}:</dt>
                            <dd className="line-clamp-2">{v}</dd>
                          </div>
                        ) : null
                      )}
                    </dl>
                    <button
                      type="button"
                      onClick={applyImportPreview}
                      className="min-h-[34px] px-3.5 rounded-lg bg-[#7A0F1F] text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Apply to Form
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Current Qualification" value={intake.currentEducation} onChange={(v) => setIntake({ ...intake, currentEducation: v })} placeholder="e.g. B.Tech in Computer Science" />
                  <Input label="Institution" value={intake.institution} onChange={(v) => setIntake({ ...intake, institution: v })} />
                  <Input label="Graduation Year" value={intake.graduationYear || ""} onChange={(v) => setIntake({ ...intake, graduationYear: v })} placeholder="e.g. 2026" />
                  <Input label="Academic Achievements (GPA, honors)" value={intake.academicAchievements} onChange={(v) => setIntake({ ...intake, academicAchievements: v })} />
                </div>
                <TextArea label="Relevant Subjects & Coursework" value={intake.relevantSubjects} onChange={(v) => setIntake({ ...intake, relevantSubjects: v })} />
                <TextArea label="Research Experience" value={intake.researchExperience} onChange={(v) => setIntake({ ...intake, researchExperience: v })} />
                <Input label="Certifications" value={intake.certifications} onChange={(v) => setIntake({ ...intake, certifications: v })} />
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1F1717]">Internships &amp; Work Experience</span>
                    <button
                      type="button"
                      onClick={() => setExpItems([...expItems, { role: "", organization: "", impact: "" }])}
                      className="text-xs font-medium text-[#7A0F1F] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Experience
                    </button>
                  </div>
                  {expItems.map((item, idx) => (
                    <div key={idx} className="rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] p-3 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={item.role}
                          onChange={(e) => setExpItems(expItems.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))}
                          placeholder="Role (e.g. Software Engineering Intern)"
                          className="rounded-lg border border-[#DCD3CC] bg-white px-2.5 py-1.5"
                        />
                        <div className="flex gap-1.5">
                          <input
                            value={item.organization}
                            onChange={(e) => setExpItems(expItems.map((x, i) => (i === idx ? { ...x, organization: e.target.value } : x)))}
                            placeholder="Organization"
                            className="flex-1 rounded-lg border border-[#DCD3CC] bg-white px-2.5 py-1.5"
                          />
                          {expItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setExpItems(expItems.filter((_, i) => i !== idx))}
                              aria-label="Remove experience"
                              className="p-1.5 text-[#5C4D4B] hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        value={item.impact}
                        onChange={(e) => setExpItems(expItems.map((x, i) => (i === idx ? { ...x, impact: e.target.value } : x)))}
                        placeholder="Key contribution or outcome (factual)"
                        className="w-full rounded-lg border border-[#DCD3CC] bg-white px-2.5 py-1.5"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1F1717]">Academic &amp; Technical Projects</span>
                    <button
                      type="button"
                      onClick={() => setProjItems([...projItems, { title: "", summary: "" }])}
                      className="text-xs font-medium text-[#7A0F1F] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Project
                    </button>
                  </div>
                  {projItems.map((item, idx) => (
                    <div key={idx} className="rounded-lg border border-[#E6DFD8] bg-[#FAF9F7] p-3 space-y-2">
                      <div className="flex gap-1.5">
                        <input
                          value={item.title}
                          onChange={(e) => setProjItems(projItems.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
                          placeholder="Project title"
                          className="flex-1 rounded-lg border border-[#DCD3CC] bg-white px-2.5 py-1.5"
                        />
                        {projItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setProjItems(projItems.filter((_, i) => i !== idx))}
                            aria-label="Remove project"
                            className="p-1.5 text-[#5C4D4B] hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <input
                        value={item.summary}
                        onChange={(e) => setProjItems(projItems.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x)))}
                        placeholder="Problem solved, tools used, and verified result"
                        className="w-full rounded-lg border border-[#DCD3CC] bg-white px-2.5 py-1.5"
                      />
                    </div>
                  ))}
                </div>

                <TextArea label="Leadership, Volunteering, Publications & Extracurriculars" value={intake.extracurriculars} onChange={(v) => setIntake({ ...intake, extracurriculars: v })} />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <TextArea
                  label="Why did you choose this field?"
                  hint="Focus on a specific problem, course, or project rather than general enthusiasm."
                  value={intake.whyThisField}
                  onChange={(v) => setIntake({ ...intake, whyThisField: v })}
                />
                <TextArea
                  label="What inspired your academic journey?"
                  value={intake.relevantPersonalExperiences}
                  onChange={(v) => setIntake({ ...intake, relevantPersonalExperiences: v })}
                />
                <TextArea
                  label="Why are you applying to this university and program?"
                  hint="Name specific faculty, labs, courses, or curriculum structure."
                  value={intake.whyThisUniversity}
                  onChange={(v) => setIntake({ ...intake, whyThisUniversity: v })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextArea label="Short-term goals" value={intake.shortTermGoals} onChange={(v) => setIntake({ ...intake, shortTermGoals: v })} />
                  <TextArea label="Long-term goals & contribution" value={intake.longTermGoals} onChange={(v) => setIntake({ ...intake, longTermGoals: v })} />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                {missingWarnings.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 space-y-1">
                    <p className="font-semibold text-amber-900 inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" /> Helpful notes before generating
                    </p>
                    <ul className="list-disc pl-5 text-[11px] text-amber-900 space-y-0.5">
                      {missingWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="divide-y divide-[#EFE9E3] rounded-lg border border-[#E6DFD8]">
                  <ReviewRow title="Application Details" onEdit={() => setStep(0)}>
                    {SOP_TYPE_LABELS[intake.sopType]} • {intake.targetProgram || "Program unset"} at{" "}
                    {intake.targetUniversity || "University unset"} ({intake.wordLimit} words)
                  </ReviewRow>
                  <ReviewRow title="Academic Background" onEdit={() => setStep(1)}>
                    {intake.currentEducation || "Qualification unset"}{" "}
                    {intake.institution ? `• ${intake.institution}` : ""}
                  </ReviewRow>
                  <ReviewRow title="Experience & Projects" onEdit={() => setStep(2)}>
                    {expItems.filter((e) => e.role.trim()).length} experiences,{" "}
                    {projItems.filter((p) => p.title.trim()).length} projects recorded
                  </ReviewRow>
                  <ReviewRow title="Motivation & Goals" onEdit={() => setStep(3)}>
                    {intake.whyThisField || intake.shortTermGoals || "Ready for structured drafting"}
                  </ReviewRow>
                </div>
              </div>
            )}
          </div>

          {/* Footer Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => (step > 0 ? setStep(step - 1) : router.push("/dashboard/sop-builder"))}
              className="min-h-[38px] px-4 rounded-lg border border-[#DCD3CC] bg-white text-xs font-medium text-[#1F1717] cursor-pointer"
            >
              {step > 0 ? "Back" : "Cancel"}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  className="min-h-[38px] px-5 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium cursor-pointer"
                >
                  Continue
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={Boolean(submitting)}
                    onClick={() => void handleCreate("SCRATCH")}
                    className="min-h-[38px] px-4 rounded-lg border border-[#DCD3CC] bg-white hover:border-[#7A0F1F] text-xs font-medium text-[#1F1717] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {submitting === "SCRATCH" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(submitting)}
                    onClick={() => void handleCreate("AI")}
                    className="min-h-[38px] px-5 rounded-lg bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {submitting === "AI" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    Generate My SOP
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="space-y-1 block">
      <span className="font-medium text-[#1F1717]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-[38px] rounded-lg border border-[#DCD3CC] bg-white px-3 text-xs text-[#1F1717] focus:border-[#7A0F1F] focus:outline-none"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  return (
    <label className="space-y-1 block">
      <span className="font-medium text-[#1F1717]">{label}</span>
      {hint && <span className="block text-[11px] text-[#7A6B69]">{hint}</span>}
      <textarea
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[#DCD3CC] bg-white p-2.5 text-xs text-[#1F1717] focus:border-[#7A0F1F] focus:outline-none"
      />
    </label>
  );
}

function ReviewRow({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="p-3.5 flex items-start justify-between gap-3">
      <div className="space-y-0.5 min-w-0">
        <p className="font-semibold text-[#1F1717]">{title}</p>
        <p className="text-[11px] text-[#5C4D4B] line-clamp-2">{children}</p>
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="text-[11px] font-medium text-[#7A0F1F] hover:underline shrink-0 cursor-pointer"
      >
        Edit
      </button>
    </div>
  );
}
