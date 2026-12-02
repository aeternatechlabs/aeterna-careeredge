import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  getApplicationDetail,
  updateApplicationStatus,
  deleteApplication,
  type ApplicationStatus,
} from "@/lib/applications/service";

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
    const detail = await getApplicationDetail(session.userId, id);
    if (!detail) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (error) {
    console.error("Error fetching application detail:", error);
    return NextResponse.json({ error: "Failed to load application" }, { status: 500 });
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
    const body = await req.json();

    if (!body.status) {
      return NextResponse.json({ error: "Status is required" }, { status: 400 });
    }

    const updated = await updateApplicationStatus(
      session.userId,
      id,
      body.status as ApplicationStatus,
      body.notes,
      body.followUpDate === null
        ? null
        : body.followUpDate
          ? new Date(body.followUpDate)
          : undefined,
      {
        priority: body.priority,
        deadline:
          body.deadline === null
            ? null
            : body.deadline
              ? new Date(body.deadline)
              : undefined,
        interviewDate:
          body.interviewDate === null
            ? null
            : body.interviewDate
              ? new Date(body.interviewDate)
              : undefined,
      }
    );

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating application:", error);
    return NextResponse.json(
      { error: "Failed to update application" },
      { status: 500 }
    );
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
    await deleteApplication(session.userId, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting application:", error);
    return NextResponse.json(
      { error: "Failed to delete application" },
      { status: 500 }
    );
  }
}
