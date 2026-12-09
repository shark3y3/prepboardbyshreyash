import { describe, expect, it } from 'vitest';
import {
  createBinarySearchSteps,
  createLinearSearchSteps,
  editDistance,
  formatSearchLog,
} from './notFoundSearch';

describe('not-found search algorithms', () => {
  it('handles an empty route list', () => {
    expect(createBinarySearchSteps('/missing', []).steps).toEqual([]);
    expect(createLinearSearchSteps('/missing', []).steps).toEqual([]);
  });

  it('generates binary steps for paths before, after, and between routes', () => {
    for (const path of ['/0', '/z', '/c2']) {
      const result = createBinarySearchSteps(path, ['/a', '/b', '/c', '/d']);
      expect(result.foundIndex).toBeNull();
      expect(result.steps.length).toBeLessThanOrEqual(5);
      expect(result.steps.at(-1)?.nextLow).toBeGreaterThan(result.steps.at(-1)?.nextHigh ?? -1);
    }
  });

  it('finds an existing path with binary and linear search', () => {
    expect(createBinarySearchSteps('/dsa', ['/planner', '/dsa', '/analytics']).foundIndex).toBe(1);
    expect(createLinearSearchSteps('/dsa', ['/planner', '/dsa', '/analytics']).foundIndex).toBe(1);
  });

  it('checks linear routes left to right', () => {
    const result = createLinearSearchSteps('/missing', ['/a', '/b', '/c']);
    expect(result.steps.map((step) => step.mid)).toEqual([0, 1, 2]);
  });

  it('supports edit-distance suggestions and formats a complete log', () => {
    expect(editDistance('/dsaa', '/dsa')).toBe(1);
    const result = createBinarySearchSteps('/dsaa', ['/dsa', '/resume']);
    expect(formatSearchLog(result.steps, '/dsaa')).toContain('low=0 high=1 mid=0');
    expect(formatSearchLog(result.steps, '/dsaa')).toContain('"/dsa" > "/dsaa"');
  });
});
