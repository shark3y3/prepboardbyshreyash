import { describe, expect, it } from 'vitest';
import { calculateReadiness, calculateStreak, scoreQuiz } from './metrics';
import type { Problem, QuizAttempt, StudyTask } from '../types';

const problems: Problem[] = [
  { id: 'one', title: 'One', topic: 'Arrays', difficulty: 'Easy', tags: [], url: '#' },
  { id: 'two', title: 'Two', topic: 'Arrays', difficulty: 'Medium', tags: [], url: '#' },
];

describe('calculateReadiness', () => {
  it('weights solved problems, test accuracy, and planner completion', () => {
    const attempts: QuizAttempt[] = [
      {
        id: 'test',
        quizId: 'quant',
        submittedAt: '2026-01-03T10:00:00.000Z',
        answers: { q1: 0, q2: 1 },
        durationSeconds: 30,
        score: 1,
        total: 2,
      },
    ];
    const tasks: StudyTask[] = [
      { id: 'done', title: 'Review', date: '2026-01-03', durationMinutes: 30, done: true },
      { id: 'todo', title: 'Practice', date: '2026-01-03', durationMinutes: 30, done: false },
    ];
    expect(calculateReadiness(problems, { one: 'solved' }, attempts, tasks)).toBe(50);
  });

  it('returns zero for no problems and clamps out-of-range completion', () => {
    expect(calculateReadiness([], {}, [], [])).toBe(0);
    expect(
      calculateReadiness(problems, { one: 'solved', two: 'solved', extra: 'solved' }, [], []),
    ).toBe(50);
  });
});

describe('calculateStreak', () => {
  it('counts consecutive active days through today', () => {
    expect(calculateStreak(['2026-04-01', '2026-04-02', '2026-04-03'], new Date(2026, 3, 3))).toBe(
      3,
    );
  });

  it('continues yesterday’s streak but ends at a gap', () => {
    expect(calculateStreak(['2026-04-01', '2026-04-02'], new Date(2026, 3, 3))).toBe(2);
    expect(calculateStreak(['2026-03-30', '2026-04-01'], new Date(2026, 3, 3))).toBe(0);
  });
});

describe('scoreQuiz', () => {
  it('scores correct answers and includes unanswered questions in the total', () => {
    const questions = [
      { id: 'a', answer: 0 },
      { id: 'b', answer: 1 },
      { id: 'c', answer: 3 },
    ];
    expect(scoreQuiz({ a: 0, b: 2 }, questions)).toEqual({ score: 1, total: 3, accuracy: 33 });
  });

  it('returns zero accuracy for an empty quiz', () => {
    expect(scoreQuiz({}, [])).toEqual({ score: 0, total: 0, accuracy: 0 });
  });
});
