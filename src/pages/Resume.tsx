import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCheck } from 'lucide-react';
import { m } from 'motion/react';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';
import { resumeItems } from '../data/resume';
import { usePrepStore } from '../store/usePrepStore';
import { Badge, Card, PageHeading, ProgressBar, RevealOnce } from '../components/UI';

const groups = [...new Set(resumeItems.map((item) => item.group))];

export default function Resume() {
  const checks = usePrepStore((state) => state.resumeChecks);
  const setCheck = usePrepStore((state) => state.setResumeCheck);
  const reduceMotion = useReducedMotionPreference();
  const done = resumeItems.filter((item) => checks[item.id]).length;
  return (
    <>
      <PageHeading
        title="Resume checklist"
        description="Review the details recruiters and interviewers use to understand your work."
        action={
          <Badge>
            {done} / {resumeItems.length} complete
          </Badge>
        }
      />
      <Card style={{ marginBottom: 18 }}>
        <div className="section-title">
          <h2>Checklist progress</h2>
          <strong className="mono">{Math.round((done / resumeItems.length) * 100)}%</strong>
        </div>
        <ProgressBar
          value={(done / resumeItems.length) * 100}
          label="Resume checklist completion"
        />
      </Card>
      <div className="grid grid-2">
        <RevealOnce>
          <Card>
            <h2>Review your resume</h2>
            {groups.map((group) => (
              <div className="resume-group" key={group}>
                <h3>{group}</h3>
                {resumeItems
                  .filter((item) => item.group === group)
                  .map((item) => (
                    <label className="resume-item" key={item.id}>
                      <span className="resume-check-wrap">
                        <input
                          type="checkbox"
                          checked={Boolean(checks[item.id])}
                          onChange={(event) => setCheck(item.id, event.target.checked)}
                        />
                        <m.svg viewBox="0 0 18 18" aria-hidden="true">
                          <m.path
                            d="M3.5 9.5 7 13l7.5-8"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={false}
                            animate={{ pathLength: checks[item.id] ? 1 : 0 }}
                            transition={{
                              duration: reduceMotion ? 0 : motionTokens.duration.ui,
                            }}
                          />
                        </m.svg>
                      </span>
                      <span>
                        <strong>{item.title}</strong>
                        <p>{item.tip}</p>
                      </span>
                    </label>
                  ))}
              </div>
            ))}
          </Card>
        </RevealOnce>
        <RevealOnce>
          <div className="stack">
            <Card>
              <div className="section-title">
                <h2>Common mistakes</h2>
                <CheckCheck size={18} />
              </div>
              <ul className="mistake-list">
                <li>Listing tools or languages you cannot explain with a concrete example.</li>
                <li>Using generic project descriptions that hide what you personally built.</li>
                <li>
                  Leaving broken links, inconsistent dates, or spelling errors in the final PDF.
                </li>
                <li>Compressing text until the page is difficult to scan on a laptop screen.</li>
                <li>Describing responsibilities without showing the result or what you learned.</li>
              </ul>
            </Card>
            <Card>
              <h2>Ready to review a role?</h2>
              <p className="muted">
                Use your company prep guide to focus your project and fundamentals review.
              </p>
              <Link className="button" to="/companies">
                Browse company guides <ArrowUpRight size={15} />
              </Link>
            </Card>
          </div>
        </RevealOnce>
      </div>
    </>
  );
}
