import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { useReducedMotionPreference } from '../lib/motion';

const scrollPositions = new Map<string, number>();

export function SmoothScroll() {
  const { pathname, key } = useLocation();
  const reduceMotion = useReducedMotionPreference();
  const lenisRef = useRef<Lenis | null>(null);
  const previousLocation = useRef({ pathname, key });
  const disabled = pathname.startsWith('/mock-tests/') && !pathname.includes('/results/');

  useEffect(() => {
    const pointer = window.matchMedia('(pointer: fine) and (hover: hover)');
    if (reduceMotion || !pointer.matches || disabled) return;

    const lenis = new Lenis({
      anchors: true,
      autoRaf: true,
      smoothWheel: true,
      syncTouch: false,
      prevent: (element) =>
        Boolean(
          element.closest(
            '[data-lenis-prevent], .command-dialog, .mobile-drawer, .constellation-topic-panel, .confirm-dialog',
          ),
        ),
    });
    lenisRef.current = lenis;
    const updateModalState = () => {
      const modalOpen = Boolean(document.querySelector('[role="dialog"][data-state="open"]'));
      if (modalOpen) lenis.stop();
      else lenis.start();
    };
    const observer = new MutationObserver(updateModalState);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-state'],
    });
    updateModalState();
    return () => {
      observer.disconnect();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [disabled, reduceMotion]);

  useEffect(() => {
    if (previousLocation.current.pathname === pathname) {
      previousLocation.current = { pathname, key };
      return;
    }

    scrollPositions.set(previousLocation.current.key, window.scrollY);
    previousLocation.current = { pathname, key };
    const destination = scrollPositions.get(key) ?? 0;
    requestAnimationFrame(() => {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(destination, { immediate: true });
      } else {
        const previousScrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo({ top: destination, behavior: 'auto' });
        requestAnimationFrame(() => {
          document.documentElement.style.scrollBehavior = previousScrollBehavior;
        });
      }
    });
  }, [key, pathname]);

  return null;
}
