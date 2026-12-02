import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { ensurePlansSeeded } from "@/lib/monetization/entitlements";

export const dynamic = "force-dynamic";

function cleanSecret(val?: string): string {
  if (!val) return "";
  return val.trim().replace(/^["']|["']$/g, "").trim();
}

export async function POST(request: Request) {
  try {
    const webhookSecret = cleanSecret(process.env.RAZORPAY_WEBHOOK_SECRET);
    if (!webhookSecret) {
      return NextResponse.json(
        { error: "RAZORPAY_WEBHOOK_SECRET is not configured on the server." },
        { status: 500 },
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (!signature || signature !== expectedSignature) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            notes?: { userId?: string; planId?: string };
          };
        };
      };
    };

    const event = payload.event || "";
    const paymentEntity = payload.payload?.payment?.entity;
    const userId = paymentEntity?.notes?.userId;
    const planId = paymentEntity?.notes?.planId;

    if (!userId) {
      return NextResponse.json({ received: true, ignored: "No userId in payment notes" });
    }

    await ensurePlansSeeded();

    if (event === "payment.captured" || event === "order.paid") {
      const targetPlan = planId === "PLACEMENT_PASS" ? "PLACEMENT_PASS" : "PREMIUM";
      const durationDays = targetPlan === "PLACEMENT_PASS" ? 45 : 30;
      const validUntil = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

      await db.userSubscription.upsert({
        where: { userId },
        update: {
          planId: targetPlan,
          status: "ACTIVE",
          validFrom: new Date(),
          validUntil,
          source: "RAZORPAY_WEBHOOK",
        },
        create: {
          userId,
          planId: targetPlan,
          status: "ACTIVE",
          validFrom: new Date(),
          validUntil,
          source: "RAZORPAY_WEBHOOK",
        },
      });
    } else if (
      event === "payment.failed" ||
      event === "subscription.cancelled" ||
      event === "subscription.halted"
    ) {
      const existing = await db.userSubscription.findUnique({ where: { userId } });
      if (existing) {
        await db.userSubscription.update({
          where: { userId },
          data: {
            status: event === "subscription.cancelled" ? "CANCELLED" : "FAILED",
          },
        });
      }
    }

    return NextResponse.json({ received: true, event });
  } catch (error) {
    console.error("[Razorpay Webhook Error]:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
