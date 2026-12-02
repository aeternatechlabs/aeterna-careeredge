import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { ApplicationTrackerClient } from "@/components/applications/application-tracker-client";

export const dynamic = "force-dynamic";

export default async function ApplicationTrackerPage() {
  const session = await getSession();
  if (!session?.userId) redirect("/login");

  const [apps, resumes, sops] = await Promise.all([
    db.jobApplication.findMany({
      where: { userId: session.userId },
      orderBy: { updatedAt: "desc" },
    }),
    db.resume.findMany({
      where: { userId: session.userId },
      select: { id: true, title: true },
      orderBy: { updatedAt: "desc" },
    }),
    db.sopDocument.findMany({
      where: { userId: session.userId },
      select: { id: true, title: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const serialized = apps.map((a) => ({
    id: a.id,
    jobTitle: a.jobTitle,
    companyName: a.companyName,
    applicationType: a.applicationType || "FULL_TIME",
    priority: a.priority || "MEDIUM",
    jobUrl: a.jobUrl ?? null,
    location: a.location ?? null,
    country: a.country ?? null,
    salary: a.salary ?? null,
    workMode: a.workMode ?? null,
    source: a.source ?? null,
    applicationStatus: a.applicationStatus,
    appliedDate: a.appliedDate ? new Date(a.appliedDate).toISOString() : null,
    deadline: a.deadline ? new Date(a.deadline).toISOString() : null,
    interviewDate: a.interviewDate ? new Date(a.interviewDate).toISOString() : null,
    followUpDate: a.followUpDate ? new Date(a.followUpDate).toISOString() : null,
    contactName: a.contactName ?? null,
    contactEmail: a.contactEmail ?? null,
    contactPhone: a.contactPhone ?? null,
    notes: a.notes ?? null,
    requirements: a.requirements ?? null,
    resumeId: a.resumeId ?? null,
    sopId: a.sopId ?? null,
    coverLetterNote: a.coverLetterNote ?? null,
    updatedAt: new Date(a.updatedAt).toISOString(),
  }));

  return (
    <ApplicationTrackerClient
      studentName={session.name || "Student"}
      initialApplications={serialized}
      resumes={resumes}
      sops={sops}
    />
  );
}
