import { useEffect, useState } from 'react';
import { Bookmark, Check, RotateCcw, X } from 'lucide-react';
import { m, useMotionValue, useTransform } from 'motion/react';
import type { Company } from '../types';
import { usePrepStore } from '../store/usePrepStore';
import { createId } from '../lib/id';
import { addDays, dateKey } from '../lib/date';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';
import { decideKeyboard, decideSwipe, type SwipeDecision } from '../lib/swipeDecision';
import { Button, Card } from './UI';
import { FlipCard } from './ThreeDPrimitives';

export function CompanySwipeDeck({ company }: { company: Company }) {
  const setResult = usePrepStore((state) => state.setCompanyQuestionResult);
  const setBookmark = usePrepStore((state) => state.setBookmark);
  const addTask = usePrepStore((state) => state.addTask);
  const results = usePrepStore((state) => state.companyQuestionResults);
  const bookmarks = usePrepStore((state) => state.bookmarks);
  const reduced = useReducedMotionPreference();
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<Array<{ index: number; decision: SwipeDecision }>>([]);
  const [flipped, setFlipped] = useState(false);
  const [needsPractice, setNeedsPractice] = useState<string[]>([]);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-180, 0, 180], [-8, 0, 8]);
  const question = company.questions[index];
  const remaining = company.questions.slice(index);
  const knownCount = company.questions.filter((item) => results[item.id] === 'known').length;
  const finish = index >= company.questions.length;

  const applyDecision = (decision: SwipeDecision) => {
    if (!decision || !question) return;
    if (decision === 'bookmark') {
      setBookmark(question.id, true);
      setHistory((current) => [...current, { index, decision }]);
      setIndex((current) => current + 1);
      setFlipped(false);
      x.set(0);
      return;
    }
    setResult(question.id, decision);
    if (decision === 'practice') setNeedsPractice((current) => [...current, question.id]);
    setHistory((current) => [...current, { index, decision }]);
    setIndex((current) => current + 1);
    setFlipped(false);
    x.set(0);
  };
  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setHistory((current) => current.slice(0, -1));
    setIndex(previous.index);
    setFlipped(false);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const decision = decideKeyboard(event.key);
      if (!decision) return;
      event.preventDefault();
      if (decision === 'flip') setFlipped((value) => !value);
      else if (decision === 'undo') undo();
      else applyDecision(decision);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const addPracticeToPlanner = () => {
    needsPractice.forEach((id, offset) => {
      const item = company.questions.find((questionItem) => questionItem.id === id);
      if (!item) return;
      addTask({
        id: createId('company-practice'),
        title: `${company.name}: ${item.title}`,
        date: dateKey(addDays(new Date(), offset)),
        durationMinutes: 30,
        done: false,
        source: `${company.name} swipe deck`,
      });
    });
  };
  if (finish) {
    return (
      <Card className="swipe-summary">
        <h2>Deck complete</h2>
        <p className="muted">{knownCount} known · {needsPractice.length} need practice</p>
        {needsPractice.length > 0 && <ul className="compact-list">{needsPractice.map((id) => <li key={id}>{company.questions.find((item) => item.id === id)?.title}</li>)}</ul>}
        <div className="button-row">
          {needsPractice.length > 0 && <Button variant="primary" onClick={addPracticeToPlanner}>Add needs practice to planner</Button>}
          <Button icon={<RotateCcw size={15} />} onClick={() => { setIndex(0); setHistory([]); setNeedsPractice([]); }}>Review again</Button>
        </div>
      </Card>
    );
  }
  return (
    <Card className="swipe-deck-card">
      <div className="section-title"><div><h2>Practise questions</h2><p className="muted small">Drag right if you know it, left if it needs practice, or up to bookmark.</p></div><span className="mono">{index + 1} of {company.questions.length}</span></div>
      <div className="swipe-deck" aria-live="polite">
        {remaining.slice(0, 2).reverse().map((item) => {
          const isTop = item.id === question.id;
          return (
            <m.article
              key={item.id}
              className={`swipe-card ${isTop ? 'is-top' : ''}`}
              style={isTop ? { x, rotate } : { scale: reduced ? 1 : 0.96, y: 8 }}
              drag={isTop && !reduced ? true : false}
              dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
              dragElastic={0.7}
              onDragEnd={(_, info) => applyDecision(decideSwipe(info.offset.x, info.offset.y, info.velocity.x, info.velocity.y))}
              animate={{ opacity: 1, scale: isTop ? 1 : 0.96, y: isTop ? 0 : 8 }}
              transition={motionTokens.spring.soft}
              tabIndex={isTop ? 0 : -1}
              aria-label={`${item.title}. ${isTop ? 'Press space to flip.' : 'Next question.'}`}
            >
              <span className="swipe-card-category">{item.category}</span>
              {isTop ? (
                <FlipCard
                  label={item.title}
                  front={<h3>{item.title}</h3>}
                  back={<div className="swipe-answer"><strong>Suggested answer</strong><p>{item.answer}</p><strong>Tip</strong><p>{item.tip}</p></div>}
                  flipped={flipped}
                  onFlip={() => setFlipped((value) => !value)}
                />
              ) : <h3>{item.title}</h3>}
              {!isTop && <span className="muted small">Next question</span>}
              {isTop && bookmarks.includes(item.id) && <Bookmark className="swipe-bookmark" size={18} fill="currentColor" />}
            </m.article>
          );
        })}
      </div>
      <div className="swipe-actions" aria-label="Question actions">
        <Button onClick={() => applyDecision('practice')} icon={<X size={17} />}>Needs practice</Button>
        <Button onClick={() => setFlipped((value) => !value)}>Flip</Button>
        <Button onClick={() => applyDecision('known')} icon={<Check size={17} />}>Known</Button>
        <Button onClick={() => applyDecision('bookmark')} icon={<Bookmark size={17} />}>Bookmark</Button>
        <Button onClick={undo} disabled={!history.length} icon={<RotateCcw size={17} />}>Undo</Button>
      </div>
      <p className="muted small">Keyboard: arrows decide · Space flips · B bookmarks · Z undoes</p>
    </Card>
  );
}
