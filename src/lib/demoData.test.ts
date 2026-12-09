import { describe, expect, it } from 'vitest';
import { calculateStreak } from './metrics';
import { createDemoData } from './demoData';

describe('createDemoData', () => {
  it('creates four weeks of activity with a nine-day current streak', () => {
    const today = new Date(2026, 9, 18, 12);
    const demo = createDemoData(today);

    expect(
      Object.values(demo.problemStatuses).filter((status) => status === 'solved'),
    ).toHaveLength(66);
    expect(demo.activityDates).toHaveLength(27);
    expect(calculateStreak(demo.activityDates, today)).toBe(9);
    expect(
      Math.max(...demo.activityDates.map((date) => Date.parse(`${date}T00:00:00`))) -
        Math.min(...demo.activityDates.map((date) => Date.parse(`${date}T00:00:00`))),
    ).toBeGreaterThanOrEqual(27 * 86400000);
  });

  it('creates three reviewable attempts with varied scores and a populated planner', () => {
    const demo = createDemoData(new Date(2026, 9, 18, 12));

    expect(demo.quizAttempts).toHaveLength(3);
    expect(new Set(demo.quizAttempts.map((attempt) => attempt.score)).size).toBe(3);
    expect(
      demo.quizAttempts.every((attempt) => Object.keys(attempt.answers).length === attempt.total),
    ).toBe(true);
    expect(demo.tasks.length).toBeGreaterThanOrEqual(10);
    expect(demo.tasks.some((task) => task.done)).toBe(true);
    expect(demo.tasks.some((task) => !task.done)).toBe(true);
  });
});
