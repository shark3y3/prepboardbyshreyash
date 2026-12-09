import { constellationEdges, constellationNodes, topicOrder } from '../data/constellation';
import { problems as allProblems } from '../data/problems';
import { quizzes } from '../data/quizzes';
import type { Problem, ProblemStatus, QuizAttempt } from '../types';
import { calculateTopicStrength, isTopicUnlocked, type TopicStrength } from './strength';

export interface ConstellationProgress {
  strengths: Record<string, TopicStrength>;
  problemGroups: Record<string, Problem[]>;
  solvedByTopic: Record<string, number>;
}

export function calculateConstellationProgress(
  statuses: Record<string, ProblemStatus | undefined>,
  attempts: QuizAttempt[],
  topicLastPractised: Record<string, string>,
  now = new Date(),
): ConstellationProgress {
  const strengths: Record<string, TopicStrength> = {};
  const problemGroups: Record<string, Problem[]> = {};
  const solvedByTopic: Record<string, number> = {};

  for (const node of constellationNodes) {
    const topicProblems = allProblems.filter((problem) => problem.topic === node.topic);
    const strength = calculateTopicStrength({
      problems: topicProblems,
      statuses,
      attempts,
      quizzes,
      matchingCategories: node.quizCategories,
      lastPractised: topicLastPractised[node.topic],
      now,
    });
    strengths[node.topic] = strength;
    problemGroups[node.topic] = topicProblems;
    solvedByTopic[node.topic] = strength.solved;
  }

  return { strengths, problemGroups, solvedByTopic };
}

export interface NextTopicRecommendation {
  topic: string;
  strength: TopicStrength;
  unlocks?: string;
}

export function recommendNextTopic(
  progress: ConstellationProgress,
): NextTopicRecommendation | null {
  const strengthValues = Object.fromEntries(
    Object.entries(progress.strengths).map(([topic, value]) => [topic, value.score]),
  );
  const next = topicOrder
    .filter((topic) => isTopicUnlocked(topic, constellationEdges, strengthValues))
    .sort((left, right) => {
      const scoreDelta =
        (progress.strengths[left]?.score ?? 0) - (progress.strengths[right]?.score ?? 0);
      return scoreDelta || topicOrder.indexOf(left) - topicOrder.indexOf(right);
    })[0];
  if (!next) return null;

  const strength = progress.strengths[next];
  const unlocks = constellationEdges.find(
    (edge) => edge.from === next && (strengthValues[edge.to] ?? 0) < 40,
  )?.to;
  return { topic: next, strength, unlocks };
}

export function getTopicProblems(progress: ConstellationProgress, topic: string): Problem[] {
  return progress.problemGroups[topic] ?? [];
}
