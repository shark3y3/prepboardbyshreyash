import { beforeEach, describe, expect, it } from 'vitest';
import { problems } from '../data/problems';
import { dateKey } from '../lib/date';
import { calculateStreak } from '../lib/metrics';
import { usePrepStore } from './usePrepStore';

describe('demo progress actions', () => {
  beforeEach(() => {
    usePrepStore.getState().resetProgress();
  });

  it('loads the sample progress and clears only generated records', () => {
    const store = usePrepStore.getState();
    const existingProblemId = problems[0].id;
    store.setProblemStatus(existingProblemId, 'attempted');
    store.setProblemStatus(problems[1].id, 'attempted');

    usePrepStore.getState().loadDemoData();
    const loaded = usePrepStore.getState();
    expect(
      Object.values(loaded.problemStatuses).filter((status) => status === 'solved').length,
    ).toBe(66);
    expect(loaded.quizAttempts).toHaveLength(3);
    expect(loaded.tasks.length).toBeGreaterThanOrEqual(10);
    expect(calculateStreak(loaded.activityDates)).toBe(9);
    loaded.setProblemStatus(existingProblemId, 'revisit');

    loaded.addTask({
      id: 'my-task',
      title: 'My own study session',
      date: new Date().toISOString().slice(0, 10),
      durationMinutes: 30,
      done: false,
    });
    usePrepStore.getState().clearDemoData();
    const cleared = usePrepStore.getState();

    expect(cleared.problemStatuses[existingProblemId]).toBe('revisit');
    expect(cleared.problemStatuses[problems[1].id]).toBe('attempted');
    expect(
      Object.values(cleared.problemStatuses).filter((status) => status === 'solved'),
    ).toHaveLength(0);
    expect(cleared.quizAttempts).toHaveLength(0);
    expect(cleared.tasks.map((task) => task.id)).toEqual(['my-task']);
    expect(cleared.demoDataSnapshot).toBeNull();
  });

  it('persists the selected boot animation preference', async () => {
    expect(usePrepStore.getState().bootAnimation).toBe('every-load');
    usePrepStore.getState().setBootAnimation('once-per-session');

    const saved = JSON.parse(localStorage.getItem('prepboard-storage') ?? '{}') as {
      state?: { bootAnimation?: string };
    };
    expect(saved.state?.bootAnimation).toBe('once-per-session');

    await usePrepStore.persist.rehydrate();
    expect(usePrepStore.getState().bootAnimation).toBe('once-per-session');
  });

  it('migrates demo snapshots saved before changed problem tracking existed', async () => {
    const problemId = problems[0].id;
    localStorage.setItem(
      'prepboard-storage',
      JSON.stringify({
        state: {
          problemStatuses: { [problemId]: 'solved' },
          demoDataSnapshot: {
            previousStatuses: { [problemId]: null },
            addedActivityDates: [],
            activityTimestamps: [],
            taskIds: [],
            attemptIds: [],
          },
        },
        version: 1,
      }),
    );

    await usePrepStore.persist.rehydrate();
    expect(usePrepStore.getState().demoDataSnapshot?.changedProblemIds).toEqual([]);

    usePrepStore.getState().clearDemoData();
    expect(usePrepStore.getState().problemStatuses[problemId]).toBeUndefined();
  });

  it('tracks topic practice and restores its previous timestamp when demo data is cleared', () => {
    const problem = problems[0];
    usePrepStore.getState().setProblemStatus(problem.id, 'attempted');
    const previousPractice = usePrepStore.getState().topicLastPractised[problem.topic];
    expect(previousPractice).toBeTruthy();

    usePrepStore.getState().loadDemoData();
    expect(usePrepStore.getState().topicLastPractised[problem.topic]).not.toBe(previousPractice);

    usePrepStore.getState().clearDemoData();
    expect(usePrepStore.getState().topicLastPractised[problem.topic]).toBe(previousPractice);
  });

  it('undoes a solved problem without leaving its activity or practice timestamp behind', () => {
    const problem = problems[0];
    const store = usePrepStore.getState();
    store.setProblemStatus(problem.id, 'attempted');
    const previousState = usePrepStore.getState();
    const appliedAt = new Date().toISOString();
    const change = {
      id: problem.id,
      previousStatus: 'attempted' as const,
      appliedAt,
      previousTopicLastPractised: previousState.topicLastPractised[problem.topic] ?? null,
      activityDateAlreadyPresent: previousState.activityDates.includes(
        dateKey(new Date(appliedAt)),
      ),
      wasMarkedAsDemoChange: false,
    };

    usePrepStore.getState().setProblemStatus(problem.id, 'solved', appliedAt);
    usePrepStore.getState().undoProblemStatus(change);

    const restored = usePrepStore.getState();
    expect(restored.problemStatuses[problem.id]).toBe('attempted');
    expect(restored.topicLastPractised[problem.topic]).toBe(change.previousTopicLastPractised);
    expect(restored.activityTimestamps).not.toContain(appliedAt);
    expect(restored.activityDates).toEqual(previousState.activityDates);
  });

  it('undoes planner completion and removes only the activity it added', () => {
    const task = {
      id: 'undo-task',
      title: 'Review arrays',
      date: new Date().toISOString().slice(0, 10),
      durationMinutes: 30,
      done: false,
    };
    const appliedAt = new Date().toISOString();
    usePrepStore.getState().addTask(task);
    const before = usePrepStore.getState();

    usePrepStore.getState().updateTask(task.id, { done: true }, appliedAt);
    usePrepStore.getState().undoTaskUpdate({
      id: task.id,
      previousTask: task,
      activityTimestamp: appliedAt,
      activityDateAlreadyPresent: before.activityDates.includes(dateKey(new Date(appliedAt))),
    });

    const restored = usePrepStore.getState();
    expect(restored.tasks.find((item) => item.id === task.id)?.done).toBe(false);
    expect(restored.activityTimestamps).not.toContain(appliedAt);
    expect(restored.activityDates).toEqual(before.activityDates);
  });
});
