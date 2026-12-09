import { useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, CalendarPlus, List, WandSparkles } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { problems, topics } from '../data/problems';
import { usePrepStore } from '../store/usePrepStore';
import { addDays, dateKey } from '../lib/date';
import { createId } from '../lib/id';
import { Button, Card, EmptyState, PageHeading, UndoToast } from '../components/UI';
import { DemoDataActions } from '../components/DemoDataActions';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';

export default function Planner() {
  const tasks = usePrepStore((state) => state.tasks);
  const profile = usePrepStore((state) => state.profile);
  const statuses = usePrepStore((state) => state.problemStatuses);
  const addTask = usePrepStore((state) => state.addTask);
  const removeTask = usePrepStore((state) => state.removeTask);
  const updateTask = usePrepStore((state) => state.updateTask);
  const undoTaskUpdate = usePrepStore((state) => state.undoTaskUpdate);
  const [view, setView] = useState<'list' | 'week'>('list');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(dateKey());
  const [duration, setDuration] = useState(30);
  const [dragged, setDragged] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<{
    id: number;
    message: string;
    undo: () => void;
  } | null>(null);
  const reduceMotion = useReducedMotionPreference();
  const sortedTasks = useMemo(
    () => [...tasks].sort((a, b) => a.date.localeCompare(b.date)),
    [tasks],
  );
  const weakTopics = useMemo(
    () =>
      topics
        .map((topic) => ({
          topic,
          done: problems.filter(
            (problem) => problem.topic === topic && statuses[problem.id] === 'solved',
          ).length,
          total: problems.filter((problem) => problem.topic === topic).length,
        }))
        .sort((a, b) => a.done / Math.max(1, a.total) - b.done / Math.max(1, b.total))
        .slice(0, 3),
    [statuses],
  );

  const submitTask = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !date) return;
    const task = {
      id: createId('task'),
      title: title.trim(),
      date,
      durationMinutes: duration,
      done: false,
    };
    addTask(task);
    setUndoToast({
      id: Date.now(),
      message: 'Task added to planner.',
      undo: () => removeTask(task.id),
    });
    setTitle('');
  };

  const generatePlan = () => {
    const today = new Date();
    const end = profile.driveDate ? new Date(`${profile.driveDate}T00:00:00`) : addDays(today, 14);
    const totalDays = Math.max(
      1,
      Math.min(42, Math.ceil((end.getTime() - today.getTime()) / 86400000)),
    );
    const taskIds: string[] = [];
    weakTopics.forEach((topic, index) => {
      for (let day = index; day < totalDays; day += 3) {
        const scheduled = addDays(today, day);
        const id = createId('revision');
        taskIds.push(id);
        addTask({
          id,
          title: `${topic.topic}: ${day % 2 === 0 ? 'solve 3 problems' : 'review mistakes'}`,
          date: dateKey(scheduled),
          durationMinutes: day % 2 === 0 ? 45 : 25,
          done: false,
          source: 'Revision schedule',
        });
      }
    });
    setUndoToast({
      id: Date.now(),
      message: 'Revision schedule added.',
      undo: () => taskIds.forEach(removeTask),
    });
  };

  const firstDay = new Date();
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(firstDay, index));
  const updateTaskWithUndo = (
    taskId: string,
    change: { date?: string; done?: boolean },
    message: string,
  ) => {
    const previous = tasks.find((task) => task.id === taskId);
    if (!previous) return;
    const activityTimestamp =
      change.done === true && !previous.done ? new Date().toISOString() : undefined;
    const activityDateAlreadyPresent = activityTimestamp
      ? usePrepStore.getState().activityDates.includes(dateKey(new Date(activityTimestamp)))
      : true;
    updateTask(taskId, change, activityTimestamp);
    setUndoToast({
      id: Date.now(),
      message,
      undo: () =>
        undoTaskUpdate({
          id: taskId,
          previousTask: previous,
          activityTimestamp,
          activityDateAlreadyPresent,
        }),
    });
  };
  const moveTask = (taskId: string, day: Date) =>
    updateTaskWithUndo(taskId, { date: dateKey(day) }, 'Task rescheduled.');

  return (
    <>
      <PageHeading
        title="Planner"
        description="Schedule focused preparation sessions and track what you finish."
        action={
          <Button variant="primary" icon={<WandSparkles size={16} />} onClick={generatePlan}>
            Generate revision plan
          </Button>
        }
      />
      <div className="grid grid-2 planner-top" style={{ marginBottom: 20 }}>
        <Card>
          <h2>Add a task</h2>
          <form className="planner-form" onSubmit={submitTask}>
            <label>
              What will you work on?
              <input
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Review binary search patterns"
              />
            </label>
            <div className="planner-form-row">
              <label>
                Date
                <input
                  required
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
              <label>
                Duration
                <select
                  value={duration}
                  onChange={(event) => setDuration(Number(event.target.value))}
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={90}>90 minutes</option>
                </select>
              </label>
            </div>
            <Button type="submit" variant="primary" icon={<CalendarPlus size={16} />}>
              Add to planner
            </Button>
          </form>
        </Card>
        <Card>
          <div className="section-title">
            <h2>Revision focus</h2>
            <CalendarClock size={18} className="muted" />
          </div>
          <p className="muted small">
            A short schedule for your weakest topics, ending on your drive date when set.
          </p>
          {weakTopics.map((topic) => (
            <div key={topic.topic} className="topic-progress">
              <span>{topic.topic}</span>
              <span className="muted">
                {topic.total ? Math.round((topic.done / topic.total) * 100) : 0}% complete
              </span>
              <strong className="mono">{topic.total - topic.done} left</strong>
            </div>
          ))}
        </Card>
      </div>
      <Card>
        <div className="section-title">
          <div>
            <h2>Your schedule</h2>
            <p className="muted small">
              {tasks.length} tasks · {tasks.filter((task) => task.done).length} completed
            </p>
          </div>
          <div className="view-toggle">
            <Button
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
              icon={<List size={15} />}
            >
              List
            </Button>
            <Button aria-pressed={view === 'week'} onClick={() => setView('week')}>
              Week
            </Button>
          </div>
        </div>
        {view === 'list' ? (
          sortedTasks.length ? (
            <div>
              <AnimatePresence mode="popLayout" initial={false}>
                {sortedTasks.map((task, index) => {
                  const overdue = task.date < dateKey() && !task.done;
                  return (
                    <m.div
                      key={task.id}
                      className={`planner-task ${overdue ? 'task-overdue' : ''} ${dragged === task.id ? 'task-dragging' : ''}`}
                      draggable
                      layout={index < 12}
                      onDragStart={() => setDragged(task.id)}
                      onDragEnd={() => setDragged(null)}
                      animate={{
                        scale: dragged === task.id && !reduceMotion ? 1.02 : 1,
                        opacity: task.done ? 0.92 : 1,
                      }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : dragged === task.id
                            ? motionTokens.spring.snappy
                            : {
                                duration: reduceMotion
                                  ? motionTokens.duration.micro
                                  : motionTokens.duration.ui,
                                ease: motionTokens.easing,
                              }
                      }
                    >
                      <input
                        type="checkbox"
                        aria-label={`Mark ${task.title} complete`}
                        checked={task.done}
                        onChange={(event) =>
                          updateTaskWithUndo(
                            task.id,
                            { done: event.target.checked },
                            event.target.checked ? 'Task completed.' : 'Task reopened.',
                          )
                        }
                      />
                      <div className={`task-content ${task.done ? 'task-done' : ''}`}>
                        <strong>
                          <span className="task-title-strike">{task.title}</span>
                        </strong>
                        <span className={overdue ? 'overdue' : ''}>
                          {new Date(`${task.date}T00:00:00`).toLocaleDateString(undefined, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          · {task.durationMinutes} min {task.source ? `· ${task.source}` : ''}
                          {overdue ? ' · Overdue' : ''}
                        </span>
                      </div>
                      <label className="reschedule-control">
                        <span className="sr-only">Reschedule {task.title}</span>
                        <input
                          aria-label={`Reschedule ${task.title}`}
                          type="date"
                          value={task.date}
                          onChange={(event) =>
                            updateTaskWithUndo(
                              task.id,
                              { date: event.target.value },
                              'Task rescheduled.',
                            )
                          }
                        />
                      </label>
                    </m.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            <EmptyState
              title="Your planner is clear"
              description="Add one task or generate a schedule based on your weaker DSA topics."
              action={
                <div className="empty-state-actions">
                  <Button onClick={generatePlan} icon={<WandSparkles size={15} />}>
                    Generate revision plan
                  </Button>
                  <DemoDataActions />
                </div>
              }
            />
          )
        ) : (
          <div className="week-grid">
            {weekDays.map((day) => {
              const key = dateKey(day);
              const dayTasks = tasks.filter((task) => task.date === key);
              return (
                <div
                  key={key}
                  className="week-day"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (dragged) moveTask(dragged, day);
                  }}
                >
                  <strong>
                    {day.toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </strong>
                  {dayTasks.map((task) => (
                    <div key={task.id} className="week-task">
                      <label className="week-task-label">
                        <input
                          type="checkbox"
                          checked={task.done}
                          onChange={(event) =>
                            updateTaskWithUndo(
                              task.id,
                              { done: event.target.checked },
                              event.target.checked ? 'Task completed.' : 'Task reopened.',
                            )
                          }
                          aria-label={`Mark ${task.title} complete`}
                        />
                        {task.title}
                      </label>
                    </div>
                  ))}
                  <label className="drop-day-label">
                    Drop task here
                    <span className="sr-only">or use the reschedule date field in list view</span>
                  </label>
                </div>
              );
            })}
          </div>
        )}
        {view === 'week' && (
          <p className="small muted" style={{ marginBottom: 0 }}>
            Move tasks by dragging to a day, or use the keyboard-accessible reschedule date field in
            List view.
          </p>
        )}
      </Card>
      {undoToast && (
        <UndoToast
          key={undoToast.id}
          message={undoToast.message}
          onUndo={undoToast.undo}
          onDismiss={() => setUndoToast(null)}
        />
      )}
    </>
  );
}
