import { db } from "@/lib/db";

function isSchemaCacheError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("schema cache") || msg.includes("Could not find");
}

export function hydrateSopRecord<T extends Record<string, any>>(
  row: T
): T & { requirementsProfile?: Record<string, any> | null } {
  let meta: Record<string, any> = {};
  if (typeof row.guidelinesPrompt === "string" && row.guidelinesPrompt.startsWith("{")) {
    try {
      meta = JSON.parse(row.guidelinesPrompt);
    } catch {
      meta = {};
    }
  }
  return {
    ...row,
    country: row.country ?? meta.country ?? null,
    degreeLevel: row.degreeLevel ?? meta.degreeLevel ?? null,
    fieldOfStudy: row.fieldOfStudy ?? meta.fieldOfStudy ?? null,
    intake: row.intake ?? meta.intake ?? null,
    wordLimit: row.wordLimit ?? meta.wordLimit ?? 1000,
    sopType: row.sopType ?? meta.sopType ?? "MASTERS",
    status: row.status ?? meta.status ?? "DRAFT",
    intakeDataJson: row.intakeDataJson ?? meta.intakeDataJson ?? null,
    sectionsJson: row.sectionsJson ?? meta.sectionsJson ?? null,
    requirementsProfile: meta.requirementsProfile ?? null,
  };
}

export async function createSopRecord(data: Record<string, any>) {
  const metaFallback = JSON.stringify({
    country: data.country ?? null,
    degreeLevel: data.degreeLevel ?? null,
    fieldOfStudy: data.fieldOfStudy ?? null,
    intake: data.intake ?? null,
    wordLimit: data.wordLimit ?? 1000,
    sopType: data.sopType ?? "MASTERS",
    status: data.status ?? "DRAFT",
    intakeDataJson: data.intakeDataJson ?? null,
    sectionsJson: data.sectionsJson ?? null,
    requirementsProfile: data.requirementsProfile ?? null,
  });

  const { requirementsProfile: _rp, ...dbData } = data;
  try {
    const created = await db.sopDocument.create({
      data: {
        ...dbData,
        guidelinesPrompt: metaFallback,
      } as any,
    });
    return hydrateSopRecord(created);
  } catch (err) {
    if (!isSchemaCacheError(err)) throw err;
    const created = await db.sopDocument.create({
      data: {
        userId: data.userId,
        title: data.title,
        targetUniversity: data.targetUniversity ?? null,
        targetProgram: data.targetProgram ?? null,
        guidelinesPrompt: metaFallback,
        draftContent: data.draftContent ?? "",
        wordCount: data.wordCount ?? 0,
      },
    });
    return hydrateSopRecord(created);
  }
}

export async function updateSopRecord(
  id: string,
  existing: Record<string, any>,
  patch: Record<string, any>
) {
  const mergedMeta = JSON.stringify({
    country: patch.country !== undefined ? patch.country : existing.country ?? null,
    degreeLevel: patch.degreeLevel !== undefined ? patch.degreeLevel : existing.degreeLevel ?? null,
    fieldOfStudy: patch.fieldOfStudy !== undefined ? patch.fieldOfStudy : existing.fieldOfStudy ?? null,
    intake: patch.intake !== undefined ? patch.intake : existing.intake ?? null,
    wordLimit: patch.wordLimit !== undefined ? patch.wordLimit : existing.wordLimit ?? 1000,
    sopType: patch.sopType !== undefined ? patch.sopType : existing.sopType ?? "MASTERS",
    status: patch.status !== undefined ? patch.status : existing.status ?? "DRAFT",
    intakeDataJson: existing.intakeDataJson ?? null,
    sectionsJson: existing.sectionsJson ?? null,
    requirementsProfile:
      patch.requirementsProfile !== undefined
        ? patch.requirementsProfile
        : existing.requirementsProfile ?? null,
  });

  const { requirementsProfile: _rp, ...dbPatch } = patch;
  try {
    const updated = await db.sopDocument.update({
      where: { id },
      data: {
        ...dbPatch,
        guidelinesPrompt: mergedMeta,
      },
    });
    return hydrateSopRecord(updated);
  } catch (err) {
    if (!isSchemaCacheError(err)) throw err;
    const updated = await db.sopDocument.update({
      where: { id },
      data: {
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.targetUniversity !== undefined ? { targetUniversity: patch.targetUniversity } : {}),
        ...(patch.targetProgram !== undefined ? { targetProgram: patch.targetProgram } : {}),
        ...(patch.draftContent !== undefined ? { draftContent: patch.draftContent } : {}),
        ...(patch.wordCount !== undefined ? { wordCount: patch.wordCount } : {}),
        ...(patch.feedback !== undefined ? { feedback: patch.feedback } : {}),
        guidelinesPrompt: mergedMeta,
      },
    });
    return hydrateSopRecord(updated);
  }
}

export async function listSopVersionsSafe(sopId: string) {
  try {
    return await db.sopVersion.findMany({
      where: { sopId },
      orderBy: { versionNumber: "desc" },
      take: 20,
    });
  } catch {
    return [];
  }
}

export async function createSopVersionSafe(data: {
  sopId: string;
  versionNumber: number;
  content: string;
  wordCount: number;
  note?: string;
}) {
  try {
    await db.sopVersion.create({ data });
  } catch {
    // Non-fatal if sop_versions table has not yet been migrated in Supabase
  }
}
