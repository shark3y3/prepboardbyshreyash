import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Copy, Pause, Play, RotateCcw, Search, SkipForward } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { companies } from '../data/companies';
import { quizzes } from '../data/quizzes';
import { usePrepStore } from '../store/usePrepStore';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';
import {
  closestRoute,
  createSearchSteps,
  editDistance,
  formatSearchLog,
  type SearchAlgorithm,
} from '../lib/notFoundSearch';

type NotFoundProps = {
  kind?: 'page' | 'item';
  title?: string;
  description?: string;
};

const revealTransition = {
  duration: motionTokens.duration.ui,
  ease: motionTokens.easing,
};
const exitStagger = motionTokens.stagger * 2;
const sessionResultsKey = 'prepboard-not-found-search-results';
const sessionChoiceKey = 'prepboard-not-found-search-algorithm';

function readSessionResults(): Partial<Record<SearchAlgorithm, number>> {
  try {
    const stored = sessionStorage.getItem(sessionResultsKey);
    if (!stored) return {};
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object') return {};
    const value = parsed as Record<string, unknown>;
    return {
      binary: typeof value.binary === 'number' ? value.binary : undefined,
      linear: typeof value.linear === 'number' ? value.linear : undefined,
    };
  } catch {
    return {};
  }
}

function readSessionChoice(): SearchAlgorithm {
  try {
    return sessionStorage.getItem(sessionChoiceKey) === 'linear' ? 'linear' : 'binary';
  } catch {
    return 'binary';
  }
}

function writeSessionChoice(choice: SearchAlgorithm): void {
  try {
    sessionStorage.setItem(sessionChoiceKey, choice);
  } catch {
    // Session storage is optional; the control still works in memory.
  }
}

function formatRunFooter(algorithm: SearchAlgorithm, routes: number, comparisons: number): string {
  return `${algorithm === 'binary' ? 'Binary search: O(log n)' : 'Linear search: O(n)'}. ${routes} routes, ${comparisons} comparisons.`;
}

export default function NotFound({
  kind = 'page',
  title = "That page isn't in the list.",
  description,
}: NotFoundProps) {
  const location = useLocation();
  const reduceMotion = useReducedMotionPreference();
  const activityTimestamps = usePrepStore((state) => state.activityTimestamps);
  const tasks = usePrepStore((state) => state.tasks);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const reduceMotionRef = useRef(reduceMotion);
  const recordedRunRef = useRef(-1);
  reduceMotionRef.current = reduceMotion;
  const path = location.pathname;
  const requestedUrl = `${path}${location.search}${location.hash}`;
  const [algorithm, setAlgorithm] = useState<SearchAlgorithm>(readSessionChoice);
  const search = useMemo(
    () => createSearchSteps(path, algorithm),
    [algorithm, path],
  );
  const [runSequence, setRunSequence] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(() =>
    reduceMotion ? Math.max(search.steps.length - 1, 0) : 0,
  );
  const [completed, setCompleted] = useState(reduceMotion || search.steps.length === 0);
  const [playing, setPlaying] = useState(!reduceMotion && search.steps.length > 0);
  const [speed, setSpeed] = useState(1);
  const [trackWidth, setTrackWidth] = useState(0);
  const [sessionResults, setSessionResults] = useState(readSessionResults);
  const [copied, setCopied] = useState<'log' | 'report' | null>(null);

  const suggestion = useMemo(() => closestRoute(path), [path]);
  const contextualSuggestion = useMemo(() => {
    if (path.startsWith('/companies/')) {
      const slug = path.slice('/companies/'.length).split('/')[0] ?? '';
      const closest = companies.reduce(
        (best, company) => {
          const distance = editDistance(slug, company.id);
          return distance < best.distance ? { company, distance } : best;
        },
        { company: companies[0], distance: Number.POSITIVE_INFINITY },
      );
      return closest.company
        ? { label: `Closest company guide: ${closest.company.name}`, to: `/companies/${closest.company.id}` }
        : null;
    }
    if (path.startsWith('/mock-tests/')) {
      const slug = path.slice('/mock-tests/'.length).split('/')[0] ?? '';
      const closest = quizzes.reduce(
        (best, quiz) => {
          const distance = editDistance(slug, quiz.id);
          return distance < best.distance ? { quiz, distance } : best;
        },
        { quiz: quizzes[0], distance: Number.POSITIVE_INFINITY },
      );
      return closest.quiz
        ? { label: `Closest test: ${closest.quiz.title}`, to: `/mock-tests/${closest.quiz.id}` }
        : null;
    }
    return null;
  }, [path]);
  const finalTitle = kind === 'item' ? title : "That page isn't in the list.";
  const finalDescription =
    description ??
    (kind === 'item'
      ? 'This item may have moved or been removed.'
      : 'The requested path was not found in Prepboard.');
  const currentStep = search.steps[Math.min(activeStepIndex, Math.max(search.steps.length - 1, 0))];
  const visibleSteps = search.steps.slice(0, completed ? search.steps.length : activeStepIndex + 1);
  const comparedIndices = new Set(visibleSteps.map((step) => step.mid));
  const ruledOutIndices = new Set(visibleSteps.flatMap((step) => step.ruledOut));
  const lowIndex = completed
    ? search.steps.at(-1)?.nextLow ?? 0
    : currentStep?.low ?? 0;
  const highIndex = completed
    ? search.steps.at(-1)?.nextHigh ?? search.routes.length - 1
    : currentStep?.high ?? search.routes.length - 1;
  const markerX = (index: number) => {
    const width = trackWidth / Math.max(search.routes.length, 1);
    return Math.max(0, Math.min(trackWidth - 28, index * width + width / 2 - 14));
  };
  const comparisons = completed ? search.steps.length : activeStepIndex + 1;
  const statusText = completed
    ? `Not found after ${search.steps.length} comparisons.`
    : currentStep
      ? `checking ${currentStep.midValue}... not it`
      : 'Searching the route list...';
  const logText = formatSearchLog(visibleSteps, path);
  const fullLogText = formatSearchLog(search.steps, path);
  const announcement = `${kind === 'item' ? 'Item' : 'Page'} not found. Searched ${search.steps.length} routes. Options: dashboard, DSA sheet, search.`;
  const hasActivity = activityTimestamps.length > 0;
  const lastTask = [...tasks].sort((a, b) => b.date.localeCompare(a.date)).find((task) => !task.done);

  const finishAnimation = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setActiveStepIndex(Math.max(search.steps.length - 1, 0));
    setCompleted(true);
    setPlaying(false);
  }, [search.steps.length]);

  const resetRun = useCallback(
    (nextAlgorithm: SearchAlgorithm = algorithm) => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      const nextSearch = createSearchSteps(path, nextAlgorithm);
      setActiveStepIndex(0);
      setCompleted(reduceMotionRef.current || nextSearch.steps.length === 0);
      setPlaying(!reduceMotionRef.current && nextSearch.steps.length > 0);
      setRunSequence((value) => value + 1);
    },
    [algorithm, path],
  );

  const replay = useCallback(() => resetRun(), [resetRun]);
  const setSearchAlgorithm = (nextAlgorithm: SearchAlgorithm) => {
    if (nextAlgorithm === algorithm) return;
    writeSessionChoice(nextAlgorithm);
    setAlgorithm(nextAlgorithm);
    resetRun(nextAlgorithm);
  };
  const stepForward = () => {
    if (activeStepIndex >= search.steps.length - 1) {
      finishAnimation();
      return;
    }
    setCompleted(false);
    setPlaying(false);
    setActiveStepIndex((value) => value + 1);
  };
  const stepBack = () => {
    setCompleted(false);
    setPlaying(false);
    setActiveStepIndex((value) => Math.max(0, value - 1));
  };

  useLayoutEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const priorTitle = document.title;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const createdRobots = !robots;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    const priorRobotsContent = robots.content;
    document.title = `${kind === 'page' ? 'Page not found' : title} — Prepboard`;
    robots.content = 'noindex, nofollow';
    return () => {
      document.title = priorTitle;
      if (createdRobots) robots?.remove();
      else if (robots) robots.content = priorRobotsContent;
    };
  }, [kind, title]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const updateWidth = () => setTrackWidth(track.getBoundingClientRect().width);
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotionRef.current || search.steps.length === 0) {
      setActiveStepIndex(Math.max(search.steps.length - 1, 0));
      setCompleted(true);
      setPlaying(false);
    }
  }, [search.steps.length, runSequence]);

  useEffect(() => {
    if (!playing || completed || reduceMotion || search.steps.length === 0) return;
    const interval = (algorithm === 'linear' ? 2800 / search.steps.length : 550) / speed;
    timerRef.current = window.setTimeout(() => {
      if (activeStepIndex >= search.steps.length - 1) finishAnimation();
      else setActiveStepIndex((value) => value + 1);
    }, interval);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [
    activeStepIndex,
    algorithm,
    completed,
    finishAnimation,
    playing,
    reduceMotion,
    search.steps.length,
    speed,
  ]);

  useEffect(() => {
    if (!completed || recordedRunRef.current === runSequence) return;
    recordedRunRef.current = runSequence;
    const next = { ...sessionResults, [algorithm]: search.steps.length };
    try {
      sessionStorage.setItem(sessionResultsKey, JSON.stringify(next));
    } catch {
      // Session storage is optional; the current result remains visible.
    }
    setSessionResults(next);
  }, [algorithm, completed, runSequence, search.steps.length, sessionResults]);

  useEffect(() => {
    const skipFromInteraction = (event: Event) => {
      if (completed) return;
      const target = event.target;
      if (target instanceof Element && target.closest('[data-notfound-control]')) return;
      finishAnimation();
    };
    const skipFromKeyboard = (event: KeyboardEvent) => {
      const onControl =
        event.target instanceof Element && event.target.closest('[data-notfound-control]');
      if (onControl) return;
      if (event.key === '/') {
        event.preventDefault();
        window.dispatchEvent(
          new CustomEvent('prepboard:open-command-palette', { detail: { query: path } }),
        );
        if (!completed) finishAnimation();
        return;
      }
      if (completed) return;
      finishAnimation();
    };
    document.addEventListener('pointerdown', skipFromInteraction, true);
    document.addEventListener('click', skipFromInteraction, true);
    document.addEventListener('keydown', skipFromKeyboard, true);
    return () => {
      document.removeEventListener('pointerdown', skipFromInteraction, true);
      document.removeEventListener('click', skipFromInteraction, true);
      document.removeEventListener('keydown', skipFromKeyboard, true);
    };
  }, [completed, finishAnimation, path]);

  const copyText = async (value: string, type: 'log' | 'report') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      window.setTimeout(() => setCopied(null), 1800);
    } catch (error) {
      console.error(`Could not copy the ${type}.`, error);
    }
  };
  const report = `Broken link: ${window.location.href}\nReferrer: ${document.referrer || 'Direct navigation'}\nTimestamp: ${new Date().toISOString()}`;
  const sessionComparisonLine =
    sessionResults.linear !== undefined && sessionResults.binary !== undefined
      ? `Linear: ${sessionResults.linear}, Binary: ${sessionResults.binary}`
      : null;

  return (
    <section className="not-found not-found-search" aria-describedby="not-found-description">
      <span className="not-found-code">404</span>
      <h1 ref={headingRef} tabIndex={-1} className="not-found-heading">
        {finalTitle}
      </h1>
      <p id="not-found-description" className="not-found-description">
        {finalDescription}
      </p>
      <p className="not-found-request">
        <span className="sr-only">Requested URL: </span>
        <code title={requestedUrl}>{requestedUrl}</code>
      </p>

      <div className="not-found-search-panel">
        <div className="not-found-algorithm-toggle" role="group" aria-label="Search algorithm">
          {(['binary', 'linear'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={algorithm === option ? 'is-selected' : ''}
              aria-pressed={algorithm === option}
              onClick={() => setSearchAlgorithm(option)}
              data-notfound-control
            >
              {option[0].toUpperCase() + option.slice(1)}
            </button>
          ))}
        </div>
        <div className="not-found-status-row">
          <p className="not-found-status" aria-hidden="true">
            {statusText}
          </p>
          <span className="not-found-comparison-count" aria-hidden="true">
            Comparisons: {comparisons}
          </span>
          <button
            type="button"
            className="icon-button not-found-replay"
            onClick={replay}
            aria-label="Replay search animation"
            title="Replay"
            data-notfound-control
          >
            <RotateCcw size={16} />
          </button>
          {!completed && (
            <button
              type="button"
              className="not-found-skip"
              onClick={finishAnimation}
              data-notfound-control
            >
              Skip animation
            </button>
          )}
        </div>
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {completed ? announcement : ''}
        </div>

        <div className="not-found-search-scroll" data-lenis-prevent>
          <div
            className="not-found-search-track"
            ref={trackRef}
            aria-hidden={!completed}
            style={{ '--route-count': search.routes.length } as CSSProperties}
          >
            {search.routes.map((route, index) => {
              const isCompared = comparedIndices.has(index);
              const isCurrent = currentStep?.mid === index && !completed;
              return (
                <m.div
                  key={route}
                  className={`not-found-route-box${isCompared ? ' is-compared' : ''}`}
                  title={route}
                  animate={{
                    opacity: ruledOutIndices.has(index) ? 0.4 : 1,
                    scale: isCurrent && !reduceMotion ? [1, 1.05, 1] : 1,
                    x: isCurrent && !reduceMotion ? [0, -3, 3, 0] : 0,
                  }}
                  transition={{
                    duration: reduceMotion ? motionTokens.duration.ui : 0.45,
                    ease: motionTokens.easing,
                  }}
                >
                  {completed ? (
                    <Link to={route} aria-label={`Open ${route} route`}>
                      {route}
                    </Link>
                  ) : (
                    route
                  )}
                </m.div>
              );
            })}
            {search.routes.length > 0 && (
              <>
                <m.span className="not-found-marker is-low" animate={{ x: markerX(Math.max(0, Math.min(lowIndex, search.routes.length - 1))) }} transition={reduceMotion ? { duration: 0 } : revealTransition}>low</m.span>
                <m.span className="not-found-marker is-mid" animate={{ x: markerX(currentStep?.mid ?? search.steps.at(-1)?.mid ?? 0), opacity: currentStep ? 1 : 0 }} transition={reduceMotion ? { duration: 0 } : revealTransition}>mid</m.span>
                <m.span className="not-found-marker is-high" animate={{ x: markerX(Math.max(0, Math.min(highIndex, search.routes.length - 1))) }} transition={reduceMotion ? { duration: 0 } : revealTransition}>high</m.span>
              </>
            )}
          </div>
        </div>

        <div className="not-found-terminal-wrap">
          <div className="not-found-terminal" aria-hidden="true">
            {logText || 'Waiting for the first comparison...'}
          </div>
          <button type="button" className="not-found-copy-button" onClick={() => copyText(fullLogText, 'log')} data-notfound-control>
            {copied === 'log' ? <Check size={14} /> : <Copy size={14} />}
            {copied === 'log' ? 'Copied' : 'Copy log'}
          </button>
        </div>
        <details className="not-found-controls">
          <summary data-notfound-control>Controls</summary>
          <div className="not-found-control-row">
            <button type="button" className="button button-secondary" onClick={stepBack} disabled={activeStepIndex === 0} data-notfound-control>
              Back
            </button>
            <button type="button" className="button button-secondary" onClick={stepForward} data-notfound-control>
              <SkipForward size={15} /> Step
            </button>
            <button type="button" className="button button-secondary" onClick={() => setPlaying((value) => !value)} disabled={completed} data-notfound-control>
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <label>
              Speed {speed.toFixed(1)}x
              <input type="range" min="0.5" max="2" step="0.5" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} data-notfound-control />
            </label>
          </div>
        </details>
      </div>

      <div className="not-found-suggestion-slot">
        <AnimatePresence>
          {completed && (
            <m.div className="not-found-suggestion-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduceMotion ? { duration: 0.2 } : revealTransition}>
              {suggestion && suggestion !== path && <p className="not-found-suggestion">Did you mean <Link to={suggestion}>{suggestion}</Link>?</p>}
              {contextualSuggestion && <p className="not-found-suggestion">{contextualSuggestion.label}: <Link to={contextualSuggestion.to}>open it</Link></p>}
            </m.div>
          )}
        </AnimatePresence>
      </div>

      <p className="not-found-search-summary">{formatRunFooter(algorithm, search.routes.length, search.steps.length)}</p>
      {sessionComparisonLine && <p className="not-found-session-comparison">{sessionComparisonLine}</p>}

      {hasActivity && (
        <div className="not-found-continue">
          <div>
            <strong>Continue where you left off</strong>
            <span>{lastTask ? `Next: ${lastTask.title}` : 'Your recent preparation activity is saved.'}</span>
          </div>
          <Link className="button button-secondary" to={lastTask ? '/planner' : '/dsa'}>
            Continue <ArrowRight size={15} />
          </Link>
        </div>
      )}

      <div className="not-found-actions-slot">
        <AnimatePresence>
          {completed && (
            <m.div className="not-found-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduceMotion ? { duration: 0.2 } : revealTransition}>
              <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={revealTransition}>
                <Link className="button button-primary" to="/">Go to dashboard <ArrowRight size={16} /></Link>
              </m.div>
              <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...revealTransition, delay: reduceMotion ? 0 : exitStagger }}>
                <Link className="button button-secondary" to="/dsa">Open DSA sheet <ArrowRight size={16} /></Link>
              </m.div>
              <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...revealTransition, delay: reduceMotion ? 0 : exitStagger * 2 }}>
                <button type="button" className="not-found-search-button" onClick={() => window.dispatchEvent(new CustomEvent('prepboard:open-command-palette', { detail: { query: path } }))}>
                  <Search size={15} /> Search anything <kbd>Ctrl+K</kbd>
                </button>
              </m.div>
              <button type="button" className="not-found-report-button" onClick={() => copyText(report, 'report')} data-notfound-control>
                {copied === 'report' ? <Check size={14} /> : <Copy size={14} />}
                {copied === 'report' ? 'Copied' : 'Copy broken link report'}
              </button>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
