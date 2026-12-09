import { describe, expect, it } from 'vitest';
import { constellationEdges } from '../data/constellation';
import { calculateTopicStrength, isEdgeUnlocked, isTopicUnlocked } from './strength';
import type { Problem, Quiz, QuizAttempt } from '../types';

const problems: Problem[] = [
  { id: 'easy', title: 'Easy', topic: 'Arrays', difficulty: 'Easy', tags: [], url: '' },
  { id: 'hard', title: 'Hard', topic: 'Arrays', difficulty: 'Hard', tags: [], url: '' },
];
const quizzes: Quiz[] = [
  { id: 'quant', title: 'Quant', category: 'Quant', durationMinutes: 10, questions: [] },
];
const attempts: QuizAttempt[] = [
  {
    id: 'attempt',
    quizId: 'quant',
    submittedAt: '2025-01-01T00:00:00.000Z',
    answers: {},
    durationSeconds: 100,
    score: 8,
    total: 10,
  },
];

describe('topic strength', () => {
  it('weights solved problems by difficulty and combines all three factors', () => {
    const result = calculateTopicStrength({
      problems,
      statuses: { easy: 'solved' },
      attempts,
      quizzes,
      matchingCategories: ['Quant'],
      lastPractised: '2025-01-01T00:00:00.000Z',
      now: new Date('2025-01-02T00:00:00.000Z'),
    });

    expect(result.weightedSolved).toBe(1);
    expect(result.weightedTotal).toBe(4);
    expect(result.mockAccuracy).toBe(80);
    expect(result.recency).toBe(100);
    expect(result.score).toBe(50);
  });

  it('decays recency only after fourteen days', () => {
    const input = {
      problems,
      statuses: {},
      attempts: [],
      quizzes: [],
      matchingCategories: [],
      now: new Date('2025-02-01T00:00:00.000Z'),
    };

    expect(
      calculateTopicStrength({
        ...input,
        lastPractised: '2025-01-18T00:00:00.000Z',
      }).recency,
    ).toBe(100);
    expect(
      calculateTopicStrength({
        ...input,
        lastPractised: '2025-01-03T00:00:00.000Z',
      }).recency,
    ).toBe(50);
  });

  it('returns zero for topics with no problems or invalid practice dates', () => {
    expect(
      calculateTopicStrength({
        problems: [],
        statuses: {},
        attempts,
        quizzes,
        matchingCategories: ['Quant'],
        lastPractised: 'not-a-date',
        now: new Date('2025-01-01T00:00:00.000Z'),
      }).score,
    ).toBe(0);
    expect(
      calculateTopicStrength({
        problems,
        statuses: {},
        attempts: [],
        quizzes: [],
        matchingCategories: [],
        lastPractised: 'not-a-date',
        now: new Date('2025-01-01T00:00:00.000Z'),
      }).recency,
    ).toBe(0);
  });

  it('unlocks an edge at 40 percent and locks a topic until all prerequisites are ready', () => {
    const strengths = { Arrays: 40, 'Sorting and Searching': 39 };
    const arraysEdge = constellationEdges.find(
      (edge) => edge.from === 'Arrays' && edge.to === 'Hashing',
    );
    const sortingEdge = constellationEdges.find(
      (edge) => edge.from === 'Sorting and Searching' && edge.to === 'Greedy',
    );

    expect(arraysEdge).toBeDefined();
    expect(sortingEdge).toBeDefined();
    expect(isEdgeUnlocked(arraysEdge!, strengths)).toBe(true);
    expect(isEdgeUnlocked(sortingEdge!, strengths)).toBe(false);
    expect(isTopicUnlocked('Hashing', constellationEdges, strengths)).toBe(true);
    expect(isTopicUnlocked('Greedy', constellationEdges, strengths)).toBe(false);
    expect(isTopicUnlocked('Arrays', constellationEdges, {})).toBe(true);
  });
});
