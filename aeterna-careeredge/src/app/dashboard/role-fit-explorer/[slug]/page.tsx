import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, CircleAlert } from "lucide-react";
import { getSession } from "@/lib/session";
import { StudentLayout } from "@/components/layouts/student-layout";
import { CAREER_ROLES_CATALOG } from "@/lib/role-fit/catalog";
import { loadUserProfileAnalysisInput } from "@/lib/role-fit/profile-loader";
import { scoreRolesForProfile } from "@/lib/role-fit/scoring";

export const dynamic = "force-dynamic";

export default async function RoleFitDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await getSession();
  if (!session?.userId) redirect("/login");

  const { slug } = await params;
  const role = CAREER_ROLES_CATALOG.find((r) => r.slug === slug);
  if (!role) notFound();

  const profileInput = await loadUserProfileAnalysisInput(session.userId);
  const assessment = scoreRolesForProfile(profileInput).find((a) => a.role.slug === role.slug)!;
  const relatedRoles = CAREER_ROLES_CATALOG.filter((r) => role.relatedSlugs.includes(r.slug));

  return (
    <StudentLayout userName={session.name || "Student"}>
      <div className="min-h-screen bg-[#FFFDFB] px-4 py-6 sm:px-8 sm:py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/dashboard/role-fit-explorer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#59413F] hover:text-[#7A0F1F]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Role Fit Explorer
            </Link>
            {role.roadmapSlug && (
              <Link
                href={`/interview-prep/roadmaps/${encodeURIComponent(role.roadmapSlug)}`}
                className="min-h-[38px] px-4 rounded-xl bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Open Learning Roadmap
              </Link>
            )}
          </div>

          <header className="rounded-xl border border-[#E6D6CE] bg-white p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-md bg-[#FAF6F2] border border-[#E6D6CE] px-2.5 py-0.5 text-[11px] font-semibold text-[#59413F]">
                {role.category}
              </span>
              <span className="rounded-md bg-emerald-50 text-emerald-800 px-2.5 py-0.5 text-xs font-bold">
                {assessment.fitPercent}% Estimated Alignment • {assessment.fitBand}
              </span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#2B1B1B]">
              {role.title}
            </h1>
            <p className="text-sm text-[#59413F] leading-relaxed">{role.overview}</p>
            <p className="text-xs text-[#765F5D]">
              Estimate based on your current CareerEdge profile; not a hiring probability.
            </p>
          </header>

          {/* Skill Gap Analysis */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-3">
              <h2 className="font-heading text-sm font-bold text-[#2B1B1B] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                Matched Skills ({assessment.strongMatches.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {assessment.strongMatches.length > 0 ? (
                  assessment.strongMatches.map((s) => (
                    <span key={s} className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-900">
                      {s}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-[#59413F]">No required skills matched in your profile yet.</p>
                )}
              </div>
              <p className="text-xs text-[#59413F] pt-1">{assessment.educationRelevance}</p>
            </div>

            <div className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-3">
              <h2 className="font-heading text-sm font-bold text-[#2B1B1B] inline-flex items-center gap-1.5">
                <CircleAlert className="w-4 h-4 text-amber-700" />
                Skill Gaps to Build ({assessment.missingSkills.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {assessment.missingSkills.length > 0 ? (
                  assessment.missingSkills.map((s) => (
                    <span key={s} className="rounded-lg bg-[#FAF6F2] border border-[#E6D6CE] px-2.5 py-1 text-xs font-medium text-[#2B1B1B]">
                      {s}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-emerald-800">All listed technical skills are present in your profile.</p>
                )}
              </div>
              <p className="text-xs text-[#59413F] pt-1">{assessment.experienceRelevance}</p>
            </div>
          </section>

          {/* Role Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-2.5">
              <h2 className="font-heading text-sm font-bold text-[#2B1B1B]">What You Do</h2>
              <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#59413F]">
                {role.whatYouDo.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </section>

            <section className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-2.5">
              <h2 className="font-heading text-sm font-bold text-[#2B1B1B]">Relevant Portfolio Projects</h2>
              <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#59413F]">
                {role.relevantProjects.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </section>

            <section className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-2.5">
              <h2 className="font-heading text-sm font-bold text-[#2B1B1B]">Soft Skills &amp; Tools</h2>
              <p className="text-xs text-[#59413F]">
                <strong className="text-[#2B1B1B]">Soft Skills:</strong> {role.softSkills.join(", ")}
              </p>
              <p className="text-xs text-[#59413F]">
                <strong className="text-[#2B1B1B]">Tools &amp; Tech:</strong> {role.toolsAndTech.join(", ")}
              </p>
              <p className="text-xs text-[#59413F]">
                <strong className="text-[#2B1B1B]">Education:</strong> {role.educationBackground}
              </p>
            </section>

            <section className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-2.5">
              <h2 className="font-heading text-sm font-bold text-[#2B1B1B]">Career Progression &amp; Next Steps</h2>
              <p className="text-xs font-medium text-[#2B1B1B]">
                {role.careerProgression.join(" → ")}
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[#59413F]">
                {assessment.recommendedNextSteps.map((step) => <li key={step}>{step}</li>)}
              </ul>
            </section>
          </div>

          {/* Related Roles */}
          {relatedRoles.length > 0 && (
            <section className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-3">
              <h2 className="font-heading text-sm font-bold text-[#2B1B1B]">Related Roles</h2>
              <div className="flex flex-wrap gap-2">
                {relatedRoles.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/dashboard/role-fit-explorer/${encodeURIComponent(rel.slug)}`}
                    className="rounded-xl border border-[#D8C5B8] hover:border-[#7A0F1F] px-3.5 py-2 text-xs font-semibold text-[#2B1B1B] inline-flex items-center gap-1.5"
                  >
                    {rel.title} <ArrowRight className="w-3.5 h-3.5 text-[#7A0F1F]" />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
