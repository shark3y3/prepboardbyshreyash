import type { Quiz, QuizAttempt } from '../types';

export type TimelineStatus = 'correct' | 'wrong' | 'skipped';

export interface TimelineSegment {
  questionId: string;
  questionNumber: number;
  seconds: number;
  startSeconds: number;
  endSeconds: number;
  status: TimelineStatus;
}

export function calculateTimelineSegments(quiz: Quiz, attempt: QuizAttempt): TimelineSegment[] {
  let cursor = 0;
  return quiz.questions.map((question, index) => {
    const seconds = Math.max(0, attempt.questionTimes?.[question.id] ?? 0);
    const answer = attempt.answers[question.id];
    const status: TimelineStatus =
      answer === undefined ? 'skipped' : answer === question.answer ? 'correct' : 'wrong';
    const segment = {
      questionId: question.id,
      questionNumber: index + 1,
      seconds,
      startSeconds: cursor,
      endSeconds: cursor + seconds,
      status,
    };
    cursor += seconds;
    return segment;
  });
}

export function timelineInsights(segments: TimelineSegment[]) {
  const slowest = segments.reduce<TimelineSegment | null>(
    (best, segment) => (!best || segment.seconds > best.seconds ? segment : best),
    null,
  );
  const fastestCorrect = segments
    .filter((segment) => segment.status === 'correct')
    .reduce<TimelineSegment | null>(
      (best, segment) => (!best || segment.seconds < best.seconds ? segment : best),
      null,
    );
  const rushed = segments.filter((segment) => segment.status === 'wrong' && segment.seconds < 10);
  const lastAnswered = [...segments].reverse().find((segment) => segment.status === 'skipped');
  return { slowest, fastestCorrect, rushed, ranOutAt: lastAnswered };
}
