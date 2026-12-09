import { useState } from 'react';
import { ArrowRight, Bookmark, Check, Search } from 'lucide-react';
import { Badge, Button, Card, ProgressBar, Stat } from '../components/UI';
import { usePrepStore } from '../store/usePrepStore';

const tokens = [
  ['Background', '--bg'],
  ['Surface', '--surface'],
  ['Border', '--border'],
  ['Text', '--text'],
  ['Muted text', '--muted'],
  ['Accent', '--accent'],
  ['Easy', '--easy'],
  ['Medium', '--medium'],
  ['Hard', '--hard'],
];

export default function DesignSystem() {
  const currentTheme = usePrepStore((state) => state.theme);
  const setTheme = usePrepStore((state) => state.setTheme);
  const [checked, setChecked] = useState(false);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Reference</p>
          <h1>Design system</h1>
          <p className="page-description">
            Shared tokens and interface components used throughout Prepboard.
          </p>
        </div>
        <select
          aria-label="Theme preview"
          value={currentTheme}
          onChange={(event) => setTheme(event.target.value as 'light' | 'dark' | 'system')}
        >
          <option value="light">Light theme</option>
          <option value="dark">Dark theme</option>
          <option value="system">System theme</option>
        </select>
      </div>
      <div className="grid grid-2">
        <Card>
          <h2>Color tokens</h2>
          <p className="muted small">
            The same semantic tokens resolve to accessible values in light and dark modes.
          </p>
          <div className="token-grid">
            {tokens.map(([label, variable]) => (
              <div className="token-row" key={variable}>
                <span className="token-color" style={{ background: `var(${variable})` }} />
                <span>{label}</span>
                <code>{variable}</code>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2>Type and spacing</h2>
          <div className="type-sample">
            <span className="muted small">Page heading · Source Serif 4</span>
            <strong>Placement preparation</strong>
            <span className="muted small">Body · Inter · minimum 14px</span>
            <p>Use a clear hierarchy, short labels, and readable line lengths.</p>
            <span className="muted small">Numbers · JetBrains Mono</span>
            <code>76% · 42 / 150 · 08:32</code>
          </div>
          <div className="radius-samples">
            <span>6px radius</span>
            <span>8px radius</span>
            <span>1px border</span>
          </div>
        </Card>
        <Card>
          <h2>Buttons and states</h2>
          <div className="component-row">
            <Button variant="primary" icon={<Check size={15} />}>
              Primary action
            </Button>
            <Button>Secondary</Button>
            <Button variant="ghost" icon={<Search size={16} />} aria-label="Search" />
            <Button variant="danger">Destructive</Button>
          </div>
          <div className="component-row">
            <Badge>Default</Badge>
            <Badge className="difficulty-easy">Easy</Badge>
            <Badge className="difficulty-medium">Medium</Badge>
            <Badge className="difficulty-hard">Hard</Badge>
          </div>
          <button
            className="icon-button"
            aria-label="Bookmark example"
            aria-pressed={checked}
            onClick={() => setChecked((value) => !value)}
          >
            <Bookmark size={18} />
          </button>
        </Card>
        <Card>
          <h2>Progress and data</h2>
          <Stat label="Readiness score" value="76%" detail="Demonstration component" />
          <div style={{ marginTop: 18 }}>
            <ProgressBar value={64} label="Example progress" />
          </div>
          <div className="table-wrap" style={{ marginTop: 18 }}>
            <table>
              <thead>
                <tr>
                  <th>Topic</th>
                  <th>Status</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Arrays</td>
                  <td>
                    <Badge className="difficulty-easy">In progress</Badge>
                  </td>
                  <td>8 / 13</td>
                </tr>
              </tbody>
            </table>
          </div>
          <a className="text-link" href="#main-content">
            Text link <ArrowRight size={14} />
          </a>
        </Card>
      </div>
      <div className="grid grid-2" style={{ marginTop: 18 }}>
        {['light', 'dark'].map((theme) => (
          <section key={theme} className="theme-preview" data-theme-preview={theme}>
            <h2>{theme === 'light' ? 'Light theme' : 'Dark theme'} preview</h2>
            <p>Every shared component uses semantic color tokens.</p>
            <div className="component-row">
              <Button variant="primary">Continue</Button>
              <Badge className="difficulty-medium">Medium</Badge>
              <ProgressBar value={72} label={`${theme} example`} />
            </div>
            <Card>
              <strong>Surface card</strong>
              <p className="muted small">
                Body text maintains readable contrast against the background.
              </p>
            </Card>
          </section>
        ))}
      </div>
    </>
  );
}
