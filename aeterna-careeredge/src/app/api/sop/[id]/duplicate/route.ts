import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";

import { createSopRecord, hydrateSopRecord } from "@/lib/sop/db-helpers";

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

    const existing = await db.sopDocument.findFirst({
      where: { id, userId: session.userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "SOP document not found." }, { status: 404 });
    }

    const hydrated = hydrateSopRecord(existing);
    const copy = await createSopRecord({
      userId: session.userId,
      title: `${hydrated.title} (Copy)`,
      targetUniversity: hydrated.targetUniversity,
      targetProgram: hydrated.targetProgram,
      country: hydrated.country,
      degreeLevel: hydrated.degreeLevel,
      fieldOfStudy: hydrated.fieldOfStudy,
      intake: hydrated.intake,
      wordLimit: hydrated.wordLimit,
      deadline: hydrated.deadline,
      sopType: hydrated.sopType,
      status: "DRAFT",
      intakeDataJson: hydrated.intakeDataJson,
      sectionsJson: hydrated.sectionsJson,
      draftContent: hydrated.draftContent,
      wordCount: hydrated.wordCount ?? 0,
    });

    return NextResponse.json({ sop: copy }, { status: 201 });
  } catch (err) {
    console.error("[SOP DUPLICATE POST]", err);
    return NextResponse.json({ error: "Failed to duplicate SOP document." }, { status: 500 });
  }
}
