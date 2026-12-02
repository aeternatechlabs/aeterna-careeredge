"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import type { FullResumeData, ResumeTemplateId } from "@/lib/resume/types";
import {
  StudioWelcome,
  type StudioStartMode,
} from "@/components/resume/studio/studio-welcome";
import { StudioProgressBar } from "@/components/resume/studio/studio-progress-bar";
import { StudioUploadStep } from "@/components/resume/studio/studio-upload-step";
import { StudioCreateForm } from "@/components/resume/studio/studio-create-form";
import { StudioReviewStep } from "@/components/resume/studio/studio-review-step";
import { StudioTemplateGallery } from "@/components/resume/studio/studio-template-gallery";
import { StudioConfirmStep } from "@/components/resume/studio/studio-confirm-step";
import { StudioWorkspace } from "@/components/resume/studio/studio-workspace";
import { StudioSavedResumes } from "@/components/resume/studio/studio-saved-resumes";
import {
  mapPassportToDraft,
  type PassportApiPayload,
} from "@/components/resume/studio/mappers";
import {
  createEmptyStudioDraft,
  type StudioDraftData,
  type StudioStage,
} from "@/components/resume/studio/types";

export interface SavedResumeSummary {
  id: string;
  title: string;
  targetRole?: string | null;
  templateId: string;
  atsScore?: number | null;
  createdAt: string;
  updatedAt: string;
}

interface ResumeStudioClientProps {
  initialResumes?: SavedResumeSummary[];
}

function getInitialTab(): "generator" | "all-resumes" {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "resumes" || params.get("view") === "all") {
      return "all-resumes";
    }
  }
  return "generator";
}

export function ResumeStudioClient({
  initialResumes = [],
}: ResumeStudioClientProps) {
  const [studioTab, setStudioTab] = useState<"generator" | "all-resumes">(
    getInitialTab
  );
  const [studioStage, setStudioStage] = useState<StudioStage>("welcome");
  const [draftData, setDraftData] = useState<StudioDraftData>(() =>
    createEmptyStudioDraft("MANUAL_ENTRY")
  );
  const [isLoadingPassport, setIsLoadingPassport] = useState(false);
  const [passportNotice, setPassportNotice] = useState<string | null>(null);
  const [savedResumesList, setSavedResumesList] =
    useState<SavedResumeSummary[]>(initialResumes);
  const [activeWorkspace, setActiveWorkspace] = useState<{
    resumeId: string;
    title: string;
    resumeData: FullResumeData;
  } | null>(null);

  const handleWelcomeStart = async (mode: StudioStartMode) => {
    setStudioTab("generator");
    setPassportNotice(null);

    if (mode === "upload") {
      setStudioStage("upload");
      return;
    }

    if (mode === "create") {
      setDraftData(createEmptyStudioDraft("MANUAL_ENTRY"));
      setStudioStage("create");
      return;
    }

    setIsLoadingPassport(true);
    setStudioStage("review");
    try {
      const res = await fetch("/api/resume/studio/passport", {
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data?.passport) {
        setDraftData(mapPassportToDraft(data.passport as PassportApiPayload));
      } else {
        setDraftData(createEmptyStudioDraft("PASSPORT_VERIFIED"));
        setPassportNotice(
          "Could not load Career Passport details; you can fill or edit fields below."
        );
      }
    } catch {
      setDraftData(createEmptyStudioDraft("PASSPORT_VERIFIED"));
      setPassportNotice(
        "Network error loading Career Passport; you can fill or edit fields below."
      );
    } finally {
      setIsLoadingPassport(false);
    }
  };

  if (studioTab === "all-resumes") {
    return (
      <div className="w-full pb-12">
        <StudioSavedResumes
          resumes={savedResumesList}
          onResumesChange={setSavedResumesList}
          onCreateNew={() => {
            setStudioTab("generator");
            setStudioStage("welcome");
          }}
          onOpenInWorkspace={({ resumeId, title, resumeData }) => {
            setActiveWorkspace({ resumeId, title, resumeData });
            setStudioTab("generator");
            setStudioStage("workspace");
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 pb-12">
      {studioStage === "welcome" ? (
        <StudioWelcome
          savedCount={savedResumesList.length}
          onStart={handleWelcomeStart}
          onOpenSavedResumes={() => setStudioTab("all-resumes")}
        />
      ) : (
        <>
          <StudioProgressBar
            currentStep={
              studioStage === "template"
                ? "template"
                : studioStage === "confirm"
                  ? "review"
                  : studioStage === "workspace"
                    ? "build"
                    : "information"
            }
            onBackToWelcome={() => setStudioStage("welcome")}
          />

          {passportNotice && (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
            >
              {passportNotice}
            </div>
          )}

          {studioStage === "upload" && (
            <StudioUploadStep
              onBack={() => setStudioStage("welcome")}
              onExtracted={(extractedDraft) => {
                setDraftData(extractedDraft);
                setStudioStage("review");
              }}
              onSwitchToManual={() => {
                setDraftData(createEmptyStudioDraft("MANUAL_ENTRY"));
                setStudioStage("create");
              }}
            />
          )}

          {studioStage === "create" && (
            <StudioCreateForm
              initialDraft={draftData}
              onBack={() => setStudioStage("welcome")}
              onComplete={(completedDraft) => {
                setDraftData(completedDraft);
                setStudioStage("review");
              }}
            />
          )}

          {studioStage === "review" &&
            (isLoadingPassport ? (
              <div className="rounded-3xl border border-[#E8D8D2] bg-white p-10 text-center space-y-3">
                <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#7A0F1F]" />
                <p className="text-sm font-semibold text-[#2B1B1B]">
                  Loading your verified Career Passport details...
                </p>
              </div>
            ) : (
              <StudioReviewStep
                draft={draftData}
                onChange={setDraftData}
                onBack={() =>
                  setStudioStage(
                    draftData.uploadedFileMeta ? "upload" : "create"
                  )
                }
                onContinue={(confirmedDraft) => {
                  setDraftData(confirmedDraft);
                  setStudioStage("template");
                }}
              />
            ))}

          {studioStage === "template" && (
            <StudioTemplateGallery
              draft={draftData}
              selectedTemplateId={
                draftData.selectedTemplateId as ResumeTemplateId
              }
              onSelectTemplate={(tplId) =>
                setDraftData((d) => ({ ...d, selectedTemplateId: tplId }))
              }
              onBack={() => setStudioStage("review")}
              onContinue={() => setStudioStage("confirm")}
            />
          )}

          {studioStage === "confirm" && (
            <StudioConfirmStep
              draft={draftData}
              onEditInfo={() => setStudioStage("review")}
              onChangeTemplate={() => setStudioStage("template")}
              onGenerated={({ resumeId, title, resumeData }) => {
                setActiveWorkspace({ resumeId, title, resumeData });
                setSavedResumesList((prev) => [
                  {
                    id: resumeId,
                    title,
                    targetRole: resumeData.targetRole || null,
                    templateId: resumeData.style.templateId,
                    atsScore: null,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  },
                  ...prev.filter((r) => r.id !== resumeId),
                ]);
                setStudioStage("workspace");
              }}
            />
          )}

          {studioStage === "workspace" && activeWorkspace && (
            <StudioWorkspace
              resumeId={activeWorkspace.resumeId}
              initialTitle={activeWorkspace.title}
              initialData={activeWorkspace.resumeData}
              onExitToSaved={() => {
                setStudioTab("all-resumes");
                setStudioStage("welcome");
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
