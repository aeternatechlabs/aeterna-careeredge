import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { hydrateSopRecord } from "@/lib/sop/db-helpers";
import { markdownOrHtmlToNodes } from "@/lib/sop/structured-doc";
import { runSopAiAction } from "@/lib/sop/service";
import {
  applyFixAllSelection,
  buildFixAllPlan,
} from "@/lib/sop/formatting-repair";
import {
  getDefaultFormatRequirementsProfile,
  type SopFormatRequirementsProfile,
  type SopType,
} from "@/lib/sop/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      draftContent?: string;
      requirementsProfile?: SopFormatRequirementsProfile;
      applySelectedIds?: string[];
    } | null;

    const rawContent =
      typeof body?.draftContent === "string"
        ? body.draftContent
        : hydrated.draftContent || "";

    const profile: SopFormatRequirementsProfile =
      body?.requirementsProfile ||
      (hydrated.requirementsProfile as SopFormatRequirementsProfile | null) ||
      getDefaultFormatRequirementsProfile(
        (hydrated.sopType as SopType) || "MASTERS",
        hydrated.wordLimit,
        hydrated.targetUniversity || "",
        hydrated.targetProgram || "",
        hydrated.country || "",
      );

    const nodes = markdownOrHtmlToNodes(rawContent);

    if (Array.isArray(body?.applySelectedIds)) {
      const plan = buildFixAllPlan(nodes, rawContent, profile);
      const result = applyFixAllSelection(nodes, profile, body.applySelectedIds);
      let currentHtml = result.updatedHtml;
      const appliedIds = [...result.appliedIds];

      // Run AI-assisted fixes directly for selected non-deterministic items (no second sidebar Accept needed)
      for (const id of result.aiActionIds) {
        const item = plan.items.find((it) => it.id === id);
        if (!item?.aiAction || item.requiresUserInfo) continue;
        const aiRes = await runSopAiAction({
          userId: session.userId,
          action: item.aiAction,
          selectedText: currentHtml,
          fullContent: currentHtml,
          targetUniversity: profile.targetUniversity || hydrated.targetUniversity,
          targetProgram: profile.targetProgram || hydrated.targetProgram,
          wordLimit: profile.maxWordCount || hydrated.wordLimit,
          sectionTitle: item.aiTargetSection,
          scope: "full_document",
        });
        if (aiRes.suggestedHtml?.trim()) {
          currentHtml = aiRes.suggestedHtml;
          appliedIds.push(id);
        }
      }

      return NextResponse.json({
        applied: {
          ...result,
          updatedHtml: currentHtml,
          appliedIds,
        },
      });
    }

    const plan = buildFixAllPlan(nodes, rawContent, profile);
    return NextResponse.json({ plan });
  } catch (err) {
    console.error("[SOP FIX ALL POST]", err);
    return NextResponse.json(
      { error: "Failed to build Fix All review plan." },
      { status: 500 },
    );
  }
}
