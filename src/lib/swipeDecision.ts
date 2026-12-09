export type SwipeDecision = 'known' | 'practice' | 'bookmark' | null;

export function decideSwipe(
  offsetX: number,
  offsetY: number,
  velocityX = 0,
  velocityY = 0,
  threshold = 96,
): SwipeDecision {
  if (Math.abs(offsetY) > Math.abs(offsetX) && offsetY < -threshold) return 'bookmark';
  if (offsetX > threshold || velocityX > 650) return 'known';
  if (offsetX < -threshold || velocityX < -650) return 'practice';
  if (velocityY < -650) return 'bookmark';
  return null;
}

export function decideKeyboard(key: string): SwipeDecision | 'flip' | 'undo' {
  if (key === 'ArrowRight') return 'known';
  if (key === 'ArrowLeft') return 'practice';
  if (key.toLowerCase() === 'b') return 'bookmark';
  if (key === ' ') return 'flip';
  if (key.toLowerCase() === 'z') return 'undo';
  return null;
}
