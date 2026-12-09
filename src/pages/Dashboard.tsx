import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Popover from '@radix-ui/react-popover';
import { m } from 'motion/react';
import { ArrowRight, BookOpenCheck, Flame, Info, Target } from 'lucide-react';
import { problems, topics } from '../data/problems';
import { usePrepStore } from '../store/usePrepStore';
import { calculateReadiness, calculateStreak } from '../lib/metrics';
import { dateKey } from '../lib/date';
import {
  Card,
  CountUp,
  EmptyState,
  PageHeading,
  ProgressBar,
  SectionTitle,
  Stat,
  StaggeredGrid,
  UndoToast,
} from '../components/UI';
import { DemoDataActions } from '../components/DemoDataActions';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';
import { addDays } from '../lib/date';
import { calculateConstellationProgress, recommendNextTopic } from '../lib/constellation';
import { ConstellationMiniMap } from '../components/ConstellationMiniMap';
import { SimulatorCard } from './Simulator';
import { ProgressStack } from '../components/ProgressStack';

const todayKey = () => dateKey();

export default function Dashboard() {
  const profile = usePrepStore((state) => state.profile);
  const problemStatuses = usePrepStore((state) => state.problemStatuses);
  const attempts = usePrepStore((state) => state.quizAttempts);
  const tasks = usePrepStore((state) => state.tasks);
  const activityDates = usePrepStore((state) => state.activityDates);
  const topicLastPractised = usePrepStore((state) => state.topicLastPractised);
  const threeDEffects = usePrepStore((state) => state.threeDEffects);
  const updateTask = usePrepStore((state) => state.updateTask);
  const undoTaskUpdate = usePrepStore((state) => state.undoTaskUpdate);
  const [undoTask, setUndoTask] = useState<{
    id: number;
    message: string;
    undo: () => void;
  } | null>(null);
  const solved = problems.filter((problem) => problemStatuses[problem.id] === 'solved');
  const score = calculateReadiness(problems, problemStatuses, attempts, tasks);
  const streak = calculateStreak(activityDates);
  const reduceMotion = useReducedMotionPreference();
  const streakDays = Array.from({ length: 7 }, (_, index) => {
    const date = dateKey(addDays(new Date(), index - 6));
    return { date, active: activityDates.includes(date), index };
  });
  const daysUntil = profile.driveDate
    ? Math.max(
        0,
        Math.ceil(
          (new Date(`${profile.driveDate}T00:00:00`).getTime() -
            new Date(`${todayKey()}T00:00:00`).getTime()) /
            86400000,
        ),
      )
    : null;
  const todaysTasks = tasks.filter((task) => task.date === todayKey());
  const weakTopic = useMemo(
    () =>
      topics
        .map((topic) => ({
          topic,
          done: problems.filter(
            (problem) => problem.topic === topic && problemStatuses[problem.id] === 'solved',
          ).length,
          total: problems.filter((problem) => problem.topic === topic).length,
        }))
        .sort((a, b) => a.done / Math.max(1, a.total) - b.done / Math.max(1, b.total))[0],
    [problemStatuses],
  );
  const lastSolved = solved.at(-1);
  const difficulty = ['Easy', 'Medium', 'Hard'].map(
    (level) => [level, solved.filter((problem) => problem.difficulty === level).length] as const,
  );
  const constellationProgress = useMemo(
    () => calculateConstellationProgress(problemStatuses, attempts, topicLastPractised),
    [problemStatuses, attempts, topicLastPractised],
  );
  const nextConstellationTopic = recommendNextTopic(constellationProgress)?.topic ?? null;
  const updateTaskWithUndo = (taskId: string, done: boolean) => {
    const previousTask = tasks.find((task) => task.id === taskId);
    if (!previousTask || previousTask.done === done) return;
    const activityTimestamp = done && !previousTask.done ? new Date().toISOString() : undefined;
    const activityDateAlreadyPresent = activityTimestamp
      ? usePrepStore.getState().activityDates.includes(dateKey(new Date(activityTimestamp)))
      : true;
    updateTask(taskId, { done }, activityTimestamp);
    setUndoTask({
      id: Date.now(),
      message: done ? 'Task completed.' : 'Task reopened.',
      undo: () =>
        undoTaskUpdate({
          id: taskId,
          previousTask,
          activityTimestamp,
          activityDateAlreadyPresent,
        }),
    });
  };

  return (
    <>
      <PageHeading
        title={`Good ${getGreeting()}, ${profile.name || 'there'}`}
        description="Your placement preparation, in one place."
      />
      <section className="dashboard-greeting" aria-label="Preparation overview">
        <p>
          {daysUntil === null
            ? 'Set your drive date in Settings to get a day-by-day countdown.'
            : `${daysUntil} days until your drive. Keep your preparation consistent.`}
        </p>
      </section>
      <StaggeredGrid className="grid-4 dashboard-stats" style={{ marginTop: 16, marginBottom: 18 }}>
        <Stat
          label="Readiness score"
          value={<CountUp value={score} suffix="%" />}
          detail="Across DSA, tests, and planner"
        />
        <Stat
          label="Current streak"
          value={
            <span className="icon-text">
              <Flame size={20} />
              <m.span
                key={streak}
                initial={reduceMotion ? false : { y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  duration: reduceMotion ? 0 : motionTokens.duration.ui,
                  ease: motionTokens.easing,
                }}
                aria-live="polite"
                aria-atomic="true"
              >
                {streak} {streak === 1 ? 'day' : 'days'}
              </m.span>
            </span>
          }
          detail={
            <span className="streak-detail">
              <span>Daily activity, including today</span>
              <span className="streak-days" aria-label="Activity for the last seven days">
                {streakDays.map(({ date, active, index }) => (
                  <m.span
                    key={date}
                    className={`streak-day ${active ? 'is-active' : ''}`}
                    title={`${date}${active ? ': active' : ': no activity'}`}
                    initial={reduceMotion ? false : { scale: 0.65, opacity: 0.4 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      duration: reduceMotion ? 0 : motionTokens.duration.micro,
                      delay: reduceMotion ? 0 : index * motionTokens.stagger,
                      ease: motionTokens.easing,
                    }}
                  />
                ))}
              </span>
            </span>
          }
        />
        <Stat
          label="Drive countdown"
          value={
            daysUntil === null ? (
              '—'
            ) : (
              <CountUp value={daysUntil} suffix={daysUntil === 1 ? ' day' : ' days'} />
            )
          }
          detail={profile.driveDate || 'Add a drive date in Settings'}
        />
        <Stat
          label="Problems solved"
          value={
            <>
              <CountUp value={solved.length} /> / {problems.length}
            </>
          }
          detail="Across 12 core topics"
        />
      </StaggeredGrid>
      <Card className="dashboard-constellation-card">
        <SectionTitle
          title="Skill Constellation"
          action={
            <Link
              to="/constellation"
              className="small"
              viewTransition={!reduceMotion}
              style={reduceMotion ? undefined : { viewTransitionName: 'constellation-widget' }}
            >
              Open full map <ArrowRight size={13} />
            </Link>
          }
        />
        <ConstellationMiniMap progress={constellationProgress} nextTopic={nextConstellationTopic} />
      </Card>
      <SimulatorCard />
      <ProgressStack progress={constellationProgress} preference={threeDEffects} />
      <div className="grid grid-2" style={{ marginBottom: 18 }}>
        <Card>
          <div className="section-title">
            <h2>Readiness</h2>
            <Popover.Root>
              <Popover.Trigger asChild>
                <button className="icon-button" aria-label="How readiness is calculated">
                  <Info size={17} />
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  className="tooltip-content"
                  side="bottom"
                  style={{ maxWidth: 280, padding: 14, lineHeight: 1.6 }}
                >
                  Readiness is weighted from solved DSA problems (50%), mock-test accuracy (30%),
                  and planner completion (20%). Sections without activity start at zero.
                  <Popover.Arrow className="tooltip-arrow" />
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
          <div className="readiness-score">
            <div className="score-ring">
              <svg viewBox="0 0 100 100" role="img" aria-label={`Readiness score ${score} percent`}>
                <circle className="score-ring-track" cx="50" cy="50" r="42" />
                <m.circle
                  className="score-ring-progress"
                  cx="50"
                  cy="50"
                  r="42"
                  strokeDasharray="264"
                  initial={reduceMotion ? false : { strokeDashoffset: 264 }}
                  animate={{ strokeDashoffset: 264 - (264 * score) / 100 }}
                  transition={{
                    duration: reduceMotion ? 0 : motionTokens.duration.page,
                    ease: motionTokens.easing,
                  }}
                />
              </svg>
              <div className="score-ring-inner">
                <CountUp value={score} announce={false} />
              </div>
            </div>
            <div>
              <strong>
                {score >= 70
                  ? 'Good progress'
                  : score >= 35
                    ? 'Building momentum'
                    : 'Start with one task'}
              </strong>
              <p className="score-caption">
                Update your sheet and take a mock test to improve this score.
              </p>
              <Link to="/analytics" className="small">
                See analytics <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </Card>
        <Card>
          <SectionTitle title="Solved by difficulty" />
          {difficulty.map(([level, count]) => (
            <div key={level} className="topic-progress">
              <span>{level}</span>
              <ProgressBar
                value={solved.length ? (count / solved.length) * 100 : 0}
                label={`${level} problems`}
              />
              <span className="mono">{count}</span>
            </div>
          ))}
          <p className="small muted" style={{ margin: '12px 0 0' }}>
            Solve problems in the DSA sheet to build your breakdown.
          </p>
        </Card>
      </div>
      <div className="grid grid-2">
        <Card>
          <SectionTitle title="Continue where you left off" />
          {lastSolved ? (
            <div className="task-row">
              <span className="company-monogram">
                <BookOpenCheck size={18} />
              </span>
              <div className="task-content">
                <strong>{lastSolved.title}</strong>
                <span>{lastSolved.topic} · solved</span>
              </div>
              <Link to="/dsa" aria-label="Open DSA sheet">
                <ArrowRight size={18} />
              </Link>
            </div>
          ) : (
            <EmptyState
              title="Your next problem is ready"
              description="Start with a foundational problem and log your first solution."
              action={
                <div className="empty-state-actions">
                  <Link className="button button-primary" to="/dsa">
                    Open DSA sheet
                  </Link>
                  <DemoDataActions />
                </div>
              }
            />
          )}
          <Link className="text-link" to="/dsa">
            Browse all problems <ArrowRight size={14} />
          </Link>
        </Card>
        <Card>
          <SectionTitle
            title="Today’s plan"
            action={
              <Link to="/planner" className="small">
                Open planner
              </Link>
            }
          />
          {todaysTasks.length ? (
            todaysTasks.map((task) => (
              <label key={task.id} className={`task-row ${task.done ? 'task-done' : ''}`}>
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={(event) => updateTaskWithUndo(task.id, event.target.checked)}
                />
                <span className="task-content">
                  <strong>{task.title}</strong>
                  <span>{task.durationMinutes} min</span>
                </span>
              </label>
            ))
          ) : (
            <EmptyState
              title="No tasks scheduled today"
              description="Add a study task or generate a revision schedule."
              action={
                <div className="empty-state-actions">
                  <Link className="button" to="/planner">
                    Plan a session
                  </Link>
                  <DemoDataActions />
                </div>
              }
            />
          )}
          {weakTopic && (
            <div className="focus-suggestion" style={{ marginTop: 15, padding: 12 }}>
              <div className="inline-meta">
                <Target size={15} /> Suggested focus
              </div>
              <p style={{ marginTop: 7 }}>
                Review {weakTopic.topic}: {weakTopic.done} of {weakTopic.total} problems solved.
              </p>
              <Link to={`/dsa?topic=${encodeURIComponent(weakTopic.topic)}`} className="small">
                Practice this topic <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </Card>
      </div>
      {undoTask && (
        <UndoToast
          key={undoTask.id}
          message={undoTask.message}
          onUndo={undoTask.undo}
          onDismiss={() => setUndoTask(null)}
        />
      )}
    </>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
}
