import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { trackProgressEvent } from "@/lib/guidance/progress";
import { loadUserProfileAnalysisInput } from "@/lib/role-fit/profile-loader";
import {
  checkEntitlement,
  recordUsage,
  withQuotaLock,
} from "@/lib/monetization/entitlements";
import {
  computeProfileCompleteness,
  scoreRolesForProfile,
  type ProfileAnalysisInput,
} from "@/lib/role-fit/scoring";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [profileInput, savedRows] = await Promise.all([
      loadUserProfileAnalysisInput(session.userId),
      db.userSavedRole
        .findMany({
          where: { userId: session.userId },
          orderBy: { createdAt: "desc" },
        })
        .catch(() => []),
    ]);

    const assessments = scoreRolesForProfile(profileInput);
    const completeness = computeProfileCompleteness(profileInput);

    return NextResponse.json({
      profileInput,
      completeness,
      assessments,
      savedSlugs: savedRows.map((s) => s.roleSlug),
    });
  } catch (error) {
    console.error("[RoleFit GET]", error);
    return NextResponse.json({ error: "Failed to load role fit analysis" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const gate = await withQuotaLock(session.userId, "JOB_MATCH", async () => {
      const entitlement = await checkEntitlement(session.userId, "JOB_MATCH");
      if (!entitlement.allowed) {
        return { allowed: false as const, entitlement };
      }
      await recordUsage({
        userId: session.userId,
        featureKey: "JOB_MATCH",
        operationType: "ROLE_FIT",
        provider: "local",
        model: "deterministic",
      });
      return { allowed: true as const };
    });

    if (!gate.allowed) {
      return NextResponse.json(
        {
          error: gate.entitlement.reason,
          quotaExhausted: true,
          meter: gate.entitlement.meter,
        },
        { status: 402 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as Partial<ProfileAnalysisInput>;
    const base = await loadUserProfileAnalysisInput(session.userId);
    const merged: ProfileAnalysisInput = {
      ...base,
      ...body,
      technicalSkills: Array.isArray(body.technicalSkills)
        ? body.technicalSkills.map((s) => String(s).trim()).filter(Boolean)
        : base.technicalSkills,
      softSkills: Array.isArray(body.softSkills)
        ? body.softSkills.map((s) => String(s).trim()).filter(Boolean)
        : base.softSkills,
    };

    const assessments = scoreRolesForProfile(merged);
    const completeness = computeProfileCompleteness(merged);

    await db.roleFitResult.create({
      data: {
        userId: session.userId,
        profession: merged.academicDomain || merged.fieldOfStudy || "General",
        resultsJson: JSON.stringify(
          assessments.slice(0, 6).map((a) => ({
            slug: a.role.slug,
            title: a.role.title,
            fitPercent: a.fitPercent,
          }))
        ),
        referenceSourceIds: "[]",
      },
    });

    await trackProgressEvent({
      userId: session.userId,
      eventType: "ROLE_FIT_ANALYZED",
      title: "Analyzed Career Role Fit",
      description: `Top match: ${assessments[0]?.role.title || "Roles explored"}`,
    });

    return NextResponse.json({
      profileInput: merged,
      completeness,
      assessments,
    });
  } catch (error) {
    console.error("[RoleFit POST]", error);
    return NextResponse.json({ error: "Failed to run role fit analysis" }, { status: 500 });
  }
}
