import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, CalendarPlus, Check } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { companies } from '../data/companies';
import { usePrepStore } from '../store/usePrepStore';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeading,
  RevealOnce,
  UndoToast,
} from '../components/UI';
import type { QuestionCategory } from '../types';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';
import { dateKey } from '../lib/date';
import { createId } from '../lib/id';
import { CompanySwipeDeck } from '../components/CompanySwipeDeck';
import NotFound from './NotFound';

const categories: Array<QuestionCategory | 'all'> = [
  'all',
  'aptitude',
  'coding',
  'technical',
  'HR',
];

export default function CompanyDetail() {
  const { companyId } = useParams();
  const company = companies.find((item) => item.id === companyId);
  const [category, setCategory] = useState<QuestionCategory | 'all'>('all');
  const [activeTab, setActiveTab] = useState<'overview' | 'practise'>('overview');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const bookmarks = usePrepStore((state) => state.bookmarks);
  const toggleBookmark = usePrepStore((state) => state.toggleBookmark);
  const setBookmark = usePrepStore((state) => state.setBookmark);
  const addTask = usePrepStore((state) => state.addTask);
  const removeTask = usePrepStore((state) => state.removeTask);
  const [added, setAdded] = useState(false);
  const [undoToast, setUndoToast] = useState<{
    id: number;
    message: string;
    undo: () => void;
  } | null>(null);
  const reduceMotion = useReducedMotionPreference();
  const questions = useMemo(
    () =>
      company?.questions.filter(
        (question) => category === 'all' || question.category === category,
      ) ?? [],
    [company, category],
  );
  if (!company)
    return (
      <NotFound
        kind="item"
        title="Company guide not found"
        description="This company guide may have moved or been removed. Search the available company guides."
      />
    );

  const prepare = () => {
    const now = new Date();
    const plan = [
      { title: `${company.name}: review interview process`, durationMinutes: 30 },
      { title: `${company.name}: practice coding questions`, durationMinutes: 45 },
      { title: `${company.name}: rehearse technical fundamentals`, durationMinutes: 30 },
    ];
    const taskIds = plan.map((item, index) => {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index);
      const id = createId('company-task');
      addTask({
        ...item,
        date: dateKey(date),
        id,
        done: false,
        source: company.name,
      });
      return id;
    });
    setAdded(true);
    setUndoToast({
      id: Date.now(),
      message: 'Company study plan added.',
      undo: () => {
        taskIds.forEach(removeTask);
        setAdded(false);
      },
    });
  };

  const toggleQuestionBookmark = (questionId: string) => {
    const wasBookmarked = bookmarks.includes(questionId);
    toggleBookmark(questionId);
    setUndoToast({
      id: Date.now(),
      message: wasBookmarked ? 'Bookmark removed.' : 'Question bookmarked.',
      undo: () => setBookmark(questionId, wasBookmarked),
    });
  };

  return (
    <>
      <Link className="back-link" to="/companies">
        <ArrowLeft size={15} /> All companies
      </Link>
      <PageHeading
        title={company.name}
        titleStyle={reduceMotion ? undefined : { viewTransitionName: `company-${company.id}` }}
        description={company.description}
        eyebrow={company.sector}
        action={
          <Button
            variant="primary"
            onClick={prepare}
            disabled={added}
            icon={added ? <Check size={16} /> : <CalendarPlus size={16} />}
          >
            {added ? 'Added to planner' : 'Prepare for this company'}
          </Button>
        }
      />
      <div className="tabs company-page-tabs" role="tablist" aria-label="Company guide sections">
        {(['overview', 'practise'] as const).map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={activeTab === tab}
            className={`tab-button ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'overview' ? 'Overview' : 'Practise'}
          </button>
        ))}
      </div>
      {activeTab === 'practise' ? (
        <CompanySwipeDeck company={company} />
      ) : (
        <>
      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        <RevealOnce>
          <Card>
            <h2>Selection process</h2>
            <div className="timeline" style={{ marginTop: 18 }}>
              {company.process.map((step, index) => (
                <div key={step} className="timeline-item">
                  <span className="timeline-dot" />
                  <div>
                    <strong>{step}</strong>
                    <span>Round {index + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </RevealOnce>
        <RevealOnce>
          <Card>
            <h2>Eligibility</h2>
            <p className="muted">{company.eligibility}</p>
            <div className="inline-meta">
              <Badge>{company.sector}</Badge>
              <span>{company.questions.length} practice prompts</span>
            </div>
            <p className="small muted" style={{ marginTop: 15 }}>
              Eligibility criteria can change by role and campus. Check the latest placement notice
              from your college.
            </p>
          </Card>
        </RevealOnce>
      </div>
      <RevealOnce>
        <Card>
          <div className="section-title">
            <div>
              <h2>Practice questions</h2>
              <p className="muted small">
                Use these prompts to check your fundamentals and structure your answers.
              </p>
            </div>
            <span className="mono small">{questions.length} prompts</span>
          </div>
          <div className="tabs" role="tablist" aria-label="Filter question category">
            {categories.map((item, index) => (
              <button
                key={item}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                role="tab"
                tabIndex={category === item ? 0 : -1}
                aria-selected={category === item}
                className={`tab-button ${category === item ? 'active' : ''}`}
                onClick={() => setCategory(item)}
                onKeyDown={(event) => {
                  if (
                    event.key !== 'ArrowRight' &&
                    event.key !== 'ArrowLeft' &&
                    event.key !== 'Home' &&
                    event.key !== 'End'
                  )
                    return;
                  event.preventDefault();
                  const nextIndex =
                    event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? categories.length - 1
                        : (index + (event.key === 'ArrowRight' ? 1 : categories.length - 1)) %
                          categories.length;
                  setCategory(categories[nextIndex]);
                  tabRefs.current[nextIndex]?.focus();
                }}
              >
                {item === 'all' ? 'All questions' : item}
                {category === item &&
                  (reduceMotion ? (
                    <span className="tab-indicator" />
                  ) : (
                    <m.span
                      className="tab-indicator"
                      layoutId="company-question-tab"
                      transition={{
                        duration: motionTokens.duration.ui,
                        ease: motionTokens.easing,
                      }}
                    />
                  ))}
              </button>
            ))}
          </div>
          {questions.length ? (
            <AnimatePresence mode="popLayout" initial={false}>
              {questions.map((question, index) => (
                <m.div
                  key={question.id}
                  className="question-card"
                  layout={index < 12}
                  initial={reduceMotion || index >= 12 ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: reduceMotion ? motionTokens.duration.micro : motionTokens.duration.ui,
                    ease: motionTokens.easing,
                  }}
                >
                  <div className="question-header">
                    <div className="inline-meta">
                      <Badge>{question.category}</Badge>
                      <span>Question {index + 1}</span>
                    </div>
                    <button
                      className={`icon-button ${bookmarks.includes(question.id) ? 'bookmarked' : ''}`}
                      aria-label={`${bookmarks.includes(question.id) ? 'Remove bookmark from' : 'Bookmark'} question`}
                      aria-pressed={bookmarks.includes(question.id)}
                      onClick={() => toggleQuestionBookmark(question.id)}
                    >
                      <Bookmark size={16} />
                    </button>
                  </div>
                  <p>{question.title}</p>
                </m.div>
              ))}
            </AnimatePresence>
          ) : (
            <EmptyState
              title="No questions in this category"
              description="Choose another category to see more practice prompts."
            />
          )}
        </Card>
      </RevealOnce>
        </>
      )}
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
