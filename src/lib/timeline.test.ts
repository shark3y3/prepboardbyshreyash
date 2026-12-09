import { describe, expect, it } from 'vitest';
import { calculateTimelineSegments, timelineInsights } from './timeline';
import type { Quiz, QuizAttempt } from '../types';

const quiz: Quiz = {
  id: 'test',
  title: 'Test',
  category: 'Test',
  durationMinutes: 10,
  questions: [
    { id: 'a', prompt: 'A', options: ['x', 'y'], answer: 0, explanation: '', section: 'One' },
    { id: 'b', prompt: 'B', options: ['x', 'y'], answer: 1, explanation: '', section: 'One' },
    { id: 'c', prompt: 'C', options: ['x', 'y'], answer: 0, explanation: '', section: 'One' },
  ],
};

const attempt: QuizAttempt = {
  id: 'attempt',
  quizId: 'test',
  submittedAt: '2026-01-01',
  answers: { a: 0, b: 0 },
  durationSeconds: 30,
  score: 1,
  total: 3,
  questionTimes: { a: 8, b: 4, c: 19 },
};

describe('quiz timeline', () => {
  it('creates proportional, ordered segments', () => {
    const segments = calculateTimelineSegments(quiz, attempt);
    expect(segments.map((segment) => segment.status)).toEqual(['correct', 'wrong', 'skipped']);
    expect(segments[1]?.startSeconds).toBe(8);
    expect(segments[2]?.endSeconds).toBe(31);
  });

  it('finds useful replay insights', () => {
    const insights = timelineInsights(calculateTimelineSegments(quiz, attempt));
    expect(insights.slowest?.questionNumber).toBe(3);
    expect(insights.fastestCorrect?.questionNumber).toBe(1);
    expect(insights.rushed.map((segment) => segment.questionNumber)).toEqual([2]);
    expect(insights.ranOutAt?.questionNumber).toBe(3);
  });
});
