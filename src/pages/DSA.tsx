import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, m } from 'motion/react';
import {
  Bookmark,
  Check,
  CircleCheck,
  ChevronLeft,
  ChevronRight,
  Dices,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { problems, topics } from '../data/problems';
import { usePrepStore } from '../store/usePrepStore';
import type { ProblemStatusUndo } from '../store/usePrepStore';
import type { Difficulty, ProblemStatus } from '../types';
import { updateDsaFilter } from '../lib/dsaFilters';
import { dateKey } from '../lib/date';
import {
  Badge,
  Button,
  EmptyState,
  PageHeading,
  ProgressBar,
  Stat,
  UndoToast,
} from '../components/UI';
import { motionTokens, runViewTransition, useReducedMotionPreference } from '../lib/motion';

const pageSize = 25;

export default function DSA() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [sortKey, setSortKey] = useState<'title' | 'topic' | 'difficulty'>('title');
  const [ascending, setAscending] = useState(true);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [noteProblem, setNoteProblem] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const [noteSaveVersion, setNoteSaveVersion] = useState(0);
  const noteSavedTimer = useRef<number | null>(null);
  const [recentlySolved, setRecentlySolved] = useState<string[]>([]);
  const [milestone, setMilestone] = useState<number | null>(null);
  const [undoToast, setUndoToast] = useState<{
    id: number;
    message: string;
    undo: () => void;
  } | null>(null);
  const reduceMotion = useReducedMotionPreference();
  const statuses = usePrepStore((state) => state.problemStatuses);
  const bookmarks = usePrepStore((state) => state.bookmarks);
  const notes = usePrepStore((state) => state.notes);
  const setStatus = usePrepStore((state) => state.setProblemStatus);
  const undoProblemStatus = usePrepStore((state) => state.undoProblemStatus);
  const toggleBookmark = usePrepStore((state) => state.toggleBookmark);
  const setBookmark = usePrepStore((state) => state.setBookmark);
  const setNote = usePrepStore((state) => state.setNote);
  const statusFilter = params.get('status') ?? '';
  const topicFilter = params.get('topic') ?? '';
  const difficultyFilter = params.get('difficulty') ?? '';
  const tagFilter = params.get('tag') ?? '';
  const bookmarkedOnly = params.get('bookmarked') === 'true';

  useEffect(() => {
    if ((params.get('q') ?? '') === query) return;
    const timer = window.setTimeout(() => {
      setParams(updateDsaFilter(params, 'q', query), { replace: true });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [query, params, setParams]);
  useEffect(
    () => () => {
      if (noteSavedTimer.current !== null) window.clearTimeout(noteSavedTimer.current);
    },
    [],
  );
  useEffect(() => {
    const urlQuery = params.get('q') ?? '';
    setQuery((current) => (current === urlQuery ? current : urlQuery));
  }, [params]);

  const filtered = useMemo(
    () =>
      problems
        .filter(
          (problem) =>
            (!query ||
              `${problem.title} ${problem.tags.join(' ')}`
                .toLowerCase()
                .includes(query.toLowerCase())) &&
            (!topicFilter || problem.topic === topicFilter) &&
            (!difficultyFilter || problem.difficulty === difficultyFilter) &&
            (!statusFilter || (statuses[problem.id] ?? 'todo') === statusFilter) &&
            (!tagFilter ||
              problem.tags.some((tag) => tag.toLowerCase() === tagFilter.toLowerCase())) &&
            (!bookmarkedOnly || bookmarks.includes(problem.id)),
        )
        .sort((a, b) => {
          const compared = String(a[sortKey]).localeCompare(String(b[sortKey]));
          return ascending ? compared : -compared;
        }),
    [
      query,
      topicFilter,
      difficultyFilter,
      statusFilter,
      tagFilter,
      bookmarkedOnly,
      statuses,
      bookmarks,
      sortKey,
      ascending,
    ],
  );

  useEffect(() => setPage(0), [filtered.length]);
  const setFilter = (key: 'topic' | 'difficulty' | 'status' | 'tag', value: string) => {
    setParams(updateDsaFilter(params, key, value));
  };
  const randomUnsolved = useCallback(() => {
    const options = filtered.filter((problem) => statuses[problem.id] !== 'solved');
    if (!options.length) return;
    const problem = options[Math.floor(Math.random() * options.length)];
    document
      .getElementById(`problem-${problem.id}`)
      ?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    setStatus(problem.id, 'attempted');
  }, [filtered, statuses, setStatus, reduceMotion]);
  const currentPage = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const solvedCount = problems.filter((problem) => statuses[problem.id] === 'solved').length;
  const previousSolvedCount = useRef(solvedCount);
  useEffect(() => {
    const reached = [10, 25, 50, 100].filter(
      (target) => previousSolvedCount.current < target && solvedCount >= target,
    );
    previousSolvedCount.current = solvedCount;
    if (!reached.length) return;
    setMilestone(reached.at(-1) ?? null);
    const timer = window.setTimeout(() => setMilestone(null), 3600);
    return () => window.clearTimeout(timer);
  }, [solvedCount]);
  const updateStatus = useCallback(
    (id: string, next: ProblemStatus, showUndo = true): ProblemStatusUndo | null => {
      const previous = statuses[id] ?? 'todo';
      if (previous === next) return null;
      const previousState = usePrepStore.getState();
      const appliedAt = new Date().toISOString();
      const topic = problems.find((problem) => problem.id === id)?.topic;
      const undo: ProblemStatusUndo = {
        id,
        previousStatus: previous,
        appliedAt,
        previousTopicLastPractised: topic
          ? (previousState.topicLastPractised[topic] ?? null)
          : null,
        activityDateAlreadyPresent: previousState.activityDates.includes(
          dateKey(new Date(appliedAt)),
        ),
        wasMarkedAsDemoChange:
          previousState.demoDataSnapshot?.changedProblemIds.includes(id) ?? false,
      };
      if (statuses[id] !== 'solved' && next === 'solved') {
        setRecentlySolved((current) => [...current.filter((item) => item !== id), id]);
        window.setTimeout(
          () => setRecentlySolved((current) => current.filter((item) => item !== id)),
          600,
        );
      }
      setStatus(id, next, appliedAt);
      setUndoToast(null);
      if (showUndo && next === 'solved') {
        setUndoToast({
          id: Date.now(),
          message: 'Problem marked solved.',
          undo: () => undoProblemStatus(undo),
        });
      }
      return next === 'solved' ? undo : null;
    },
    [statuses, setStatus, undoProblemStatus],
  );
  const openNotes = (id: string) => {
    runViewTransition(() => {
      setNoteProblem(id);
      setNoteText(notes[id] ?? '');
      setNoteSaved(false);
    }, reduceMotion);
  };
  const toggleProblemBookmark = (id: string) => {
    const wasBookmarked = bookmarks.includes(id);
    toggleBookmark(id);
    setUndoToast({
      id: Date.now(),
      message: wasBookmarked ? 'Bookmark removed.' : 'Problem bookmarked.',
      undo: () => setBookmark(id, wasBookmarked),
    });
  };
  const solveSelected = useCallback(() => {
    const changes = selected
      .map((id) => updateStatus(id, 'solved', false))
      .filter((change): change is ProblemStatusUndo => change !== null);
    if (changes.length) {
      setUndoToast({
        id: Date.now(),
        message: `${changes.length} problem${changes.length === 1 ? '' : 's'} marked solved.`,
        undo: () => {
          changes
            .slice()
            .reverse()
            .forEach((change) => undoProblemStatus(change));
        },
      });
    }
  }, [selected, updateStatus, undoProblemStatus]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      )
        return;
      if (event.key.toLowerCase() === 'r') randomUnsolved();
      if (event.key.toLowerCase() === 's' && selected.length) solveSelected();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [randomUnsolved, selected.length, selected, solveSelected]);

  return (
    <>
      <PageHeading
        title="DSA Sheet"
        description="A structured set of 150 interview problems across 12 core topics."
        action={
          <>
            <Button onClick={randomUnsolved} icon={<Dices size={16} />}>
              Random unsolved
            </Button>
            <Button
              variant="primary"
              onClick={solveSelected}
              disabled={!selected.length}
              icon={<Check size={16} />}
            >
              Mark solved ({selected.length})
            </Button>
          </>
        }
      />
      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        <Stat label="Solved" value={`${solvedCount} / 150`} />
        <Stat label="Topics" value="12" detail="Core interview patterns" />
        <Stat label="Bookmarked" value={bookmarks.length} />
        <Stat label="Notes saved" value={Object.values(notes).filter(Boolean).length} />
      </div>
      <div className="grid grid-3" style={{ marginBottom: 18 }}>
        {topics.map((topic) => {
          const total = problems.filter((problem) => problem.topic === topic).length;
          const count = problems.filter(
            (problem) => problem.topic === topic && statuses[problem.id] === 'solved',
          ).length;
          return (
            <button key={topic} className="topic-card" onClick={() => setFilter('topic', topic)}>
              <span>{topic}</span>
              <span className="mono">
                {count}/{total}
              </span>
              <ProgressBar
                value={total ? (count / total) * 100 : 0}
                label={`${topic} completion`}
              />
            </button>
          );
        })}
      </div>
      <div className="list-controls">
        <div className="search-field">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search problems"
            placeholder="Search title or tag"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <select
          aria-label="Filter by topic"
          value={topicFilter}
          onChange={(event) => setFilter('topic', event.target.value)}
        >
          <option value="">All topics</option>
          {topics.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
        <select
          aria-label="Filter by difficulty"
          value={difficultyFilter}
          onChange={(event) => setFilter('difficulty', event.target.value)}
        >
          <option value="">All difficulties</option>
          {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((level) => (
            <option key={level}>{level}</option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => setFilter('status', event.target.value)}
        >
          <option value="">All statuses</option>
          {(['todo', 'attempted', 'solved', 'revisit'] as ProblemStatus[]).map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by tag"
          value={tagFilter}
          onChange={(event) => setFilter('tag', event.target.value)}
        >
          <option value="">All tags</option>
          <option>Interview</option>
          <option>Patterns</option>
        </select>
        <Button
          aria-pressed={bookmarkedOnly}
          onClick={() => setParams(updateDsaFilter(params, 'bookmarked', !bookmarkedOnly))}
          icon={<Bookmark size={15} />}
        >
          Bookmarked
        </Button>
      </div>
      <p className="mobile-scroll-hint">Swipe horizontally to see all problem details.</p>
      {filtered.length ? (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Select visible problems"
                      checked={
                        currentPage.length > 0 &&
                        currentPage.every((problem) => selected.includes(problem.id))
                      }
                      onChange={(event) =>
                        setSelected(
                          event.target.checked
                            ? [...new Set([...selected, ...currentPage.map((p) => p.id)])]
                            : selected.filter((id) => !currentPage.some((p) => p.id === id)),
                        )
                      }
                    />
                  </th>
                  <th>
                    <button
                      className="sort-button"
                      onClick={() => {
                        setSortKey('title');
                        setAscending(!ascending);
                      }}
                    >
                      Problem ↕
                    </button>
                  </th>
                  <th>
                    <button
                      className="sort-button"
                      onClick={() => {
                        setSortKey('topic');
                        setAscending(!ascending);
                      }}
                    >
                      Topic ↕
                    </button>
                  </th>
                  <th>
                    <button
                      className="sort-button"
                      onClick={() => {
                        setSortKey('difficulty');
                        setAscending(!ascending);
                      }}
                    >
                      Difficulty ↕
                    </button>
                  </th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false} mode="popLayout">
                  {currentPage.map((problem, itemIndex) => (
                    <m.tr
                      key={problem.id}
                      id={`problem-${problem.id}`}
                      layout={itemIndex < 12}
                      style={
                        noteProblem === problem.id
                          ? { viewTransitionName: `problem-note-${problem.id}` }
                          : undefined
                      }
                      className={recentlySolved.includes(problem.id) ? 'solved-flash' : ''}
                      initial={reduceMotion ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        opacity: {
                          duration: reduceMotion
                            ? motionTokens.duration.micro
                            : motionTokens.duration.micro,
                        },
                        layout: {
                          duration: reduceMotion ? 0 : motionTokens.duration.ui,
                          ease: motionTokens.easing,
                        },
                      }}
                    >
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${problem.title}`}
                          checked={selected.includes(problem.id)}
                          onChange={(event) =>
                            setSelected(
                              event.target.checked
                                ? [...selected, problem.id]
                                : selected.filter((id) => id !== problem.id),
                            )
                          }
                        />
                      </td>
                      <td>
                        <a
                          className="table-link"
                          href={problem.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {problem.title}
                        </a>
                        <div className="inline-meta">
                          {problem.tags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                      </td>
                      <td>{problem.topic}</td>
                      <td>
                        <Badge className={`difficulty-${problem.difficulty.toLowerCase()}`}>
                          {problem.difficulty}
                        </Badge>
                      </td>
                      <td className="status-control-cell">
                        <select
                          className="status-select"
                          aria-label={`${problem.title} status`}
                          value={statuses[problem.id] ?? 'todo'}
                          onChange={(event) =>
                            updateStatus(problem.id, event.target.value as ProblemStatus)
                          }
                        >
                          <option value="todo">Todo</option>
                          <option value="attempted">Attempted</option>
                          <option value="solved">Solved</option>
                          <option value="revisit">Revisit</option>
                        </select>
                        <span className="status-check-cell" aria-hidden="true">
                          {statuses[problem.id] === 'solved' && (
                            <m.svg viewBox="0 0 18 18">
                              <m.path
                                d="M3.5 9.5 7 13l7.5-8"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={reduceMotion ? false : { pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{
                                  duration: reduceMotion
                                    ? motionTokens.duration.micro
                                    : motionTokens.duration.ui,
                                  ease: motionTokens.easing,
                                }}
                              />
                            </m.svg>
                          )}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <m.button
                            className={`icon-button ${bookmarks.includes(problem.id) ? 'bookmarked' : ''}`}
                            aria-label={`${bookmarks.includes(problem.id) ? 'Remove bookmark from' : 'Bookmark'} ${problem.title}`}
                            aria-pressed={bookmarks.includes(problem.id)}
                            onClick={() => toggleProblemBookmark(problem.id)}
                            whileTap={reduceMotion ? undefined : { scale: 1.15 }}
                            transition={{
                              duration: reduceMotion
                                ? motionTokens.duration.micro
                                : motionTokens.duration.micro,
                            }}
                          >
                            <Bookmark size={16} />
                          </m.button>
                          <button
                            className="icon-button"
                            aria-label={`Add note for ${problem.title}`}
                            onClick={() => openNotes(problem.id)}
                          >
                            <FileText size={16} />
                          </button>
                        </div>
                      </td>
                    </m.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span>
              {filtered.length} problems · {page + 1} of {Math.ceil(filtered.length / pageSize)}
            </span>
            <div>
              <Button
                aria-label="Previous page"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
                icon={<ChevronLeft size={16} />}
              >
                Previous
              </Button>{' '}
              <Button
                aria-label="Next page"
                disabled={(page + 1) * pageSize >= filtered.length}
                onClick={() => setPage(page + 1)}
              >
                Next <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          title="No problems match these filters"
          description="Clear a filter or search a different problem name."
          action={
            <Button
              onClick={() => {
                setParams({});
                setQuery('');
              }}
            >
              Clear filters
            </Button>
          }
        />
      )}
      <p className="small muted">
        Keyboard shortcuts: <kbd>R</kbd> random unsolved · select problems then <kbd>S</kbd> to mark
        solved.
      </p>
      {undoToast && (
        <UndoToast
          key={undoToast.id}
          message={undoToast.message}
          onUndo={undoToast.undo}
          onDismiss={() => setUndoToast(null)}
        />
      )}
      <AnimatePresence>
        {milestone !== null && (
          <m.div
            className="milestone-toast"
            role="status"
            aria-live="polite"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : 4 }}
            transition={
              reduceMotion
                ? { duration: motionTokens.duration.micro, ease: motionTokens.easing }
                : motionTokens.spring.soft
            }
          >
            <span className="milestone-icon">
              <CircleCheck size={19} />
              <m.span
                aria-hidden="true"
                initial={{ opacity: 0.7, scale: 0.85 }}
                animate={{ opacity: 0, scale: 1.55 }}
                transition={{ duration: reduceMotion ? 0 : motionTokens.duration.ui }}
              />
            </span>
            <span>{milestone} problems solved. Keep going.</span>
          </m.div>
        )}
      </AnimatePresence>
      <Dialog.Root
        open={Boolean(noteProblem)}
        onOpenChange={(open) => !open && setNoteProblem(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content asChild>
            <m.div
              className="note-dialog"
              data-lenis-prevent
              style={
                noteProblem ? { viewTransitionName: `problem-note-${noteProblem}` } : undefined
              }
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, x: 8 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={
                reduceMotion
                  ? { duration: motionTokens.duration.micro, ease: motionTokens.easing }
                  : motionTokens.spring.soft
              }
            >
              <div className="section-title">
                <div>
                  <Dialog.Title>Problem notes</Dialog.Title>
                  <Dialog.Description className="muted small">
                    {problems.find((problem) => problem.id === noteProblem)?.title}
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button className="icon-button" aria-label="Close notes">
                    <X size={18} />
                  </button>
                </Dialog.Close>
              </div>
              <label htmlFor="problem-note">
                Notes <span className="muted small">Autosaved on every change</span>
              </label>
              <textarea
                id="problem-note"
                autoFocus
                value={noteText}
                onChange={(event) => {
                  setNoteText(event.target.value);
                  if (noteProblem) setNote(noteProblem, event.target.value);
                  setNoteSaved(true);
                  setNoteSaveVersion((version) => version + 1);
                  if (noteSavedTimer.current !== null) {
                    window.clearTimeout(noteSavedTimer.current);
                  }
                  noteSavedTimer.current = window.setTimeout(() => setNoteSaved(false), 2200);
                }}
                placeholder="Approach, edge cases, or what to revisit..."
              />
              {noteSaved && (
                <span
                  key={noteSaveVersion}
                  className="saved-indicator"
                  role="status"
                  aria-live="polite"
                >
                  Saved
                </span>
              )}
              <div className="dialog-footer">
                <Button onClick={() => setNoteProblem(null)}>Done</Button>
              </div>
            </m.div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
