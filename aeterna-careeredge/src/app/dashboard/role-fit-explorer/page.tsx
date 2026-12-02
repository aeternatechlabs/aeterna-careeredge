import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { loadUserProfileAnalysisInput } from "@/lib/role-fit/profile-loader";
import {
  computeProfileCompleteness,
  scoreRolesForProfile,
} from "@/lib/role-fit/scoring";
import { RoleFitExplorerClient } from "@/components/role-fit/role-fit-explorer-client";

export const dynamic = "force-dynamic";

export default async function RoleFitExplorerPage() {
  const session = await getSession();
  if (!session?.userId) redirect("/login");

  const [profileInput, savedRows] = await Promise.all([
    loadUserProfileAnalysisInput(session.userId),
    db.userSavedRole
      .findMany({
        where: { userId: session.userId },
        select: { roleSlug: true },
      })
      .catch(() => []),
  ]);

  const completeness = computeProfileCompleteness(profileInput);
  const assessments = scoreRolesForProfile(profileInput);

  return (
    <RoleFitExplorerClient
      studentName={session.name || "Student"}
      initialProfile={profileInput}
      initialCompleteness={completeness}
      initialAssessments={assessments}
      initialSavedSlugs={savedRows.map((s) => s.roleSlug)}
    />
  );
}
