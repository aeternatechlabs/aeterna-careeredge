import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { SopHubClient } from "@/components/sop/sop-hub-client";
import { hydrateSopRecord } from "@/lib/sop/db-helpers";

export const dynamic = "force-dynamic";

export default async function SopBuilderPage() {
  const session = await getSession();
  if (!session?.userId) redirect("/login");

  const sops = await db.sopDocument.findMany({
    where: { userId: session.userId },
    orderBy: { updatedAt: "desc" },
  });

  const serialized = sops.map((raw) => {
    const s = hydrateSopRecord(raw);
    return {
      id: s.id,
      title: s.title,
      targetUniversity: s.targetUniversity ?? null,
      targetProgram: s.targetProgram ?? null,
      country: s.country ?? null,
      sopType: s.sopType || "MASTERS",
      status: s.status || "DRAFT",
      wordCount: s.wordCount ?? 0,
      wordLimit: s.wordLimit ?? 1000,
      updatedAt: new Date(s.updatedAt).toISOString(),
    };
  });

  return <SopHubClient studentName={session.name || "Student"} initialSops={serialized} />;
}
