// src/app/interview-prep/page.tsx
// Proof-Backed Domain Interview Prep Kits

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import {
  listUserInterviewKits,
  serializeInterviewKit,
  type PreparedInterviewKit,
} from "@/lib/interview/service";
import { getInterviewPassportPreview } from "@/lib/interview/passport-preview";
import { InterviewPrepClient } from "./interview-prep-client";

export const dynamic = "force-dynamic";

export default async function InterviewPrepPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const [kits, passportPreview, resolved, publishedResRows] = await Promise.all([
    listUserInterviewKits(session.userId).catch(() => []),
    getInterviewPassportPreview(session.userId),
    searchParams,
    db.learningResource
      .findMany({
        where: { reviewStatus: "PUBLISHED" },
        select: { accessClassification: true, subtopicsJson: true },
      })
      .catch(() => []),
  ]);

  const FREE_ACCESS = new Set([
    "COMPLETELY_FREE",
    "FREE_ACCOUNT_REQUIRED",
    "FREE_WITH_PAID_CERT",
  ]);
  const publishedResourceStats: Record<string, { free: number; paid: number }> = {};
  for (const row of publishedResRows) {
    if (!row.subtopicsJson) continue;
    try {
      const tags = JSON.parse(row.subtopicsJson);
      if (!Array.isArray(tags)) continue;
      const slugsForRow = new Set(
        tags
          .filter((t): t is string => typeof t === "string" && t.includes(":"))
          .map((t) => t.split(":")[0])
      );
      const isFree = FREE_ACCESS.has(row.accessClassification);
      for (const slug of slugsForRow) {
        if (!publishedResourceStats[slug]) {
          publishedResourceStats[slug] = { free: 0, paid: 0 };
        }
        if (isFree) publishedResourceStats[slug].free += 1;
        else publishedResourceStats[slug].paid += 1;
      }
    } catch {}
  }

  const requestedKitId = typeof resolved.kit === "string" ? resolved.kit : undefined;
  const requestedTab = typeof resolved.tab === "string" ? resolved.tab : undefined;
  const requestedTopic = typeof resolved.topic === "string" ? resolved.topic : undefined;
  const validTabs = new Set(["ROADMAP", "QUESTIONS_STAR", "MOCK_INTERVIEW", "STUDY_PLAN", "RESOURCES", "OVERVIEW"]);
  const initialTab =
    requestedTab && validTabs.has(requestedTab)
      ? (requestedTab === "OVERVIEW" ? "ROADMAP" : (requestedTab as "ROADMAP" | "QUESTIONS_STAR" | "MOCK_INTERVIEW" | "STUDY_PLAN" | "RESOURCES"))
      : "ROADMAP";
  const initialMode = requestedKitId || requestedTab ? "workspace" : "library";

  let initialActiveKit: PreparedInterviewKit | null = null;
  if (kits.length > 0) {
    const preferredId =
      requestedKitId && kits.some((k) => k.id === requestedKitId) ? requestedKitId : kits[0].id;
    const firstKit = await db.interviewPrepKit
      .findFirst({
        where: { id: preferredId, userId: session.userId },
      })
      .catch(() => null);

    if (firstKit) {
      initialActiveKit = serializeInterviewKit(firstKit);
    }
  }

  const initialJobTitle = typeof resolved.jobTitle === "string" ? resolved.jobTitle : undefined;
  const initialCompany = typeof resolved.company === "string" ? resolved.company : undefined;
  const initialDomain = typeof resolved.domain === "string" ? resolved.domain : undefined;

  return (
    <InterviewPrepClient
      studentName={session.name || "Student"}
      initialKits={kits}
      initialActiveKit={initialActiveKit}
      passportPreview={passportPreview}
      initialJobTitle={initialJobTitle}
      initialCompany={initialCompany}
      initialDomain={initialDomain}
      initialTab={initialTab}
      initialTopicId={requestedTopic}
      initialMode={initialMode}
      publishedResourceStats={publishedResourceStats}
    />
  );
}
