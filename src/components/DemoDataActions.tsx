import { Database, Trash2 } from 'lucide-react';
import { Button } from './UI';
import { usePrepStore } from '../store/usePrepStore';

export function DemoDataActions() {
  const isLoaded = usePrepStore((state) => state.demoDataSnapshot !== null);
  const loadDemoData = usePrepStore((state) => state.loadDemoData);
  const clearDemoData = usePrepStore((state) => state.clearDemoData);

  return (
    <div className="demo-data-actions">
      <Button
        variant="primary"
        icon={<Database size={15} />}
        onClick={loadDemoData}
        disabled={isLoaded}
      >
        {isLoaded ? 'Demo data loaded' : 'Load demo data'}
      </Button>
      <Button icon={<Trash2 size={15} />} onClick={clearDemoData} disabled={!isLoaded}>
        Clear demo data
      </Button>
      {isLoaded && (
        <span className="small muted" role="status" aria-live="polite">
          Demo progress is active. Clearing it preserves your existing data.
        </span>
      )}
    </div>
  );
}
