import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity } from 'lucide-react';
import { problems, topics } from '../data/problems';
import { quizzes } from '../data/quizzes';
import { usePrepStore } from '../store/usePrepStore';
import { addDays, dateKey } from '../lib/date';
import { Badge, Card, EmptyState, PageHeading, SectionTitle } from '../components/UI';
import { DemoDataActions } from '../components/DemoDataActions';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';

export default function Analytics() {
  const activityDates = usePrepStore((state) => state.activityDates);
  const timestamps = usePrepStore((state) => state.activityTimestamps);
  const statuses = usePrepStore((state) => state.problemStatuses);
  const attempts = usePrepStore((state) => state.quizAttempts);
  const heatmapRef = useRef<HTMLDivElement>(null);
  const [heatmapEntered, setHeatmapEntered] = useState(false);
  const reduceMotion = useReducedMotionPreference();
  useEffect(() => {
    const element = heatmapRef.current;
    if (!element || !('IntersectionObserver' in window)) {
      setHeatmapEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setHeatmapEntered(true);
        observer.disconnect();
      },
      { threshold: 0.1 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const start = addDays(new Date(), -83);
  const heatCells = Array.from({ length: 84 }, (_, index) => {
    const day = addDays(start, index);
    const key = dateKey(day);
    const count = timestamps.filter((timestamp) => dateKey(new Date(timestamp)) === key).length;
    return { day, key, count, level: count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : 3 };
  });
  const topicData = topics.map((topic) => {
    const total = problems.filter((problem) => problem.topic === topic).length;
    const solved = problems.filter(
      (problem) => problem.topic === topic && statuses[problem.id] === 'solved',
    ).length;
    return {
      topic: topic.length > 14 ? `${topic.slice(0, 12)}…` : topic,
      strength: total ? Math.round((solved / total) * 100) : 0,
    };
  });
  const trend = [...attempts]
    .reverse()
    .map((attempt, index) => ({
      attempt: index + 1,
      accuracy: attempt.total ? Math.round((attempt.score / attempt.total) * 100) : 0,
      name: quizzes.find((quiz) => quiz.id === attempt.quizId)?.category ?? 'Test',
    }))
    .slice(-12);
  const difficultyData = ['Easy', 'Medium', 'Hard'].map((difficulty) => ({
    difficulty,
    count: problems.filter(
      (problem) => problem.difficulty === difficulty && statuses[problem.id] === 'solved',
    ).length,
  }));
  const hourData = useMemo(
    () =>
      Array.from({ length: 6 }, (_, index) => {
        const from = index * 4;
        const to = from + 3;
        const count = timestamps.filter((timestamp) => {
          const hour = new Date(timestamp).getHours();
          return hour >= from && hour <= to;
        }).length;
        return { period: `${String(from).padStart(2, '0')}:00`, count };
      }),
    [timestamps],
  );
  const hasActivity = activityDates.length > 0;
  const chartColor =
    getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c2410c';
  const chartMuted =
    getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#66686d';
  const chartBorder =
    getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#e2e2dc';

  return (
    <>
      <PageHeading
        title="Analytics"
        description="See consistency, topic coverage, and mock-test accuracy over time."
      />
      {!hasActivity ? (
        <Card style={{ marginBottom: 18 }}>
          <EmptyState
            title="Your activity will appear here"
            description="Solve a DSA problem, complete a planner task, or take a mock test to start your activity history."
            action={
              <div className="empty-state-actions">
                <div className="inline-meta">
                  <Link className="button" to="/dsa">
                    Open DSA sheet
                  </Link>
                  <Link className="button" to="/mock-tests">
                    Take a mock test
                  </Link>
                </div>
                <DemoDataActions />
              </div>
            }
          />
        </Card>
      ) : (
        <Card style={{ marginBottom: 18 }}>
          <SectionTitle title="Activity · last 12 weeks" />
          <div className="activity-calendar">
            <div
              ref={heatmapRef}
              className="heatmap"
              aria-label="Daily activity for the last twelve weeks"
            >
              {heatCells.map((cell, index) => (
                <span
                  key={cell.key}
                  className={`heat-cell heat-${cell.level} ${heatmapEntered ? 'heat-entered' : ''}`}
                  style={{
                    animationDelay: `${(Math.floor(index / 7) + (index % 7)) * 5}ms`,
                  }}
                  title={`${cell.key}: ${cell.count} activity${cell.count === 1 ? '' : 's'}`}
                  aria-label={`${cell.key}, ${cell.count} activities`}
                />
              ))}
            </div>
            <div className="heatmap-legend">
              <span>Less</span>
              {[0, 1, 2, 3].map((level) => (
                <span key={level} className={`heat-cell heat-${level}`} />
              ))}
              <span>More</span>
            </div>
          </div>
        </Card>
      )}
      <div className="grid grid-2" style={{ marginBottom: 18 }}>
        <Card>
          <SectionTitle title="Topic strength" />
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicData} layout="vertical" margin={{ left: 10, right: 12 }}>
                <CartesianGrid stroke={chartBorder} horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fill: chartMuted, fontSize: 12 }}
                  unit="%"
                />
                <YAxis
                  type="category"
                  dataKey="topic"
                  width={105}
                  tick={{ fill: chartMuted, fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    borderColor: chartBorder,
                    borderRadius: 6,
                    color: 'var(--text)',
                  }}
                  formatter={(value) => [`${value}%`, 'Solved']}
                />
                <Bar
                  dataKey="strength"
                  fill={chartColor}
                  radius={[0, 4, 4, 0]}
                  isAnimationActive={!reduceMotion}
                  animationDuration={motionTokens.duration.page * 1000}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {problems.length === 0 && (
            <EmptyState
              title="No topic data"
              description="Start marking problems solved in your DSA sheet."
            />
          )}
        </Card>
        <Card>
          <SectionTitle title="Accuracy across tests" />
          {trend.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ left: 0, right: 12 }}>
                  <CartesianGrid stroke={chartBorder} />
                  <XAxis dataKey="attempt" tick={{ fill: chartMuted, fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: chartMuted, fontSize: 12 }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface)',
                      borderColor: chartBorder,
                      borderRadius: 6,
                      color: 'var(--text)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    stroke={chartColor}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    isAnimationActive={!reduceMotion}
                    animationDuration={motionTokens.duration.page * 1000}
                    animationEasing="ease-out"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No test scores yet"
              description="Take a mock test to start your accuracy trend."
              action={
                <div className="empty-state-actions">
                  <Link className="button" to="/mock-tests">
                    Browse tests
                  </Link>
                  <DemoDataActions />
                </div>
              }
            />
          )}
        </Card>
      </div>
      <div className="grid grid-2">
        <Card>
          <SectionTitle title="Solved by difficulty" />
          {difficultyData.some((item) => item.count > 0) ? (
            <div className="difficulty-split">
              {difficultyData.map((item) => (
                <div className="difficulty-column" key={item.difficulty}>
                  <strong>{item.count}</strong>
                  <span>
                    <Badge className={`difficulty-${item.difficulty.toLowerCase()}`}>
                      {item.difficulty}
                    </Badge>
                  </span>
                  <div className="difficulty-bar">
                    <span
                      style={{
                        height: `${Math.min(
                          100,
                          (item.count /
                            Math.max(
                              1,
                              difficultyData.reduce((sum, d) => sum + d.count, 0),
                            )) *
                            100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No solved problems yet"
              description="Update a problem status to Solved to see your difficulty split."
              action={
                <div className="empty-state-actions">
                  <Link className="button" to="/dsa">
                    Open DSA sheet
                  </Link>
                  <DemoDataActions />
                </div>
              }
            />
          )}
        </Card>
        <Card>
          <SectionTitle title="Time-of-day activity" />
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourData}>
                <CartesianGrid stroke={chartBorder} />
                <XAxis dataKey="period" tick={{ fill: chartMuted, fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: chartMuted, fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    borderColor: chartBorder,
                    borderRadius: 6,
                    color: 'var(--text)',
                  }}
                />
                <Bar
                  dataKey="count"
                  fill={chartColor}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={!reduceMotion}
                  animationDuration={motionTokens.duration.page * 1000}
                  animationEasing="ease-out"
                >
                  {hourData.map((item) => (
                    <Cell key={item.period} fill={chartColor} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="small muted">
            <Activity size={14} /> Based on activity recorded in this browser.
          </p>
        </Card>
      </div>
    </>
  );
}
