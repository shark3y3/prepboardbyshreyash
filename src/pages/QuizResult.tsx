import { Link, useParams } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, CircleX, RotateCcw, Play, Pause } from 'lucide-react';
import { m } from 'motion/react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { quizzes } from '../data/quizzes';
import { usePrepStore } from '../store/usePrepStore';
import { Badge, Button, Card, CountUp, EmptyState, PageHeading, ProgressBar } from '../components/UI';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';
import { calculateTimelineSegments, timelineInsights } from '../lib/timeline';

export default function QuizResult() {
  const { quizId, attemptId } = useParams();
  const attempt = usePrepStore((state) => state.quizAttempts.find((item) => item.id === attemptId));
  const quiz = quizzes.find((item) => item.id === quizId);
  const reduceMotion = useReducedMotionPreference();
  const segments = useMemo(
    () => (quiz && attempt ? calculateTimelineSegments(quiz, attempt) : []),
    [attempt, quiz],
  );
  const insights = useMemo(() => timelineInsights(segments), [segments]);
  const [replaying, setReplaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const reviewRefs = useRef<Array<HTMLElement | null>>([]);
  const totalTimelineSeconds = Math.max(1, segments.at(-1)?.endSeconds ?? attempt?.durationSeconds ?? 0);
  useEffect(() => {
    if (!replaying) return;
    const timer = window.setInterval(() => {
      setPlayhead((current) => {
        const next = current + 1;
        if (next >= totalTimelineSeconds) {
          setReplaying(false);
          return totalTimelineSeconds;
        }
        return next;
      });
    }, reduceMotion ? 0 : 1000 / 8);
    return () => window.clearInterval(timer);
  }, [reduceMotion, replaying, totalTimelineSeconds]);
  const activeReplaySegment = segments.find(
    (segment) => playhead >= segment.startSeconds && playhead <= segment.endSeconds,
  );
  const jumpToQuestion = (questionNumber: number) => {
    reviewRefs.current[questionNumber - 1]?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    reviewRefs.current[questionNumber - 1]?.focus();
  };
  if (!attempt || !quiz)
    return (
      <EmptyState
        title="Result not found"
        description="This attempt may have been cleared. Your other test attempts remain available."
        action={
          <Link className="button" to="/mock-tests">
            Back to mock tests
          </Link>
        }
      />
    );
  const percentage = Math.round((attempt.score / Math.max(attempt.total, 1)) * 100);
  const sectionScores = [...new Set(quiz.questions.map((question) => question.section))].map(
    (section) => {
      const sectionQuestions = quiz.questions.filter((question) => question.section === section);
      const correct = sectionQuestions.filter(
        (question) => attempt.answers[question.id] === question.answer,
      ).length;
      return {
        section,
        correct,
        total: sectionQuestions.length,
        accuracy: Math.round((correct / sectionQuestions.length) * 100),
      };
    },
  );
  return (
    <>
      <Link className="back-link" to="/mock-tests">
        <ArrowLeft size={15} /> All tests
      </Link>
      <PageHeading
        title="Test results"
        description={`${quiz.title} · ${new Date(attempt.submittedAt).toLocaleString()}`}
        action={
          <Link className="button button-primary" to={`/mock-tests/${quiz.id}`}>
            <RotateCcw size={15} /> Retake test
          </Link>
        }
      />
      <div className="grid grid-3" style={{ marginBottom: 18 }}>
        <Card>
          <span className="stat-label">Score</span>
          <strong className="result-score">
            <CountUp value={attempt.score} />
            <span> / {attempt.total}</span>
          </strong>
        </Card>
        <Card>
          <span className="stat-label">Accuracy</span>
          <strong className="result-score">{percentage}%</strong>
          <ProgressBar value={percentage} label="Test accuracy" />
        </Card>
        <Card>
          <span className="stat-label">Time used</span>
          <strong className="result-score">
            {Math.floor(attempt.durationSeconds / 60)}
            <span> min {attempt.durationSeconds % 60} sec</span>
          </strong>
        </Card>
      </div>
      <Card style={{ marginBottom: 18 }}>
        <h2>Section accuracy</h2>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sectionScores} margin={{ left: 0, right: 12, bottom: 20 }}>
              <CartesianGrid stroke="var(--border)" />
              <XAxis
                dataKey="section"
                interval={0}
                angle={-15}
                textAnchor="end"
                height={55}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
              />
              <YAxis domain={[0, 100]} unit="%" tick={{ fill: 'var(--muted)', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border)',
                  borderRadius: 6,
                  color: 'var(--text)',
                }}
                formatter={(value) => [`${value}%`, 'Accuracy']}
              />
              <Bar dataKey="accuracy" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {sectionScores.map((item) => (
          <div key={item.section} className="section-score-row">
            <span>{item.section}</span>
            <ProgressBar
              value={item.accuracy}
              label={`${item.section} accuracy`}
              delay={
                item.section === sectionScores[0]?.section ? 0 : sectionScores.indexOf(item) * 0.04
              }
            />
            <strong className="mono">
              {item.correct}/{item.total} · {item.accuracy}%
            </strong>
          </div>
        ))}
      </Card>
      <Card className="quiz-replay-card" style={{ marginBottom: 18 }}>
        <div className="section-title">
          <div><h2>Replay timeline</h2><p className="muted small">Each segment represents time spent on one question.</p></div>
          <Button
            variant="ghost"
            icon={replaying ? <Pause size={15} /> : <Play size={15} />}
            onClick={() => { if (!replaying && playhead >= totalTimelineSeconds) setPlayhead(0); setReplaying((value) => !value); }}
          >
            {replaying ? 'Pause' : 'Replay at 8x'}
          </Button>
        </div>
        <div className="quiz-timeline-shell" role="img" aria-label={`Replay timeline with ${segments.length} questions`}>
          <div className="quiz-timeline">
            {segments.map((segment) => (
              <button
                key={segment.questionId}
                className={`quiz-timeline-segment is-${segment.status}`}
                style={{ flex: `${Math.max(segment.seconds, 1)} 1 0%` }}
                aria-label={`Question ${segment.questionNumber}, ${segment.seconds} seconds, ${segment.status}`}
                onClick={() => jumpToQuestion(segment.questionNumber)}
                onFocus={() => setPlayhead(segment.startSeconds)}
              >
                <span>Q{segment.questionNumber}</span>
              </button>
            ))}
            <m.span
              className="quiz-timeline-playhead"
              animate={{ opacity: replaying ? 1 : 0.45, x: `${(playhead / totalTimelineSeconds) * 100}%` }}
              transition={{ duration: reduceMotion ? 0 : motionTokens.duration.micro, ease: motionTokens.easing }}
              aria-hidden="true"
            />
          </div>
        </div>
        <p className="sr-only">Timeline summary: {segments.map((segment) => `Question ${segment.questionNumber}, ${segment.seconds} seconds, ${segment.status}`).join('. ')}.</p>
        <div className="quiz-replay-readout" aria-live="polite">
          {activeReplaySegment ? `On question ${activeReplaySegment.questionNumber}: ${activeReplaySegment.seconds} seconds, ${activeReplaySegment.status}.` : 'Replay is ready.'}
        </div>
        <div className="quiz-insights">
          <span>Slowest: {insights.slowest ? `Q${insights.slowest.questionNumber} (${insights.slowest.seconds}s)` : '—'}</span>
          <span>Fastest correct: {insights.fastestCorrect ? `Q${insights.fastestCorrect.questionNumber} (${insights.fastestCorrect.seconds}s)` : '—'}</span>
          <span>Rushed wrong: {insights.rushed.length ? insights.rushed.map((item) => `Q${item.questionNumber}`).join(', ') : 'None'}</span>
          <span>Ran out of time: {insights.ranOutAt ? `around Q${insights.ranOutAt.questionNumber}` : 'Not detected'}</span>
        </div>
      </Card>
      <Card>
        <div className="section-title">
          <h2>Question review</h2>
          <span className="muted small">
            {attempt.score} correct · {attempt.total - attempt.score} incorrect or unanswered
          </span>
        </div>
        {quiz.questions.map((question, index) => {
          const answer = attempt.answers[question.id];
          const correct = answer === question.answer;
          return (
            <m.article
              className="review-question"
              key={question.id}
              ref={(element) => { reviewRefs.current[index] = element; }}
              tabIndex={-1}
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0 : motionTokens.duration.ui,
                delay: reduceMotion ? 0 : index * 0.02,
                ease: motionTokens.easing,
              }}
            >
              <div className="inline-meta">
                <Badge className={correct ? 'difficulty-easy' : 'difficulty-hard'}>
                  <m.span
                    className="review-state-icon"
                    initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: reduceMotion ? 0 : motionTokens.duration.micro }}
                    aria-hidden="true"
                  >
                    {correct ? <CheckCircle2 size={14} /> : <CircleX size={14} />}
                  </m.span>
                  {correct ? 'Correct' : answer === undefined ? 'Unanswered' : 'Review'}
                </Badge>
                <span>Question {index + 1}</span>
                <span>{attempt.questionTimes?.[question.id] ?? 0}s</span>
              </div>
              <h3>{question.prompt}</h3>
              <div className="review-answers">
                <p>
                  Your answer:{' '}
                  <strong>
                    {answer === undefined ? 'No answer selected' : question.options[answer]}
                  </strong>
                </p>
                <p>
                  Correct answer: <strong>{question.options[question.answer]}</strong>
                </p>
              </div>
              <p className="explanation">
                <strong>Explanation</strong> {question.explanation}
              </p>
            </m.article>
          );
        })}
      </Card>
    </>
  );
}
