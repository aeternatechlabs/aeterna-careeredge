// scripts/seed-topic-resources.ts
// Seeds curated topic resources from prisma/seeds/topic-resources.json into LearningResource & TopicResource.
// Respects verification guardrails: only entries explicitly marked VERIFIED + PUBLISHED with verifiedAt are published.

import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { createJiti } from "jiti";

const rootDir = path.resolve(__dirname, "..");
const envPath = path.join(rootDir, ".env");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

const jiti = createJiti(path.join(rootDir, "package.json"), {
  alias: { "@": path.join(rootDir, "src") },
});

interface SeedResourceItem {
  topicKey: string;
  topicSlug: string;
  domain: string;
  title: string;
  provider: string;
  url: string;
  resourceType: string;
  description: string;
  difficulty?: string;
  accessClassification?: string;
  sourceCategory?: string;
  verificationStatus?: string;
  reviewStatus?: string;
  verifiedAt?: string;
}

async function main() {
  const { db } = (await jiti.import(path.join(rootDir, "src/lib/db.ts"))) as {
    db: typeof import("@/lib/db").db;
  };

  const jsonPath = path.join(rootDir, "prisma", "seeds", "topic-resources.json");
  const raw = await fsp.readFile(jsonPath, "utf-8");
  const parsed = JSON.parse(raw) as { resources?: SeedResourceItem[] };
  const items = Array.isArray(parsed.resources) ? parsed.resources : [];

  // Group duplicate URLs across multiple topics while preserving topic tags
  const byUrl = new Map<string, { item: SeedResourceItem; keys: Set<string>; slugs: Set<string> }>();
  for (const item of items) {
    if (!item.url || item.url.includes("example.invalid")) continue;
    const existing = byUrl.get(item.url);
    if (existing) {
      existing.keys.add(item.topicKey);
      existing.slugs.add(item.topicSlug);
    } else {
      byUrl.set(item.url, {
        item,
        keys: new Set([item.topicKey]),
        slugs: new Set([item.topicSlug]),
      });
    }
  }

  let seeded = 0;
  let published = 0;
  let linked = 0;

  const entries = Array.from(byUrl.values());
  const BATCH_SIZE = 20;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async ({ item, keys, slugs }) => {
        const isVerified = item.verificationStatus === "VERIFIED" && Boolean(item.verifiedAt);
        const reviewStatus =
          isVerified && item.reviewStatus === "PUBLISHED" ? "PUBLISHED" : "PENDING_REVIEW";
        const verificationStatus = isVerified ? "VERIFIED" : "PENDING_REVIEW";
        const accessClassification = isVerified
          ? item.accessClassification || "UNVERIFIED"
          : "UNVERIFIED";

        const topicTags = JSON.stringify(Array.from(new Set([...keys, ...slugs])));

        const resource = await db.learningResource.upsert({
          where: { url: item.url },
          create: {
            url: item.url,
            canonicalUrl: item.url,
            title: item.title,
            provider: item.provider,
            resourceType: item.resourceType || "ARTICLE",
            description: item.description,
            difficulty: item.difficulty || "BEGINNER",
            accessClassification,
            sourceCategory: item.sourceCategory || null,
            subtopicsJson: topicTags,
            isCurated: true,
            reviewStatus,
            verificationStatus,
            lastVerifiedAt: isVerified && item.verifiedAt ? new Date(item.verifiedAt) : null,
            discoverySource: "MANUAL_CURATED",
            domain: item.domain,
          },
          update: {
            title: item.title,
            provider: item.provider,
            resourceType: item.resourceType || "ARTICLE",
            description: item.description,
            difficulty: item.difficulty || "BEGINNER",
            accessClassification,
            sourceCategory: item.sourceCategory || null,
            subtopicsJson: topicTags,
            isCurated: true,
            reviewStatus,
            verificationStatus,
            lastVerifiedAt: isVerified && item.verifiedAt ? new Date(item.verifiedAt) : null,
            domain: item.domain,
          },
        });
        seeded++;
        if (reviewStatus === "PUBLISHED") published++;

        const byKey = await db.roadmapTopic.findMany({
          where: { topicKey: { in: Array.from(keys) } },
          select: { id: true },
        });
        const bySlug = await db.roadmapTopic.findMany({
          where: { slug: { in: Array.from(slugs) } },
          select: { id: true },
        });
        const topicIds = Array.from(new Set([...byKey, ...bySlug].map((t) => t.id)));

        for (const topicId of topicIds) {
          await db.topicResource.upsert({
            where: {
              topicId_resourceId: {
                topicId,
                resourceId: resource.id,
              },
            },
            create: {
              topicId,
              resourceId: resource.id,
              recommendedOrder: 1,
            },
            update: {
              recommendedOrder: 1,
            },
          });
          linked++;
        }
      })
    );
  }

  console.log(
    JSON.stringify({
      seededUniqueUrls: seeded,
      published,
      topicLinksEnsured: linked,
    })
  );
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
