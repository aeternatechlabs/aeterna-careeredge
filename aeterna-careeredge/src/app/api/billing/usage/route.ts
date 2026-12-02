import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  getAllUserUsageMeters,
  getEntitlementEnforcementMode,
  getUserPlan,
} from "@/lib/monetization/entitlements";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [planInfo, meters] = await Promise.all([
      getUserPlan(session.userId),
      getAllUserUsageMeters(session.userId),
    ]);

    return NextResponse.json({
      plan: {
        id: planInfo.planConfig.id,
        displayName: planInfo.planConfig.displayName,
        priceInr: planInfo.planConfig.priceInr,
        interval: planInfo.planConfig.interval,
        status: planInfo.status,
        validFrom: planInfo.validFrom,
        validUntil: planInfo.validUntil,
        source: planInfo.source,
      },
      enforcement: getEntitlementEnforcementMode(),
      meters,
    });
  } catch (error) {
    console.error("Error retrieving usage summary:", error);
    return NextResponse.json(
      { error: "Failed to load usage summary." },
      { status: 500 },
    );
  }
}
