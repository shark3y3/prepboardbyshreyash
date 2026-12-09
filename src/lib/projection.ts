import type { Problem, ProblemStatus } from '../types';

export interface ProjectionInputs {
  problemsPerDay: number;
  mockTestsPerWeek: number;
  revisionHoursPerWeek: number;
}

export interface ProjectionPoint {
  date: string;
  actual: number;
  projected: number;
  isDriveDate: boolean;
}

export interface ProjectionResult {
  projectedScore: number;
  projectedFinishDate: string | null;
  verdict: string;
  points: ProjectionPoint[];
  daysToDrive: number;
  remainingProblems: number;
}

const DAY_MS = 86400000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function safeDate(value: string): Date | null {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function dayDifference(from: Date, to: Date): number {
  return Math.max(0, Math.ceil((to.getTime() - from.getTime()) / DAY_MS));
}

export function calculateRecentPace(
  activityTimestamps: string[],
  solvedCount: number,
  attemptsInLast14Days: number,
  now = new Date(),
): ProjectionInputs {
  const cutoff = now.getTime() - 14 * DAY_MS;
  const recentActivities = activityTimestamps.filter((value) => {
    const time = new Date(value).getTime();
    return Number.isFinite(time) && time >= cutoff;
  });
  const problemsPerDay = clamp(
    Math.round(Math.max(0, Math.min(solvedCount, recentActivities.length)) / 14),
    0,
    10,
  );
  return {
    problemsPerDay: problemsPerDay || 1,
    mockTestsPerWeek: clamp(Math.round(attemptsInLast14Days / 2), 0, 7),
    revisionHoursPerWeek: clamp(Math.round(recentActivities.length * 0.35), 0, 20),
  };
}

export function projectReadiness(
  problems: Problem[],
  statuses: Record<string, ProblemStatus>,
  currentScore: number,
  inputs: ProjectionInputs,
  driveDate: string,
  now = new Date(),
): ProjectionResult {
  const drive = safeDate(driveDate);
  const today = new Date(`${formatDate(now)}T00:00:00`);
  const daysToDrive = drive ? dayDifference(today, drive) : 0;
  const remainingProblems = problems.filter((problem) => statuses[problem.id] !== 'solved').length;
  const dailyProblems = clamp(inputs.problemsPerDay, 0, 10);
  const solvedByDrive = Math.min(remainingProblems, Math.floor(dailyProblems * daysToDrive));
  const completionRatio = problems.length
    ? solvedByDrive / Math.max(1, remainingProblems)
    : 0;
  const practiceLift =
    (clamp(inputs.mockTestsPerWeek, 0, 7) / 7) * 8 +
    (clamp(inputs.revisionHoursPerWeek, 0, 20) / 20) * 6;
  const projectedScore = clamp(
    Math.round(currentScore + completionRatio * (100 - currentScore) * 0.72 + practiceLift),
    0,
    100,
  );
  const finishDays = dailyProblems > 0 ? Math.ceil(remainingProblems / dailyProblems) : null;
  const projectedFinishDate =
    finishDays === null ? null : formatDate(new Date(today.getTime() + finishDays * DAY_MS));
  const points: ProjectionPoint[] = Array.from({ length: Math.max(1, daysToDrive + 1) }, (_, index) => {
    const date = new Date(today.getTime() + index * DAY_MS);
    const progress = daysToDrive ? index / daysToDrive : 1;
    const solved = Math.min(remainingProblems, Math.floor(dailyProblems * index));
    const projected = clamp(
      Math.round(currentScore + (solved / Math.max(1, remainingProblems)) * (100 - currentScore) * 0.72 + practiceLift * progress),
      0,
      100,
    );
    const actualPace = Math.max(0, Math.min(1, currentScore / 100 + (index / Math.max(1, daysToDrive)) * 0.08));
    return {
      date: formatDate(date),
      actual: Math.round(actualPace * 100),
      projected,
      isDriveDate: Boolean(drive && formatDate(date) === formatDate(drive)),
    };
  });
  const driveLabel = drive
    ? drive.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
    : 'your drive date';
  const verdict =
    !drive
      ? 'Set a drive date to see your projected finish.'
      : projectedScore >= 75
        ? `On track: ${projectedScore} by ${driveLabel}`
        : `Short by about ${Math.max(1, Math.ceil((75 - projectedScore) / 5))} problems per day`;
  return {
    projectedScore,
    projectedFinishDate,
    verdict,
    points,
    daysToDrive,
    remainingProblems,
  };
}
