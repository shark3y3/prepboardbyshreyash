import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';
import { animate } from 'motion/react';
import { companies } from '../data/companies';
import { experiences } from '../data/experiences';
import { problems } from '../data/problems';
import { quizzes } from '../data/quizzes';
import { resumeItems } from '../data/resume';
import { motionTokens, reducedMotion } from '../lib/motion';
import { usePrepStore } from '../store/usePrepStore';

declare global {
  interface Window {
    __PREP_BOOT_STARTED_AT?: number;
  }
}

type BootStep = 'hydration' | 'data' | 'route';

const BootRouteContext = createContext<() => void>(() => undefined);

export function BootScreen({ children }: { children: ReactNode }) {
  const boot3DFinale = usePrepStore((state) => state.boot3DFinale);
  const steps = useRef<Record<BootStep, boolean>>({
    hydration: false,
    data: false,
    route: false,
  });
  const routeReady = useRef<() => void>(() => undefined);
  const routeWasReady = useRef(false);

  const notifyRouteReady = useCallback(() => {
    routeWasReady.current = true;
    routeReady.current();
  }, []);

  useLayoutEffect(() => {
    const overlay = document.getElementById('boot-screen');
    if (!overlay || document.documentElement.dataset.bootSkip === 'true') return;
    const startedAt = window.__PREP_BOOT_STARTED_AT ?? performance.now();
    const exitDuration = reducedMotion() ? 200 : motionTokens.duration.page * 1000;
    const latestExitStart = startedAt + 1800 - exitDuration - 100;
    if (performance.now() >= latestExitStart) {
      overlay.remove();
      document.documentElement.dataset.bootCompleted = 'true';
      document.getElementById('main-content')?.focus({ preventScroll: true });
      return;
    }
    document.documentElement.dataset.bootControlled = 'true';
    return () => {
      delete document.documentElement.dataset.bootControlled;
    };
  }, []);

  useEffect(() => {
    const overlay = document.getElementById('boot-screen');
    const topPanel = document.getElementById('boot-top');
    const bottomPanel = document.getElementById('boot-bottom');
    const content = document.getElementById('boot-content');
    const progress = overlay?.querySelector<HTMLElement>('.boot-progress');
    if (
      !overlay ||
      !topPanel ||
      !bottomPanel ||
      !content ||
      !progress ||
      document.documentElement.dataset.bootSkip === 'true'
    ) {
      return;
    }

    const startedAt = window.__PREP_BOOT_STARTED_AT ?? performance.now();
    const hardDeadline = startedAt + 1800;
    const prefersReducedMotion = reducedMotion();
    if (boot3DFinale && !prefersReducedMotion) content.classList.add('boot-3d-finale');
    const exitDuration = prefersReducedMotion ? 0.2 : motionTokens.duration.page;
    const latestExitStart = hardDeadline - exitDuration * 1000 - 100;
    const controls: ReturnType<typeof animate>[] = [];
    let unsubscribeHydration: (() => void) | undefined;
    let exitStarted = false;
    let removed = false;
    let completedPanels = 0;
    let minimumTimer = 0;
    let maximumTimer = 0;

    const removeOverlay = () => {
      if (removed) return;
      removed = true;
      overlay.remove();
      document.documentElement.dataset.bootCompleted = 'true';
      document.getElementById('main-content')?.focus({ preventScroll: true });
    };

    const finish = (skip = false) => {
      if (removed) return;
      if (exitStarted && !skip) return;
      if (exitStarted) {
        controls.forEach((control) => control.stop());
        controls.length = 0;
      }
      exitStarted = true;

      if (prefersReducedMotion || skip) {
        const remaining = Math.max(0, (hardDeadline - performance.now() - 50) / 1000);
        const duration = Math.min(prefersReducedMotion ? 0.2 : 0.12, remaining);
        if (duration === 0) {
          removeOverlay();
          return;
        }
        controls.push(
          animate(
            overlay,
            { opacity: 0 },
            {
              duration,
              ease: motionTokens.easing,
              onComplete: removeOverlay,
            },
          ),
        );
        return;
      }

      const duration = Math.max(
        0,
        Math.min(exitDuration, (hardDeadline - performance.now() - 50) / 1000),
      );
      if (duration === 0) {
        removeOverlay();
        return;
      }
      completedPanels = 0;
      const panelComplete = () => {
        completedPanels += 1;
        if (completedPanels === 4) removeOverlay();
      };
      controls.push(
        animate(
          topPanel,
          { y: '-100%' },
          { duration, ease: motionTokens.easing, onComplete: panelComplete },
        ),
        animate(
          bottomPanel,
          { y: '100%' },
          { duration, ease: motionTokens.easing, onComplete: panelComplete },
        ),
        animate(
          content,
          { opacity: 0 },
          { duration, ease: motionTokens.easing, onComplete: panelComplete },
        ),
        animate(
          progress,
          { opacity: 0 },
          { duration, ease: motionTokens.easing, onComplete: panelComplete },
        ),
      );
    };

    const completeStep = (step: BootStep) => {
      if (steps.current[step]) return;
      steps.current[step] = true;
      const stepElement = document.querySelector<HTMLElement>(`[data-boot-step="${step}"]`);
      stepElement?.classList.add('is-complete');
      const path = stepElement?.querySelector<SVGPathElement>('path');
      if (path && !prefersReducedMotion) {
        controls.push(
          animate(
            path,
            { pathLength: [0, 1] },
            { duration: motionTokens.duration.micro, ease: motionTokens.easing },
          ),
        );
      }
      const completed = Object.values(steps.current).filter(Boolean).length;
      overlay.style.setProperty('--boot-progress', String(completed / 3));

      if (!Object.values(steps.current).every(Boolean) || minimumTimer) return;
      const earliestExit = Math.min(startedAt + 900, latestExitStart);
      minimumTimer = window.setTimeout(
        () => finish(),
        Math.max(0, earliestExit - performance.now()),
      );
    };

    const onSkip = () => finish(true);
    routeReady.current = () => completeStep('route');
    if (routeWasReady.current) completeStep('route');
    overlay.addEventListener('click', onSkip);
    window.addEventListener('keydown', onSkip, true);

    if (usePrepStore.persist.hasHydrated()) {
      completeStep('hydration');
    } else {
      unsubscribeHydration = usePrepStore.persist.onFinishHydration(() =>
        completeStep('hydration'),
      );
    }

    if (
      companies.length &&
      experiences.length &&
      problems.length === 150 &&
      quizzes.length &&
      resumeItems.length
    ) {
      completeStep('data');
    } else {
      console.error('Prepboard static data did not pass startup validation.');
    }
    maximumTimer = window.setTimeout(
      () => finish(),
      Math.max(0, latestExitStart - performance.now()),
    );

    return () => {
      overlay.removeEventListener('click', onSkip);
      window.removeEventListener('keydown', onSkip, true);
      window.clearTimeout(minimumTimer);
      window.clearTimeout(maximumTimer);
      unsubscribeHydration?.();
      controls.forEach((control) => control.stop());
      routeReady.current = () => undefined;
    };
  }, [boot3DFinale]);

  return <BootRouteContext.Provider value={notifyRouteReady}>{children}</BootRouteContext.Provider>;
}

export function BootRouteSignal({ children }: { children: ReactNode }) {
  const notifyRouteReady = useContext(BootRouteContext);
  useLayoutEffect(() => {
    notifyRouteReady();
    if (document.documentElement.dataset.bootCompleted === 'true') {
      document.getElementById('main-content')?.focus({ preventScroll: true });
    }
  }, [notifyRouteReady]);
  return children;
}
