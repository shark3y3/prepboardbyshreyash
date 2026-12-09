import { problems } from '../data/problems';
import { quizzes } from '../data/quizzes';
import { addDays, dateKey } from './date';
import type { ProblemStatus, QuizAttempt, StudyTask } from '../types';

export interface DemoData {
  problemStatuses: Record<string, ProblemStatus>;
  topicLastPractised: Record<string, string>;
  activityDates: string[];
  activityTimestamps: string[];
  tasks: StudyTask[];
  quizAttempts: QuizAttempt[];
}

const taskTitles = [
  'Review array and hash map patterns',
  'Practice tree traversals',
  'Take a timed aptitude set',
  'Revise SQL joins and grouping',
  'Solve sliding window problems',
  'Review operating-system scheduling',
  'Practice graph traversal',
  'Revisit incorrect mock-test answers',
  'Work through dynamic programming basics',
  'Prepare a project introduction',
  'Take a timed logical reasoning set',
  'Review linked-list patterns',
];

export function createDemoData(today = new Date()): DemoData {
  const solvedProblems = problems.slice(0, 66);
  const activeDayAges = [
    ...Array.from({ length: 9 }, (_, index) => index),
    ...Array.from({ length: 18 }, (_, index) => index + 10),
  ];
  const activityDates = activeDayAges.map((age) => dateKey(addDays(today, -age)));
  const activityTimestamps = solvedProblems.map((_, index) => {
    const solvedAt = addDays(today, -activeDayAges[index % activeDayAges.length]);
    solvedAt.setHours(8 + (index % 10), (index * 7) % 60, 0, 0);
    return solvedAt.toISOString();
  });
  const topicLastPractised = solvedProblems.reduce<Record<string, string>>(
    (record, problem, index) => {
      const solvedAt = activityTimestamps[index];
      if (solvedAt && (!record[problem.topic] || solvedAt > record[problem.topic])) {
        record[problem.topic] = solvedAt;
      }
      return record;
    },
    {},
  );
  const problemStatuses = Object.fromEntries(
    solvedProblems.map((problem) => [problem.id, 'solved' as const]),
  );
  const tasks: StudyTask[] = taskTitles.map((title, index) => ({
    id: `demo-task-${index + 1}`,
    title,
    date: dateKey(addDays(today, index - 2)),
    durationMinutes: [30, 45, 60][index % 3],
    done: index < 3,
    source: 'Demo schedule',
  }));
  const attemptSpecs = [
    { quizId: 'quant', score: 9, age: 6, durationSeconds: 1042 },
    { quizId: 'dbms', score: 12, age: 3, durationSeconds: 1188 },
    { quizId: 'logical', score: 14, age: 1, durationSeconds: 913 },
  ];
  const quizAttempts: QuizAttempt[] = attemptSpecs.map((spec) => {
    const quiz = quizzes.find((item) => item.id === spec.quizId);
    if (!quiz) throw new Error(`Demo quiz "${spec.quizId}" is missing.`);
    const submittedAt = addDays(today, -spec.age);
    submittedAt.setHours(15, 30, 0, 0);
    const answers = Object.fromEntries(
      quiz.questions.map((question, index) => [
        question.id,
        index < spec.score ? question.answer : (question.answer + 1) % question.options.length,
      ]),
    );
    const questionTimes = Object.fromEntries(
      quiz.questions.map((question, index) => [question.id, 38 + ((index * 13) % 49)]),
    );
    return {
      id: `demo-attempt-${spec.quizId}`,
      quizId: spec.quizId,
      submittedAt: submittedAt.toISOString(),
      answers,
      durationSeconds: spec.durationSeconds,
      score: spec.score,
      total: quiz.questions.length,
      questionTimes,
    };
  });

  return {
    problemStatuses,
    topicLastPractised,
    activityDates,
    activityTimestamps: [
      ...activityTimestamps,
      ...quizAttempts.map((attempt) => attempt.submittedAt),
    ],
    tasks,
    quizAttempts,
  };
}
