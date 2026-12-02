// src/app/linkedin/page.tsx
// LinkedIn Builder Server Page

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { LinkedInClient } from "./linkedin-client";
import { isLinkedInConfigured } from "@/lib/linkedin/oauth";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LinkedInPage({ searchParams }: PageProps) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const resolved = await searchParams;
  const errorParam =
    typeof resolved.error === "string" ? resolved.error : undefined;
  const connectedParam =
    typeof resolved.connected === "string" ? resolved.connected : undefined;

  const [
    userRow,
    profileRow,
    skillsRows,
    experiencesRows,
    educationsRows,
    projectsRows,
    certificationsRows,
    linkedInRow,
  ] = await Promise.all([
    db.user.findUnique({
      where: { id: session.userId },
      select: { id: true, name: true, email: true },
    }),
    db.studentProfile.findUnique({
      where: { userId: session.userId },
      select: {
        academicDomain: true,
        preferredJobRole: true,
        course: true,
        institution: true,
        headline: true,
        bio: true,
      },
    }),
    db.studentSkill.findMany({
      where: { userId: session.userId },
      select: { id: true, name: true, category: true },
    }),
    db.studentExperience.findMany({
      where: { userId: session.userId },
      orderBy: { startDate: "desc" },
      select: {
        id: true,
        jobTitle: true,
        companyName: true,
        startDate: true,
        endDate: true,
        isCurrent: true,
        description: true,
      },
    }),
    db.educationRecord.findMany({
      where: { userId: session.userId },
      orderBy: { startYear: "desc" },
      select: {
        id: true,
        degree: true,
        fieldOfStudy: true,
        institution: true,
        endYear: true,
      },
    }),
    db.studentProject.findMany({
      where: { userId: session.userId },
      select: {
        id: true,
        title: true,
        techStack: true,
        description: true,
      },
    }),
    db.certification.findMany({
      where: { userId: session.userId },
      select: {
        id: true,
        title: true,
        issuingOrganization: true,
        issueDate: true,
      },
    }),
    db.linkedInProfile.findUnique({
      where: { userId: session.userId },
    }),
  ]);

  if (!userRow) {
    redirect("/login");
  }

  return (
    <LinkedInClient
      user={{
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        academicDomain: profileRow?.academicDomain || "General",
        preferredJobRole: profileRow?.preferredJobRole || undefined,
        course: profileRow?.course || undefined,
        institution: profileRow?.institution || undefined,
        headline: profileRow?.headline || undefined,
        bio: profileRow?.bio || undefined,
      }}
      initialProfile={linkedInRow || null}
      skills={skillsRows || []}
      experiences={experiencesRows.map((e) => ({
        id: e.id,
        title: e.jobTitle,
        company: e.companyName,
        duration: [
          e.startDate ? new Date(e.startDate).getFullYear() : "",
          e.isCurrent
            ? "Present"
            : e.endDate
              ? new Date(e.endDate).getFullYear()
              : "",
        ]
          .filter(Boolean)
          .join(" – "),
        description: e.description || "",
      }))}
      educations={educationsRows.map((ed) => ({
        id: ed.id,
        degree: [ed.degree, ed.fieldOfStudy].filter(Boolean).join(" in ") || "Degree",
        institution: ed.institution,
        year: ed.endYear ? String(ed.endYear) : "",
      }))}
      projects={projectsRows.map((p) => ({
        id: p.id,
        title: p.title,
        tools: p.techStack || "",
        description: p.description || "",
      }))}
      certifications={certificationsRows.map((c) => ({
        id: c.id,
        title: c.title,
        issuer: c.issuingOrganization,
        date: c.issueDate ? String(new Date(c.issueDate).getFullYear()) : "",
      }))}
      isOidcConfigured={isLinkedInConfigured()}
      errorParam={errorParam}
      connectedParam={connectedParam}
    />
  );
}
