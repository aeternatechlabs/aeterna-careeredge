import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { checkEntitlement } from "@/lib/monetization/entitlements";
import { runSopAiAction } from "@/lib/sop/service";
import { hydrateSopRecord } from "@/lib/sop/db-helpers";
import { SOP_AI_ACTIONS, type SopAiActionId } from "@/lib/sop/types";

export const dynamic = "force-dynamic";

const VALID_ACTIONS = new Set(SOP_AI_ACTIONS.map((a) => a.id));

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const entitlement = await checkEntitlement(session.userId, "SOP_DOCUMENT");
    if (!entitlement.allowed) {
      return NextResponse.json(
        { error: entitlement.reason, quotaExhausted: true, meter: entitlement.meter },
        { status: 402 },
      );
    }
    const { id } = await params;

    const sop = await db.sopDocument.findFirst({
      where: { id, userId: session.userId },
    });
    if (!sop) {
      return NextResponse.json({ error: "SOP document not found." }, { status: 404 });
    }

    const hydrated = hydrateSopRecord(sop);
    const body = (await req.json().catch(() => null)) as {
      action?: SopAiActionId;
      selectedText?: string;
      fullContent?: string;
      sectionTitle?: string;
      scope?: "selection" | "section" | "full_document";
      userContextNote?: string;
    } | null;

    if (!body?.action || !VALID_ACTIONS.has(body.action)) {
      return NextResponse.json({ error: "Invalid AI action requested." }, { status: 400 });
    }

    const fullContent = body.fullContent ?? hydrated.draftContent ?? "";
    const selectedText = (body.selectedText || "").trim() || fullContent;
    if (!selectedText.trim() && body.action !== "add_missing_section") {
      return NextResponse.json(
        { error: "Add or select text in the editor before running AI assistance." },
        { status: 400 }
      );
    }

    const result = await runSopAiAction({
      userId: session.userId,
      action: body.action,
      selectedText,
      fullContent,
      targetUniversity: hydrated.targetUniversity,
      targetProgram: hydrated.targetProgram,
      wordLimit: hydrated.wordLimit,
      sectionTitle: body.sectionTitle,
      scope: body.scope,
      userContextNote: body.userContextNote,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[SOP AI POST]", err);
    return NextResponse.json({ error: "Failed to run AI writing assistant." }, { status: 500 });
  }
}
