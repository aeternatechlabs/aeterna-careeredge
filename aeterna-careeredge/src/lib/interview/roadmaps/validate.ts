// src/lib/interview/roadmaps/validate.ts
import type { FlagshipRoadmapData } from "./types";

export interface RoadmapValidationIssue {
  roadmapSlug: string;
  message: string;
}

export function validateRoadmapData(roadmap: FlagshipRoadmapData): RoadmapValidationIssue[] {
  const issues: RoadmapValidationIssue[] = [];
  const keys = new Set<string>();
  const slugs = new Set<string>();

  for (const topic of roadmap.topics) {
    if (keys.has(topic.key)) {
      issues.push({ roadmapSlug: roadmap.slug, message: `Duplicate topic key: ${topic.key}` });
    }
    keys.add(topic.key);

    if (slugs.has(topic.slug)) {
      issues.push({ roadmapSlug: roadmap.slug, message: `Duplicate topic slug: ${topic.slug}` });
    }
    slugs.add(topic.slug);
  }

  for (const topic of roadmap.topics) {
    for (const prereq of topic.prerequisites) {
      if (!keys.has(prereq)) {
        issues.push({
          roadmapSlug: roadmap.slug,
          message: `Topic "${topic.key}" references missing prerequisite "${prereq}"`,
        });
      }
      if (prereq === topic.key) {
        issues.push({
          roadmapSlug: roadmap.slug,
          message: `Topic "${topic.key}" references itself as a prerequisite`,
        });
      }
    }
  }

  // DFS cycle detection on prerequisite graph
  const adj = new Map<string, string[]>();
  for (const topic of roadmap.topics) {
    adj.set(topic.key, topic.prerequisites);
  }
  const state = new Map<string, "visiting" | "visited">();
  const hasCycle = (node: string): boolean => {
    const s = state.get(node);
    if (s === "visiting") return true;
    if (s === "visited") return false;
    state.set(node, "visiting");
    for (const next of adj.get(node) ?? []) {
      if (hasCycle(next)) return true;
    }
    state.set(node, "visited");
    return false;
  };
  for (const topic of roadmap.topics) {
    if (hasCycle(topic.key)) {
      issues.push({
        roadmapSlug: roadmap.slug,
        message: `Circular prerequisite dependency detected involving "${topic.key}"`,
      });
      break;
    }
  }

  if (roadmap.groups) {
    for (const group of roadmap.groups) {
      if (group.anchorTopicKey && !keys.has(group.anchorTopicKey)) {
        issues.push({
          roadmapSlug: roadmap.slug,
          message: `Group "${group.id}" anchor "${group.anchorTopicKey}" does not exist`,
        });
      }
      for (const tk of group.topicKeys) {
        if (!keys.has(tk)) {
          issues.push({
            roadmapSlug: roadmap.slug,
            message: `Group "${group.id}" references missing topic "${tk}"`,
          });
        }
      }
    }
  }

  return issues;
}
