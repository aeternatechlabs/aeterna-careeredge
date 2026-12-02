import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { SopNewClient } from "@/components/sop/sop-new-client";
import type { SopType } from "@/lib/sop/types";

export const dynamic = "force-dynamic";

const VALID_TYPES = new Set<SopType>([
  "UNDERGRAD",
  "MASTERS",
  "MBA",
  "PHD",
  "SCHOLARSHIP",
  "INTERNSHIP",
  "GENERAL",
]);

export default async function SopNewPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; type?: string }>;
}) {
  const session = await getSession();
  if (!session?.userId) redirect("/login");

  const sp = await searchParams;
  const initialMode = sp.mode === "SCRATCH" ? "SCRATCH" : "AI";
  const rawType = (sp.type || "MASTERS").toUpperCase() as SopType;
  const initialType: SopType = VALID_TYPES.has(rawType) ? rawType : "MASTERS";

  const resumeCount = await db.resume
    .count({ where: { userId: session.userId } })
    .catch(() => 0);

  return (
    <SopNewClient
      studentName={session.name || "Student"}
      initialMode={initialMode}
      initialType={initialType}
      hasResumes={resumeCount > 0}
    />
  );
}
