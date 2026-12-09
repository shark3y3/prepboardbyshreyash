import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Flag, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, m } from 'motion/react';
import { quizzes } from '../data/quizzes';
import { usePrepStore } from '../store/usePrepStore';
import { scoreQuiz } from '../lib/metrics';
import { createId } from '../lib/id';
import { Badge, Button, Card, EmptyState, PageHeading, ProgressBar } from '../components/UI';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';

export default function QuizRunner() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const quiz = quizzes.find((item) => item.id === quizId);
  const saved = usePrepStore((state) => (quizId ? state.quizSessions[quizId] : undefined));
  const saveSession = usePrepStore((state) => state.saveQuizSession);
  const clearSession = usePrepStore((state) => state.clearQuizSession);
  const addAttempt = usePrepStore((state) => state.addQuizAttempt);
  const [index, setIndex] = useState(saved?.activeQuestion ?? 0);
  const [answers, setAnswers] = useState<Record<string, number>>(saved?.answers ?? {});
  const [flagged, setFlagged] = useState<string[]>(saved?.flagged ?? []);
  const [visited, setVisited] = useState<string[]>(saved?.visited ?? []);
  const [questionTimes, setQuestionTimes] = useState<Record<string, number>>(
    saved?.questionTimes ?? {},
  );
  const [expiresAt, setExpiresAt] = useState(saved?.expiresAt ?? '');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const questionStartedAt = useRef(Date.now());
  const initializedQuizId = useRef<string | null>(null);
  const questionDirection = useRef(1);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const reduceMotion = useReducedMotionPreference();
  const question = quiz?.questions[index];
  const answeredCount = Object.keys(answers).length;
  const sessionStartedAt = saved?.startedAt;

  useEffect(() => {
    if (!quiz) return;
    if (initializedQuizId.current === quiz.id) return;
    initializedQuizId.current = quiz.id;
    if (saved) {
      const activeIndex = Math.max(
        0,
        Math.min(saved.activeQuestion ?? 0, quiz.questions.length - 1),
      );
      setIndex(activeIndex);
      setAnswers(saved.answers);
      setFlagged(saved.flagged);
      setVisited(saved.visited ?? [quiz.questions[activeIndex].id]);
      setQuestionTimes(saved.questionTimes ?? {});
      setExpiresAt(saved.expiresAt);
      questionStartedAt.current = Date.now();
      return;
    }
    const now = new Date();
    const expiry = new Date(now.getTime() + quiz.durationMinutes * 60000).toISOString();
    const initial = {
      quizId: quiz.id,
      answers: {},
      flagged: [],
      startedAt: now.toISOString(),
      expiresAt: expiry,
      activeQuestion: 0,
      questionTimes: {},
      visited: [quiz.questions[0].id],
    };
    saveSession(initial);
    setExpiresAt(expiry);
    setIndex(0);
    setAnswers({});
    setFlagged([]);
    setVisited([quiz.questions[0].id]);
    setQuestionTimes({});
    questionStartedAt.current = Date.now();
  }, [quiz, saved, saveSession]);

  const submit = useCallback(() => {
    if (!quiz || !quizId) return;
    const result = scoreQuiz(answers, quiz.questions);
    const started = sessionStartedAt ? new Date(sessionStartedAt).getTime() : Date.now();
    const activeId = quiz.questions[index]?.id;
    const elapsed = Math.max(0, Math.floor((Date.now() - questionStartedAt.current) / 1000));
    const finalTimes = activeId
      ? { ...questionTimes, [activeId]: (questionTimes[activeId] ?? 0) + elapsed }
      : questionTimes;
    const attemptId = createId('attempt');
    addAttempt({
      id: attemptId,
      quizId,
      submittedAt: new Date().toISOString(),
      answers,
      durationSeconds: Math.max(
        1,
        Math.min(quiz.durationMinutes * 60, Math.floor((Date.now() - started) / 1000)),
      ),
      questionTimes: finalTimes,
      ...result,
    });
    clearSession(quizId);
    navigate(`/mock-tests/${quizId}/results/${attemptId}`, { replace: true });
  }, [
    quiz,
    quizId,
    answers,
    questionTimes,
    index,
    sessionStartedAt,
    addAttempt,
    clearSession,
    navigate,
  ]);

  useEffect(() => {
    if (!quiz || !expiresAt) return;
    const updateTime = () => {
      const remaining = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) submit();
    };
    updateTime();
    const timer = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, submit, quiz]);

  useEffect(() => {
    if (!quiz) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [quiz]);

  const changeQuestion = useCallback(
    (requestedIndex: number) => {
      if (!quiz) return;
      const nextIndex = Math.max(0, Math.min(quiz.questions.length - 1, requestedIndex));
      if (nextIndex === index) return;
      questionDirection.current = nextIndex > index ? 1 : -1;
      const activeId = quiz.questions[index]?.id;
      const elapsed = Math.max(0, Math.floor((Date.now() - questionStartedAt.current) / 1000));
      const nextTimes = activeId
        ? { ...questionTimes, [activeId]: (questionTimes[activeId] ?? 0) + elapsed }
        : questionTimes;
      const nextVisited = [...new Set([...visited, quiz.questions[nextIndex].id])];
      setQuestionTimes(nextTimes);
      setVisited(nextVisited);
      setIndex(nextIndex);
      questionStartedAt.current = Date.now();
      saveSession({
        quizId: quiz.id,
        answers,
        flagged,
        startedAt: sessionStartedAt ?? new Date().toISOString(),
        expiresAt,
        activeQuestion: nextIndex,
        questionTimes: nextTimes,
        visited: nextVisited,
      });
    },
    [
      quiz,
      index,
      questionTimes,
      visited,
      answers,
      flagged,
      sessionStartedAt,
      expiresAt,
      saveSession,
    ],
  );

  const choose = useCallback(
    (answer: number) => {
      if (!quiz || !question) return;
      const next = { ...answers, [question.id]: answer };
      setAnswers(next);
      saveSession({
        quizId: quiz.id,
        answers: next,
        flagged,
        startedAt: sessionStartedAt ?? new Date().toISOString(),
        expiresAt,
        activeQuestion: index,
        questionTimes,
        visited: [...new Set([...visited, question.id])],
      });
    },
    [
      quiz,
      question,
      answers,
      flagged,
      sessionStartedAt,
      expiresAt,
      index,
      questionTimes,
      visited,
      saveSession,
    ],
  );

  const toggleFlag = useCallback(() => {
    if (!quiz || !question) return;
    const next = flagged.includes(question.id)
      ? flagged.filter((id) => id !== question.id)
      : [...flagged, question.id];
    setFlagged(next);
    saveSession({
      quizId: quiz.id,
      answers,
      flagged: next,
      startedAt: sessionStartedAt ?? new Date().toISOString(),
      expiresAt,
      activeQuestion: index,
      questionTimes,
      visited: [...new Set([...visited, question.id])],
    });
  }, [
    quiz,
    question,
    flagged,
    answers,
    sessionStartedAt,
    expiresAt,
    index,
    questionTimes,
    visited,
    saveSession,
  ]);

  useEffect(() => {
    if (!quiz) return;
    const handler = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
        return;
      if (event.key === 'ArrowRight') changeQuestion(index + 1);
      if (event.key === 'ArrowLeft') changeQuestion(index - 1);
      if (['1', '2', '3', '4'].includes(event.key)) choose(Number(event.key) - 1);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [quiz, index, changeQuestion, choose]);

  if (!quiz || !question)
    return (
      <EmptyState
        title="Test not found"
        description="Choose one of the available mock tests to start practicing."
        action={
          <Link className="button" to="/mock-tests">
            Browse mock tests
          </Link>
        }
      />
    );
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const startSwipe = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      event.pointerType !== 'touch' ||
      (event.target instanceof Element &&
        event.target.closest('button, input, label, select, textarea'))
    ) {
      swipeStart.current = null;
      return;
    }
    swipeStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const finishSwipe = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 60 || Math.abs(deltaX) < Math.abs(deltaY)) return;
    changeQuestion(index + (deltaX < 0 ? 1 : -1));
  };

  return (
    <>
      <PageHeading
        title={quiz.title}
        description={`${quiz.questions.length} questions · ${quiz.durationMinutes} minutes`}
        action={
          <Badge className={`timer-badge ${secondsLeft < 60 ? 'timer-danger' : ''}`}>
            <svg
              className="timer-ring"
              viewBox="0 0 36 36"
              aria-hidden="true"
              style={
                {
                  '--timer-progress': Math.min(1, secondsLeft / (quiz.durationMinutes * 60)),
                } as React.CSSProperties
              }
            >
              <circle className="timer-ring-track" cx="18" cy="18" r="15" />
              <circle className="timer-ring-progress" cx="18" cy="18" r="15" />
            </svg>
            <span>Time left</span>
            <span className="mono timer-count" style={{ marginLeft: 5 }} aria-live="polite">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </span>
          </Badge>
        }
      />
      <div className="quiz-layout" data-lenis-prevent>
        <Card className="quiz-question-card">
          <div className="section-title">
            <div className="inline-meta">
              <Badge>{question.section}</Badge>
              <span>
                Question {index + 1} of {quiz.questions.length}
              </span>
            </div>
            <Button
              onClick={toggleFlag}
              aria-pressed={flagged.includes(question.id)}
              icon={<Flag size={15} />}
            >
              {flagged.includes(question.id) ? 'Flagged' : 'Flag for review'}
            </Button>
          </div>
          <ProgressBar
            value={(answeredCount / quiz.questions.length) * 100}
            label="Test completion"
          />
          <AnimatePresence initial={false} mode="sync">
            <m.div
              className="quiz-question-content"
              key={question.id}
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, x: questionDirection.current * 8 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: reduceMotion ? 0 : questionDirection.current * -8 }}
              transition={{
                duration: reduceMotion ? 0 : motionTokens.duration.ui,
                ease: motionTokens.easing,
              }}
              onPointerDown={startSwipe}
              onPointerUp={finishSwipe}
              onPointerCancel={() => {
                swipeStart.current = null;
              }}
            >
              <h2 className="quiz-prompt">{question.prompt}</h2>
              <fieldset className="quiz-options">
                <legend className="sr-only">Answer choices</legend>
                {question.options.map((option, optionIndex) => (
                  <label
                    key={option}
                    className={`quiz-option ${answers[question.id] === optionIndex ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name={question.id}
                      checked={answers[question.id] === optionIndex}
                      onChange={() => choose(optionIndex)}
                    />
                    <span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                    <span>{option}</span>
                  </label>
                ))}
              </fieldset>
            </m.div>
          </AnimatePresence>
          <div className="quiz-navigation">
            <Button onClick={() => changeQuestion(index - 1)} disabled={index === 0}>
              Previous
            </Button>
            <span className="muted small">
              {answeredCount} of {quiz.questions.length} answered
            </span>
            {index < quiz.questions.length - 1 ? (
              <Button variant="primary" onClick={() => changeQuestion(index + 1)}>
                Next question
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setConfirmSubmit(true)}>
                Submit test
              </Button>
            )}
          </div>
        </Card>
        <Card className="quiz-palette-card">
          <div className="section-title">
            <h2>Questions</h2>
            <span className="small muted">{flagged.length} flagged</span>
          </div>
          <div className="question-palette">
            {quiz.questions.map((item, itemIndex) => (
              <button
                key={item.id}
                className={`palette-item ${answers[item.id] !== undefined ? 'answered' : ''} ${visited.includes(item.id) ? 'visited' : ''} ${flagged.includes(item.id) ? 'flagged' : ''} ${index === itemIndex ? 'current' : ''}`}
                aria-label={`Question ${itemIndex + 1}${answers[item.id] !== undefined ? ', answered' : visited.includes(item.id) ? ', visited but unanswered' : ', unvisited'}${flagged.includes(item.id) ? ', flagged' : ''}`}
                aria-current={index === itemIndex ? 'step' : undefined}
                onClick={() => changeQuestion(itemIndex)}
              >
                {itemIndex + 1}
              </button>
            ))}
          </div>
          <div className="palette-legend">
            <span>Answered</span>
            <span>Visited, unanswered</span>
            <span>Flagged</span>
            <span>Unvisited</span>
          </div>
          <Button variant="primary" className="submit-full" onClick={() => setConfirmSubmit(true)}>
            Submit test
          </Button>
        </Card>
      </div>
      <Dialog.Root open={confirmSubmit} onOpenChange={setConfirmSubmit}>
        <Dialog.Portal>
          {confirmSubmit && (
            <>
              <Dialog.Overlay className="dialog-overlay" />
              <Dialog.Content asChild>
                <m.div
                  className="confirm-dialog"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={
                    reduceMotion
                      ? { duration: motionTokens.duration.micro }
                      : motionTokens.spring.soft
                  }
                >
                  <Dialog.Close asChild>
                    <button className="icon-button close-confirm" aria-label="Close dialog">
                      <X size={17} />
                    </button>
                  </Dialog.Close>
                  <Dialog.Title>Submit this test?</Dialog.Title>
                  <Dialog.Description className="muted">
                    You answered {answeredCount} of {quiz.questions.length} questions. You can’t
                    change answers after submitting.
                  </Dialog.Description>
                  <div className="dialog-footer">
                    <Dialog.Close asChild>
                      <Button>Continue test</Button>
                    </Dialog.Close>
                    <Button variant="primary" onClick={submit}>
                      Submit now
                    </Button>
                  </div>
                </m.div>
              </Dialog.Content>
            </>
          )}
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
