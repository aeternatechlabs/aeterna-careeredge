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
      reminderType?: string;
      title?: string;
      remindAt?: string;
    } | null;

    if (!body?.title?.trim() || !body?.remindAt) {
      return NextResponse.json({ error: "Title and remindAt are required" }, { status: 400 });
    }

    const remindDate = new Date(body.remindAt);
    if (Number.isNaN(remindDate.getTime())) {
      return NextResponse.json({ error: "Invalid reminder date" }, { status: 400 });
    }

    const reminder = await db.applicationReminder.create({
      data: {
        applicationId: app.id,
        userId: session.userId,
        reminderType: body.reminderType || "FOLLOW_UP",
        title: body.title.trim(),
        remindAt: remindDate,
      },
    });

    return NextResponse.json({ reminder }, { status: 201 });
  } catch (error) {
    console.error("[Application Reminder POST]", error);
    return NextResponse.json({ error: "Failed to create reminder" }, { status: 500 });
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

    const body = (await req.json().catch(() => null)) as {
      reminderId?: string;
      dismissed?: boolean;
    } | null;

    if (!body?.reminderId) {
      return NextResponse.json({ error: "reminderId is required" }, { status: 400 });
    }

    const reminder = await db.applicationReminder.findFirst({
      where: { id: body.reminderId, applicationId: id, userId: session.userId },
    });
    if (!reminder) {
      return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
    }

    const updated = await db.applicationReminder.update({
      where: { id: reminder.id },
      data: { dismissed: body.dismissed ?? true },
    });

    return NextResponse.json({ reminder: updated });
  } catch (error) {
    console.error("[Application Reminder PATCH]", error);
    return NextResponse.json({ error: "Failed to update reminder" }, { status: 500 });
  }
}
