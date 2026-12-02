import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { SopEditorClient } from "@/components/sop/sop-editor-client";
import { hydrateSopRecord, listSopVersionsSafe } from "@/lib/sop/db-helpers";

export const dynamic = "force-dynamic";

export default async function SopEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.userId) redirect("/login");

  const { id } = await params;
  const rawSop = await db.sopDocument.findFirst({
    where: { id, userId: session.userId },
  });
  if (!rawSop) notFound();

  const sop = hydrateSopRecord(rawSop);
  const versions = await listSopVersionsSafe(sop.id);

  return (
    <SopEditorClient
      initialSop={{
        id: sop.id,
        title: sop.title,
        targetUniversity: sop.targetUniversity ?? null,
        targetProgram: sop.targetProgram ?? null,
        country: sop.country ?? null,
        wordLimit: sop.wordLimit ?? 1000,
        sopType: sop.sopType || "MASTERS",
        status: sop.status || "DRAFT",
        draftContent: sop.draftContent || "",
        feedback: sop.feedback ?? null,
        updatedAt: new Date(sop.updatedAt).toISOString(),
      }}
      initialVersions={versions.map((v) => ({
        id: v.id,
        versionNumber: v.versionNumber,
        content: v.content,
        wordCount: v.wordCount,
        note: v.note ?? null,
        createdAt: new Date(v.createdAt).toISOString(),
      }))}
    />
  );
}
