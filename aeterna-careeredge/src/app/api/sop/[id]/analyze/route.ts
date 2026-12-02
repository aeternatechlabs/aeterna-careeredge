import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { analyzeSopQuality } from "@/lib/sop/service";

export const dynamic = "force-dynamic";

export async function POST(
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

    const body = (await req.json().catch(() => ({}))) as { content?: string };
    const content = typeof body.content === "string" ? body.content : sop.draftContent || "";

    const report = await analyzeSopQuality({
      userId: session.userId,
      content,
      wordLimit: sop.wordLimit || 1000,
      targetUniversity: sop.targetUniversity,
      targetProgram: sop.targetProgram,
    });

    await db.sopDocument.update({
      where: { id: sop.id },
      data: { feedback: JSON.stringify(report) },
    });

    return NextResponse.json({ report });
  } catch (err) {
    console.error("[SOP ANALYZE POST]", err);
    return NextResponse.json({ error: "Failed to analyze SOP quality." }, { status: 500 });
  }
}
