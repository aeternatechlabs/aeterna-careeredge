import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { countWords } from "@/lib/sop/service";
import {
  createSopVersionSafe,
  hydrateSopRecord,
  listSopVersionsSafe,
  updateSopRecord,
} from "@/lib/sop/db-helpers";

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

    const versions = await listSopVersionsSafe(sop.id);

    return NextResponse.json({ sop: hydrateSopRecord(sop), versions });
  } catch (err) {
    console.error("[SOP ID GET]", err);
    return NextResponse.json({ error: "Failed to load SOP document." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;

    const existing = await db.sopDocument.findFirst({
      where: { id, userId: session.userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "SOP document not found." }, { status: 404 });
    }

    const body = (await req.json().catch(() => null)) as {
      title?: string;
      targetUniversity?: string | null;
      targetProgram?: string | null;
      country?: string | null;
      wordLimit?: number;
      status?: "DRAFT" | "IN_REVIEW" | "FINAL";
      draftContent?: string;
      saveVersionNote?: string;
      requirementsProfile?: Record<string, any>;
    } | null;

    if (!body) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const nextContent =
      typeof body.draftContent === "string" ? body.draftContent : existing.draftContent || "";
    const wordCount = countWords(nextContent);

    const hydrated = hydrateSopRecord(existing);
    const updated = await updateSopRecord(existing.id, hydrated, {
      title: typeof body.title === "string" && body.title.trim() ? body.title.trim() : hydrated.title,
      targetUniversity:
        body.targetUniversity !== undefined ? body.targetUniversity : hydrated.targetUniversity,
      targetProgram:
        body.targetProgram !== undefined ? body.targetProgram : hydrated.targetProgram,
      country: body.country !== undefined ? body.country : hydrated.country,
      wordLimit:
        typeof body.wordLimit === "number"
          ? Math.min(3000, Math.max(250, body.wordLimit))
          : hydrated.wordLimit,
      status:
        body.status && ["DRAFT", "IN_REVIEW", "FINAL"].includes(body.status)
          ? body.status
          : hydrated.status,
      draftContent: nextContent,
      wordCount,
      ...(body.requirementsProfile !== undefined
        ? { requirementsProfile: body.requirementsProfile }
        : {}),
    });

    if (body.saveVersionNote) {
      const latestVersions = await listSopVersionsSafe(existing.id);
      const nextVersion = (latestVersions[0]?.versionNumber || 0) + 1;
      await createSopVersionSafe({
        sopId: existing.id,
        versionNumber: nextVersion,
        content: nextContent,
        wordCount,
        note: body.saveVersionNote.slice(0, 120),
      });
    }

    return NextResponse.json({ sop: updated });
  } catch (err) {
    console.error("[SOP ID PATCH]", err);
    return NextResponse.json({ error: "Failed to save SOP document." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;

    const existing = await db.sopDocument.findFirst({
      where: { id, userId: session.userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "SOP document not found." }, { status: 404 });
    }

    await db.sopDocument.delete({ where: { id: existing.id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[SOP ID DELETE]", err);
    return NextResponse.json({ error: "Failed to delete SOP document." }, { status: 500 });
  }
}
