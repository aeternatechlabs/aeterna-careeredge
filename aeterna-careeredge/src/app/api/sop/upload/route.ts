import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { checkEntitlement } from "@/lib/monetization/entitlements";
import { getOutlineForType } from "@/lib/sop/service";
import { extractStructuredSopFromFile } from "@/lib/sop/document-extractor";
import { createSopRecord, createSopVersionSafe } from "@/lib/sop/db-helpers";
import type { SopType } from "@/lib/sop/types";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = new Set([".txt", ".md", ".pdf", ".docx"]);

export async function POST(req: NextRequest) {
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

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json({ error: "Invalid multipart form upload." }, { status: 400 });
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a document file." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 5 MB." },
        { status: 400 }
      );
    }

    const name = file.name || "sop.txt";
    const ext = name.includes(".") ? `.${name.split(".").pop()!.toLowerCase()}` : "";
    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        { error: "Supported formats: .txt, .md, .pdf, or .docx." },
        { status: 400 }
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const extracted = await extractStructuredSopFromFile(buf, name);

    if (extracted.report.isScannedPdf) {
      return NextResponse.json(
        {
          error:
            extracted.report.warnings[0] ||
            "This PDF appears to be scanned (no selectable text). Upload a text-based PDF, DOCX, or paste the text directly.",
          isScannedPdf: true,
          extractionReport: extracted.report,
        },
        { status: 422 }
      );
    }

    if (!extracted.plainText.trim() || extracted.nodes.length === 0) {
      return NextResponse.json(
        { error: "Could not extract readable text from the uploaded file. Try a text-based .pdf, .docx, .txt, or .md." },
        { status: 422 }
      );
    }

    const title =
      (formData.get("title") as string)?.trim() ||
      extracted.report.metadata?.title ||
      name.replace(/\.(txt|md|pdf|docx)$/i, "") ||
      "Uploaded Statement of Purpose";
    const targetUniversity = ((formData.get("targetUniversity") as string) || "").trim() || null;
    const targetProgram = ((formData.get("targetProgram") as string) || "").trim() || null;
    const sopType = (((formData.get("sopType") as string) || "MASTERS") as SopType);
    const wordCount = extracted.wordCount;

    const created = await createSopRecord({
      userId: session.userId,
      title,
      targetUniversity,
      targetProgram,
      sopType,
      status: "DRAFT",
      sectionsJson: JSON.stringify(getOutlineForType(sopType)),
      draftContent: extracted.html,
      wordCount,
    });

    await createSopVersionSafe({
      sopId: created.id,
      versionNumber: 1,
      content: extracted.html,
      wordCount,
      note: `Uploaded from ${name} (${extracted.report.headingsDetected} headings, ${extracted.report.paragraphsDetected} paragraphs, ${extracted.report.listsDetected} lists)`,
    });

    return NextResponse.json({ sop: created, extractionReport: extracted.report }, { status: 201 });
  } catch (err) {
    console.error("[SOP UPLOAD POST]", err);
    return NextResponse.json({ error: "Failed to process uploaded SOP." }, { status: 500 });
  }
}
