import type { Problem, QuizAttempt, StudyTask } from '../types';

export function calculateStreak(activityDates: string[], today = new Date()): number {
  const active = new Set(activityDates);
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const key = (value: Date) =>
    `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  if (!active.has(key(date))) date.setDate(date.getDate() - 1);
  let streak = 0;
  while (active.has(key(date))) {
    streak += 1;
    date.setDate(date.getDate() - 1);
  }
  return streak;
}

export function calculateReadiness(
  problems: Problem[],
  statuses: Record<string, string>,
  attempts: QuizAttempt[],
  tasks: StudyTask[],
): number {
  if (problems.length === 0) return 0;
  const dsa = Math.min(
    1,
    Object.values(statuses).filter((status) => status === 'solved').length / problems.length,
  );
  const scored = attempts.filter((attempt) => Object.keys(attempt.answers).length > 0);
  const correct = scored.reduce((sum, attempt) => sum + attempt.score, 0);
  const total = scored.reduce((sum, attempt) => sum + attempt.total, 0);
  const accuracy = total === 0 ? 0 : Math.min(1, correct / total);
  const completed = tasks.filter((task) => task.done).length;
  const planner = tasks.length === 0 ? 0 : completed / tasks.length;
  return Math.round((dsa * 0.5 + accuracy * 0.3 + planner * 0.2) * 100);
}

export function scoreQuiz(
  answers: Record<string, number>,
  questions: Array<{ id: string; answer: number }>,
): { score: number; total: number; accuracy: number } {
  const score = questions.reduce(
    (count, question) => count + Number(answers[question.id] === question.answer),
    0,
  );
  return {
    score,
    total: questions.length,
    accuracy: questions.length === 0 ? 0 : Math.round((score / questions.length) * 100),
  };
}
