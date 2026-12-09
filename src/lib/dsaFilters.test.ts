import { describe, expect, it } from 'vitest';
import { readDsaFilters, updateDsaFilter } from './dsaFilters';

describe('DSA filter URL synchronization', () => {
  it('reads supported filters from query parameters', () => {
    const filters = readDsaFilters(
      new URLSearchParams('topic=Arrays&status=solved&bookmarked=true&q=two'),
    );
    expect(filters).toEqual({
      q: 'two',
      topic: 'Arrays',
      difficulty: '',
      status: 'solved',
      tag: '',
      bookmarked: true,
    });
  });

  it('updates one filter while preserving other route parameters', () => {
    const updated = updateDsaFilter(
      new URLSearchParams('topic=Arrays&tab=notes'),
      'status',
      'solved',
    );
    expect(updated.get('topic')).toBe('Arrays');
    expect(updated.get('tab')).toBe('notes');
    expect(updated.get('status')).toBe('solved');
    expect(updateDsaFilter(updated, 'bookmarked', false).has('bookmarked')).toBe(false);
  });
});
