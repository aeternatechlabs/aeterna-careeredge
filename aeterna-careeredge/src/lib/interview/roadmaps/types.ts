// src/lib/interview/roadmaps/types.ts
// Explicit-position, data-driven roadmap model supporting grouped containers,
// two-column subtopic grids, milestone callouts, and prerequisite DAGs.

export type FlagshipNodeType = "core" | "subtopic" | "optional";

export interface FlagshipTopicDef {
  key: string;
  slug: string;
  title: string;
  description: string;
  phaseIndex: number;
  phaseTitle: string;
  nodeType: FlagshipNodeType;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  estimatedMinutes: number;
  learningObjectives: string[];
  prerequisites: string[]; // topic keys
  position: { x: number; y: number };
  groupId?: string;
  side?: "left" | "right" | "center";
  exercisePrompt?: string;
}

export interface TopicGroupDef {
  id: string;
  title: string;
  subtitle?: string;
  phaseIndex: number;
  anchorTopicKey?: string;
  side: "left" | "right" | "center";
  columns?: 1 | 2;
  topicKeys: string[];
}

export interface RoadmapMilestoneDef {
  id: string;
  phaseIndex: number;
  afterTopicKey?: string;
  title: string;
  description: string;
  ctaLabel: string;
  projectIdeas: string[];
}

export interface FlagshipRoadmapData {
  slug: string;
  title: string;
  description: string;
  phases: Array<{
    orderIndex: number;
    title: string;
    description: string;
    y: number;
  }>;
  topics: FlagshipTopicDef[];
  groups?: TopicGroupDef[];
  milestones?: RoadmapMilestoneDef[];
  faq: Array<{ q: string; a: string }>;
}
