import { Link } from 'react-router-dom';
import { constellationEdges, constellationNodes } from '../data/constellation';
import type { ConstellationProgress } from '../lib/constellation';
import { strengthLevel } from '../lib/strength';

export function ConstellationMiniMap({
  progress,
  nextTopic,
}: {
  progress: ConstellationProgress;
  nextTopic: string | null;
}) {
  const positions = Object.fromEntries(
    constellationNodes.map((node) => [
      node.topic,
      { x: 34 + node.desktop.x * 1.02, y: 18 + node.desktop.y * 0.42 },
    ]),
  );
  const highlight = constellationNodes.find((node) => node.topic === nextTopic);
  const highlightedPosition = highlight ? positions[highlight.topic] : null;

  return (
    <Link
      className="constellation-mini"
      to="/constellation"
      aria-label={`Open Skill Constellation. Next topic: ${nextTopic ?? 'Arrays'}.`}
    >
      <svg viewBox="0 0 900 300" aria-hidden="true">
        <g className="constellation-mini-edges">
          {constellationEdges.map((edge) => {
            const from = positions[edge.from];
            const to = positions[edge.to];
            const unlocked = (progress.strengths[edge.from]?.score ?? 0) >= 40;
            return (
              <line
                key={`${edge.from}-${edge.to}`}
                x1={from?.x}
                y1={from?.y}
                x2={to?.x}
                y2={to?.y}
                className={unlocked ? 'is-unlocked' : ''}
              />
            );
          })}
        </g>
        <g className="constellation-mini-nodes">
          {constellationNodes.map((node) => {
            const position = positions[node.topic];
            const strength = progress.strengths[node.topic];
            return (
              <circle
                key={node.topic}
                cx={position?.x}
                cy={position?.y}
                r={9 + Math.sqrt(strength?.total ?? 0) * 0.6}
                className={`strength-${strengthLevel(strength?.score ?? 0)}`}
              />
            );
          })}
        </g>
        {highlightedPosition && (
          <text x={highlightedPosition.x + 18} y={highlightedPosition.y + 4}>
            {nextTopic}
          </text>
        )}
      </svg>
      <span className="constellation-mini-caption">
        <span>
          Next topic: <strong>{nextTopic ?? 'Arrays'}</strong>
        </span>
        <span className="constellation-mini-link">Explore map</span>
      </span>
    </Link>
  );
}
