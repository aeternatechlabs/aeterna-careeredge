import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { AdminResourcesClient } from "./admin-resources-client";

export const dynamic = "force-dynamic";

export default async function AdminResourcesPage() {
  const session = await getSession();
  if (!session?.userId) {
    redirect("/login");
  }

  const adminMember = await db.adminMember.findFirst({
    where: { userId: session.userId, isActive: true },
    select: { id: true, role: true },
  });

  if (!adminMember) {
    return (
      <main className="min-h-screen bg-[#FFF8F0] p-8 flex items-center justify-center">
        <div className="max-w-md rounded-xl border border-[#E6D6CE] bg-white p-6 text-center space-y-2">
          <h1 className="text-lg font-bold text-[#2B1B1B]">Admin Access Required</h1>
          <p className="text-xs text-[#59413F]">
            You need an active AdminMember role to review, classify, or attach topic resources.
          </p>
        </div>
      </main>
    );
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

  return (
    <AdminResourcesClient
      initialResources={resources.map((r) => ({
        id: r.id,
        title: r.title,
        provider: r.provider,
        url: r.url,
        domain: r.domain,
        resourceType: r.resourceType,
        accessClassification: r.accessClassification,
        reviewStatus: r.reviewStatus,
        verificationStatus: r.verificationStatus,
        topicLinks: r.topicLinks.map((tl) => tl.topic),
      }))}
      topics={topics}
    />
  );
}
