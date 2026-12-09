import { Link } from 'react-router-dom';
import { ArrowRight, Clock3, RotateCcw } from 'lucide-react';
import { quizzes } from '../data/quizzes';
import { usePrepStore } from '../store/usePrepStore';
import { Badge, Card, EmptyState, PageHeading, ProgressBar } from '../components/UI';
import { DemoDataActions } from '../components/DemoDataActions';

export default function MockTests() {
  const attempts = usePrepStore((state) => state.quizAttempts);
  const sessions = usePrepStore((state) => state.quizSessions);
  return (
    <>
      <PageHeading
        title="Mock tests"
        description="Timed practice for aptitude and core computer science subjects."
      />
      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        {quizzes.map((quiz) => {
          const history = attempts.filter((attempt) => attempt.quizId === quiz.id);
          const best = history.length
            ? Math.max(
                ...history.map((attempt) =>
                  Math.round((attempt.score / Math.max(1, attempt.total)) * 100),
                ),
              )
            : 0;
          return (
            <Card className="quiz-card" key={quiz.id}>
              <div className="quiz-card-heading">
                <Badge>{quiz.category}</Badge>
                {history.length > 0 && (
                  <span className="small muted">
                    {history.length} attempt{history.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>
              <h2>{quiz.title}</h2>
              <p className="muted small">
                {quiz.questions.length} questions · {quiz.durationMinutes} minutes
              </p>
              {history.length > 0 && (
                <>
                  <div className="quiz-best">
                    <span>Best score</span>
                    <strong className="mono">{best}%</strong>
                  </div>
                  <ProgressBar value={best} label={`${quiz.title} best score`} />
                </>
              )}
              <Link className="button button-primary quiz-start" to={`/mock-tests/${quiz.id}`}>
                <span>
                  {sessions[quiz.id]
                    ? 'Resume test'
                    : history.length
                      ? 'Retake test'
                      : 'Start test'}
                </span>
                {sessions[quiz.id] ? <RotateCcw size={15} /> : <ArrowRight size={15} />}
              </Link>
            </Card>
          );
        })}
      </div>
      <Card>
        <div className="section-title">
          <h2>Recent attempts</h2>
          <span className="muted small">{attempts.length} total</span>
        </div>
        {attempts.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Time</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {attempts.slice(0, 10).map((attempt) => {
                  const quiz = quizzes.find((item) => item.id === attempt.quizId);
                  return (
                    <tr key={attempt.id}>
                      <td>{quiz?.title ?? 'Practice test'}</td>
                      <td>{new Date(attempt.submittedAt).toLocaleDateString()}</td>
                      <td>
                        <strong className="mono">
                          {attempt.score}/{attempt.total}
                        </strong>
                      </td>
                      <td>
                        <span className="inline-meta">
                          <Clock3 size={14} />
                          {Math.round(attempt.durationSeconds / 60)} min
                        </span>
                      </td>
                      <td>
                        <Link
                          to={`/mock-tests/${attempt.quizId}/results/${attempt.id}`}
                          className="table-link"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No attempts yet"
            description="Choose a test above to get a baseline score and question-by-question review."
            action={<DemoDataActions />}
          />
        )}
      </Card>
    </>
  );
}
