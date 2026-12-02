// src/lib/interview/roadmaps/index.ts
// Unified roadmap resolver for Flagship roadmaps, Full-Stack Developer, and 17 Domain Starter Pathways

import { ACADEMIC_DOMAINS } from "@/lib/constants/domains";
import { getDomainRoadmapTemplate } from "@/lib/interview/templates/domain-roadmaps";
import {
  FULL_STACK_PHASES,
  FULL_STACK_ROADMAP_META,
} from "@/lib/interview/templates/full-stack-developer";
import { getRoadmapBySlug } from "@/lib/interview/roadmap-catalog";
import { FLAGSHIP_ROADMAPS } from "./flagship-roadmaps";
import { enrichFlagshipRoadmap } from "./flagship-enrichment";
import { WEB_AND_LANGUAGE_ROADMAPS } from "./domains/web-and-languages";
import { DATA_AI_CLOUD_SEC_ROADMAPS } from "./domains/data-ai-cloud-sec";
import { MOBILE_QA_CS_ARCH_ROADMAPS } from "./domains/mobile-qa-cs-arch";
import { BUSINESS_DESIGN_ACADEMIC_ROADMAPS } from "./domains/business-design-academic";
import type { FlagshipRoadmapData, FlagshipTopicDef } from "./types";

export type {
  FlagshipRoadmapData,
  FlagshipTopicDef,
  FlagshipNodeType,
  TopicGroupDef,
  RoadmapMilestoneDef,
} from "./types";

const DOMAIN_ROADMAP_REGISTRY: Record<string, FlagshipRoadmapData> = {
  ...WEB_AND_LANGUAGE_ROADMAPS,
  ...DATA_AI_CLOUD_SEC_ROADMAPS,
  ...MOBILE_QA_CS_ARCH_ROADMAPS,
  ...BUSINESS_DESIGN_ACADEMIC_ROADMAPS,
};

export function resolveRoadmapContentBySlug(
  slugOrDomain: string
): FlagshipRoadmapData | null {
  const normalized = slugOrDomain.trim().toLowerCase();

  // 1. Flagship explicitly positioned roadmaps (enriched with grouped containers & milestones)
  if (FLAGSHIP_ROADMAPS[normalized]) {
    return enrichFlagshipRoadmap(FLAGSHIP_ROADMAPS[normalized]);
  }

  // 2. Domain-specific structured roadmaps across all 151 catalogue entries
  if (DOMAIN_ROADMAP_REGISTRY[normalized]) {
    return DOMAIN_ROADMAP_REGISTRY[normalized];
  }

  // 2. Full-Stack Developer 10-phase roadmap
  if (normalized === FULL_STACK_ROADMAP_META.slug) {
    const phases: FlagshipRoadmapData["phases"] = [];
    const topics: FlagshipTopicDef[] = [];
    let cursorY = 20;

    for (const ph of FULL_STACK_PHASES) {
      phases.push({
        orderIndex: ph.orderIndex,
        title: ph.title,
        description: ph.description,
        y: cursorY,
      });
      cursorY += 76;

      ph.topics.forEach((t, idx) => {
        const col = idx === 0 ? 360 : idx % 2 === 1 ? 60 : 660;
        const rowOffset = idx === 0 ? 0 : Math.floor((idx + 1) / 2) * 145;
        topics.push({
          key: `${FULL_STACK_ROADMAP_META.slug}:${t.slug}`,
          slug: t.slug,
          title: t.title,
          description: t.overview,
          phaseIndex: ph.orderIndex,
          phaseTitle: ph.title,
          nodeType:
            t.priority === "ESSENTIAL"
              ? "core"
              : t.priority === "OPTIONAL"
                ? "optional"
                : "subtopic",
          difficulty: t.difficulty,
          estimatedMinutes: t.estimatedMinutes,
          learningObjectives: t.learningOutcomes,
          prerequisites: t.prerequisiteSlugs.map(
            (s) => `${FULL_STACK_ROADMAP_META.slug}:${s}`
          ),
          position: { x: col, y: cursorY + rowOffset },
        });
      });

      const rows = Math.max(1, Math.ceil((ph.topics.length + 1) / 2));
      cursorY += rows * 145 + 48;
    }

    return {
      slug: FULL_STACK_ROADMAP_META.slug,
      title: "Full Stack Developer",
      description: FULL_STACK_ROADMAP_META.description,
      phases,
      topics,
      faq: [
        {
          q: "How long does this roadmap take?",
          a: "It is organized into 10 progressive phases. Focus on one phase at a time and attach proof items as you build projects.",
        },
      ],
    };
  }

  // 3. Any of the 17 ACADEMIC_DOMAINS starter pathways
  const matchedDomain = ACADEMIC_DOMAINS.find((d) => {
    const tpl = getDomainRoadmapTemplate(d);
    return (
      d.toLowerCase() === normalized ||
      (tpl?.slug && tpl.slug.toLowerCase() === normalized)
    );
  });

  if (matchedDomain) {
    const tpl = getDomainRoadmapTemplate(matchedDomain);
    if (!tpl) return null;

    const phases: FlagshipRoadmapData["phases"] = [];
    const topics: FlagshipTopicDef[] = [];
    let cursorY = 20;

    for (const ph of tpl.phases) {
      phases.push({
        orderIndex: ph.orderIndex,
        title: ph.title,
        description: ph.description,
        y: cursorY,
      });
      cursorY += 76;

      ph.topics.forEach((t, idx) => {
        const x = idx % 2 === 0 ? 360 : 60;
        const y = cursorY + (idx > 0 ? 135 : 0);
        topics.push({
          key: `${tpl.slug}:${t.slug}`,
          slug: t.slug,
          title: t.title,
          description: t.overview,
          phaseIndex: ph.orderIndex,
          phaseTitle: ph.title,
          nodeType:
            t.priority === "ESSENTIAL"
              ? "core"
              : t.priority === "OPTIONAL"
                ? "optional"
                : "subtopic",
          difficulty: t.difficulty,
          estimatedMinutes: t.estimatedMinutes,
          learningObjectives: t.learningOutcomes,
          prerequisites: t.prerequisiteSlugs.map((s) => `${tpl.slug}:${s}`),
          position: { x, y },
        });
      });

      cursorY += (ph.topics.length > 1 ? 290 : 155) + 40;
    }

    return {
      slug: tpl.slug,
      title: `${tpl.domain} Starter`,
      description: tpl.description,
      phases,
      topics,
      faq: [
        {
          q: "Is this a complete domain curriculum?",
          a: "This is an honest 3-phase starter pathway designed to prepare you for core domain interviews. Personalize it into a Prep Kit to track progress and practice STAR stories.",
        },
      ],
    };
  }

  // 4. Any remaining catalogue roadmap: build a structured 3-phase, 8-topic pathway
  const catalogEntry = getRoadmapBySlug(normalized);
  if (catalogEntry) {
    const s = catalogEntry.slug;
    const t = catalogEntry.title;
    const cat = catalogEntry.categories[0] || catalogEntry.primaryDomain;
    const diff = catalogEntry.difficulty || "INTERMEDIATE";

    const topics: FlagshipTopicDef[] = [
      {
        key: `${s}:core-foundations`,
        slug: "core-foundations",
        title: `${t} Fundamentals`,
        description: `Core concepts, terminology, and mental models for ${t}.`,
        phaseIndex: 1,
        phaseTitle: "Phase 1 — Foundations",
        nodeType: "core",
        difficulty: "BEGINNER",
        estimatedMinutes: 45,
        learningObjectives: [
          `Explain the core principles and real-world use cases of ${t}`,
          `Set up a clean starter environment or workflow for ${cat}`,
        ],
        prerequisites: [],
        position: { x: 360, y: 95 },
      },
      {
        key: `${s}:key-terminology`,
        slug: "key-terminology",
        title: "Core Building Blocks & Syntax",
        description: `Essential primitives, patterns, and foundational rules used daily in ${t}.`,
        phaseIndex: 1,
        phaseTitle: "Phase 1 — Foundations",
        nodeType: "subtopic",
        difficulty: "BEGINNER",
        estimatedMinutes: 45,
        learningObjectives: [`Apply standard ${t} building blocks accurately`],
        prerequisites: [`${s}:core-foundations`],
        position: { x: 660, y: 95 },
      },
      {
        key: `${s}:tooling-workflow`,
        slug: "tooling-workflow",
        title: "Tooling & Best Practices",
        description: `Standard tools, conventions, and quality checks used by ${t} teams.`,
        phaseIndex: 1,
        phaseTitle: "Phase 1 — Foundations",
        nodeType: "optional",
        difficulty: "BEGINNER",
        estimatedMinutes: 35,
        learningObjectives: [`Follow industry conventions and debugging workflows for ${t}`],
        prerequisites: [`${s}:core-foundations`],
        position: { x: 660, y: 210 },
      },
      {
        key: `${s}:applied-architecture`,
        slug: "applied-architecture",
        title: `Applied ${t} Workflows`,
        description: `Building real features, analyses, or deliverables using ${t} principles.`,
        phaseIndex: 2,
        phaseTitle: "Phase 2 — Core Practice",
        nodeType: "core",
        difficulty: diff,
        estimatedMinutes: 60,
        learningObjectives: [
          `Structure end-to-end solutions in ${t}`,
          `Evaluate common tradeoffs and edge cases`,
        ],
        prerequisites: [`${s}:core-foundations`],
        position: { x: 360, y: 420 },
      },
      {
        key: `${s}:error-handling-quality`,
        slug: "error-handling-quality",
        title: "Testing, Validation & Reliability",
        description: `Verifying correctness, handling edge cases, and preventing common pitfalls in ${t}.`,
        phaseIndex: 2,
        phaseTitle: "Phase 2 — Core Practice",
        nodeType: "subtopic",
        difficulty: diff,
        estimatedMinutes: 50,
        learningObjectives: [`Write repeatable checks and diagnose failures in ${t}`],
        prerequisites: [`${s}:applied-architecture`],
        position: { x: 660, y: 420 },
      },
      {
        key: `${s}:performance-security`,
        slug: "performance-security",
        title: "Optimization & Risk Controls",
        description: `Improving efficiency, maintainability, and security/compliance in ${t}.`,
        phaseIndex: 2,
        phaseTitle: "Phase 2 — Core Practice",
        nodeType: "optional",
        difficulty: diff,
        estimatedMinutes: 45,
        learningObjectives: [`Identify bottlenecks and apply practical safeguards`],
        prerequisites: [`${s}:applied-architecture`],
        position: { x: 660, y: 535 },
      },
      {
        key: `${s}:real-world-projects`,
        slug: "real-world-projects",
        title: `Portfolio Project & Case Study`,
        description: `Ship a complete, verifiable ${t} project to demonstrate practical skill.`,
        phaseIndex: 3,
        phaseTitle: "Phase 3 — Interview & Portfolio Readiness",
        nodeType: "core",
        difficulty: diff,
        estimatedMinutes: 90,
        learningObjectives: [
          `Deliver a documented ${t} project with measurable outcomes`,
          `Explain your design decisions clearly`,
        ],
        prerequisites: [`${s}:applied-architecture`],
        position: { x: 360, y: 740 },
      },
      {
        key: `${s}:interview-scenarios`,
        slug: "interview-scenarios",
        title: `${t} Interview Walkthroughs`,
        description: `Answering role-specific technical, scenario, and behavioral questions with proof.`,
        phaseIndex: 3,
        phaseTitle: "Phase 3 — Interview & Portfolio Readiness",
        nodeType: "core",
        difficulty: diff,
        estimatedMinutes: 60,
        learningObjectives: [
          `Present structured STAR stories grounded in your ${t} work`,
          `Handle follow-up tradeoff questions confidently`,
        ],
        prerequisites: [`${s}:real-world-projects`],
        position: { x: 360, y: 880 },
      },
    ];

    return {
      slug: s,
      title: t,
      description: catalogEntry.description,
      phases: [
        { orderIndex: 1, title: "Phase 1 — Foundations", description: `Core fundamentals for ${t}.`, y: 20 },
        { orderIndex: 2, title: "Phase 2 — Core Practice", description: `Applied workflows, quality, and optimization.`, y: 345 },
        { orderIndex: 3, title: "Phase 3 — Interview & Portfolio Readiness", description: `Projects and interview scenarios.`, y: 665 },
      ],
      topics,
      faq: [
        {
          q: `How should I prepare for ${t} interviews?`,
          a: `Work through the core spine top to bottom, build one verifiable project, and personalize this roadmap into a Prep Kit to practice STAR stories.`,
        },
        {
          q: "Where do topic resources come from?",
          a: "Topic resources come from our pre-stored, admin-reviewed catalogue. Topics without published links yet show an honest empty state.",
        },
      ],
    };
  }

  return null;
}
