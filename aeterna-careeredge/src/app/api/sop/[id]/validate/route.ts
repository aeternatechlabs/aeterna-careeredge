import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { hydrateSopRecord } from "@/lib/sop/db-helpers";
import { markdownOrHtmlToNodes } from "@/lib/sop/structured-doc";
import { validateSopDocument } from "@/lib/sop/format-validator";
import { analyzeSopQuality } from "@/lib/sop/service";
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

    const sopType = (hydrated.sopType || "MASTERS") as SopType;
    const profile: SopFormatRequirementsProfile =
      body?.requirementsProfile ||
      (hydrated.requirementsProfile as SopFormatRequirementsProfile | null) ||
      getDefaultFormatRequirementsProfile(
        sopType,
        hydrated.wordLimit,
        hydrated.targetUniversity || "",
        hydrated.targetProgram || "",
        hydrated.country || "",
      );

    const nodes = markdownOrHtmlToNodes(rawContent);
    const validationReport = validateSopDocument(nodes, rawContent, profile);
    const qualityReport = await analyzeSopQuality({
      userId: session.userId,
      content: rawContent,
      wordLimit: profile.maxWordCount || hydrated.wordLimit || 1000,
      targetUniversity: profile.targetUniversity || hydrated.targetUniversity,
      targetProgram: profile.targetProgram || hydrated.targetProgram,
    });

    return NextResponse.json({
      validationReport,
      qualityReport,
      documentModified: false,
    });
  } catch (err) {
    console.error("[SOP VALIDATE POST]", err);
    return NextResponse.json(
      { error: "Failed to run SOP format validation." },
      { status: 500 },
    );
  }
}
