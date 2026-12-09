import {
  useEffect,
  useMemo,
  useRef,
  useState,
  lazy,
  Suspense,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import { Link } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AnimatePresence,
  animate,
  m,
  useDragControls,
  useMotionValue,
  useTransform,
} from 'motion/react';
import { ArrowDownRight, ArrowRight, Info, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { Button, Card, PageHeading, ProgressBar } from '../components/UI';
import { constellationEdges, constellationNodes, topicOrder } from '../data/constellation';
import { problems } from '../data/problems';
import { usePrepStore } from '../store/usePrepStore';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';
import {
  calculateConstellationProgress,
  recommendNextTopic,
  type ConstellationProgress,
} from '../lib/constellation';
import { isEdgeUnlocked, isTopicLocked, strengthLevel, type TopicStrength } from '../lib/strength';
import { selectThreeMode, detectDeviceCapabilities } from '../lib/three';

const ConstellationWebGL = lazy(() => import('../components/ConstellationWebGL'));

type TopicFilter = 'All' | 'Weak' | 'Building' | 'Strong' | 'Locked';
type Point = { x: number; y: number };

const filters: TopicFilter[] = ['All', 'Weak', 'Building', 'Strong', 'Locked'];
const desktopView = { width: 1100, height: 650 };
const mobileView = { width: 360, height: 1100 };

function nodeRadius(problemCount: number): number {
  return Math.max(24, Math.min(37, 19 + Math.sqrt(problemCount) * 2.25));
}

function getNodePositions(mobile: boolean): Record<string, Point> {
  return Object.fromEntries(
    constellationNodes.map((node) => [
      node.topic,
      mobile ? { x: 70, y: 48 + node.mobileOrder * 89 } : node.desktop,
    ]),
  );
}

function edgePath(from: Point, to: Point, mobile: boolean): string {
  if (mobile) {
    const midpoint = (from.y + to.y) / 2;
    return `M ${from.x} ${from.y} C ${from.x + 55} ${midpoint}, ${to.x + 55} ${midpoint}, ${to.x} ${to.y}`;
  }
  const midpoint = (from.x + to.x) / 2;
  return `M ${from.x} ${from.y} C ${midpoint} ${from.y}, ${midpoint} ${to.y}, ${to.x} ${to.y}`;
}

function formatPracticeDate(value?: string): string {
  if (!value) return 'Not practised yet';
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return 'Not practised yet';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(timestamp);
}

function weakestTag(topicProblems: typeof problems, statuses: Record<string, string>): string {
  const grouped = new Map<string, { solved: number; total: number }>();
  for (const problem of topicProblems) {
    for (const tag of problem.tags.filter((item) => item !== problem.topic)) {
      const current = grouped.get(tag) ?? { solved: 0, total: 0 };
      current.total += 1;
      if (statuses[problem.id] === 'solved') current.solved += 1;
      grouped.set(tag, current);
    }
  }
  return (
    [...grouped.entries()].sort((left, right) => {
      const leftRatio = left[1].solved / left[1].total;
      const rightRatio = right[1].solved / right[1].total;
      return leftRatio - rightRatio || left[0].localeCompare(right[0]);
    })[0]?.[0] ?? 'No tag data'
  );
}

function topicStatusLabel(topicStrength: TopicStrength): string {
  const level = strengthLevel(topicStrength.score);
  return level === 'not-started' ? 'Not started' : level.charAt(0).toUpperCase() + level.slice(1);
}

function FormulaPopover() {
  return (
    <details className="constellation-formula">
      <summary aria-label="How topic strength is calculated">
        <Info size={16} />
        How strength is calculated
      </summary>
      <div className="constellation-formula-content">
        <strong>Strength = 60% solved ratio + 25% matching mock accuracy + 15% recency.</strong>
        <p>
          Solved problems are weighted Easy 1, Medium 2, Hard 3. Recency stays at 100 through 14
          days, then declines over the next 30 days. A topic with no problems starts at 0.
        </p>
      </div>
    </details>
  );
}

function StrengthLegend() {
  return (
    <ul className="constellation-legend" aria-label="Strength levels">
      {[
        ['not-started', 'Not started'],
        ['weak', 'Weak'],
        ['building', 'Building'],
        ['strong', 'Strong'],
      ].map(([level, label]) => (
        <li key={level}>
          <span className={`constellation-legend-mark strength-${level}`} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  );
}

function TopicGraph({
  progress,
  mobile,
  filter,
  activeTopic,
  focusTopic,
  statuses,
  onSelect,
  onFocus,
  reduceMotion,
}: {
  progress: ConstellationProgress;
  mobile: boolean;
  filter: TopicFilter;
  activeTopic: string | null;
  focusTopic: string | null;
  statuses: Record<string, string>;
  onSelect: (topic: string) => void;
  onFocus: (topic: string | null) => void;
  reduceMotion: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const nodeRefs = useRef(new Map<string, SVGGElement>());
  const dragStart = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const positions = getNodePositions(mobile);
  const strengths = Object.fromEntries(
    Object.entries(progress.strengths).map(([topic, value]) => [topic, value.score]),
  );
  const activeConnected = new Set(
    activeTopic
      ? constellationEdges
          .filter((edge) => edge.from === activeTopic || edge.to === activeTopic)
          .flatMap((edge) => [edge.from, edge.to])
      : [],
  );
  const visibleTopics = new Set(
    topicOrder.filter((topic) => {
      const strength = progress.strengths[topic];
      if (!strength) return false;
      if (filter === 'All') return true;
      if (filter === 'Locked') return isTopicLocked(topic, constellationEdges, strengths);
      if (filter === 'Weak') return strengthLevel(strength.score) === 'weak';
      if (filter === 'Building') return strengthLevel(strength.score) === 'building';
      return strengthLevel(strength.score) === 'strong';
    }),
  );
  const connectedTopics = activeTopic
    ? new Set([activeTopic, ...activeConnected])
    : new Set<string>();
  const view = mobile ? mobileView : desktopView;
  const transform = mobile
    ? undefined
    : `translate(${pan.x + view.width / 2} ${pan.y + view.height / 2}) scale(${zoom}) translate(${-view.width / 2} ${-view.height / 2})`;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const zoomGraph = (event: Event) => {
      const change = (event as CustomEvent<number>).detail;
      setZoom((current) => Math.max(0.8, Math.min(1.6, current + change)));
    };
    const resetGraph = () => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };
    svg.addEventListener('constellation-zoom', zoomGraph);
    svg.addEventListener('constellation-reset-view', resetGraph);
    return () => {
      svg.removeEventListener('constellation-zoom', zoomGraph);
      svg.removeEventListener('constellation-reset-view', resetGraph);
    };
  }, []);

  const focusAdjacent = (
    topic: string,
    direction: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight',
  ) => {
    const origin = positions[topic];
    if (!origin) return;
    const neighbors = constellationEdges
      .filter((edge) => edge.from === topic || edge.to === topic)
      .map((edge) => (edge.from === topic ? edge.to : edge.from))
      .filter((neighbor) => visibleTopics.has(neighbor));
    const directional = neighbors
      .map((neighbor) => ({ topic: neighbor, point: positions[neighbor] }))
      .filter(({ point }) => {
        if (!point) return false;
        if (direction === 'ArrowUp') return point.y < origin.y;
        if (direction === 'ArrowDown') return point.y > origin.y;
        if (direction === 'ArrowLeft') return point.x < origin.x;
        return point.x > origin.x;
      })
      .sort((left, right) => {
        const leftDistance = Math.hypot(
          (left.point?.x ?? 0) - origin.x,
          (left.point?.y ?? 0) - origin.y,
        );
        const rightDistance = Math.hypot(
          (right.point?.x ?? 0) - origin.x,
          (right.point?.y ?? 0) - origin.y,
        );
        return leftDistance - rightDistance;
      });
    const next = directional[0]?.topic ?? neighbors[0];
    if (next) nodeRefs.current.get(next)?.focus();
  };

  const handleNodeKeyDown = (event: KeyboardEvent<SVGGElement>, topic: string) => {
    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight'
    ) {
      event.preventDefault();
      focusAdjacent(topic, event.key);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(topic);
    } else if (event.key === 'Escape') {
      onFocus(null);
    }
  };

  const handleWheel = (event: WheelEvent<SVGSVGElement>) => {
    if (mobile) return;
    event.preventDefault();
    setZoom((current) => Math.max(0.8, Math.min(1.6, current + (event.deltaY < 0 ? 0.08 : -0.08))));
  };

  const startPan = (event: PointerEvent<SVGSVGElement>) => {
    if (
      mobile ||
      (event.target !== svgRef.current &&
        !(event.target as Element).classList.contains('constellation-canvas-bg'))
    )
      return;
    dragStart.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
    svgRef.current?.setPointerCapture(event.pointerId);
  };
  const movePan = (event: PointerEvent<SVGSVGElement>) => {
    if (!dragStart.current || !svgRef.current) return;
    const bounds = svgRef.current.getBoundingClientRect();
    const scaleX = desktopView.width / bounds.width;
    const scaleY = desktopView.height / bounds.height;
    setPan({
      x: dragStart.current.panX + (event.clientX - dragStart.current.x) * scaleX,
      y: dragStart.current.panY + (event.clientY - dragStart.current.y) * scaleY,
    });
  };

  return (
    <div className={`constellation-viewport ${mobile ? 'is-mobile' : ''}`}>
      <svg
        ref={svgRef}
        className="constellation-svg"
        viewBox={`0 0 ${view.width} ${view.height}`}
        role="group"
        aria-label="Skill Constellation topic graph"
        onWheel={handleWheel}
        onPointerDown={startPan}
        onPointerMove={movePan}
        onPointerUp={() => {
          dragStart.current = null;
        }}
        onPointerCancel={() => {
          dragStart.current = null;
        }}
      >
        <rect
          className="constellation-canvas-bg"
          x="0"
          y="0"
          width={view.width}
          height={view.height}
          fill="transparent"
        />
        <g transform={transform}>
          <g className="constellation-edges" aria-hidden="true">
            {constellationEdges.map((edge, index) => {
              const from = positions[edge.from];
              const to = positions[edge.to];
              const unlocked = isEdgeUnlocked(edge, strengths);
              const dimmed =
                activeTopic !== null &&
                !connectedTopics.has(edge.from) &&
                !connectedTopics.has(edge.to);
              const hidden = !visibleTopics.has(edge.from) || !visibleTopics.has(edge.to);
              return (
                <m.path
                  key={`${edge.from}-${edge.to}-${unlocked}`}
                  d={from && to ? edgePath(from, to, mobile) : ''}
                  pathLength={1}
                  className={unlocked ? 'constellation-edge is-unlocked' : 'constellation-edge'}
                  data-unlocked={unlocked}
                  initial={reduceMotion ? false : { opacity: 0, strokeDashoffset: 1 }}
                  animate={{
                    opacity: hidden ? 0 : dimmed ? 0.18 : 1,
                    strokeDashoffset: unlocked ? 0 : 0,
                  }}
                  transition={{
                    duration: reduceMotion ? 0 : motionTokens.duration.ui,
                    delay: reduceMotion ? 0 : index * 0.012,
                    ease: motionTokens.easing,
                  }}
                />
              );
            })}
          </g>
          <g className="constellation-nodes">
            {constellationNodes
              .slice()
              .sort(
                (left, right) => topicOrder.indexOf(left.topic) - topicOrder.indexOf(right.topic),
              )
              .map((node, index) => {
                const position = positions[node.topic];
                const strength = progress.strengths[node.topic];
                const topicProblems = progress.problemGroups[node.topic] ?? [];
                const radius = nodeRadius(topicProblems.length);
                const active = activeTopic === node.topic;
                const emphasized = active || focusTopic === node.topic;
                const dimmed = activeTopic !== null && !connectedTopics.has(node.topic);
                const hidden = !visibleTopics.has(node.topic);
                const circumference = 2 * Math.PI * (radius + 5);
                const isMobile = mobile;
                return (
                  <m.g
                    key={node.topic}
                    id={`constellation-topic-${node.mobileOrder}`}
                    ref={(element) => {
                      if (element) nodeRefs.current.set(node.topic, element);
                      else nodeRefs.current.delete(node.topic);
                    }}
                    className={`constellation-node strength-${strengthLevel(strength?.score ?? 0)} ${active ? 'is-active' : ''} ${emphasized ? 'is-emphasized' : ''}`}
                    role="button"
                    aria-hidden={hidden}
                    tabIndex={hidden ? -1 : 0}
                    aria-describedby={
                      activeTopic === node.topic ? 'constellation-node-details' : undefined
                    }
                    aria-label={`${node.topic}, ${strength?.score ?? 0}% strength, ${strength?.solved ?? 0} of ${strength?.total ?? 0} solved, ${topicStatusLabel(strength ?? { score: 0, solved: 0, total: 0, weightedSolved: 0, weightedTotal: 0, mockAccuracy: 0, recency: 0 })}`}
                    aria-pressed={active}
                    onClick={() => onSelect(node.topic)}
                    onFocus={() => onFocus(node.topic)}
                    onBlur={() => onFocus(null)}
                    onMouseEnter={() => onFocus(node.topic)}
                    onMouseLeave={() => onFocus(null)}
                    onKeyDown={(event) => handleNodeKeyDown(event, node.topic)}
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.76 }}
                    animate={{
                      opacity: hidden ? 0 : dimmed ? 0.25 : 1,
                      scale: hidden ? 0.8 : 1,
                    }}
                    transition={{
                      duration: reduceMotion ? 0 : motionTokens.duration.ui,
                      delay: reduceMotion ? 0 : index * 0.02,
                      ease: motionTokens.easing,
                    }}
                    style={{ pointerEvents: hidden ? 'none' : 'auto' }}
                  >
                    {position && strength && (
                      <>
                        <m.circle
                          className="constellation-ring-track"
                          cx={position.x}
                          cy={position.y}
                          r={radius + 5}
                          fill="none"
                          strokeDasharray={circumference}
                        />
                        <m.circle
                          className="constellation-strength-ring"
                          cx={position.x}
                          cy={position.y}
                          r={radius + 5}
                          fill="none"
                          strokeDasharray={circumference}
                          initial={reduceMotion ? false : { strokeDashoffset: circumference }}
                          animate={{
                            strokeDashoffset: circumference * (1 - strength.score / 100),
                            opacity: focusTopic === node.topic ? [1, 0.45, 1] : 1,
                          }}
                          transition={{
                            strokeDashoffset: {
                              duration: reduceMotion ? 0 : motionTokens.duration.page,
                              delay: reduceMotion ? 0 : index * 0.02 + 0.14,
                              ease: motionTokens.easing,
                            },
                            opacity:
                              focusTopic === node.topic && !reduceMotion
                                ? {
                                    duration: 1.8,
                                    repeat: Infinity,
                                    ease: motionTokens.easing,
                                  }
                                : { duration: 0 },
                          }}
                        />
                        <circle
                          className="constellation-node-fill"
                          cx={position.x}
                          cy={position.y}
                          r={radius}
                        />
                        {isMobile ? (
                          <text
                            className="constellation-node-label"
                            x={position.x + 48}
                            y={position.y - 2}
                          >
                            {node.topic}
                          </text>
                        ) : (
                          <text
                            className="constellation-node-label"
                            x={position.x + radius + 8}
                            y={position.y - 2}
                          >
                            {node.topic}
                          </text>
                        )}
                        <text
                          className="constellation-node-score"
                          x={position.x}
                          y={position.y + 5}
                          textAnchor="middle"
                        >
                          {strength.score}%
                        </text>
                      </>
                    )}
                  </m.g>
                );
              })}
          </g>
          {activeTopic && positions[activeTopic] && progress.strengths[activeTopic] && (
            <g className="constellation-callout" aria-hidden="true">
              {(() => {
                const position = positions[activeTopic];
                const radius = nodeRadius(progress.strengths[activeTopic]?.total ?? 0);
                const x = mobile
                  ? 112
                  : Math.min(position.x + radius + 44, desktopView.width - 206);
                const y = Math.max(8, Math.min(position.y - 48, view.height - 105));
                const topicStrength = progress.strengths[activeTopic];
                const topicProblems = progress.problemGroups[activeTopic] ?? [];
                return (
                  <>
                    <rect x={x} y={y} width="196" height="96" rx="6" />
                    <text x={x + 10} y={y + 20} className="callout-topic">
                      {activeTopic}
                    </text>
                    <text x={x + 10} y={y + 39}>
                      {topicStrength?.solved} / {topicStrength?.total} solved ·{' '}
                      {topicStrength?.score}%
                    </text>
                    <text x={x + 10} y={y + 56}>
                      Last practised: {formatPracticeDate(topicStrength?.lastPractised)}
                    </text>
                    <text x={x + 10} y={y + 73}>
                      Weakest tag: {weakestTag(topicProblems, statuses)}
                    </text>
                  </>
                );
              })()}
            </g>
          )}
        </g>
      </svg>
      {activeTopic && progress.strengths[activeTopic] && (
        <p id="constellation-node-details" className="sr-only" role="tooltip" aria-live="polite">
          {activeTopic}: {progress.strengths[activeTopic]?.solved} of{' '}
          {progress.strengths[activeTopic]?.total} solved, strength{' '}
          {progress.strengths[activeTopic]?.score} percent, last practised{' '}
          {formatPracticeDate(progress.strengths[activeTopic]?.lastPractised)}, weakest tag{' '}
          {weakestTag(progress.problemGroups[activeTopic] ?? [], statuses)}.
        </p>
      )}
    </div>
  );
}

export default function Constellation() {
  const statuses = usePrepStore((state) => state.problemStatuses);
  const attempts = usePrepStore((state) => state.quizAttempts);
  const topicLastPractised = usePrepStore((state) => state.topicLastPractised);
  const reduceMotion = useReducedMotionPreference();
  const threeDEffects = usePrepStore((state) => state.threeDEffects);
  const [graphView, setGraphView] = useState<'2d' | '3d'>('2d');
  const [capabilities, setCapabilities] = useState(() => detectDeviceCapabilities({ webgl: false }));
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const [filter, setFilter] = useState<TopicFilter>('All');
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [focusTopic, setFocusTopic] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const panelY = useMotionValue(0);
  const panelBackdropOpacity = useTransform(panelY, [0, 180], [1, 0.3]);
  const panelDragControls = useDragControls();
  useEffect(() => {
    setCapabilities(detectDeviceCapabilities());
  }, []);

  useEffect(() => {
    panelY.set(0);
  }, [panelY, selectedTopic]);
  const progress = useMemo(
    () => calculateConstellationProgress(statuses, attempts, topicLastPractised),
    [statuses, attempts, topicLastPractised],
  );
  const recommendation = useMemo(() => recommendNextTopic(progress), [progress]);
  const strengths = Object.fromEntries(
    Object.entries(progress.strengths).map(([topic, value]) => [topic, value.score]),
  );
  const hasProgress = Object.values(statuses).some((status) => status !== 'todo');
  const selectedNode = constellationNodes.find((node) => node.topic === selectedTopic);
  const selectedStrength = selectedTopic ? progress.strengths[selectedTopic] : undefined;
  const selectedProblems = selectedTopic ? (progress.problemGroups[selectedTopic] ?? []) : [];
  const suggestions = selectedProblems
    .filter((problem) => statuses[problem.id] !== 'solved' && problem.difficulty !== 'Hard')
    .sort((left, right) => left.title.length - right.title.length)
    .slice(0, 3);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setMobile(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const focusRecommended = () => {
    if (!recommendation) return;
    setFocusTopic(recommendation.topic);
    setActiveTopic(recommendation.topic);
    viewportRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    const recommendedNode = constellationNodes.find((node) => node.topic === recommendation.topic);
    if (recommendedNode) {
      document
        .getElementById(`constellation-topic-${recommendedNode.mobileOrder}`)
        ?.focus({ preventScroll: true });
    }
  };

  const handleZoom = (change: number) => {
    const svg = document.querySelector<SVGSVGElement>('.constellation-svg');
    if (!svg || mobile) return;
    svg.dispatchEvent(new CustomEvent('constellation-zoom', { detail: change }));
  };

  const zeroProgress = !hasProgress && attempts.length === 0;

  return (
    <>
      <PageHeading
        title="Skill Constellation"
        description="See how your DSA topics connect, where you are strongest, and what to study next."
        action={<FormulaPopover />}
      />
      {recommendation && (
        <section className="constellation-recommendation" aria-label="Next best topic">
          <span className="constellation-recommendation-icon" aria-hidden="true">
            <ArrowDownRight size={18} />
          </span>
          <div>
            <strong>Next best topic: {recommendation.topic}</strong>
            <p>
              {recommendation.unlocks
                ? `${recommendation.topic} is at ${recommendation.strength.score}% and unlocks ${recommendation.unlocks} at 40%.`
                : `${recommendation.topic} is your weakest unlocked topic at ${recommendation.strength.score}%.`}
            </p>
          </div>
          <Button onClick={focusRecommended}>Focus topic</Button>
        </section>
      )}
      {zeroProgress && (
        <section className="constellation-first-problem" aria-label="Get started">
          <p>Solve your first problem to light up the map.</p>
          <Link className="button button-primary" to="/dsa?topic=Arrays&status=todo">
            Start with Arrays
          </Link>
        </section>
      )}
      <Card
        className="constellation-card"
        style={reduceMotion ? undefined : { viewTransitionName: 'constellation-widget' }}
      >
        <div className="constellation-controls">
          <div className="segmented-control" role="group" aria-label="Constellation view">
            <button type="button" className={graphView === '2d' ? 'is-selected' : ''} aria-pressed={graphView === '2d'} onClick={() => setGraphView('2d')}>2D</button>
            <button type="button" className={graphView === '3d' ? 'is-selected' : ''} aria-pressed={graphView === '3d'} onClick={() => setGraphView('3d')}>3D</button>
          </div>
          <div className="constellation-filters" role="group" aria-label="Filter topics">
            {filters.map((item) => (
              <button
                key={item}
                className={`constellation-filter ${filter === item ? 'is-selected' : ''}`}
                aria-pressed={filter === item}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="constellation-zoom" aria-label="Graph zoom controls">
            <button
              className="icon-button"
              aria-label="Zoom out"
              disabled={mobile}
              onClick={() => handleZoom(-0.1)}
            >
              <Minus size={16} />
            </button>
            <span>{mobile ? 'Scroll to pan' : 'Wheel to zoom'}</span>
            <button
              className="icon-button"
              aria-label="Zoom in"
              disabled={mobile}
              onClick={() => handleZoom(0.1)}
            >
              <Plus size={16} />
            </button>
            <button
              className="icon-button"
              aria-label="Reset graph view"
              disabled={mobile}
              onClick={() => {
                const svg = document.querySelector<SVGSVGElement>('.constellation-svg');
                if (!svg) return;
                svg.dispatchEvent(new CustomEvent('constellation-reset-view'));
              }}
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
        <StrengthLegend />
        <div ref={viewportRef}>
          {graphView === '3d' && selectThreeMode(threeDEffects, capabilities) !== 'fallback' ? (
            <Suspense fallback={<div className="webgl-scene-skeleton" aria-label="Loading 3D constellation" />}>
              <ConstellationWebGL
                progress={progress}
                reduced={selectThreeMode(threeDEffects, capabilities) === 'reduced' || reduceMotion}
                onSelect={(topic) => {
                  setSelectedTopic(topic);
                  setActiveTopic(topic);
                }}
              />
            </Suspense>
          ) : (
          <TopicGraph
            progress={progress}
            mobile={mobile}
            filter={filter}
            activeTopic={activeTopic}
            focusTopic={focusTopic}
            statuses={statuses}
            onFocus={setActiveTopic}
            onSelect={(topic) => {
              setSelectedTopic(topic);
              setActiveTopic(topic);
            }}
            reduceMotion={reduceMotion}
          />
          )}
        </div>
        <p className="constellation-hint">
          Select a topic for practice suggestions. Use arrow keys to move between connected topics.
        </p>
      </Card>
      <table className="sr-only constellation-accessible-table">
        <caption>Skill Constellation topic strengths and unlock status</caption>
        <thead>
          <tr>
            <th scope="col">Topic</th>
            <th scope="col">Strength</th>
            <th scope="col">Status</th>
            <th scope="col">Solved</th>
            <th scope="col">Unlock status</th>
          </tr>
        </thead>
        <tbody>
          {topicOrder.map((topic) => {
            const strength = progress.strengths[topic];
            return (
              <tr key={topic}>
                <th scope="row">{topic}</th>
                <td>{strength?.score ?? 0}%</td>
                <td>{strength ? topicStatusLabel(strength) : 'Not started'}</td>
                <td>
                  {strength?.solved ?? 0} of {strength?.total ?? 0}
                </td>
                <td>
                  {isTopicLocked(topic, constellationEdges, strengths) ? 'Locked' : 'Unlocked'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!hasProgress && (
        <p className="sr-only">
          All topics are not started. Arrays is the recommended first topic.
        </p>
      )}
      <Dialog.Root
        open={selectedTopic !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTopic(null);
        }}
      >
        <AnimatePresence>
          {selectedTopic && selectedStrength && selectedNode && (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild>
                <m.div
                  className="dialog-overlay"
                  style={{ opacity: panelBackdropOpacity }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : motionTokens.duration.ui }}
                />
              </Dialog.Overlay>
              <Dialog.Content asChild>
                <m.section
                  className="constellation-topic-panel"
                  style={mobile ? { y: panelY } : undefined}
                  drag={mobile && !reduceMotion ? 'y' : false}
                  dragListener={false}
                  dragControls={panelDragControls}
                  dragConstraints={{ top: 0, bottom: window.innerHeight }}
                  dragElastic={0.12}
                  dragMomentum={false}
                  onDragEnd={(_, info) => {
                    if (info.offset.y > 110 || info.velocity.y > 650) setSelectedTopic(null);
                    else animate(panelY, 0, motionTokens.spring.soft);
                  }}
                  initial={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.97, ...(mobile ? {} : { y: 8 }) }
                  }
                  animate={mobile ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: 0 }}
                  exit={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.97, ...(mobile ? {} : { y: 8 }) }
                  }
                  transition={
                    reduceMotion
                      ? { duration: motionTokens.duration.micro }
                      : motionTokens.spring.soft
                  }
                >
                  <div
                    className="constellation-panel-header"
                    onPointerDown={(event) => {
                      if (
                        mobile &&
                        !reduceMotion &&
                        !(event.target instanceof Element && event.target.closest('button'))
                      ) {
                        panelDragControls.start(event);
                      }
                    }}
                  >
                    <div>
                      <Dialog.Title>{selectedTopic}</Dialog.Title>
                      <Dialog.Description>Topic progress and suggested practice</Dialog.Description>
                    </div>
                    <Dialog.Close asChild>
                      <button className="icon-button" aria-label="Close topic details">
                        <X size={18} />
                      </button>
                    </Dialog.Close>
                  </div>
                  <div className="constellation-panel-score">
                    <strong>{selectedStrength.score}%</strong>
                    <span>{topicStatusLabel(selectedStrength)}</span>
                  </div>
                  <ProgressBar value={selectedStrength.score} label={`${selectedTopic} strength`} />
                  <dl className="constellation-detail-list">
                    <div>
                      <dt>Problems solved</dt>
                      <dd>
                        {selectedStrength.solved} / {selectedStrength.total}
                      </dd>
                    </div>
                    <div>
                      <dt>Mock accuracy</dt>
                      <dd>{selectedStrength.mockAccuracy}%</dd>
                    </div>
                    <div>
                      <dt>Last practised</dt>
                      <dd>{formatPracticeDate(selectedStrength.lastPractised)}</dd>
                    </div>
                    <div>
                      <dt>Weakest tag</dt>
                      <dd>{weakestTag(selectedProblems, statuses)}</dd>
                    </div>
                    <div>
                      <dt>Prerequisites</dt>
                      <dd>
                        {constellationEdges.filter((edge) => edge.to === selectedTopic).length
                          ? constellationEdges
                              .filter((edge) => edge.to === selectedTopic)
                              .map((edge) => `${edge.from} (${strengths[edge.from] ?? 0}%)`)
                              .join(', ')
                          : 'None'}
                      </dd>
                    </div>
                  </dl>
                  <div className="constellation-suggestions">
                    <h3>Suggested problems</h3>
                    {suggestions.length ? (
                      <ol>
                        {suggestions.map((problem) => (
                          <li key={problem.id}>
                            <a href={problem.url} target="_blank" rel="noreferrer">
                              {problem.title}
                            </a>
                            <span>{problem.difficulty}</span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="muted small">
                        No unsolved Easy or Medium problems remain in this topic.
                      </p>
                    )}
                  </div>
                  <div className="constellation-panel-actions">
                    <Link
                      className="button button-primary"
                      to={`/dsa?topic=${encodeURIComponent(selectedTopic)}&status=todo`}
                      onClick={() => setSelectedTopic(null)}
                    >
                      Practise this topic <ArrowRight size={15} />
                    </Link>
                    {selectedNode.visualizer && (
                      <Link className="button" to={selectedNode.visualizer}>
                        Visualise
                      </Link>
                    )}
                  </div>
                </m.section>
              </Dialog.Content>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>
    </>
  );
}
