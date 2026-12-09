import type { ConstellationEdge } from '../data/constellation';
import type { Problem, ProblemStatus, Quiz, QuizAttempt } from '../types';

const difficultyWeights = { Easy: 1, Medium: 2, Hard: 3 } as const;
const unlockThreshold = 40;
const freshnessDays = 14;
const recencyDecayDays = 30;

export interface TopicStrengthInput {
  problems: Problem[];
  statuses: Record<string, ProblemStatus | undefined>;
  attempts: QuizAttempt[];
  quizzes: Quiz[];
  matchingCategories: string[];
  lastPractised?: string;
  now?: Date;
}

export interface TopicStrength {
  score: number;
  solved: number;
  total: number;
  weightedSolved: number;
  weightedTotal: number;
  mockAccuracy: number;
  recency: number;
  lastPractised?: string;
}

export type StrengthLevel = 'not-started' | 'weak' | 'building' | 'strong';

export function calculateTopicStrength(input: TopicStrengthInput): TopicStrength {
  const { problems: topicProblems, statuses, attempts, quizzes, matchingCategories } = input;
  const total = topicProblems.length;
  const solvedProblems = topicProblems.filter((problem) => statuses[problem.id] === 'solved');
  const weightedTotal = topicProblems.reduce(
    (sum, problem) => sum + difficultyWeights[problem.difficulty],
    0,
  );
  const weightedSolved = solvedProblems.reduce(
    (sum, problem) => sum + difficultyWeights[problem.difficulty],
    0,
  );
  const matchedQuizIds = new Set(
    quizzes.filter((quiz) => matchingCategories.includes(quiz.category)).map((quiz) => quiz.id),
  );
  const matchingAttempts = attempts.filter((attempt) => matchedQuizIds.has(attempt.quizId));
  const attemptedQuestions = matchingAttempts.reduce(
    (sum, attempt) => sum + Math.max(0, attempt.total),
    0,
  );
  const correctQuestions = matchingAttempts.reduce(
    (sum, attempt) => sum + Math.max(0, Math.min(attempt.score, attempt.total)),
    0,
  );
  const mockAccuracy = attemptedQuestions ? (correctQuestions / attemptedQuestions) * 100 : 0;
  const recency = calculateRecency(input.lastPractised, input.now ?? new Date());
  const solvedRatio = weightedTotal ? (weightedSolved / weightedTotal) * 100 : 0;
  const score =
    total === 0 ? 0 : Math.round(solvedRatio * 0.6 + mockAccuracy * 0.25 + recency * 0.15);

  return {
    score: Math.max(0, Math.min(100, score)),
    solved: solvedProblems.length,
    total,
    weightedSolved,
    weightedTotal,
    mockAccuracy: Math.round(mockAccuracy),
    recency,
    lastPractised: input.lastPractised,
  };
}

function calculateRecency(lastPractised: string | undefined, now: Date): number {
  if (!lastPractised) return 0;
  const timestamp = Date.parse(lastPractised);
  if (!Number.isFinite(timestamp)) return 0;
  const daysSince = Math.max(0, (now.getTime() - timestamp) / 86_400_000);
  if (daysSince <= freshnessDays) return 100;
  return Math.max(0, Math.round(100 - ((daysSince - freshnessDays) / recencyDecayDays) * 100));
}

export function strengthLevel(score: number): StrengthLevel {
  if (score <= 0) return 'not-started';
  if (score < unlockThreshold) return 'weak';
  if (score < 70) return 'building';
  return 'strong';
}

export function isEdgeUnlocked(
  edge: ConstellationEdge,
  strengths: Record<string, number>,
): boolean {
  return (strengths[edge.from] ?? 0) >= unlockThreshold;
}

export function isTopicUnlocked(
  topic: string,
  edges: ConstellationEdge[],
  strengths: Record<string, number>,
): boolean {
  const prerequisites = edges.filter((edge) => edge.to === topic);
  return (
    prerequisites.length === 0 || prerequisites.every((edge) => isEdgeUnlocked(edge, strengths))
  );
}

export function isTopicLocked(
  topic: string,
  edges: ConstellationEdge[],
  strengths: Record<string, number>,
): boolean {
  return !isTopicUnlocked(topic, edges, strengths);
}
