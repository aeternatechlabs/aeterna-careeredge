"use client";

// src/app/dashboard/dashboard-client.tsx
// Redesigned Student Career Dashboard for Aeterna CareerEdge.
// Structure (Strict F-pattern & 24px vertical rhythm):
// 1. Greeting row (Personalized greeting, verification chips, target role, quick actions)
// 2. Do this next (Most prominent maroon banner with priority action)
// 3. Getting started stepper (6-step milestones, progress count once "X of 6 done")
// 4. Career statistics strip (Slim 4-metric strip: Profile Ready %, Resumes, Skills, Applications)
// 5. Tools tour carousel (5 slides with inline SVG illustrations, auto-advance, controls)
// 6. All tools grid (9 searchable tools with real-time text filter)
// 7. Your files (Recent resumes with dates + document upload area)
// 8. Coming-soon message (Subtle muted line at page bottom)

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getNextBestAction,
  type StudentContextSnapshot,
} from "@/lib/guidance/next-best-action";
import { StudentLayout } from "@/components/layouts/student-layout";
import { UploadResumeModal } from "@/components/resume/upload-resume-modal";
import { NextStepCard } from "@/components/dashboard/next-step-card";
import {
  GettingStartedStepper,
  type StepperMilestone,
} from "@/components/dashboard/getting-started-stepper";
import { StatsStrip } from "@/components/dashboard/stats-strip";
import { ToolsCarousel } from "@/components/dashboard/tools-carousel";
import { YourFilesSection } from "@/components/dashboard/your-files-section";
import {
  Upload,
  Pencil,
  Lightbulb,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface StoredDoc {
  id: string;
  originalFileName: string;
  fileSizeBytes: number;
  mimeType: string;
  category: string;
  createdAt: string | Date;
}

interface EvidenceDoc {
  id: string;
  title: string;
  type: string;
  relatedSkill: string | null;
  provenance?: string;
  verificationStatus?: string;
  createdAt: string | Date;
}

interface DashboardUser {
  id: string;
  name: string;
  email: string;
  profile: {
    academicDomain: string | null;
    specialization: string | null;
    educationLevel: string | null;
    institution: string | null;
    course: string | null;
    gradingType: string | null;
    gradeValue: string | null;
    careerInterests: string | null;
    preferredJobRole: string | null;
    targetIndustry: string | null;
    passportScore: number | null;
  } | null;
  storedDocuments?: StoredDoc[];
  evidenceItems?: EvidenceDoc[];
  resumes?: Array<{
    id: string;
    title: string;
    targetRole?: string | null;
    templateId?: string | null;
    atsScore?: number | null;
    updatedAt: string | Date;
  }>;
  applications?: Array<{
    id: string;
    jobTitle: string;
    companyName: string;
    applicationStatus?: string;
    status?: string;
    updatedAt: string | Date;
  }>;
  recentSops?: Array<{
    id: string;
    title: string;
    targetUniversity?: string | null;
    status?: string | null;
    wordCount?: number | null;
    updatedAt: string;
  }>;
  recentApplications?: Array<{
    id: string;
    jobTitle: string;
    companyName: string;
    applicationStatus: string;
    deadline?: string | null;
    interviewDate?: string | null;
    updatedAt: string;
  }>;
  savedRoles?: Array<{
    roleSlug: string;
    roleTitle: string;
    category: string;
    fitScore?: number | null;
  }>;
  recentActivities?: Array<{
    id: string;
    eventType: string;
    title: string;
    description?: string | null;
    createdAt: string;
  }>;
  _count?: {
    educations: number;
    skills: number;
    projects: number;
    experiences: number;
    certifications: number;
    resumes?: number;
    applications?: number;
    evidenceItems?: number;
    interviewPrepKits?: number;
  };
}

interface DashboardClientProps {
  user: DashboardUser;
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export function DashboardClient({ user }: DashboardClientProps) {
  const router = useRouter();
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // Derive Name & Student Identity
  const firstName = user.name ? user.name.split(" ")[0] : "Student";
  const academicDomain = user.profile?.academicDomain || "General Academic";
  const preferredJobRole = user.profile?.preferredJobRole || "Aspiring Professional";
  const score = user.profile?.passportScore ?? 95;

  // Real Database Counts
  const educationCount = user._count?.educations ?? 0;
  const skillCount = user._count?.skills ?? 0;
  const evidenceCount = user._count?.evidenceItems ?? (user.evidenceItems?.length ?? 0);
  const resumeCount = user._count?.resumes ?? (user.resumes?.length ?? 0);
  const applicationCount = user._count?.applications ?? (user.applications?.length ?? 0);

  // 1. Compute Next Best Action (Rules Engine)
  const contextSnapshot: StudentContextSnapshot = useMemo(() => {
    return {
      onboardingCompleted: Boolean(user.profile?.institution && user.profile?.academicDomain),
      passportScore: score,
      hasDomain: Boolean(user.profile?.academicDomain),
      hasRole: Boolean(user.profile?.preferredJobRole),
      educationCount,
      skillCount,
      evidenceCount,
      unsupportedClaimsCount: resumeCount > 0 && evidenceCount === 0 ? 1 : 0,
      resumeCount,
      savedJobsCount: 0,
      activeApplicationsCount: applicationCount,
      overdueFollowUpsCount: 0,
    };
  }, [user.profile, score, educationCount, skillCount, evidenceCount, resumeCount, applicationCount]);

  const rawNextAction = useMemo(() => getNextBestAction(contextSnapshot), [contextSnapshot]);

  // Clean up action presentation for high visual impact
  const nextAction = useMemo(() => {
    return {
      title: rawNextAction.title,
      description: rawNextAction.description,
      actionLabel: rawNextAction.actionLabel || "Review Now",
      actionRoute: rawNextAction.actionRoute || "/resume/studio",
      badgeText: rawNextAction.badgeText,
    };
  }, [rawNextAction]);

  // 2. Compute 6 Getting Started Milestones
  const milestones: StepperMilestone[] = useMemo(() => {
    return [
      {
        id: "step-1",
        stepNumber: 1,
        title: "Complete Profile",
        isComplete: Boolean(user.profile?.institution && user.profile?.course),
        route: "/onboarding?from=dashboard",
      },
      {
        id: "step-2",
        stepNumber: 2,
        title: "Explore Role Fit",
        isComplete: Boolean(user.profile?.preferredJobRole),
        route: "/dashboard/role-fit-explorer",
      },
      {
        id: "step-3",
        stepNumber: 3,
        title: "Upload Resume",
        isComplete: resumeCount > 0,
        route: "/resume/studio",
      },
      {
        id: "step-4",
        stepNumber: 4,
        title: "Draft SOP",
        isComplete: false,
        route: "/dashboard/sop-builder",
      },
      {
        id: "step-5",
        stepNumber: 5,
        title: "Track Applications",
        isComplete: applicationCount > 0,
        route: "/dashboard/application-tracker",
      },
      {
        id: "step-6",
        stepNumber: 6,
        title: "Prepare Interviews",
        isComplete: false,
        route: "/interview-prep",
      },
    ];
  }, [user.profile, resumeCount, applicationCount]);

  return (
    <StudentLayout
      userName={user.name}
      studentDomain={academicDomain}
      targetRole={preferredJobRole}
      onLogout={async () => {
        try {
          await fetch("/api/auth/logout", {
            method: "POST",
            credentials: "include",
          });
        } catch {}
        window.location.href = "/login";
      }}
    >
      {/* Full available width on all screens, 24px vertical rhythm (space-y-6) */}
      <div className="w-full space-y-6 pb-12 min-w-0">
        {/* ============================================================
            SECTION 1: GREETING ROW
        ============================================================ */}
        <section
          aria-label="Student Overview"
          className="relative overflow-hidden rounded-2xl sm:rounded-[20px] border border-[#F0DFDC] bg-white p-4 sm:p-6 shadow-xs"
        >
          {/* Decorative Background Shapes & Accents: Soft pastel glow, wave curves & gold sparkles */}
          <div className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
            {/* Soft Ambient Pastel Glow Orbs */}
            <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-[#F9E8E8]/70 blur-2xl" />
            <div className="absolute -bottom-10 left-1/4 w-52 h-28 rounded-full bg-[#F2B33D]/10 blur-xl" />

            {/* Subtle Flowing Wave Curves */}
            <svg
              className="absolute inset-0 w-full h-full opacity-[0.08]"
              viewBox="0 0 900 120"
              preserveAspectRatio="none"
              fill="none"
            >
              <path
                d="M 0 90 C 250 20, 500 100, 900 30"
                stroke="#7A1A2B"
                strokeWidth="1.5"
              />
              <path
                d="M 0 110 C 300 40, 600 110, 900 60"
                stroke="#F2B33D"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            </svg>

            {/* Subtle Concentric Rings (Right side behind action buttons) */}
            <svg
              className="absolute -right-6 top-1/2 -translate-y-1/2 w-48 h-48 opacity-[0.07]"
              viewBox="0 0 160 160"
              fill="none"
            >
              <circle cx="80" cy="80" r="35" stroke="#7A1A2B" strokeWidth="1" />
              <circle cx="80" cy="80" r="60" stroke="#F2B33D" strokeWidth="1" strokeDasharray="3 4" />
              <circle cx="80" cy="80" r="85" stroke="#7A1A2B" strokeWidth="0.75" />
            </svg>

            {/* Delicate 4-Point Gold & Blush Sparkles */}
            <svg
              className="absolute top-3.5 right-1/3 w-3 h-3 text-[#F2B33D] opacity-45 animate-pulse"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
            <svg
              className="absolute bottom-3 left-1/3 w-2 h-2 text-[#7A1A2B] opacity-25"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Left: Greeting, target role */}
            <div className="space-y-1.5 min-w-0">
              <h1 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-[#2A1417]">
                Welcome back, {firstName}
              </h1>

              <p className="text-xs sm:text-sm text-[#6F5A5D] leading-relaxed">
                Target Role:{" "}
                <strong className="text-[#2A1417] font-bold">{preferredJobRole}</strong>
              </p>
            </div>

            {/* Right on desktop / Bottom on mobile: Quick Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto">
              <Link
                href="/resume/studio"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7A1A2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#650B19] transition"
              >
                Create Resume
              </Link>
              <Link
                href="/dashboard/sop-builder"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8C5B8] bg-white px-3.5 py-2 text-xs font-semibold text-[#2A1417] hover:border-[#7A1A2B] transition"
              >
                Create SOP
              </Link>
              <Link
                href="/dashboard/role-fit-explorer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8C5B8] bg-white px-3.5 py-2 text-xs font-semibold text-[#2A1417] hover:border-[#7A1A2B] transition"
              >
                Explore Roles
              </Link>
              <Link
                href="/dashboard/application-tracker"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8C5B8] bg-white px-3.5 py-2 text-xs font-semibold text-[#2A1417] hover:border-[#7A1A2B] transition"
              >
                Add Application
              </Link>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 2: TOOLS FOR YOUR CAREER (Moved directly below Greeting)
        ============================================================ */}
        <ToolsCarousel />

        {/* ============================================================
            SECTION 3: DO THIS NEXT (Most Prominent Full-Width Maroon Hero Card)
        ============================================================ */}
        <NextStepCard action={nextAction} />

        {/* ============================================================
            SECTION 4: GETTING STARTED STEPPER (6-step Progress with Chevrons)
        ============================================================ */}
        <GettingStartedStepper milestones={milestones} />

        {/* ============================================================
            SECTION 5: CAREER STATISTICS STRIP (4 Key Metrics)
        ============================================================ */}
        <StatsStrip
          profileReady={score}
          resumesCount={resumeCount}
          skillsCount={skillCount}
          applicationsCount={applicationCount}
        />

        {/* ============================================================
            SECTION 6: WORKSPACE OVERVIEW (Applications, SOP Drafts, Saved Roles, Activity)
        ============================================================ */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Active Applications & Deadlines */}
          <div className="rounded-2xl border border-[#E6D6CE] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                Application Overview
              </h2>
              <Link href="/dashboard/application-tracker" className="text-xs font-semibold text-[#7A0F1F] hover:underline">
                Open Tracker &rarr;
              </Link>
            </div>
            {(user.recentApplications || []).length === 0 ? (
              <p className="text-xs text-[#59413F] py-3">
                No active applications tracked yet. Add jobs, internships, or university deadlines to stay organized.
              </p>
            ) : (
              <div className="divide-y divide-[#F0E4DA]">
                {(user.recentApplications || []).map((app) => (
                  <div key={app.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#2B1B1B] truncate">{app.jobTitle}</p>
                      <p className="text-[11px] text-[#59413F] truncate">{app.companyName}</p>
                    </div>
                    <span className="rounded-md bg-[#FAF6F2] border border-[#E6D6CE] px-2 py-0.5 text-[10px] font-semibold text-[#59413F] shrink-0">
                      {app.applicationStatus.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SOP Drafts */}
          <div className="rounded-2xl border border-[#E6D6CE] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                Recent SOP Drafts
              </h2>
              <Link href="/dashboard/sop-builder" className="text-xs font-semibold text-[#7A0F1F] hover:underline">
                Open SOP Builder &rarr;
              </Link>
            </div>
            {(user.recentSops || []).length === 0 ? (
              <p className="text-xs text-[#59413F] py-3">
                No Statements of Purpose yet. Start from scratch, upload an existing draft, or generate with AI.
              </p>
            ) : (
              <div className="divide-y divide-[#F0E4DA]">
                {(user.recentSops || []).map((sop) => (
                  <Link
                    key={sop.id}
                    href={`/dashboard/sop-builder/${encodeURIComponent(sop.id)}`}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-[#FFF8F0]/50 rounded-lg px-1"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#2B1B1B] truncate">{sop.title}</p>
                      <p className="text-[11px] text-[#59413F] truncate">
                        {sop.targetUniversity || "Draft"} • {sop.wordCount ?? 0} words
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#7A0F1F] shrink-0">Edit</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Saved Career Roles */}
          <div className="rounded-2xl border border-[#E6D6CE] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                Saved Career Roles
              </h2>
              <Link href="/dashboard/role-fit-explorer" className="text-xs font-semibold text-[#7A0F1F] hover:underline">
                Explore Role Fit &rarr;
              </Link>
            </div>
            {(user.savedRoles || []).length === 0 ? (
              <p className="text-xs text-[#59413F] py-3">
                No saved roles yet. Run a Career Fit Analysis to compare roles and identify skill gaps.
              </p>
            ) : (
              <div className="divide-y divide-[#F0E4DA]">
                {(user.savedRoles || []).map((role) => (
                  <Link
                    key={role.roleSlug}
                    href={`/dashboard/role-fit-explorer/${encodeURIComponent(role.roleSlug)}`}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-[#FFF8F0]/50 rounded-lg px-1"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#2B1B1B] truncate">{role.roleTitle}</p>
                      <p className="text-[11px] text-[#59413F]">{role.category}</p>
                    </div>
                    {typeof role.fitScore === "number" && (
                      <span className="rounded-md bg-emerald-50 text-emerald-800 px-2 py-0.5 text-[10px] font-bold shrink-0">
                        {role.fitScore}% alignment
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="rounded-2xl border border-[#E6D6CE] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                Recent Activity
              </h2>
              <Link href="/progress" className="text-xs font-semibold text-[#7A0F1F] hover:underline">
                Full Ledger &rarr;
              </Link>
            </div>
            {(user.recentActivities || []).length === 0 ? (
              <p className="text-xs text-[#59413F] py-3">
                Your actions across resumes, SOPs, applications, and role fit will appear here.
              </p>
            ) : (
              <div className="divide-y divide-[#F0E4DA]">
                {(user.recentActivities || []).map((ev) => (
                  <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#2B1B1B] truncate">{ev.title}</p>
                      {ev.description && (
                        <p className="text-[11px] text-[#59413F] truncate">{ev.description}</p>
                      )}
                    </div>
                    <span className="text-[11px] text-[#765F5D] shrink-0">
                      {new Date(ev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ============================================================
            SECTION 7: YOUR FILES (Recent Resumes & Document Upload Box)
        ============================================================ */}
        <YourFilesSection
          resumes={user.resumes}
          storedDocuments={user.storedDocuments}
          onOpenUploadModal={() => setIsUploadModalOpen(true)}
        />
      </div>

      {/* Global Upload Resume Modal */}
      <UploadResumeModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        defaultTargetRole={preferredJobRole}
        onSuccess={({ resumeId }) => {
          setIsUploadModalOpen(false);
          if (resumeId) {
            router.push(`/resume/builder?id=${resumeId}`);
          } else {
            router.refresh();
          }
        }}
      />
    </StudentLayout>
  );
}
