// src/lib/applications/service.ts
// Application Tracker Service with Full Lifecycle, Activities, Tasks & Reminders

import { db } from "@/lib/db";
import { trackProgressEvent } from "@/lib/guidance/progress";

export type ApplicationStatus =
  | "INTERESTED"
  | "PREPARING"
  | "APPLIED"
  | "UNDER_REVIEW"
  | "ASSESSMENT"
  | "INTERVIEW"
  | "OFFER_RECEIVED"
  | "ACCEPTED"
  | "REJECTED"
  | "WITHDRAWN"
  // Legacy aliases kept for compatibility
  | "SAVED"
  | "VISITED"
  | "SHORTLISTED"
  | "INTERVIEWING"
  | "OFFER";

export type ApplicationType =
  | "FULL_TIME"
  | "INTERNSHIP"
  | "UNIVERSITY"
  | "SCHOLARSHIP"
  | "FREELANCE"
  | "OTHER";

export type ApplicationPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface StatusHistoryEntry {
  status: ApplicationStatus;
  timestamp: string;
  notes?: string;
}

export interface ApplicationUpsertInput {
  id?: string;
  jobTitle: string;
  companyName: string;
  applicationType?: ApplicationType;
  priority?: ApplicationPriority;
  jobListingRefId?: string;
  jobUrl?: string;
  location?: string;
  country?: string;
  salary?: string;
  employmentType?: string;
  workMode?: string;
  source?: string;
  applicationStatus?: ApplicationStatus;
  appliedDate?: Date | null;
  deadline?: Date | null;
  interviewDate?: Date | null;
  followUpDate?: Date | null;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
  requirements?: string;
  resumeId?: string;
  sopId?: string;
  coverLetterNote?: string;
}

export function normalizeApplicationStatus(raw: string): ApplicationStatus {
  switch (raw) {
    case "SAVED":
    case "VISITED":
      return "INTERESTED";
    case "SHORTLISTED":
      return "UNDER_REVIEW";
    case "INTERVIEWING":
      return "INTERVIEW";
    case "OFFER":
      return "OFFER_RECEIVED";
    default:
      return (raw as ApplicationStatus) || "INTERESTED";
  }
}

async function logActivitySafe(params: {
  applicationId: string;
  userId: string;
  activityType: string;
  title: string;
  detail?: string;
}) {
  try {
    await db.applicationActivity.create({
      data: {
        applicationId: params.applicationId,
        userId: params.userId,
        activityType: params.activityType,
        title: params.title,
        detail: params.detail || null,
      },
    });
  } catch (err) {
    console.warn("[ApplicationActivity Non-Fatal]:", err);
  }
}

export async function listUserApplications(userId: string, status?: ApplicationStatus) {
  return db.jobApplication.findMany({
    where: {
      userId,
      ...(status ? { applicationStatus: status } : {}),
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getApplicationDetail(userId: string, id: string) {
  const app = await db.jobApplication.findFirst({
    where: { id, userId },
  });
  if (!app) return null;

  const [activities, tasks, reminders] = await Promise.all([
    db.applicationActivity
      .findMany({
        where: { applicationId: app.id, userId },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
    db.applicationTask
      .findMany({
        where: { applicationId: app.id, userId },
        orderBy: { createdAt: "asc" },
      })
      .catch(() => []),
    db.applicationReminder
      .findMany({
        where: { applicationId: app.id, userId },
        orderBy: { remindAt: "asc" },
      })
      .catch(() => []),
  ]);

  return { application: app, activities, tasks, reminders };
}

export async function createOrUpdateApplication(
  userId: string,
  data: ApplicationUpsertInput
) {
  const status = normalizeApplicationStatus(data.applicationStatus || "INTERESTED");

  let existing = null;
  if (data.id) {
    existing = await db.jobApplication.findFirst({
      where: { id: data.id, userId },
    });
  } else if (data.jobListingRefId) {
    existing = await db.jobApplication.findFirst({
      where: { userId, jobListingRefId: data.jobListingRefId },
    });
  }

  const now = new Date();
  let history: StatusHistoryEntry[] = [];
  if (existing?.statusHistoryJson) {
    try {
      history = JSON.parse(existing.statusHistoryJson);
    } catch {
      history = [];
    }
  }

  const statusChanged = !existing || existing.applicationStatus !== status;
  if (statusChanged) {
    history.push({
      status,
      timestamp: now.toISOString(),
      notes: data.notes || undefined,
    });
  }

  let record;
  const isSchemaCacheErr = (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    return msg.includes("schema cache") || msg.includes("Could not find");
  };

  if (existing) {
    const coreUpdate = {
      jobTitle: data.jobTitle,
      companyName: data.companyName,
      jobUrl: data.jobUrl ?? existing.jobUrl,
      location: data.location ?? existing.location,
      salary: data.salary ?? existing.salary,
      employmentType: data.employmentType ?? existing.employmentType,
      applicationStatus: status,
      appliedDate:
        status === "APPLIED" && !existing.appliedDate
          ? now
          : data.appliedDate !== undefined
            ? data.appliedDate
            : existing.appliedDate,
      notes: data.notes ?? existing.notes,
      followUpDate:
        data.followUpDate !== undefined ? data.followUpDate : existing.followUpDate,
      statusHistoryJson: JSON.stringify(history),
    };
    try {
      record = await db.jobApplication.update({
        where: { id: existing.id },
        data: {
          ...coreUpdate,
          applicationType: data.applicationType ?? existing.applicationType,
          priority: data.priority ?? existing.priority,
          country: data.country ?? existing.country,
          workMode: data.workMode ?? existing.workMode,
          source: data.source ?? existing.source,
          deadline: data.deadline !== undefined ? data.deadline : existing.deadline,
          interviewDate:
            data.interviewDate !== undefined ? data.interviewDate : existing.interviewDate,
          contactName: data.contactName ?? existing.contactName,
          contactEmail: data.contactEmail ?? existing.contactEmail,
          contactPhone: data.contactPhone ?? existing.contactPhone,
          requirements: data.requirements ?? existing.requirements,
          resumeId: data.resumeId !== undefined ? data.resumeId || null : existing.resumeId,
          sopId: data.sopId !== undefined ? data.sopId || null : existing.sopId,
          coverLetterNote: data.coverLetterNote ?? existing.coverLetterNote,
        },
      });
    } catch (err) {
      if (!isSchemaCacheErr(err)) throw err;
      record = await db.jobApplication.update({
        where: { id: existing.id },
        data: coreUpdate,
      });
    }
    if (statusChanged) {
      await logActivitySafe({
        applicationId: record.id,
        userId,
        activityType: "STATUS_CHANGE",
        title: `Status updated to ${status.replace(/_/g, " ")}`,
        detail: data.notes || undefined,
      });
    }
  } else {
    const coreCreate = {
      userId,
      jobTitle: data.jobTitle,
      companyName: data.companyName,
      jobListingRefId: data.jobListingRefId,
      jobUrl: data.jobUrl,
      location: data.location,
      salary: data.salary,
      employmentType: data.employmentType,
      applicationStatus: status,
      appliedDate: status === "APPLIED" ? data.appliedDate || now : data.appliedDate || null,
      notes: data.notes,
      followUpDate: data.followUpDate || null,
      statusHistoryJson: JSON.stringify(history),
    };
    try {
      record = await db.jobApplication.create({
        data: {
          ...coreCreate,
          applicationType: data.applicationType || "FULL_TIME",
          priority: data.priority || "MEDIUM",
          country: data.country,
          workMode: data.workMode,
          source: data.source,
          deadline: data.deadline || null,
          interviewDate: data.interviewDate || null,
          contactName: data.contactName,
          contactEmail: data.contactEmail,
          contactPhone: data.contactPhone,
          requirements: data.requirements,
          resumeId: data.resumeId || null,
          sopId: data.sopId || null,
          coverLetterNote: data.coverLetterNote,
        },
      });
    } catch (err) {
      if (!isSchemaCacheErr(err)) throw err;
      record = await db.jobApplication.create({ data: coreCreate });
    }
    await logActivitySafe({
      applicationId: record.id,
      userId,
      activityType: "CREATED",
      title: `Added ${data.jobTitle} at ${data.companyName}`,
    });
  }

  if (status === "APPLIED") {
    await trackProgressEvent({
      userId,
      eventType: "JOB_APPLIED",
      title: `Applied to ${data.jobTitle}`,
      description: `Submitted application to ${data.companyName}`,
      refId: record.id,
      metadata: { jobTitle: data.jobTitle, companyName: data.companyName },
    });
  } else if (!existing) {
    await trackProgressEvent({
      userId,
      eventType: "APPLICATION_STATUS_UPDATED",
      title: `Tracked application: ${data.jobTitle}`,
      description: `Added ${data.companyName} to Application Tracker`,
      refId: record.id,
      metadata: { jobTitle: data.jobTitle, companyName: data.companyName },
    });
  }

  return record;
}

export async function updateApplicationStatus(
  userId: string,
  id: string,
  rawStatus: ApplicationStatus,
  notes?: string,
  followUpDate?: Date | null,
  extra?: Partial<ApplicationUpsertInput>
) {
  const existing = await db.jobApplication.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new Error("Application not found");
  }

  const status = normalizeApplicationStatus(rawStatus);
  let history: StatusHistoryEntry[] = [];
  try {
    if (existing.statusHistoryJson) history = JSON.parse(existing.statusHistoryJson);
  } catch {
    history = [];
  }

  if (existing.applicationStatus !== status) {
    history.push({
      status,
      timestamp: new Date().toISOString(),
      notes,
    });
  }

  const coreStatusUpdate = {
    applicationStatus: status,
    appliedDate: status === "APPLIED" ? existing.appliedDate || new Date() : existing.appliedDate,
    notes: notes !== undefined ? notes : existing.notes,
    followUpDate: followUpDate !== undefined ? followUpDate : existing.followUpDate,
    statusHistoryJson: JSON.stringify(history),
  };

  let updated;
  try {
    updated = await db.jobApplication.update({
      where: { id },
      data: {
        ...coreStatusUpdate,
        priority: extra?.priority ?? existing.priority,
        deadline: extra?.deadline !== undefined ? extra.deadline : existing.deadline,
        interviewDate:
          extra?.interviewDate !== undefined ? extra.interviewDate : existing.interviewDate,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes("schema cache") && !msg.includes("Could not find")) throw err;
    updated = await db.jobApplication.update({
      where: { id },
      data: coreStatusUpdate,
    });
  }

  if (existing.applicationStatus !== status) {
    await logActivitySafe({
      applicationId: id,
      userId,
      activityType: "STATUS_CHANGE",
      title: `Moved to ${status.replace(/_/g, " ")}`,
      detail: notes,
    });
  }

  if (status === "APPLIED") {
    await trackProgressEvent({
      userId,
      eventType: "JOB_APPLIED",
      title: `Applied to ${updated.jobTitle}`,
      description: `Confirmed application to ${updated.companyName}`,
      refId: updated.id,
      metadata: { jobTitle: updated.jobTitle, companyName: updated.companyName },
    });
  } else if (status === "INTERVIEW") {
    await trackProgressEvent({
      userId,
      eventType: "INTERVIEW_SCHEDULED",
      title: `Interview stage for ${updated.jobTitle}`,
      description: `Progressed to interview with ${updated.companyName}`,
      refId: updated.id,
      metadata: { jobTitle: updated.jobTitle, companyName: updated.companyName },
    });
  }

  return updated;
}

export async function deleteApplication(userId: string, id: string) {
  const existing = await db.jobApplication.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new Error("Application not found");
  }

  return db.jobApplication.delete({ where: { id } });
}
