"use client";

import React, { useState } from "react";
import { CheckCircle2, Info, X } from "lucide-react";
import { StudentLayout } from "@/components/layouts/student-layout";
import type {
  LinkedInSectionType,
  OptimizedSectionResult,
} from "@/lib/linkedin/optimizer";
import type { ParsedLinkedInProfile } from "@/lib/linkedin/parser";
import { LinkedInStepBar } from "@/components/linkedin/linkedin-step-bar";
import { LinkedInStartStep } from "@/components/linkedin/linkedin-start-step";
import { LinkedInProfileForm } from "@/components/linkedin/linkedin-profile-form";
import { LinkedInAiStep } from "@/components/linkedin/linkedin-ai-step";
import { LinkedInPreviewStep } from "@/components/linkedin/linkedin-preview-step";
import { LinkedInExportStep } from "@/components/linkedin/linkedin-export-step";
import type {
  LinkedInBuilderData,
  LinkedInCertificationItem,
  LinkedInEducationItem,
  LinkedInExperienceItem,
  LinkedInProjectItem,
  LinkedInStep,
  ProfileSectionKey,
} from "@/components/linkedin/types";

interface LinkedInClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    academicDomain: string;
    preferredJobRole?: string;
    course?: string;
    institution?: string;
    headline?: string;
    bio?: string;
  };
  initialProfile: {
    id: string;
    profileUrl?: string | null;
    linkedInSubId?: string | null;
    linkedInName?: string | null;
    linkedInEmail?: string | null;
    linkedInPictureUrl?: string | null;
    connectedAt?: Date | null;
    headlineSuggestion?: string | null;
    summarySuggestion?: string | null;
    optimizationScore?: number | null;
    importedRawJson?: string | null;
    sectionsJson?: string | null;
  } | null;
  skills: Array<{ id: string; name: string; category?: string | null }>;
  experiences?: LinkedInExperienceItem[];
  educations?: LinkedInEducationItem[];
  projects?: LinkedInProjectItem[];
  certifications?: LinkedInCertificationItem[];
  isOidcConfigured: boolean;
  errorParam?: string;
  connectedParam?: string;
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function LinkedInClient({
  user,
  initialProfile,
  skills,
  experiences = [],
  educations = [],
  projects = [],
  certifications = [],
  isOidcConfigured,
  errorParam,
  connectedParam,
}: LinkedInClientProps) {
  const [step, setStep] = useState<LinkedInStep>("start");
  const [activeProfileSection, setActiveProfileSection] =
    useState<ProfileSectionKey>("basic");
  const [profile, setProfile] = useState(initialProfile);

  const [stagedImport, setStagedImport] =
    useState<ParsedLinkedInProfile | null>(() =>
      parseJsonSafe<ParsedLinkedInProfile | null>(
        initialProfile?.importedRawJson,
        null
      )
    );

  const [savedSections, setSavedSections] = useState<
    Record<string, OptimizedSectionResult>
  >(() =>
    parseJsonSafe<Record<string, OptimizedSectionResult>>(
      initialProfile?.sectionsJson,
      {}
    )
  );

  const [bannerNotice, setBannerNotice] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(() => {
    if (errorParam) {
      return { type: "error", message: decodeURIComponent(errorParam) };
    }
    if (connectedParam) {
      return { type: "success", message: "LinkedIn account connected." };
    }
    return null;
  });

  const [builderData, setBuilderData] = useState<LinkedInBuilderData>(() => {
    const importedSkills = stagedImport?.skills || [];
    const dbSkillNames = skills.map((s) => s.name);
    const mergedSkills = Array.from(
      new Set([...dbSkillNames, ...importedSkills].map((s) => s.trim()).filter(Boolean))
    );

    const initialExperiences: LinkedInExperienceItem[] =
      experiences.length > 0
        ? experiences
        : (stagedImport?.experiences || []).map((e, i) => ({
            id: `imp_exp_${i}`,
            title: e.title || "",
            company: e.company || "",
            duration: e.duration || "",
            description: e.description || "",
          }));

    const initialEducations: LinkedInEducationItem[] =
      educations.length > 0
        ? educations
        : (stagedImport?.educations || []).map((ed, i) => ({
            id: `imp_edu_${i}`,
            degree: ed.degree || "",
            institution: ed.institution || "",
            year: ed.year || "",
          }));

    return {
      basic: {
        name: user.name || "",
        location: "",
        targetRole: user.preferredJobRole || "",
        domain: user.academicDomain || "General",
      },
      headline:
        initialProfile?.headlineSuggestion ||
        user.headline ||
        stagedImport?.headline ||
        "",
      about:
        initialProfile?.summarySuggestion ||
        user.bio ||
        stagedImport?.about ||
        "",
      experiences: initialExperiences,
      educations: initialEducations,
      skills: mergedSkills,
      projects,
      certifications,
    };
  });

  const hasExistingData = Boolean(
    builderData.headline.trim() ||
      builderData.about.trim() ||
      builderData.experiences.length > 0 ||
      builderData.skills.length > 0
  );

  async function handleDisconnect() {
    try {
      const res = await fetch("/api/auth/oauth/linkedin", {
        credentials: "include",
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to disconnect.");
      }
      setProfile((prev) =>
        prev ? { ...prev, linkedInSubId: null, linkedInName: null } : null
      );
      setBannerNotice({
        type: "success",
        message: "LinkedIn account disconnected.",
      });
    } catch (err) {
      setBannerNotice({
        type: "error",
        message: (err as Error).message || "Failed to disconnect.",
      });
    }
  }

  function handleImported(parsed: ParsedLinkedInProfile) {
    setStagedImport(parsed);
    setBuilderData((prev) => ({
      ...prev,
      headline: prev.headline || parsed.headline || "",
      about: prev.about || parsed.about || "",
      skills: Array.from(
        new Set([...prev.skills, ...(parsed.skills || [])].filter(Boolean))
      ),
      experiences:
        prev.experiences.length > 0
          ? prev.experiences
          : (parsed.experiences || []).map((e, i) => ({
              id: `imp_exp_${i}`,
              title: e.title || "",
              company: e.company || "",
              duration: e.duration || "",
              description: e.description || "",
            })),
      educations:
        prev.educations.length > 0
          ? prev.educations
          : (parsed.educations || []).map((ed, i) => ({
              id: `imp_edu_${i}`,
              degree: ed.degree || "",
              institution: ed.institution || "",
              year: ed.year || "",
            })),
    }));
    setBannerNotice({
      type: "success",
      message: `Imported ${parsed.skills?.length || 0} skills and ${parsed.experiences?.length || 0} experience entries. Review your sections below.`,
    });
    setStep("profile");
  }

  async function handleSaveHeadlineAndAbout(headline: string, about: string) {
    try {
      const res = await fetch("/api/passport/profile", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headline, bio: about }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        return { ok: false, error: d.error || "Could not save profile." };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while saving." };
    }
  }

  async function handleSaveImportedToPassport() {
    if (!stagedImport) {
      return { ok: false, message: "No imported data to save." };
    }
    try {
      const res = await fetch("/api/linkedin/merge-to-passport", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approvedSkills: builderData.skills,
          approvedEducations: stagedImport.educations || [],
          approvedExperiences: stagedImport.experiences || [],
          headline: builderData.headline || stagedImport.headline,
          provenance: stagedImport.provenance,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, message: data.error || "Could not merge records." };
      }
      return {
        ok: true,
        message:
          data.message ||
          `Saved ${data.mergedCount || 0} imported items to your Career Passport.`,
      };
    } catch {
      return { ok: false, message: "Network error saving to Career Passport." };
    }
  }

  function handleApplyAiText(section: LinkedInSectionType, text: string) {
    setBuilderData((prev) => {
      if (section === "HEADLINE") return { ...prev, headline: text };
      if (section === "ABOUT") return { ...prev, about: text };
      if (section === "EXPERIENCE") {
        if (prev.experiences.length === 0) {
          return {
            ...prev,
            experiences: [
              {
                id: `exp_ai_${Date.now()}`,
                title: prev.basic.targetRole || "Experience",
                company: "",
                duration: "",
                description: text,
              },
            ],
          };
        }
        return {
          ...prev,
          experiences: prev.experiences.map((exp, idx) =>
            idx === 0 ? { ...exp, description: text } : exp
          ),
        };
      }
      return prev;
    });
  }

  return (
    <StudentLayout
      userName={user.name}
      studentDomain={user.academicDomain}
      targetRole={user.preferredJobRole}
    >
      <div className="w-full space-y-5 min-w-0">
        {step !== "start" && (
          <header className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-[#2B1B1B]">
              LinkedIn Builder
            </h1>
            <p className="text-sm text-[#604B49]">
              Create, refine, and preview your LinkedIn profile in clear steps.
            </p>
          </header>
        )}

        {bannerNotice && (
          <div
            role={bannerNotice.type === "error" ? "alert" : "status"}
            className={`rounded-xl border px-4 py-3 flex items-center justify-between text-xs ${
              bannerNotice.type === "error"
                ? "border-rose-200 bg-rose-50 text-rose-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-900"
            }`}
          >
            <div className="flex items-center gap-2">
              {bannerNotice.type === "error" ? (
                <Info className="h-4 w-4 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              )}
              <span>{bannerNotice.message}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss notice"
              onClick={() => {
                setBannerNotice(null);
                window.history.replaceState({}, "", "/linkedin");
              }}
              className="ml-3 text-[#604B49] hover:text-[#2B1B1B] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {step !== "start" && (
          <LinkedInStepBar currentStep={step} onStepChange={setStep} />
        )}

        {step === "start" && (
          <LinkedInStartStep
            hasExistingData={hasExistingData}
            isConnected={Boolean(profile?.linkedInSubId)}
            linkedInName={profile?.linkedInName}
            isOidcConfigured={isOidcConfigured}
            onDisconnect={handleDisconnect}
            onStartManual={() => setStep("profile")}
            onImported={handleImported}
          />
        )}

        {step === "profile" && (
          <LinkedInProfileForm
            data={builderData}
            activeSection={activeProfileSection}
            onSelectSection={setActiveProfileSection}
            onChange={setBuilderData}
            hasStagedImport={Boolean(stagedImport)}
            onSaveImportedToPassport={handleSaveImportedToPassport}
            onSaveHeadlineAndAbout={handleSaveHeadlineAndAbout}
            onBack={() => setStep("start")}
            onContinueToImprove={() => setStep("improve")}
          />
        )}

        {step === "improve" && (
          <LinkedInAiStep
            data={builderData}
            savedResults={savedSections}
            onResultReceived={(sec, res) =>
              setSavedSections((prev) => ({ ...prev, [sec]: res }))
            }
            onApplyText={handleApplyAiText}
            onBack={() => setStep("profile")}
            onContinueToPreview={() => setStep("preview")}
          />
        )}

        {step === "preview" && (
          <LinkedInPreviewStep
            data={builderData}
            pictureUrl={profile?.linkedInPictureUrl}
            onChangePhoto={(photoDataUrl) =>
              setBuilderData((prev) => ({
                ...prev,
                basic: { ...prev.basic, photoDataUrl },
              }))
            }
            onEditSection={(sec) => {
              setActiveProfileSection(sec);
              setStep("profile");
            }}
            onBack={() => setStep("improve")}
            onContinueToExport={() => setStep("export")}
          />
        )}

        {step === "export" && (
          <LinkedInExportStep
            data={builderData}
            onSaveToPassport={handleSaveHeadlineAndAbout}
            onBack={() => setStep("preview")}
          />
        )}
      </div>
    </StudentLayout>
  );
}
