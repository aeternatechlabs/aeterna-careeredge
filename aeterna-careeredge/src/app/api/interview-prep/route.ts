// src/app/api/interview-prep/route.ts
// Manage domain interview prep kits with expanded Phase 1 intake validation

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  listUserInterviewKits,
  getOrCreateInterviewKit,
} from "@/lib/interview/service";
import { validateInterviewPrepIntake } from "@/lib/interview/validation";
import {
  checkEntitlement,
  recordUsage,
  withQuotaLock,
} from "@/lib/monetization/entitlements";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const kits = await listUserInterviewKits(session.userId);
    return NextResponse.json({ kits });
  } catch (error) {
    console.error("Error listing interview kits:", error);
    return NextResponse.json(
      { error: "Failed to list interview prep kits" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    // Backward-compatible default when legacy callers omit domain
    const normalizedBody =
      typeof body === "object" && !Array.isArray(body) && !body.domain && body.jobTitle
        ? { ...body, domain: "Computer Science and IT" }
        : body;

    const validation = validateInterviewPrepIntake(normalizedBody);
    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, field: validation.field },
        { status: 400 }
      );
    }

    const kitResult = await withQuotaLock(session.userId, "INTERVIEW_PREP", async () => {
      const entitlement = await checkEntitlement(session.userId, "INTERVIEW_PREP");
      if (!entitlement.allowed) {
        return { blocked: true as const, entitlement };
      }
      const kit = await getOrCreateInterviewKit(session.userId, validation.data);
      await recordUsage({
        userId: session.userId,
        featureKey: "INTERVIEW_PREP",
        operationType: "GENERATION",
        provider: "ai",
        model: "kit",
      });
      return { blocked: false as const, kit };
    });

    if (kitResult.blocked) {
      return NextResponse.json(
        {
          error: kitResult.entitlement.reason,
          quotaExhausted: true,
          meter: kitResult.entitlement.meter,
        },
        { status: 402 }
      );
    }

    return NextResponse.json(kitResult.kit);
  } catch (error) {
    console.error("Error generating interview prep kit:", error);
    return NextResponse.json(
      { error: "Failed to generate interview kit" },
      { status: 500 }
    );
  }
}
