// src/app/api/admin/resources/route.ts
// Admin Resource Review, Access Classification (Free/Paid) & Topic Attachment API

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED_ACCESS = new Set([
  "COMPLETELY_FREE",
  "FREE_WITH_PAID_CERT",
  "FREEMIUM",
  "FREE_ACCOUNT_REQUIRED",
  "PAID",
  "UNVERIFIED",
]);

const ALLOWED_REVIEW = new Set([
  "DISCOVERED",
  "PENDING_REVIEW",
  "APPROVED",
  "PUBLISHED",
  "REJECTED",
  "ARCHIVED",
]);

async function requireActiveAdmin(req: NextRequest) {
  const session = await getSession(req);
  if (!session?.userId) {
    return { ok: false as const, status: 401, error: "Unauthorized" };
  }
  const member = await db.adminMember.findFirst({
    where: { userId: session.userId, isActive: true },
    select: { id: true, role: true, userId: true },
  });
  if (!member) {
    return { ok: false as const, status: 403, error: "Forbidden: active admin role required" };
  }
  return { ok: true as const, userId: session.userId, role: member.role };
}

export async function GET(req: NextRequest) {
  const auth = await requireActiveAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [resources, topics] = await Promise.all([
    db.learningResource.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        topicLinks: {
          include: {
            topic: {
              select: { id: true, title: true, slug: true, topicKey: true },
            },
          },
        },
      },
    }),
    db.roadmapTopic.findMany({
      orderBy: { title: "asc" },
      take: 150,
      select: { id: true, title: true, slug: true, topicKey: true },
    }),
  ]);

  return NextResponse.json({ resources, topics });
}

export async function POST(req: NextRequest) {
  const auth = await requireActiveAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json().catch(() => null)) as {
    resourceId?: string;
    topicId?: string;
    accessClassification?: string;
    reviewStatus?: string;
    verificationStatus?: string;
    sourceCategory?: string | null;
    accessRequirements?: string | null;
  } | null;

  if (!body || typeof body.resourceId !== "string" || !body.resourceId.trim()) {
    return NextResponse.json({ error: "resourceId is required" }, { status: 400 });
  }

  const resource = await db.learningResource.findUnique({
    where: { id: body.resourceId.trim() },
  });
  if (!resource) {
    return NextResponse.json({ error: "Learning resource not found" }, { status: 404 });
  }

  const updateData: {
    accessClassification?: string;
    reviewStatus?: string;
    verificationStatus?: string;
    lastVerifiedAt?: Date;
    sourceCategory?: string | null;
    accessRequirements?: string | null;
    reviewedById?: string;
    reviewedAt?: Date;
  } = {};

  if (body.accessClassification) {
    if (!ALLOWED_ACCESS.has(body.accessClassification)) {
      return NextResponse.json({ error: "Invalid accessClassification" }, { status: 400 });
    }
    updateData.accessClassification = body.accessClassification;
  }

  if (body.reviewStatus) {
    if (!ALLOWED_REVIEW.has(body.reviewStatus)) {
      return NextResponse.json({ error: "Invalid reviewStatus" }, { status: 400 });
    }
    updateData.reviewStatus = body.reviewStatus;
    updateData.reviewedById = auth.userId;
    updateData.reviewedAt = new Date();
  }

  if (body.verificationStatus) {
    updateData.verificationStatus = body.verificationStatus;
    if (body.verificationStatus === "VERIFIED") {
      updateData.lastVerifiedAt = new Date();
    }
  }

  if (body.sourceCategory !== undefined) {
    updateData.sourceCategory = body.sourceCategory;
  }

  if (body.accessRequirements !== undefined) {
    updateData.accessRequirements = body.accessRequirements;
  }

  const updated =
    Object.keys(updateData).length > 0
      ? await db.learningResource.update({
          where: { id: resource.id },
          data: updateData,
        })
      : resource;

  if (typeof body.topicId === "string" && body.topicId.trim()) {
    const topic = await db.roadmapTopic.findUnique({
      where: { id: body.topicId.trim() },
      select: { id: true },
    });
    if (!topic) {
      return NextResponse.json({ error: "Roadmap topic not found" }, { status: 404 });
    }
    await db.topicResource.upsert({
      where: {
        topicId_resourceId: {
          topicId: topic.id,
          resourceId: resource.id,
        },
      },
      create: {
        topicId: topic.id,
        resourceId: resource.id,
        recommendedOrder: 1,
      },
      update: {},
    });
  }

  await db.adminAuditLog.create({
    data: {
      actorUserId: auth.userId,
      action: "UPDATE_AND_ATTACH_RESOURCE",
      targetType: "LearningResource",
      targetId: resource.id,
      metadataJson: JSON.stringify({
        topicId: body.topicId ?? null,
        accessClassification: updateData.accessClassification ?? null,
        reviewStatus: updateData.reviewStatus ?? null,
      }),
    },
  });

  return NextResponse.json({ resource: updated });
}

export async function PUT(req: NextRequest) {
  const auth = await requireActiveAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json().catch(() => null)) as {
    title?: string;
    url?: string;
    provider?: string;
    domain?: string;
    resourceType?: string;
    accessClassification?: string;
    description?: string;
    estimatedMinutes?: number | null;
    topicId?: string;
  } | null;

  if (!body?.title?.trim() || !body?.url?.trim() || !body?.provider?.trim() || !body?.domain?.trim()) {
    return NextResponse.json(
      { error: "title, url, provider, and domain are required" },
      { status: 400 }
    );
  }

  const access = body.accessClassification && ALLOWED_ACCESS.has(body.accessClassification)
    ? body.accessClassification
    : "UNVERIFIED";

  const created = await db.learningResource.upsert({
    where: { url: body.url.trim() },
    create: {
      title: body.title.trim(),
      url: body.url.trim(),
      canonicalUrl: body.url.trim(),
      provider: body.provider.trim(),
      domain: body.domain.trim(),
      resourceType: body.resourceType || "ARTICLE",
      accessClassification: access,
      description: body.description?.trim() || body.title.trim(),
      estimatedMinutes: typeof body.estimatedMinutes === "number" ? body.estimatedMinutes : null,
      reviewStatus: "PENDING_REVIEW",
      verificationStatus: "PENDING_REVIEW",
      discoverySource: "MANUAL_CURATED",
    },
    update: {
      title: body.title.trim(),
      provider: body.provider.trim(),
      domain: body.domain.trim(),
      resourceType: body.resourceType || "ARTICLE",
      accessClassification: access,
      description: body.description?.trim() || body.title.trim(),
      estimatedMinutes: typeof body.estimatedMinutes === "number" ? body.estimatedMinutes : null,
    },
  });

  if (body.topicId?.trim()) {
    await db.topicResource.upsert({
      where: {
        topicId_resourceId: {
          topicId: body.topicId.trim(),
          resourceId: created.id,
        },
      },
      create: {
        topicId: body.topicId.trim(),
        resourceId: created.id,
        recommendedOrder: 1,
      },
      update: {},
    });
  }

  await db.adminAuditLog.create({
    data: {
      actorUserId: auth.userId,
      action: "CREATE_OR_UPDATE_RESOURCE",
      targetType: "LearningResource",
      targetId: created.id,
      metadataJson: JSON.stringify({ title: created.title, topicId: body.topicId ?? null }),
    },
  });

  return NextResponse.json({ resource: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireActiveAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  await db.learningResource.delete({ where: { id } });

  await db.adminAuditLog.create({
    data: {
      actorUserId: auth.userId,
      action: "DELETE_RESOURCE",
      targetType: "LearningResource",
      targetId: id,
    },
  });

  return NextResponse.json({ deleted: true });
}
