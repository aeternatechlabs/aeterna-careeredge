import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";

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

    const app = await db.jobApplication.findFirst({
      where: { id, userId: session.userId },
      select: { id: true },
    });
    if (!app) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    const body = (await req.json().catch(() => null)) as {
      activityType?: string;
      title?: string;
      detail?: string;
    } | null;

    if (!body?.title?.trim()) {
      return NextResponse.json({ error: "Activity title is required" }, { status: 400 });
    }

    const activity = await db.applicationActivity.create({
      data: {
        applicationId: app.id,
        userId: session.userId,
        activityType: body.activityType || "NOTE",
        title: body.title.trim(),
        detail: body.detail?.trim() || null,
      },
    });

    return NextResponse.json({ activity }, { status: 201 });
  } catch (error) {
    console.error("[Application Activity POST]", error);
    return NextResponse.json({ error: "Failed to add activity" }, { status: 500 });
  }
}
