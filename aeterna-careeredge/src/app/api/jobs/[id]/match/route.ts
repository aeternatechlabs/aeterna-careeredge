// src/app/api/jobs/[id]/match/route.ts
// Evaluate factual requirement alignment between student Career Passport and job

import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { jobProvider } from "@/lib/jobs/provider";
import { matchStudentToJob } from "@/lib/jobs/matching";
import { trackProgressEvent } from "@/lib/guidance/progress";
import {
  checkEntitlement,
  recordUsage,
  withQuotaLock,
} from "@/lib/monetization/entitlements";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const job = await jobProvider.getJobById(id);

    if (!job) {
      return NextResponse.json({ error: "Job listing not found" }, { status: 404 });
    }

    const lockedResult = await withQuotaLock(session.userId, "JOB_MATCH", async () => {
      const entitlement = await checkEntitlement(session.userId, "JOB_MATCH");
      if (!entitlement.allowed) {
        return { blocked: true as const, entitlement };
      }

      const matchResult = await matchStudentToJob(session.userId, job);
      await recordUsage({
        userId: session.userId,
        featureKey: "JOB_MATCH",
        operationType: "JOB_MATCH",
        provider: "local",
        model: "deterministic",
      });
      return { blocked: false as const, matchResult };
    });

    if (lockedResult.blocked) {
      return NextResponse.json(
        {
          error: lockedResult.entitlement.reason,
          quotaExhausted: true,
          meter: lockedResult.entitlement.meter,
        },
        { status: 402 }
      );
    }

    const { matchResult } = lockedResult;

    // Track progress event
    await trackProgressEvent({
      userId: session.userId,
      eventType: "READINESS_REPORT_GENERATED",
      title: `Job Match evaluated for ${job.title}`,
      description: `Match Score: ${matchResult.matchScore}/100 at ${job.company}`,
      refId: job.id,
      metadata: { jobId: job.id, matchScore: matchResult.matchScore },
    });

    return NextResponse.json(matchResult);
  } catch (error) {
    console.error("Error matching job:", error);
    return NextResponse.json(
      { error: "Failed to evaluate job match" },
      { status: 500 }
    );
  }
}
