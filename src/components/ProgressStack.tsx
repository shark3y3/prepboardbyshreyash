import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from './UI';
import { detectDeviceCapabilities, selectThreeMode } from '../lib/three';
import type { ThreeDEffectsPreference } from '../types';
import type { ConstellationProgress } from '../lib/constellation';

const StackWebGL = lazy(() => import('./StackWebGL'));

export function ProgressStack({
  progress,
  preference,
}: {
  progress: ConstellationProgress;
  preference: ThreeDEffectsPreference;
}) {
  const [capabilities, setCapabilities] = useState(() => detectDeviceCapabilities({ webgl: false }));
  useEffect(() => setCapabilities(detectDeviceCapabilities()), []);
  const mode = selectThreeMode(preference, capabilities);
  const topics = useMemo(
    () => Object.entries(progress.strengths).map(([topic, value]) => ({ topic, score: value.score, solved: value.solved, total: value.total })),
    [progress.strengths],
  );
  return (
    <Card className="progress-stack-card">
      <div className="section-title">
        <div><h2>Progress stack</h2><p className="muted small">A compact view of solved problems across the DSA topics.</p></div>
        <Link className="small" to="/constellation">View map</Link>
      </div>
      {mode === 'fallback' ? (
        <StackTable topics={topics} />
      ) : (
        <Suspense fallback={<div className="webgl-scene-skeleton" aria-label="Loading progress stack" />}>
          <StackWebGL topics={topics} reduced={mode === 'reduced'} />
        </Suspense>
      )}
      <details className="scene-table-details">
        <summary>View as table</summary>
        <StackTable topics={topics} />
      </details>
    </Card>
  );
}

function StackTable({ topics }: { topics: Array<{ topic: string; score: number; solved: number; total: number }> }) {
  return (
    <table className="scene-table">
      <caption className="sr-only">DSA topic progress</caption>
      <thead><tr><th>Topic</th><th>Solved</th><th>Strength</th></tr></thead>
      <tbody>{topics.map((item) => <tr key={item.topic}><th scope="row">{item.topic}</th><td>{item.solved}/{item.total}</td><td>{Math.round(item.score)}%</td></tr>)}</tbody>
    </table>
  );
}
