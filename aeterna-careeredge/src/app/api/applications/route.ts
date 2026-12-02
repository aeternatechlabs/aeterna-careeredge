import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  listUserApplications,
  createOrUpdateApplication,
  type ApplicationStatus,
} from "@/lib/applications/service";

export const dynamic = "force-dynamic";

function parseDateOrNull(val: unknown): Date | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const d = new Date(String(val));
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") as ApplicationStatus) || undefined;

    const applications = await listUserApplications(session.userId, status);
    return NextResponse.json({ applications });
  } catch (error) {
    console.error("Error listing applications:", error);
    return NextResponse.json(
      { error: "Failed to list applications" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (!body?.jobTitle || !body?.companyName) {
      return NextResponse.json(
        { error: "Role/program title and company/institution are required" },
        { status: 400 }
      );
    }

    const application = await createOrUpdateApplication(session.userId, {
      id: body.id,
      jobTitle: String(body.jobTitle).trim(),
      companyName: String(body.companyName).trim(),
      applicationType: body.applicationType,
      priority: body.priority,
      jobListingRefId: body.jobListingRefId,
      jobUrl: body.jobUrl,
      location: body.location,
      country: body.country,
      salary: body.salary,
      employmentType: body.employmentType,
      workMode: body.workMode,
      source: body.source,
      applicationStatus: body.applicationStatus,
      appliedDate: parseDateOrNull(body.appliedDate),
      deadline: parseDateOrNull(body.deadline),
      interviewDate: parseDateOrNull(body.interviewDate),
      followUpDate: parseDateOrNull(body.followUpDate),
      contactName: body.contactName,
      contactEmail: body.contactEmail,
      contactPhone: body.contactPhone,
      notes: body.notes,
      requirements: body.requirements,
      resumeId: body.resumeId,
      sopId: body.sopId,
      coverLetterNote: body.coverLetterNote,
    });

    return NextResponse.json(application);
  } catch (error) {
    console.error("Error creating application:", error);
    return NextResponse.json(
      { error: "Failed to save application" },
      { status: 500 }
    );
  }
}
