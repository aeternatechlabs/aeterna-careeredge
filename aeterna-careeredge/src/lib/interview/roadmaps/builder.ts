// src/lib/interview/roadmaps/builder.ts
// Compact, domain-specific curriculum builder that expands structured specs into
// validated FlagshipRoadmapData with grouped containers, 2-column subtopic grids,
// prerequisite DAGs, milestones, and practical exercises.

import type {
  FlagshipNodeType,
  FlagshipRoadmapData,
  FlagshipTopicDef,
  RoadmapMilestoneDef,
  TopicGroupDef,
} from "./types";

export interface CompactSubtopicSpec {
  slug: string;
  title: string;
  description: string;
  nodeType?: FlagshipNodeType;
  estimatedMinutes?: number;
  objectives?: string[];
  exercisePrompt?: string;
}

export interface CompactGroupSpec {
  id: string;
  title: string;
  subtitle?: string;
  side: "left" | "right";
  columns?: 1 | 2;
  items: CompactSubtopicSpec[];
}

export interface CompactCoreSpec {
  slug: string;
  title: string;
  description: string;
  difficulty?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  estimatedMinutes?: number;
  objectives?: string[];
  exercisePrompt?: string;
  leftGroup?: CompactGroupSpec;
  rightGroup?: CompactGroupSpec;
  milestone?: {
    title: string;
    description: string;
    ctaLabel: string;
    projectIdeas: string[];
  };
}

export interface CompactPhaseSpec {
  title: string;
  description: string;
  difficulty?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  cores: CompactCoreSpec[];
}

export interface CompactRoadmapSpec {
  slug: string;
  title: string;
  description: string;
  phases: CompactPhaseSpec[];
  faq?: Array<{ q: string; a: string }>;
}

export type SubtopicTuple = [string, string, ("subtopic" | "optional")?];

export interface CompactThreePhaseEntry {
  slug: string;
  title: string;
  desc: string;
  p1: [string, string, SubtopicTuple[], SubtopicTuple[]];
  p2: [string, string, SubtopicTuple[], SubtopicTuple[]];
  p3: [string, string, SubtopicTuple[], SubtopicTuple[]];
}

export function buildCompactThreePhaseRoadmap(entry: CompactThreePhaseEntry): FlagshipRoadmapData {
  const mapGroup = (
    id: string,
    title: string,
    side: "left" | "right",
    coreTitle: string,
    items: SubtopicTuple[]
  ): CompactGroupSpec | undefined =>
    items.length > 0
      ? {
          id,
          title,
          side,
          columns: items.length >= 4 ? 2 : 1,
          items: items.map(([s, t, nt]) => ({
            slug: s,
            title: t,
            description: `Master ${t} within ${coreTitle} for ${entry.title}.`,
            nodeType: nt ?? "subtopic",
          })),
        }
      : undefined;

  return buildStructuredRoadmap({
    slug: entry.slug,
    title: entry.title,
    description: entry.desc,
    phases: [
      {
        title: entry.p1[0],
        description: entry.p1[1],
        cores: [
          {
            slug: `${entry.slug}-foundations`,
            title: entry.p1[0],
            description: entry.p1[1],
            leftGroup: mapGroup("p1-left", "Core Concepts", "left", entry.p1[0], entry.p1[2]),
            rightGroup: mapGroup("p1-right", "Practical Tools", "right", entry.p1[0], entry.p1[3]),
          },
        ],
      },
      {
        title: entry.p2[0],
        description: entry.p2[1],
        cores: [
          {
            slug: `${entry.slug}-applied`,
            title: entry.p2[0],
            description: entry.p2[1],
            leftGroup: mapGroup("p2-left", "Core Workflows", "left", entry.p2[0], entry.p2[2]),
            rightGroup: mapGroup("p2-right", "Ecosystem & Applied", "right", entry.p2[0], entry.p2[3]),
            milestone: {
              title: `${entry.title} Applied Checkpoint`,
              description: `Combine foundational knowledge and applied workflows in a hands-on ${entry.title} project.`,
              ctaLabel: `${entry.title} Project Ideas`,
              projectIdeas: [
                `Build an end-to-end ${entry.title} case study or working prototype`,
                `Document architecture trade-offs, edge cases, and verification steps for ${entry.title}`,
              ],
            },
          },
        ],
      },
      {
        title: entry.p3[0],
        description: entry.p3[1],
        cores: [
          {
            slug: `${entry.slug}-mastery`,
            title: entry.p3[0],
            description: entry.p3[1],
            leftGroup: mapGroup("p3-left", "Advanced Depth", "left", entry.p3[0], entry.p3[2]),
            rightGroup: mapGroup("p3-right", "Production & Quality", "right", entry.p3[0], entry.p3[3]),
          },
        ],
      },
    ],
  });
}

export function buildStructuredRoadmap(spec: CompactRoadmapSpec): FlagshipRoadmapData {
  const phases: FlagshipRoadmapData["phases"] = [];
  const topics: FlagshipTopicDef[] = [];
  const groups: TopicGroupDef[] = [];
  const milestones: RoadmapMilestoneDef[] = [];

  let cursorY = 20;
  let prevCoreKey: string | null = null;
  const usedSlugs = new Set<string>();

  const uniqueSlug = (base: string): string => {
    let candidate = base
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!candidate) candidate = "topic";
    let idx = 2;
    while (usedSlugs.has(candidate)) {
      candidate = `${base}-${idx++}`;
    }
    usedSlugs.add(candidate);
    return candidate;
  };

  spec.phases.forEach((phase, pIdx) => {
    const phaseOrder = pIdx + 1;
    const phaseDiff =
      phase.difficulty ??
      (pIdx === 0 ? "BEGINNER" : pIdx < spec.phases.length - 1 ? "INTERMEDIATE" : "ADVANCED");

    phases.push({
      orderIndex: phaseOrder,
      title: phase.title,
      description: phase.description,
      y: cursorY,
    });
    cursorY += 80;

    phase.cores.forEach((core) => {
      const cSlug = uniqueSlug(core.slug);
      const cKey = `${spec.slug}:${cSlug}`;
      const cDiff = core.difficulty ?? phaseDiff;

      topics.push({
        key: cKey,
        slug: cSlug,
        title: core.title,
        description: core.description,
        phaseIndex: phaseOrder,
        phaseTitle: phase.title,
        nodeType: "core",
        difficulty: cDiff,
        estimatedMinutes: core.estimatedMinutes ?? 50,
        learningObjectives:
          core.objectives && core.objectives.length > 0
            ? core.objectives
            : [
                `Understand core principles of ${core.title}`,
                `Apply ${core.title} in real-world ${spec.title} scenarios`,
              ],
        prerequisites: prevCoreKey ? [prevCoreKey] : [],
        position: { x: 360, y: cursorY },
        side: "center",
        exercisePrompt: core.exercisePrompt,
      });

      const addGroup = (grp: CompactGroupSpec | undefined, side: "left" | "right") => {
        if (!grp || grp.items.length === 0) return 0;
        const cols = grp.columns ?? (grp.items.length >= 4 ? 2 : 1);
        const groupTopicKeys: string[] = [];
        const baseX = side === "left" ? 40 : 660;

        grp.items.forEach((item, idx) => {
          const iSlug = uniqueSlug(item.slug);
          const iKey = `${spec.slug}:${iSlug}`;
          groupTopicKeys.push(iKey);
          const colOffset = cols === 2 ? (idx % 2) * 145 : 0;
          const rowOffset = cols === 2 ? Math.floor(idx / 2) * 84 : idx * 84;

          topics.push({
            key: iKey,
            slug: iSlug,
            title: item.title,
            description: item.description,
            phaseIndex: phaseOrder,
            phaseTitle: phase.title,
            nodeType: item.nodeType ?? "subtopic",
            difficulty: cDiff,
            estimatedMinutes: item.estimatedMinutes ?? 35,
            learningObjectives:
              item.objectives && item.objectives.length > 0
                ? item.objectives
                : [`Learn ${item.title} and how it supports ${core.title}`],
            prerequisites: [cKey],
            position: { x: baseX + colOffset, y: cursorY + rowOffset },
            groupId: `${spec.slug}:${grp.id}`,
            side,
            exercisePrompt: item.exercisePrompt,
          });
        });

        groups.push({
          id: `${spec.slug}:${grp.id}`,
          title: grp.title,
          subtitle: grp.subtitle,
          phaseIndex: phaseOrder,
          anchorTopicKey: cKey,
          side,
          columns: cols,
          topicKeys: groupTopicKeys,
        });

        return cols === 2 ? Math.ceil(grp.items.length / 2) * 84 : grp.items.length * 84;
      };

      const leftH = addGroup(core.leftGroup, "left");
      const rightH = addGroup(core.rightGroup, "right");

      if (core.milestone) {
        milestones.push({
          id: `${spec.slug}:milestone-${cSlug}`,
          phaseIndex: phaseOrder,
          afterTopicKey: cKey,
          title: core.milestone.title,
          description: core.milestone.description,
          ctaLabel: core.milestone.ctaLabel,
          projectIdeas: core.milestone.projectIdeas,
        });
      }

      prevCoreKey = cKey;
      cursorY += Math.max(150, leftH + 40, rightH + 40);
    });
  });

  return {
    slug: spec.slug,
    title: spec.title,
    description: spec.description,
    phases,
    topics,
    groups,
    milestones,
    faq:
      spec.faq ?? [
        {
          q: `How should I follow the ${spec.title} roadmap?`,
          a: `Follow the center spine topics in order from Phase 1 to Phase ${spec.phases.length}. Use the left and right grouped boxes to explore specific tools, techniques, and optional specializations.`,
        },
        {
          q: "Are all topics mandatory?",
          a: "No. Gold center nodes represent core fundamentals. Cream subtopic boxes and optional branches let you tailor your path to your target role.",
        },
      ],
  };
}
