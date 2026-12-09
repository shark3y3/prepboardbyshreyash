import { useEffect, useState } from 'react';
import { usePrepStore } from '../store/usePrepStore';

export const motionTokens = {
  easing: [0.2, 0.7, 0.2, 1] as const,
  duration: { micro: 0.12, ui: 0.2, panel: 0.28, page: 0.36 },
  spring: {
    soft: { type: 'spring' as const, stiffness: 220, damping: 28 },
    snappy: { type: 'spring' as const, stiffness: 380, damping: 30 },
  },
  stagger: 0.03,
  distance: 8,
};

export const routeTransition = {
  initial: { opacity: 0, y: motionTokens.distance },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: motionTokens.duration.page, ease: motionTokens.easing },
};

export const motionTransition = {
  micro: { duration: motionTokens.duration.micro, ease: motionTokens.easing },
  ui: { duration: motionTokens.duration.ui, ease: motionTokens.easing },
  panel: { duration: motionTokens.duration.panel, ease: motionTokens.easing },
  page: { duration: motionTokens.duration.page, ease: motionTokens.easing },
};

export function getMotionTransition(
  duration: keyof typeof motionTransition,
  reduceMotion: boolean,
) {
  return reduceMotion ? { duration: 0, ease: motionTokens.easing } : motionTransition[duration];
}

export function runViewTransition(update: () => void, reduceMotion: boolean): void {
  if (
    reduceMotion ||
    !('startViewTransition' in document) ||
    document.documentElement.dataset.modalOpen === 'true'
  ) {
    update();
    return;
  }
  document.startViewTransition(update);
}

export function reducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const override = document.documentElement.dataset.reduceMotion;
  return override
    ? override === 'true'
    : window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useReducedMotionPreference(): boolean {
  const override = usePrepStore((state) => state.reduceMotionOverride);
  const [systemReduced, setSystemReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return override ?? systemReduced;
}
