import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Download, FileUp, Printer, RotateCcw, Save } from 'lucide-react';
import { companies } from '../data/companies';
import { usePrepStore, getProgressSnapshot } from '../store/usePrepStore';
import { problems } from '../data/problems';
import { quizzes } from '../data/quizzes';
import { calculateReadiness, calculateStreak } from '../lib/metrics';
import { Button, Card, PageHeading, UndoToast } from '../components/UI';
import { DemoDataActions } from '../components/DemoDataActions';
import type { BootAnimationPreference, ThemePreference, ThreeDEffectsPreference } from '../types';
import { runViewTransition, useReducedMotionPreference } from '../lib/motion';

export default function Settings() {
  const profile = usePrepStore((state) => state.profile);
  const theme = usePrepStore((state) => state.theme);
  const setProfile = usePrepStore((state) => state.setProfile);
  const setTheme = usePrepStore((state) => state.setTheme);
  const bootAnimation = usePrepStore((state) => state.bootAnimation);
  const setBootAnimation = usePrepStore((state) => state.setBootAnimation);
  const boot3DFinale = usePrepStore((state) => state.boot3DFinale);
  const setBoot3DFinale = usePrepStore((state) => state.setBoot3DFinale);
  const threeDEffects = usePrepStore((state) => state.threeDEffects);
  const setThreeDEffects = usePrepStore((state) => state.setThreeDEffects);
  const reduceMotionOverride = usePrepStore((state) => state.reduceMotionOverride);
  const setReduceMotionOverride = usePrepStore((state) => state.setReduceMotionOverride);
  const reduceMotionEnabled = useReducedMotionPreference();
  const updateTheme = (next: ThemePreference) => {
    const previous = theme;
    runViewTransition(() => setTheme(next), reduceMotionEnabled);
    if (previous !== next) {
      setUndoToast({
        id: Date.now(),
        message: 'Theme updated.',
        undo: () => runViewTransition(() => setTheme(previous), reduceMotionEnabled),
      });
    }
  };
  const reset = usePrepStore((state) => state.resetProgress);
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile.name);
  const [branch, setBranch] = useState(profile.branch);
  const [driveDate, setDriveDate] = useState(profile.driveDate);
  const [targetCompanies, setTargetCompanies] = useState(profile.targetCompanies);
  const [message, setMessage] = useState('');
  const [undoToast, setUndoToast] = useState<{
    id: number;
    message: string;
    undo: () => void;
  } | null>(null);
  const state = usePrepStore();
  const readiness = calculateReadiness(
    problems,
    state.problemStatuses,
    state.quizAttempts,
    state.tasks,
  );
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 2600);
    return () => window.clearTimeout(timer);
  }, [message]);

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !branch || !driveDate) {
      setMessage('Add your name, branch, and drive date before saving.');
      return;
    }
    const previous = profile;
    setProfile({ name: name.trim(), branch, driveDate, targetCompanies });
    setMessage('Saved.');
    setUndoToast({
      id: Date.now(),
      message: 'Profile saved.',
      undo: () => {
        setProfile(previous);
        setName(previous.name);
        setBranch(previous.branch);
        setDriveDate(previous.driveDate);
        setTargetCompanies(previous.targetCompanies);
      },
    });
  };
  const exportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          { version: 1, exportedAt: new Date().toISOString(), state: getProgressSnapshot() },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    download(blob, `prepboard-progress-${new Date().toISOString().slice(0, 10)}.json`);
    setMessage('Progress exported as JSON.');
  };
  const importJson = async (file?: File) => {
    if (!file) return;
    try {
      const data: unknown = JSON.parse(await file.text());
      const imported = usePrepStore.getState().importProgress(data);
      if (imported) {
        const importedProfile = usePrepStore.getState().profile;
        setName(importedProfile.name);
        setBranch(importedProfile.branch);
        setDriveDate(importedProfile.driveDate);
        setTargetCompanies(importedProfile.targetCompanies);
      }
      setMessage(
        imported ? 'Progress imported.' : 'The selected file is not a valid Prepboard export.',
      );
    } catch (error) {
      console.error('Prepboard progress import failed.', error);
      setMessage('Could not read that file. Choose a valid Prepboard JSON export.');
    }
  };
  const resetData = () => {
    if (
      !window.confirm(
        'Reset all Prepboard progress on this device? This removes your profile, DSA status, notes, tasks, and test history.',
      )
    )
      return;
    reset();
    setName('');
    setBranch('');
    setDriveDate('');
    setTargetCompanies([]);
    setMessage('All local progress was reset.');
  };
  const chooseCompany = (company: string) =>
    setTargetCompanies((selected) =>
      selected.includes(company)
        ? selected.filter((item) => item !== company)
        : [...selected, company],
    );
  const updateReduceMotion = (enabled: boolean) => {
    const previous = reduceMotionOverride;
    setReduceMotionOverride(enabled);
    document.documentElement.dataset.reduceMotion = String(enabled);
    setUndoToast({
      id: Date.now(),
      message: 'Motion preference updated.',
      undo: () => {
        setReduceMotionOverride(previous);
        document.documentElement.dataset.reduceMotion = String(
          previous ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        );
      },
    });
  };
  const followSystemMotion = () => {
    const previous = reduceMotionOverride;
    setReduceMotionOverride(null);
    const systemReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.dataset.reduceMotion = String(systemReduced);
    setUndoToast({
      id: Date.now(),
      message: 'System motion preference applied.',
      undo: () => {
        setReduceMotionOverride(previous);
        document.documentElement.dataset.reduceMotion = String(previous ?? systemReduced);
      },
    });
  };
  const updateBootAnimation = (next: BootAnimationPreference) => {
    const previous = bootAnimation;
    setBootAnimation(next);
    setUndoToast({
      id: Date.now(),
      message: 'Boot animation preference updated.',
      undo: () => setBootAnimation(previous),
    });
  };
  const updateThreeDEffects = (next: ThreeDEffectsPreference) => {
    const previous = threeDEffects;
    setThreeDEffects(next);
    setUndoToast({
      id: Date.now(),
      message: '3D effects preference updated.',
      undo: () => setThreeDEffects(previous),
    });
  };

  return (
    <>
      <PageHeading
        title="Settings"
        description="Manage your profile, appearance, and locally stored preparation data."
      />
      <div className="settings-layout">
        <div className="stack">
          <Card>
            <div className="section-title">
              <h2>Placement profile</h2>
              <Save size={17} />
            </div>
            <form className="form-stack" onSubmit={save}>
              <label>
                Name
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                />
              </label>
              <label>
                Branch
                <select required value={branch} onChange={(event) => setBranch(event.target.value)}>
                  <option value="">Choose your branch</option>
                  {[
                    'Computer Science',
                    'Information Technology',
                    'Electronics and Communication',
                    'Electrical',
                    'Mechanical',
                    'Civil',
                    'Other',
                  ].map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label>
                Drive date
                <input
                  required
                  type="date"
                  value={driveDate}
                  onChange={(event) => setDriveDate(event.target.value)}
                />
              </label>
              <fieldset className="company-select-field">
                <legend>Target companies</legend>
                <div className="company-select-list">
                  {companies.map((company) => (
                    <label key={company.id} className="check-row">
                      <input
                        type="checkbox"
                        checked={targetCompanies.includes(company.name)}
                        onChange={() => chooseCompany(company.name)}
                      />
                      {company.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Button variant="primary" type="submit">
                Save profile
              </Button>
            </form>
          </Card>
          <Card>
            <h2>Appearance</h2>
            <p className="muted small">Choose a fixed theme or follow your device setting.</p>
            <div className="theme-options" role="radiogroup" aria-label="Color theme">
              {(['light', 'dark', 'system'] as ThemePreference[]).map((option) => (
                <label
                  key={option}
                  className={`theme-option ${theme === option ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="theme"
                    value={option}
                    checked={theme === option}
                    onChange={() => updateTheme(option)}
                  />
                  {option[0].toUpperCase() + option.slice(1)}
                </label>
              ))}
            </div>
            <fieldset className="boot-animation-options">
              <legend>Boot animation</legend>
              <p className="muted small">
                Choose when the startup screen appears. You can skip it with any key or click.
              </p>
              <div className="theme-options" role="radiogroup" aria-label="Boot animation">
                {(
                  [
                    ['every-load', 'Every load'],
                    ['once-per-session', 'Once per session'],
                    ['off', 'Off'],
                  ] as const satisfies readonly [BootAnimationPreference, string][]
                ).map(([option, label]) => (
                  <label
                    key={option}
                    className={`theme-option ${bootAnimation === option ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="bootAnimation"
                      value={option}
                      checked={bootAnimation === option}
                      onChange={() => updateBootAnimation(option)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="motion-switch">
              <span>
                <strong>3D boot finale</strong>
                <span className="small muted">Settle the wordmark with a brief CSS depth effect before exit.</span>
              </span>
              <input type="checkbox" role="switch" checked={boot3DFinale} onChange={(event) => setBoot3DFinale(event.target.checked)} />
            </label>
            <label className="motion-switch">
              <span>
                <strong>Reduce motion</strong>
                <span className="small muted">
                  {reduceMotionOverride === null
                    ? 'Following your system preference'
                    : 'Overrides your system motion setting'}
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={reduceMotionEnabled}
                onChange={(event) => updateReduceMotion(event.target.checked)}
              />
            </label>
            {reduceMotionOverride !== null && (
              <Button onClick={followSystemMotion}>Use system preference</Button>
            )}
            <fieldset className="boot-animation-options">
              <legend>3D effects</legend>
              <p className="muted small">Full adds WebGL scenes where supported. Reduced keeps lightweight 3D and CSS depth. Off disables 3D effects.</p>
              <div className="theme-options" role="radiogroup" aria-label="3D effects">
                {([
                  ['full', 'Full'],
                  ['reduced', 'Reduced'],
                  ['off', 'Off'],
                ] as const satisfies readonly [ThreeDEffectsPreference, string][]).map(([option, label]) => (
                  <label key={option} className={`theme-option ${threeDEffects === option ? 'selected' : ''}`}>
                    <input type="radio" name="threeDEffects" value={option} checked={threeDEffects === option} onChange={() => updateThreeDEffects(option)} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </Card>
        </div>
        <div className="stack">
          <Card>
            <h2>Data and privacy</h2>
            <p className="muted">
              Your profile, notes, problem status, and test attempts stay in this browser. No
              account or server is used.
            </p>
            <div className="settings-actions">
              <Button onClick={exportJson} icon={<Download size={16} />}>
                Export progress JSON
              </Button>
              <Button onClick={() => inputRef.current?.click()} icon={<FileUp size={16} />}>
                Import JSON
              </Button>
              <input
                ref={inputRef}
                className="sr-only"
                type="file"
                accept="application/json,.json"
                aria-label="Choose a Prepboard progress JSON file"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (
                    file &&
                    window.confirm(
                      'Import this progress file? It will replace your current profile and preparation data.',
                    )
                  ) {
                    void importJson(file);
                  }
                  event.currentTarget.value = '';
                }}
              />
              <Button onClick={() => window.print()} icon={<Printer size={16} />}>
                Print summary / Save PDF
              </Button>
            </div>
            <div className="demo-data-section">
              <h3>Demo progress</h3>
              <p className="muted small">
                Load sample study history, mock-test scores, a nine-day streak, and planner tasks.
                Your existing profile and progress can be restored by clearing the demo.
              </p>
              <DemoDataActions />
            </div>
            {message && (
              <p className="settings-message saved-indicator" role="status">
                {message}
              </p>
            )}
            <div className="settings-danger">
              <div>
                <strong>Reset all local data</strong>
                <p>This permanently removes all progress stored in this browser.</p>
              </div>
              <Button variant="danger" onClick={resetData} icon={<RotateCcw size={15} />}>
                Reset data
              </Button>
            </div>
          </Card>
          <Card className="print-summary">
            <h2>Placement preparation summary</h2>
            <p>
              <strong>Name:</strong> {profile.name || 'Not set'} · <strong>Branch:</strong>{' '}
              {profile.branch || 'Not set'}
            </p>
            <p>
              <strong>Drive date:</strong> {profile.driveDate || 'Not set'} ·{' '}
              <strong>Targets:</strong> {profile.targetCompanies.join(', ') || 'Not set'}
            </p>
            <div className="summary-stats">
              <span>
                Readiness <strong>{readiness}%</strong>
              </span>
              <span>
                DSA solved{' '}
                <strong>
                  {
                    Object.values(state.problemStatuses).filter((value) => value === 'solved')
                      .length
                  }
                  /{problems.length}
                </strong>
              </span>
              <span>
                Streak <strong>{calculateStreak(state.activityDates)} days</strong>
              </span>
              <span>
                Mock tests <strong>{state.quizAttempts.length}</strong>
              </span>
              <span>
                Study tasks{' '}
                <strong>
                  {state.tasks.filter((task) => task.done).length}/{state.tasks.length}
                </strong>
              </span>
            </div>
            <ul className="print-quiz-list">
              {quizzes.map((quiz) => {
                const attempts = state.quizAttempts.filter((attempt) => attempt.quizId === quiz.id);
                const best = attempts.length
                  ? Math.max(
                      ...attempts.map((attempt) =>
                        Math.round((attempt.score / Math.max(1, attempt.total)) * 100),
                      ),
                    )
                  : 0;
                return (
                  <li key={quiz.id}>
                    {quiz.title}: {attempts.length ? `${best}% best accuracy` : 'Not attempted'}
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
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

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
