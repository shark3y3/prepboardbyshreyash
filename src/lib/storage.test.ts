import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMemoryStorage, safeStorage } from './storage';

describe('safeStorage', () => {
  beforeEach(() => {
    resetMemoryStorage();
    localStorage.clear();
  });

  it('stores and reads valid serialized data', () => {
    safeStorage.setItem('test', JSON.stringify({ value: 1 }));
    expect(safeStorage.getItem('test')).toBe('{"value":1}');
  });

  it('uses the in-memory fallback when browser storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage disabled');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage disabled');
    });
    safeStorage.setItem('fallback', JSON.stringify({ saved: true }));
    expect(safeStorage.getItem('fallback')).toBe('{"saved":true}');
    vi.restoreAllMocks();
  });

  it('discards corrupted serialized content safely', () => {
    localStorage.setItem('corrupted', '{not valid json');
    expect(safeStorage.getItem('corrupted')).toBeNull();
    expect(localStorage.getItem('corrupted')).toBeNull();
  });
});
