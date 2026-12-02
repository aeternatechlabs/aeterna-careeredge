import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Clock, Sparkles } from "lucide-react";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { getRoadmapBySlug } from "@/lib/interview/roadmap-catalog";
import { resolveRoadmapContentBySlug } from "@/lib/interview/roadmaps";
import { StudentLayout } from "@/components/layouts/student-layout";
import { CatalogRoadmapViewer } from "@/components/interview/catalog-roadmap-viewer";

export const dynamic = "force-dynamic";

export default async function RoadmapDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await getSession();
  if (!session?.userId) {
    redirect("/login");
  }

  const { slug: rawSlug } = await params;
  const decoded = decodeURIComponent(rawSlug).trim();
  const catalogItem = getRoadmapBySlug(decoded);

  if (!catalogItem) {
    notFound();
  }

  // If the student already has a Prep Kit for this domain/role, open their personalized workspace
  const userKits = await db.interviewPrepKit
    .findMany({
      where: { userId: session.userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, jobTitle: true, domain: true },
    })
    .catch(() => []);

  const existingKit = userKits.find(
    (k) =>
      k.jobTitle.toLowerCase() === catalogItem.title.toLowerCase() ||
      (Boolean(catalogItem.isStarterPathway) &&
        (k.domain || "").toLowerCase() === catalogItem.primaryDomain.toLowerCase())
  );

  if (existingKit) {
    redirect(`/interview-prep?kit=${encodeURIComponent(existingKit.id)}&tab=ROADMAP`);
  }

  const roadmapData =
    catalogItem.availability === "AVAILABLE"
      ? resolveRoadmapContentBySlug(catalogItem.slug)
      : null;

  // Fetch ONLY PUBLISHED resources for this domain/roadmap
  const publishedRows = roadmapData
    ? await db.learningResource
        .findMany({
          where: {
            reviewStatus: "PUBLISHED",
            domain: catalogItem.primaryDomain,
          },
          include: {
            topicLinks: {
              include: {
                topic: { select: { slug: true, topicKey: true } },
              },
            },
          },
        })
        .catch(() => [])
    : [];

  const publishedResources = publishedRows.map((r) => {
    let parsedTags: string[] = [];
    if (r.subtopicsJson) {
      try {
        const arr = JSON.parse(r.subtopicsJson);
        if (Array.isArray(arr)) {
          parsedTags = arr.filter((x): x is string => typeof x === "string");
        }
      } catch {}
    }
    const linkKey = r.topicLinks?.[0]?.topic?.topicKey ?? null;
    const linkSlug = r.topicLinks?.[0]?.topic?.slug ?? null;
    if (linkKey) parsedTags.push(linkKey);
    if (linkSlug) parsedTags.push(linkSlug);

    return {
      id: r.id,
      title: r.title,
      provider: r.provider,
      url: r.url,
      resourceType: r.resourceType,
      accessClassification: r.accessClassification,
      verificationStatus: r.verificationStatus,
      estimatedMinutes: r.estimatedMinutes,
      sourceCategory: r.sourceCategory,
      accessRequirements: r.accessRequirements,
      topicKey: linkKey ?? parsedTags.find((t) => t.includes(":")) ?? null,
      topicSlug: linkSlug ?? parsedTags.find((t) => !t.includes(":")) ?? null,
      topicTags: parsedTags,
    };
  });

  return (
    <StudentLayout userName={session.name || "Student"}>
      <div className="min-h-screen bg-[#FFF8F0]/50 p-4 sm:p-6 md:p-8">
        <div className="max-w-7xl mx-auto">
          {roadmapData ? (
            <CatalogRoadmapViewer
              catalogItem={catalogItem}
              roadmapData={roadmapData}
              publishedResources={publishedResources}
            />
          ) : (
            <div className="max-w-3xl mx-auto rounded-xl border border-[#E6D6CE] bg-white p-6 sm:p-8 space-y-5">
              <Link
                href="/interview-prep"
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D8C5B8] bg-white hover:bg-[#FFF8F0] text-xs font-semibold text-[#2B1B1B]"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#7A0F1F]" />
                <span>Back to Roadmap Library</span>
              </Link>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FFF8F0] border border-[#E6D6CE] px-2.5 py-1 text-xs font-bold text-[#7A0F1F]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Coming Soon</span>
                </span>
                <h1 className="font-heading text-2xl font-bold text-[#2B1B1B]">
                  {catalogItem.title}
                </h1>
                <p className="text-sm text-[#59413F]">{catalogItem.description}</p>
              </div>

              <div className="rounded-lg border border-[#E6D6CE] bg-[#FFF8F0]/60 p-4 space-y-3">
                <p className="text-xs text-[#59413F]">
                  The full interactive topic graph for <strong>{catalogItem.title}</strong> is registered in our catalogue and currently in curation. You can still create a personalized Prep Kit for this role today to practice interview questions, STAR stories, and mock interviews.
                </p>
                <Link
                  href={`/interview-prep?domain=${encodeURIComponent(catalogItem.primaryDomain)}&jobTitle=${encodeURIComponent(catalogItem.title)}`}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#7A0F1F] hover:bg-[#4C0915] text-white text-xs font-bold"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F2B63D]" />
                  <span>Create Personalized Prep Kit</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
