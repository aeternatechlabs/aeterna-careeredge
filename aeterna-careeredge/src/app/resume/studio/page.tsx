// src/app/resume/studio/page.tsx
// AI Resume Studio: Multi-Strategy Resume Generation, Gap Analysis, & Saved Resumes Hub

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { StudentLayout } from "@/components/layouts/student-layout";
import { ResumeStudioClient } from "./studio-client";

export default async function ResumeStudioPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const [userRow, resumesRows] = await Promise.all([
    db.user.findUnique({
      where: { id: session.userId },
      select: { id: true, name: true, email: true },
    }),
    db.resume.findMany({
      where: { userId: session.userId },
      select: {
        id: true,
        title: true,
        targetRole: true,
        templateId: true,
        atsScore: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  if (!userRow) {
    redirect("/login");
  }

  const formattedResumes = (resumesRows || []).map((r) => ({
    id: r.id,
    title: r.title,
    targetRole: r.targetRole,
    templateId: r.templateId,
    atsScore: r.atsScore,
    createdAt: typeof r.createdAt === "string" ? r.createdAt : new Date(r.createdAt).toISOString(),
    updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : new Date(r.updatedAt).toISOString(),
  }));

  return (
    <StudentLayout userName={userRow.name}>
      <ResumeStudioClient initialResumes={formattedResumes} />
    </StudentLayout>
  );
}
