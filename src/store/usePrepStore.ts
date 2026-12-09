import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  Profile,
  ProblemStatus,
  BootAnimationPreference,
  Boot3DFinalePreference,
  QuizAttempt,
  QuizSession,
  CompanyQuestionResult,
  StudyTask,
  ThemePreference,
  ThreeDEffectsPreference,
} from '../types';
import { safeStorage } from '../lib/storage';
import { dateKey } from '../lib/date';
import { createDemoData } from '../lib/demoData';
import { problems } from '../data/problems';

interface DemoDataSnapshot {
  previousStatuses: Record<string, ProblemStatus | null>;
  changedProblemIds: string[];
  previousTopicLastPractised: Record<string, string | null>;
  demoTopicLastPractised: Record<string, string>;
  addedActivityDates: string[];
  activityTimestamps: string[];
  taskIds: string[];
  attemptIds: string[];
}

type PersistedDemoDataSnapshot = Omit<
  DemoDataSnapshot,
  'changedProblemIds' | 'previousTopicLastPractised' | 'demoTopicLastPractised'
> & {
  changedProblemIds?: string[];
  previousTopicLastPractised?: Record<string, string | null>;
  demoTopicLastPractised?: Record<string, string>;
};

export interface ProblemStatusUndo {
  id: string;
  previousStatus: ProblemStatus;
  appliedAt: string;
  previousTopicLastPractised: string | null;
  activityDateAlreadyPresent: boolean;
  wasMarkedAsDemoChange: boolean;
}

export interface TaskUpdateUndo {
  id: string;
  previousTask: StudyTask;
  activityTimestamp?: string;
  activityDateAlreadyPresent: boolean;
}

interface PrepState {
  profile: Profile;
  onboardingComplete: boolean;
  theme: ThemePreference;
  reduceMotionOverride: boolean | null;
  bootAnimation: BootAnimationPreference;
  boot3DFinale: Boot3DFinalePreference;
  threeDEffects: ThreeDEffectsPreference;
  problemStatuses: Record<string, ProblemStatus>;
  topicLastPractised: Record<string, string>;
  bookmarks: string[];
  notes: Record<string, string>;
  activityDates: string[];
  activityTimestamps: string[];
  tasks: StudyTask[];
  quizAttempts: QuizAttempt[];
  quizSessions: Record<string, QuizSession>;
  companyQuestionResults: Record<string, CompanyQuestionResult>;
  resumeChecks: Record<string, boolean>;
  demoDataSnapshot: DemoDataSnapshot | null;
  setProfile: (profile: Profile) => void;
  setTheme: (theme: ThemePreference) => void;
  setReduceMotionOverride: (override: boolean | null) => void;
  setBootAnimation: (preference: BootAnimationPreference) => void;
  setBoot3DFinale: (enabled: boolean) => void;
  setThreeDEffects: (preference: ThreeDEffectsPreference) => void;
  setProblemStatus: (id: string, status: ProblemStatus, appliedAt?: string) => void;
  undoProblemStatus: (change: ProblemStatusUndo) => void;
  toggleBookmark: (id: string) => void;
  setBookmark: (id: string, bookmarked: boolean) => void;
  setNote: (id: string, note: string) => void;
  logActivity: (date?: string) => void;
  addTask: (task: StudyTask) => void;
  removeTask: (id: string) => void;
  updateTask: (id: string, update: Partial<StudyTask>, activityTimestamp?: string) => void;
  undoTaskUpdate: (change: TaskUpdateUndo) => void;
  addQuizAttempt: (attempt: QuizAttempt & { score: number; total: number }) => void;
  saveQuizSession: (session: QuizSession) => void;
  clearQuizSession: (quizId: string) => void;
  setCompanyQuestionResult: (id: string, result: CompanyQuestionResult) => void;
  setResumeCheck: (id: string, checked: boolean) => void;
  importProgress: (input: unknown) => boolean;
  resetProgress: () => void;
  loadDemoData: () => void;
  clearDemoData: () => void;
}

const initialProfile: Profile = { name: '', branch: '', targetCompanies: [], driveDate: '' };
const initialData = {
  profile: initialProfile,
  onboardingComplete: false,
  theme: 'system' as ThemePreference,
  reduceMotionOverride: null as boolean | null,
  bootAnimation: 'every-load' as BootAnimationPreference,
  boot3DFinale: true,
  threeDEffects: 'reduced' as ThreeDEffectsPreference,
  problemStatuses: {},
  topicLastPractised: {} as Record<string, string>,
  bookmarks: [] as string[],
  notes: {} as Record<string, string>,
  activityDates: [] as string[],
  activityTimestamps: [] as string[],
  tasks: [] as StudyTask[],
  quizAttempts: [] as QuizAttempt[],
  quizSessions: {} as Record<string, QuizSession>,
  companyQuestionResults: {} as Record<string, CompanyQuestionResult>,
  resumeChecks: {} as Record<string, boolean>,
  demoDataSnapshot: null as DemoDataSnapshot | null,
};

function rollbackActivity(
  activityDates: string[],
  activityTimestamps: string[],
  appliedAt: string | undefined,
  dateAlreadyPresent: boolean,
) {
  if (!appliedAt) return { activityDates, activityTimestamps };
  const timestampIndex = activityTimestamps.indexOf(appliedAt);
  if (timestampIndex < 0) return { activityDates, activityTimestamps };
  const remainingTimestamps = [...activityTimestamps];
  remainingTimestamps.splice(timestampIndex, 1);
  const activityDate = dateKey(new Date(appliedAt));
  const remainingHasActivityOnDate = remainingTimestamps.some(
    (timestamp) => dateKey(new Date(timestamp)) === activityDate,
  );
  return {
    activityDates:
      dateAlreadyPresent || remainingHasActivityOnDate
        ? activityDates
        : activityDates.filter((date) => date !== activityDate),
    activityTimestamps: remainingTimestamps,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringNumberRecord(value: unknown): value is Record<string, number> {
  return (
    isRecord(value) &&
    Object.values(value).every((item) => typeof item === 'number' && Number.isFinite(item))
  );
}

function isStudyTask(value: unknown): value is StudyTask {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.date === 'string' &&
    typeof value.durationMinutes === 'number' &&
    Number.isFinite(value.durationMinutes) &&
    typeof value.done === 'boolean' &&
    (value.source === undefined || typeof value.source === 'string')
  );
}

function isQuizAttempt(value: unknown): value is QuizAttempt {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.quizId === 'string' &&
    typeof value.submittedAt === 'string' &&
    stringNumberRecord(value.answers) &&
    typeof value.durationSeconds === 'number' &&
    typeof value.score === 'number' &&
    typeof value.total === 'number' &&
    (value.questionTimes === undefined || stringNumberRecord(value.questionTimes))
  );
}

function isQuizSession(value: unknown): value is QuizSession {
  return (
    isRecord(value) &&
    typeof value.quizId === 'string' &&
    stringNumberRecord(value.answers) &&
    Array.isArray(value.flagged) &&
    value.flagged.every((item) => typeof item === 'string') &&
    typeof value.startedAt === 'string' &&
    typeof value.expiresAt === 'string' &&
    (value.activeQuestion === undefined || typeof value.activeQuestion === 'number') &&
    (value.questionTimes === undefined || stringNumberRecord(value.questionTimes)) &&
    (value.visited === undefined ||
      (Array.isArray(value.visited) && value.visited.every((item) => typeof item === 'string')))
  );
}

function isProblemStatus(value: unknown): value is ProblemStatus {
  return value === 'todo' || value === 'attempted' || value === 'solved' || value === 'revisit';
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((item) => typeof item === 'string');
}

function isNullableStringRecord(value: unknown): value is Record<string, string | null> {
  return (
    isRecord(value) &&
    Object.values(value).every((item) => item === null || typeof item === 'string')
  );
}

function isDemoDataSnapshot(value: unknown): value is PersistedDemoDataSnapshot {
  return (
    isRecord(value) &&
    isRecord(value.previousStatuses) &&
    Object.values(value.previousStatuses).every(
      (status) => status === null || isProblemStatus(status),
    ) &&
    (value.changedProblemIds === undefined || isStringArray(value.changedProblemIds)) &&
    (value.previousTopicLastPractised === undefined ||
      isNullableStringRecord(value.previousTopicLastPractised)) &&
    (value.demoTopicLastPractised === undefined || isStringRecord(value.demoTopicLastPractised)) &&
    isStringArray(value.addedActivityDates) &&
    isStringArray(value.activityTimestamps) &&
    isStringArray(value.taskIds) &&
    isStringArray(value.attemptIds)
  );
}

function migratePersistedState(persisted: unknown): Partial<PrepState> {
  if (!isRecord(persisted)) return initialData;
  const profile = isRecord(persisted.profile) ? persisted.profile : {};
  const problemStatuses: Record<string, ProblemStatus> = {};
  if (isRecord(persisted.problemStatuses)) {
    for (const [id, status] of Object.entries(persisted.problemStatuses)) {
      if (
        status === 'todo' ||
        status === 'attempted' ||
        status === 'solved' ||
        status === 'revisit'
      )
        problemStatuses[id] = status;
    }
  }
  const notes: Record<string, string> = {};
  if (isRecord(persisted.notes)) {
    for (const [id, note] of Object.entries(persisted.notes))
      if (typeof note === 'string') notes[id] = note;
  }
  const quizSessions: Record<string, QuizSession> = {};
  if (isRecord(persisted.quizSessions)) {
    for (const [id, session] of Object.entries(persisted.quizSessions))
      if (isQuizSession(session)) quizSessions[id] = session;
  }
  const resumeChecks: Record<string, boolean> = {};
  if (isRecord(persisted.resumeChecks)) {
    for (const [id, checked] of Object.entries(persisted.resumeChecks))
      if (typeof checked === 'boolean') resumeChecks[id] = checked;
  }
  const companyQuestionResults: Record<string, CompanyQuestionResult> = {};
  if (isRecord(persisted.companyQuestionResults)) {
    for (const [id, result] of Object.entries(persisted.companyQuestionResults)) {
      if (result === 'known' || result === 'practice') companyQuestionResults[id] = result;
    }
  }
  return {
    ...initialData,
    profile: {
      name: typeof profile.name === 'string' ? profile.name : '',
      branch: typeof profile.branch === 'string' ? profile.branch : '',
      targetCompanies: Array.isArray(profile.targetCompanies)
        ? profile.targetCompanies.filter((value): value is string => typeof value === 'string')
        : [],
      driveDate: typeof profile.driveDate === 'string' ? profile.driveDate : '',
    },
    onboardingComplete: persisted.onboardingComplete === true,
    theme: persisted.theme === 'light' || persisted.theme === 'dark' ? persisted.theme : 'system',
    reduceMotionOverride:
      typeof persisted.reduceMotionOverride === 'boolean' ? persisted.reduceMotionOverride : null,
    bootAnimation:
      persisted.bootAnimation === 'once-per-session' || persisted.bootAnimation === 'off'
        ? persisted.bootAnimation
        : 'every-load',
    boot3DFinale: typeof persisted.boot3DFinale === 'boolean' ? persisted.boot3DFinale : true,
    threeDEffects:
      persisted.threeDEffects === 'full' || persisted.threeDEffects === 'off'
        ? persisted.threeDEffects
        : 'reduced',
    problemStatuses,
    topicLastPractised: isStringRecord(persisted.topicLastPractised)
      ? persisted.topicLastPractised
      : {},
    bookmarks: Array.isArray(persisted.bookmarks)
      ? persisted.bookmarks.filter((value): value is string => typeof value === 'string')
      : [],
    notes,
    activityDates: Array.isArray(persisted.activityDates)
      ? persisted.activityDates.filter((value): value is string => typeof value === 'string')
      : [],
    activityTimestamps: Array.isArray(persisted.activityTimestamps)
      ? persisted.activityTimestamps.filter((value): value is string => typeof value === 'string')
      : [],
    tasks: Array.isArray(persisted.tasks) ? persisted.tasks.filter(isStudyTask) : [],
    quizAttempts: Array.isArray(persisted.quizAttempts)
      ? persisted.quizAttempts.filter(isQuizAttempt)
      : [],
    quizSessions,
    companyQuestionResults,
    resumeChecks,
    demoDataSnapshot: isDemoDataSnapshot(persisted.demoDataSnapshot)
      ? {
          ...persisted.demoDataSnapshot,
          changedProblemIds: persisted.demoDataSnapshot.changedProblemIds ?? [],
          previousTopicLastPractised: persisted.demoDataSnapshot.previousTopicLastPractised ?? {},
          demoTopicLastPractised: persisted.demoDataSnapshot.demoTopicLastPractised ?? {},
        }
      : null,
  };
}

export const usePrepStore = create<PrepState>()(
  persist(
    (set) => ({
      ...initialData,
      setProfile: (profile) => set({ profile, onboardingComplete: true }),
      setTheme: (theme) => set({ theme }),
      setReduceMotionOverride: (reduceMotionOverride) => set({ reduceMotionOverride }),
      setBootAnimation: (bootAnimation) => set({ bootAnimation }),
      setBoot3DFinale: (boot3DFinale) => set({ boot3DFinale }),
      setThreeDEffects: (threeDEffects) => set({ threeDEffects }),
      setProblemStatus: (id, status, requestedAppliedAt) => {
        set((state) => {
          const demoSnapshot = state.demoDataSnapshot;
          const topic = problems.find((problem) => problem.id === id)?.topic;
          const appliedAt = requestedAppliedAt ?? new Date().toISOString();
          const changedProblemIds =
            demoSnapshot && id in demoSnapshot.previousStatuses
              ? [...new Set([...demoSnapshot.changedProblemIds, id])]
              : demoSnapshot?.changedProblemIds;
          return {
            problemStatuses: { ...state.problemStatuses, [id]: status },
            topicLastPractised:
              topic && status !== 'todo'
                ? { ...state.topicLastPractised, [topic]: appliedAt }
                : state.topicLastPractised,
            activityDates:
              status === 'solved'
                ? [...new Set([...state.activityDates, dateKey(new Date(appliedAt))])]
                : state.activityDates,
            activityTimestamps:
              status === 'solved'
                ? [...state.activityTimestamps, appliedAt]
                : state.activityTimestamps,
            demoDataSnapshot:
              demoSnapshot && changedProblemIds
                ? { ...demoSnapshot, changedProblemIds }
                : demoSnapshot,
          };
        });
      },
      undoProblemStatus: (change) =>
        set((state) => {
          if (state.problemStatuses[change.id] !== 'solved') return state;
          const topic = problems.find((problem) => problem.id === change.id)?.topic;
          const activity = rollbackActivity(
            state.activityDates,
            state.activityTimestamps,
            change.appliedAt,
            change.activityDateAlreadyPresent,
          );
          const topicLastPractised = { ...state.topicLastPractised };
          if (topic && topicLastPractised[topic] === change.appliedAt) {
            if (change.previousTopicLastPractised === null) delete topicLastPractised[topic];
            else topicLastPractised[topic] = change.previousTopicLastPractised;
          }
          const demoSnapshot = state.demoDataSnapshot;
          let nextDemoSnapshot = demoSnapshot;
          if (demoSnapshot && change.id in demoSnapshot.previousStatuses) {
            const changedProblemIds = demoSnapshot.changedProblemIds.filter(
              (id) => id !== change.id,
            );
            if (change.wasMarkedAsDemoChange) changedProblemIds.push(change.id);
            nextDemoSnapshot = { ...demoSnapshot, changedProblemIds };
          }
          return {
            problemStatuses: {
              ...state.problemStatuses,
              [change.id]: change.previousStatus,
            },
            topicLastPractised,
            activityDates: activity.activityDates,
            activityTimestamps: activity.activityTimestamps,
            demoDataSnapshot: nextDemoSnapshot,
          };
        }),
      toggleBookmark: (id) =>
        set((state) => ({
          bookmarks: state.bookmarks.includes(id)
            ? state.bookmarks.filter((item) => item !== id)
            : [...state.bookmarks, id],
        })),
      setBookmark: (id, bookmarked) =>
        set((state) => ({
          bookmarks: bookmarked
            ? state.bookmarks.includes(id)
              ? state.bookmarks
              : [...state.bookmarks, id]
            : state.bookmarks.filter((item) => item !== id),
        })),
      setNote: (id, note) => set((state) => ({ notes: { ...state.notes, [id]: note } })),
      logActivity: (date = dateKey()) =>
        set((state) => ({
          activityDates: [...new Set([...state.activityDates, date])],
          activityTimestamps: [...state.activityTimestamps, new Date().toISOString()],
        })),
      addTask: (task) => set((state) => ({ tasks: [task, ...state.tasks] })),
      removeTask: (id) => set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id) })),
      updateTask: (id, update, requestedActivityTimestamp) =>
        set((state) => {
          const previous = state.tasks.find((task) => task.id === id);
          const completedNow = update.done === true && !previous?.done;
          const activityTimestamp = completedNow
            ? (requestedActivityTimestamp ?? new Date().toISOString())
            : null;
          return {
            tasks: state.tasks.map((task) => (task.id === id ? { ...task, ...update } : task)),
            activityDates: activityTimestamp
              ? [...new Set([...state.activityDates, dateKey(new Date(activityTimestamp))])]
              : state.activityDates,
            activityTimestamps: activityTimestamp
              ? [...state.activityTimestamps, activityTimestamp]
              : state.activityTimestamps,
          };
        }),
      undoTaskUpdate: (change) =>
        set((state) => {
          const activity = rollbackActivity(
            state.activityDates,
            state.activityTimestamps,
            change.activityTimestamp,
            change.activityDateAlreadyPresent,
          );
          return {
            tasks: state.tasks.map((task) => (task.id === change.id ? change.previousTask : task)),
            activityDates: activity.activityDates,
            activityTimestamps: activity.activityTimestamps,
          };
        }),
      addQuizAttempt: (attempt) =>
        set((state) => ({
          quizAttempts: [attempt, ...state.quizAttempts],
          activityDates: [
            ...new Set([...state.activityDates, dateKey(new Date(attempt.submittedAt))]),
          ],
          activityTimestamps: [...state.activityTimestamps, attempt.submittedAt],
        })),
      saveQuizSession: (session) =>
        set((state) => ({ quizSessions: { ...state.quizSessions, [session.quizId]: session } })),
      clearQuizSession: (quizId) =>
        set((state) => {
          const quizSessions = { ...state.quizSessions };
          delete quizSessions[quizId];
          return { quizSessions };
        }),
      setCompanyQuestionResult: (id, result) =>
        set((state) => ({
          companyQuestionResults: { ...state.companyQuestionResults, [id]: result },
          activityDates: [...new Set([...state.activityDates, dateKey()])],
          activityTimestamps: [...state.activityTimestamps, new Date().toISOString()],
        })),
      setResumeCheck: (id, checked) =>
        set((state) => ({ resumeChecks: { ...state.resumeChecks, [id]: checked } })),
      importProgress: (input) => {
        if (!isRecord(input)) return false;
        const raw = input.state ?? input;
        if (
          !isRecord(raw) ||
          !['profile', 'problemStatuses', 'tasks', 'quizAttempts', 'resumeChecks'].some(
            (key) => key in raw,
          )
        )
          return false;
        if (raw.profile !== undefined && !isRecord(raw.profile)) return false;
        if (raw.problemStatuses !== undefined && !isRecord(raw.problemStatuses)) return false;
        if (raw.tasks !== undefined && !Array.isArray(raw.tasks)) return false;
        if (raw.quizAttempts !== undefined && !Array.isArray(raw.quizAttempts)) return false;
        if (raw.resumeChecks !== undefined && !isRecord(raw.resumeChecks)) return false;
        const validated = migratePersistedState(raw);
        set({ ...initialData, ...validated });
        return true;
      },
      resetProgress: () => set(initialData),
      loadDemoData: () =>
        set((state) => {
          if (state.demoDataSnapshot) return state;
          const demo = createDemoData();
          const previousStatuses = Object.fromEntries(
            Object.keys(demo.problemStatuses).map((id) => [id, state.problemStatuses[id] ?? null]),
          );
          const snapshot: DemoDataSnapshot = {
            previousStatuses,
            changedProblemIds: [],
            previousTopicLastPractised: Object.fromEntries(
              Object.keys(demo.topicLastPractised).map((topic) => [
                topic,
                state.topicLastPractised[topic] ?? null,
              ]),
            ),
            demoTopicLastPractised: demo.topicLastPractised,
            addedActivityDates: demo.activityDates.filter(
              (date) => !state.activityDates.includes(date),
            ),
            activityTimestamps: demo.activityTimestamps,
            taskIds: demo.tasks.map((task) => task.id),
            attemptIds: demo.quizAttempts.map((attempt) => attempt.id),
          };
          return {
            problemStatuses: { ...state.problemStatuses, ...demo.problemStatuses },
            topicLastPractised: { ...state.topicLastPractised, ...demo.topicLastPractised },
            activityDates: [...new Set([...state.activityDates, ...demo.activityDates])],
            activityTimestamps: [...state.activityTimestamps, ...demo.activityTimestamps],
            tasks: [...state.tasks, ...demo.tasks],
            quizAttempts: [...state.quizAttempts, ...demo.quizAttempts],
            demoDataSnapshot: snapshot,
          };
        }),
      clearDemoData: () =>
        set((state) => {
          const snapshot = state.demoDataSnapshot;
          if (!snapshot) return state;

          const problemStatuses = { ...state.problemStatuses };
          for (const [id, previousStatus] of Object.entries(snapshot.previousStatuses)) {
            if (snapshot.changedProblemIds.includes(id) || problemStatuses[id] !== 'solved')
              continue;
            if (previousStatus === null) delete problemStatuses[id];
            else problemStatuses[id] = previousStatus;
          }
          const activityTimestamps = [...state.activityTimestamps];
          for (const timestamp of snapshot.activityTimestamps) {
            const index = activityTimestamps.indexOf(timestamp);
            if (index >= 0) activityTimestamps.splice(index, 1);
          }
          const addedDates = new Set(snapshot.addedActivityDates);
          const activityDates = state.activityDates.filter(
            (date) =>
              !addedDates.has(date) ||
              activityTimestamps.some((timestamp) => dateKey(new Date(timestamp)) === date),
          );
          const taskIds = new Set(snapshot.taskIds);
          const attemptIds = new Set(snapshot.attemptIds);
          const topicLastPractised = { ...state.topicLastPractised };
          for (const [topic, demoTimestamp] of Object.entries(snapshot.demoTopicLastPractised)) {
            if (topicLastPractised[topic] !== demoTimestamp) continue;
            const previousTimestamp = snapshot.previousTopicLastPractised[topic];
            if (previousTimestamp === null || previousTimestamp === undefined) {
              delete topicLastPractised[topic];
            } else {
              topicLastPractised[topic] = previousTimestamp;
            }
          }
          return {
            problemStatuses,
            topicLastPractised,
            activityDates,
            activityTimestamps,
            tasks: state.tasks.filter((task) => !taskIds.has(task.id)),
            quizAttempts: state.quizAttempts.filter((attempt) => !attemptIds.has(attempt.id)),
            demoDataSnapshot: null,
          };
        }),
    }),
    {
      name: 'prepboard-storage',
      version: 2,
      storage: createJSONStorage(() => safeStorage),
      migrate: (persisted) => migratePersistedState(persisted),
      merge: (persisted, current) => ({
        ...current,
        ...migratePersistedState(persisted),
      }),
      partialize: (state) => ({
        profile: state.profile,
        onboardingComplete: state.onboardingComplete,
        theme: state.theme,
        reduceMotionOverride: state.reduceMotionOverride,
        bootAnimation: state.bootAnimation,
        boot3DFinale: state.boot3DFinale,
        threeDEffects: state.threeDEffects,
        problemStatuses: state.problemStatuses,
        topicLastPractised: state.topicLastPractised,
        bookmarks: state.bookmarks,
        notes: state.notes,
        activityDates: state.activityDates,
        activityTimestamps: state.activityTimestamps,
        tasks: state.tasks,
        quizAttempts: state.quizAttempts,
        quizSessions: state.quizSessions,
        companyQuestionResults: state.companyQuestionResults,
        resumeChecks: state.resumeChecks,
        demoDataSnapshot: state.demoDataSnapshot,
      }),
    },
  ),
);

export function getProgressSnapshot(): Omit<
  PrepState,
  | 'setProfile'
  | 'setTheme'
  | 'setReduceMotionOverride'
  | 'setBootAnimation'
  | 'setBoot3DFinale'
  | 'setThreeDEffects'
  | 'setProblemStatus'
  | 'undoProblemStatus'
  | 'toggleBookmark'
  | 'setBookmark'
  | 'setNote'
  | 'logActivity'
  | 'addTask'
  | 'removeTask'
  | 'updateTask'
  | 'undoTaskUpdate'
  | 'addQuizAttempt'
  | 'saveQuizSession'
  | 'clearQuizSession'
  | 'setCompanyQuestionResult'
  | 'setResumeCheck'
  | 'importProgress'
  | 'resetProgress'
  | 'loadDemoData'
  | 'clearDemoData'
> {
  const state = usePrepStore.getState();
  return {
    profile: state.profile,
    onboardingComplete: state.onboardingComplete,
    theme: state.theme,
    reduceMotionOverride: state.reduceMotionOverride,
    bootAnimation: state.bootAnimation,
    boot3DFinale: state.boot3DFinale,
    threeDEffects: state.threeDEffects,
    problemStatuses: state.problemStatuses,
    topicLastPractised: state.topicLastPractised,
    bookmarks: state.bookmarks,
    notes: state.notes,
    activityDates: state.activityDates,
    activityTimestamps: state.activityTimestamps,
    tasks: state.tasks,
    quizAttempts: state.quizAttempts,
    quizSessions: state.quizSessions,
    companyQuestionResults: state.companyQuestionResults,
    resumeChecks: state.resumeChecks,
    demoDataSnapshot: state.demoDataSnapshot,
  };
}
