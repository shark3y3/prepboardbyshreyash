import { useMemo, useState } from 'react';
import { experiences } from '../data/experiences';
import { companies } from '../data/companies';
import { Badge, Card, EmptyState, PageHeading, RevealOnce } from '../components/UI';

export default function Experiences() {
  const [company, setCompany] = useState('');
  const [round, setRound] = useState('');
  const visible = useMemo(
    () =>
      experiences.filter(
        (item) => (!company || item.company === company) && (!round || item.rounds.includes(round)),
      ),
    [company, round],
  );
  const roundTypes = [...new Set(experiences.flatMap((item) => item.rounds))].sort();
  return (
    <>
      <PageHeading
        title="Interview experiences"
        description="Read first-hand notes on interview rounds, questions, and preparation."
      />
      <div className="list-controls">
        <select
          aria-label="Filter by company"
          value={company}
          onChange={(event) => setCompany(event.target.value)}
        >
          <option value="">All companies</option>
          {companies.map((item) => (
            <option key={item.id}>{item.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter by round type"
          value={round}
          onChange={(event) => setRound(event.target.value)}
        >
          <option value="">All round types</option>
          {roundTypes.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <span className="muted small">{visible.length} experiences</span>
      </div>
      {visible.length ? (
        <div className="experience-list">
          {visible.map((item) => (
            <RevealOnce key={item.id}>
              <Card className="experience-card">
                <div className="section-title">
                  <div>
                    <p className="eyebrow">{item.company}</p>
                    <h2>{item.role}</h2>
                  </div>
                  <Badge
                    className={
                      item.difficulty === 'Moderate'
                        ? 'difficulty-easy'
                        : item.difficulty === 'High'
                          ? 'difficulty-hard'
                          : 'difficulty-medium'
                    }
                  >
                    {item.difficulty}
                  </Badge>
                </div>
                <div className="inline-meta">
                  {item.rounds.map((itemRound, index) => (
                    <span className="round-chip" key={itemRound}>
                      {index + 1}. {itemRound}
                    </span>
                  ))}
                </div>
                <div className="experience-questions">
                  <h3>Questions asked</h3>
                  <ul>
                    {item.questions.map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ul>
                </div>
                <div className="experience-tip">
                  <strong>What helped</strong>
                  <p>“{item.tips}”</p>
                </div>
              </Card>
            </RevealOnce>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No experiences match your filters"
          description="Try a different company or interview round."
          action={
            <button
              className="button"
              onClick={() => {
                setCompany('');
                setRound('');
              }}
            >
              Clear filters
            </button>
          }
        />
      )}
      <p className="small muted" style={{ marginTop: 16 }}>
        These are preparation examples. Interview formats vary by team, role, and campus.
      </p>
    </>
  );
}
