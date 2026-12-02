import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { hydrateSopRecord } from "@/lib/sop/db-helpers";
import { markdownOrHtmlToNodes } from "@/lib/sop/structured-doc";
import { analyzeAndPlanFormattingRepair } from "@/lib/sop/formatting-repair";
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
    const plan = analyzeAndPlanFormattingRepair(nodes, profile);

    return NextResponse.json({ plan });
  } catch (err) {
    console.error("[SOP REPAIR FORMATTING POST]", err);
    return NextResponse.json(
      { error: "Failed to analyze document formatting." },
      { status: 500 },
    );
  }
}
