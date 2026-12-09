import { describe, expect, it } from 'vitest';
import { calculateRecentPace, projectReadiness } from './projection';

const problems = Array.from({ length: 10 }, (_, index) => ({
  id: `p-${index}`,
  title: `Problem ${index}`,
  topic: 'arrays',
  difficulty: 'Easy' as const,
  tags: [],
  url: '#',
}));

describe('projection', () => {
  it('uses safe defaults for an empty activity history', () => {
    expect(calculateRecentPace([], 0, 0, new Date('2026-01-01T00:00:00Z'))).toEqual({
      problemsPerDay: 1,
      mockTestsPerWeek: 0,
      revisionHoursPerWeek: 0,
    });
  });

  it('projects a finish date from the selected problem pace', () => {
    const result = projectReadiness(
      problems,
      {},
      20,
      { problemsPerDay: 2, mockTestsPerWeek: 2, revisionHoursPerWeek: 4 },
      '2026-01-10',
      new Date('2026-01-01T00:00:00Z'),
    );
    expect(result.projectedFinishDate).toBe('2026-01-05');
    expect(result.points.at(-1)?.isDriveDate).toBe(true);
    expect(result.projectedScore).toBeGreaterThan(20);
  });

  it('handles zero problems without division errors', () => {
    const result = projectReadiness([], {}, 40, { problemsPerDay: 0, mockTestsPerWeek: 0, revisionHoursPerWeek: 0 }, '2026-01-10', new Date('2026-01-01T00:00:00Z'));
    expect(result.projectedScore).toBe(40);
    expect(result.projectedFinishDate).toBeNull();
    expect(result.points).toHaveLength(10);
  });
});
