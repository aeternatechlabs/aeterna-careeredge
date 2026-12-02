import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { buildDocxBuffer, buildPdfBuffer, stripMarkupToPlainText } from "@/lib/sop/service";
import { hydrateSopRecord } from "@/lib/sop/db-helpers";
import { markdownOrHtmlToNodes } from "@/lib/sop/structured-doc";
import { validateSopDocument } from "@/lib/sop/format-validator";
import {
  getDefaultFormatRequirementsProfile,
  type SopFormatRequirementsProfile,
  type SopType,
} from "@/lib/sop/types";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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
    const profile =
      (hydrated.requirementsProfile as SopFormatRequirementsProfile | null) ||
      getDefaultFormatRequirementsProfile(
        ((hydrated.sopType as SopType) || "MASTERS"),
        hydrated.wordLimit,
        hydrated.targetUniversity || "",
        hydrated.targetProgram || "",
        hydrated.country || "",
      );
    const format = (new URL(req.url).searchParams.get("format") || "docx").toLowerCase();
    const safeFileName = (hydrated.title || "statement-of-purpose")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-|-$/g, "");
    const content = hydrated.draftContent || "";

    if (format === "pdf" || format === "docx") {
      const validation = validateSopDocument(markdownOrHtmlToNodes(content), content, profile);
      if (validation.blockingErrors.length > 0) {
        return NextResponse.json(
          {
            error: `Export blocked: ${validation.blockingErrors.map((e) => e.title).join("; ")}.`,
            blockingErrors: validation.blockingErrors,
          },
          { status: 422 },
        );
      }
    }

    if (format === "txt") {
      return new NextResponse(stripMarkupToPlainText(content), {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeFileName || "sop"}.txt"`,
        },
      });
    }

    const subtitle = [hydrated.targetProgram, hydrated.targetUniversity].filter(Boolean).join(" • ");

    if (format === "pdf") {
      const pdf = buildPdfBuffer(hydrated.title || "Statement of Purpose", subtitle, content, profile);
      return new NextResponse(new Uint8Array(pdf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${safeFileName || "sop"}.pdf"`,
        },
      });
    }

    const docx = buildDocxBuffer(hydrated.title || "Statement of Purpose", subtitle, content, profile);

    return new NextResponse(new Uint8Array(docx), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeFileName || "sop"}.docx"`,
      },
    });
  } catch (err) {
    console.error("[SOP EXPORT GET]", err);
    return NextResponse.json({ error: "Failed to export SOP document." }, { status: 500 });
  }
}
