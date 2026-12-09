import { describe, expect, it } from 'vitest';
import { selectThreeMode, topicBlockHeight, topicColourToken } from './three';

describe('3D capability helpers', () => {
  it('maps block height and strength colours', () => {
    expect(topicBlockHeight(0, 10)).toBe(0.12);
    expect(topicBlockHeight(5, 10)).toBe(1.5);
    expect(topicBlockHeight(20, 10)).toBe(3);
    expect(topicColourToken('strong')).toBe('var(--easy)');
  });

  it('selects safe fallbacks for constrained devices', () => {
    expect(selectThreeMode('full', { webgl: false, lowEnd: false, saveData: false, touch: false })).toBe('fallback');
    expect(selectThreeMode('full', { webgl: true, lowEnd: true, saveData: false, touch: false })).toBe('reduced');
    expect(selectThreeMode('off', { webgl: true, lowEnd: false, saveData: false, touch: false })).toBe('fallback');
  });
});
