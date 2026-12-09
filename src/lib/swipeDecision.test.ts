import { describe, expect, it } from 'vitest';
import { decideKeyboard, decideSwipe } from './swipeDecision';

describe('swipe decisions', () => {
  it('uses distance and velocity thresholds', () => {
    expect(decideSwipe(97, 0)).toBe('known');
    expect(decideSwipe(-97, 0)).toBe('practice');
    expect(decideSwipe(0, -97)).toBe('bookmark');
    expect(decideSwipe(20, 0, -700)).toBe('practice');
    expect(decideSwipe(20, 20)).toBeNull();
  });

  it('maps keyboard equivalents to the same decisions', () => {
    expect(decideKeyboard('ArrowRight')).toBe('known');
    expect(decideKeyboard('ArrowLeft')).toBe('practice');
    expect(decideKeyboard('B')).toBe('bookmark');
    expect(decideKeyboard(' ')).toBe('flip');
    expect(decideKeyboard('z')).toBe('undo');
  });
});
