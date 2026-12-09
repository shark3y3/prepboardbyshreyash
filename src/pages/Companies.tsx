import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, GitCompareArrows, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, m } from 'motion/react';
import { companies } from '../data/companies';
import { Badge, Button, EmptyState, PageHeading } from '../components/UI';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';
import { TiltCard } from '../components/ThreeDPrimitives';
import { usePrepStore } from '../store/usePrepStore';

export default function Companies() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [compare, setCompare] = useState(false);
  const reduceMotion = useReducedMotionPreference();
  const threeDEffects = usePrepStore((state) => state.threeDEffects);
  const filtered = useMemo(
    () =>
      companies.filter((company) =>
        `${company.name} ${company.sector}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [query],
  );
  const compared = companies.filter((company) => selected.includes(company.id)).slice(0, 2);
  const toggle = (id: string) =>
    setSelected((value) =>
      value.includes(id)
        ? value.filter((item) => item !== id)
        : value.length < 2
          ? [...value, id]
          : [value[1], id],
    );

  return (
    <>
      <PageHeading
        title="Companies"
        description="Review hiring processes and practice questions for 12 common campus recruiters."
        action={
          <Button
            variant="primary"
            icon={<GitCompareArrows size={16} />}
            disabled={selected.length !== 2}
            onClick={() => setCompare(true)}
          >
            Compare ({selected.length}/2)
          </Button>
        }
      />
      <div className="list-controls">
        <input
          type="search"
          aria-label="Search companies"
          placeholder="Search companies or sectors"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <span className="muted small">{filtered.length} companies</span>
      </div>
      {filtered.length ? (
        <m.div className="grid grid-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {filtered.map((company, index) => (
              <TiltCard key={company.id} disabled={threeDEffects === 'off'} className="company-card-tilt">
              <m.section
                className="card card-interactive company-card"
                layout={index < 12}
                initial={reduceMotion || index >= 12 ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: reduceMotion ? motionTokens.duration.micro : motionTokens.duration.ui,
                  ease: motionTokens.easing,
                }}
                style={reduceMotion ? undefined : { viewTransitionName: `company-${company.id}` }}
              >
                <div>
                  <div className="company-card-top">
                    <span className="company-monogram">
                      {company.name.slice(0, 2).toUpperCase()}
                    </span>
                    <label className="compare-check">
                      <input
                        type="checkbox"
                        checked={selected.includes(company.id)}
                        onChange={() => toggle(company.id)}
                        aria-label={`Add ${company.name} to comparison`}
                      />
                      Compare
                    </label>
                  </div>
                  <h3>{company.name}</h3>
                  <div className="inline-meta">
                    <Badge>{company.sector}</Badge>
                    <span>{company.questions.length} questions</span>
                  </div>
                  <p style={{ marginTop: 10 }}>{company.description}</p>
                </div>
                <Link
                  className="company-open"
                  to={`/companies/${company.id}`}
                  viewTransition={!reduceMotion}
                >
                  View preparation guide <ArrowUpRight size={15} />
                </Link>
              </m.section>
              </TiltCard>
            ))}
          </AnimatePresence>
        </m.div>
      ) : (
        <EmptyState
          title="No companies found"
          description="Try searching by company name or sector."
        />
      )}
      {compared.length === 2 && (
        <Dialog.Root open={compare} onOpenChange={setCompare}>
          <Dialog.Portal>
            <Dialog.Overlay className="dialog-overlay" />
            <Dialog.Content asChild>
              <m.div
                className="compare-panel"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={
                  reduceMotion
                    ? { duration: motionTokens.duration.micro, ease: motionTokens.easing }
                    : motionTokens.spring.soft
                }
              >
                <div className="section-title">
                  <div>
                    <Dialog.Title>Compare companies</Dialog.Title>
                    <Dialog.Description className="muted small">
                      A quick view of their preparation requirements.
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <button className="icon-button" aria-label="Close comparison">
                      <X size={18} />
                    </button>
                  </Dialog.Close>
                </div>
                <div className="table-wrap">
                  <table className="comparison-table">
                    <thead>
                      <tr>
                        <th>Criteria</th>
                        {compared.map((company) => (
                          <th key={company.id}>{company.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Sector</td>
                        {compared.map((company) => (
                          <td key={company.id}>{company.sector}</td>
                        ))}
                      </tr>
                      <tr>
                        <td>Selection rounds</td>
                        {compared.map((company) => (
                          <td key={company.id}>{company.process.join(' → ')}</td>
                        ))}
                      </tr>
                      <tr>
                        <td>Eligibility</td>
                        {compared.map((company) => (
                          <td key={company.id}>{company.eligibility}</td>
                        ))}
                      </tr>
                      <tr>
                        <td>Practice questions</td>
                        {compared.map((company) => (
                          <td key={company.id}>{company.questions.length}</td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="dialog-footer">
                  <Dialog.Close asChild>
                    <Button>Close comparison</Button>
                  </Dialog.Close>
                </div>
              </m.div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </>
  );
}
