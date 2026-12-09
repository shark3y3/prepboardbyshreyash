import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Popover from '@radix-ui/react-popover';
import { Info, SlidersHorizontal, CalendarPlus } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { problems } from '../data/problems';
import { usePrepStore } from '../store/usePrepStore';
import { calculateReadiness } from '../lib/metrics';
import { calculateRecentPace, projectReadiness, type ProjectionInputs } from '../lib/projection';
import { dateKey, addDays } from '../lib/date';
import { createId } from '../lib/id';
import { Button, Card, PageHeading } from '../components/UI';

const ranges = {
  problemsPerDay: { min: 0, max: 10, step: 1, label: 'Problems per day' },
  mockTestsPerWeek: { min: 0, max: 7, step: 1, label: 'Mock tests per week' },
  revisionHoursPerWeek: { min: 0, max: 20, step: 1, label: 'Revision hours per week' },
} as const;

function SliderInput({
  name,
  value,
  onChange,
}: {
  name: keyof ProjectionInputs;
  value: number;
  onChange: (value: number) => void;
}) {
  const range = ranges[name];
  return (
    <label className="simulator-slider">
      <span className="section-title">
        <span>{range.label}</span>
        <input
          className="number-input"
          type="number"
          min={range.min}
          max={range.max}
          step={range.step}
          value={value}
          aria-label={`${range.label} value`}
          onChange={(event) => onChange(Math.min(range.max, Math.max(range.min, Number(event.target.value) || 0)))}
        />
      </span>
      <input
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        aria-label={range.label}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="simulator-range-labels"><span>{range.min}</span><span>{range.max}</span></span>
    </label>
  );
}

export function SimulatorCard() {
  const profile = usePrepStore((state) => state.profile);
  const statuses = usePrepStore((state) => state.problemStatuses);
  const attempts = usePrepStore((state) => state.quizAttempts);
  const activityTimestamps = usePrepStore((state) => state.activityTimestamps);
  const score = calculateReadiness(problems, statuses, attempts, []);
  const defaults = calculateRecentPace(activityTimestamps, Object.values(statuses).filter((value) => value === 'solved').length, attempts.length);
  const result = projectReadiness(problems, statuses, score, defaults, profile.driveDate);
  return (
    <Card className="simulator-compact">
      <div className="section-title">
        <div><h2>What-if readiness</h2><p className="muted small">Try a plan before you commit it.</p></div>
        <SlidersHorizontal size={18} aria-hidden="true" />
      </div>
      <strong className="simulator-card-score">{result.projectedScore}<span>/100</span></strong>
      <p className="muted small">{result.verdict}</p>
      <Link className="button button-ghost" to="/simulator">Open simulator</Link>
    </Card>
  );
}

export default function Simulator() {
  const profile = usePrepStore((state) => state.profile);
  const statuses = usePrepStore((state) => state.problemStatuses);
  const attempts = usePrepStore((state) => state.quizAttempts);
  const activityTimestamps = usePrepStore((state) => state.activityTimestamps);
  const addTask = usePrepStore((state) => state.addTask);
  const score = calculateReadiness(problems, statuses, attempts, []);
  const defaults = useMemo(
    () => calculateRecentPace(activityTimestamps, Object.values(statuses).filter((value) => value === 'solved').length, attempts.length),
    [activityTimestamps, attempts.length, statuses],
  );
  const [inputs, setInputs] = useState<ProjectionInputs>(defaults);
  const result = useMemo(
    () => projectReadiness(problems, statuses, score, inputs, profile.driveDate),
    [inputs, profile.driveDate, score, statuses],
  );
  const applyPlan = () => {
    const today = new Date();
    const days = Math.min(result.daysToDrive || 14, 42);
    for (let index = 0; index < days; index += 1) {
      if (inputs.problemsPerDay > 0 && index % 1 === 0) {
        addTask({
          id: createId('simulator'),
          title: `Solve ${inputs.problemsPerDay} DSA problem${inputs.problemsPerDay === 1 ? '' : 's'}`,
          date: dateKey(addDays(today, index)),
          durationMinutes: Math.max(20, inputs.problemsPerDay * 15),
          done: false,
          source: 'Readiness simulator',
        });
      }
      if (inputs.revisionHoursPerWeek > 0 && index % 7 === 0) {
        addTask({
          id: createId('simulator-revision'),
          title: `Revision block: ${inputs.revisionHoursPerWeek} hours this week`,
          date: dateKey(addDays(today, index)),
          durationMinutes: inputs.revisionHoursPerWeek * 60,
          done: false,
          source: 'Readiness simulator',
        });
      }
    }
  };
  const update = (name: keyof ProjectionInputs, value: number) => setInputs((current) => ({ ...current, [name]: value }));
  return (
    <>
      <PageHeading
        title="What-if readiness simulator"
        description="Adjust a plan and see how it could change your preparation trajectory."
        action={
          <Popover.Root>
            <Popover.Trigger asChild><button className="icon-button" aria-label="Read simulator assumptions"><Info size={17} /></button></Popover.Trigger>
            <Popover.Portal><Popover.Content className="popover-content" sideOffset={8}><strong>How this works</strong><p>These are planning estimates, not predictions. The model assumes consistent daily practice, a modest lift from mock tests and revision, and no change to the problem set or test difficulty.</p><Popover.Arrow /></Popover.Content></Popover.Portal>
          </Popover.Root>
        }
      />
      {!profile.driveDate && <div className="inline-notice">Add a drive date in Settings for a date-specific projection.</div>}
      <div className="grid grid-2 simulator-layout">
        <Card>
          <h2>Adjust your plan</h2>
          <div className="form-stack">
            {(Object.keys(ranges) as Array<keyof ProjectionInputs>).map((name) => (
              <SliderInput key={name} name={name} value={inputs[name]} onChange={(value) => update(name, value)} />
            ))}
          </div>
          <Button variant="primary" icon={<CalendarPlus size={16} />} onClick={applyPlan}>Apply to planner</Button>
        </Card>
        <Card>
          <div className="section-title"><h2>Projection</h2><strong className="mono">{result.projectedScore}/100</strong></div>
          <p className="simulator-verdict" aria-live="polite">{result.verdict}</p>
          <dl className="simulator-metrics">
            <div><dt>Projected finish</dt><dd>{result.projectedFinishDate ?? 'Not at this pace'}</dd></div>
            <div><dt>Remaining problems</dt><dd>{result.remainingProblems}</dd></div>
          </dl>
          <div className="simulator-chart" aria-label="Projected readiness chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.points}>
                <CartesianGrid stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fill: 'var(--muted)', fontSize: 11 }} minTickGap={28} />
                <YAxis domain={[0, 100]} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }} />
                <Line type="monotone" dataKey="projected" name="Current plan" stroke="var(--accent)" strokeWidth={2} dot={false} isAnimationActive />
                <Line type="monotone" dataKey="actual" name="Actual pace" stroke="var(--muted)" strokeDasharray="4 4" dot={false} isAnimationActive />
                {profile.driveDate && <ReferenceLine x={profile.driveDate} stroke="var(--hard)" label="Drive date" />}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="muted small">The chart compares this plan with a conservative continuation of your recent pace.</p>
        </Card>
      </div>
    </>
  );
}
