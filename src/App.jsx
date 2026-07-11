import { useEffect, useMemo, useRef, useState } from 'react';
import { useWeightStore } from './hooks/useWeightStore.js';
import { deriveStats } from './utils/stats.js';
import { todayKey } from './utils/dates.js';
import { haptics } from './utils/haptics.js';
import { Onboarding } from './components/Onboarding.jsx';
import { Dashboard } from './components/Dashboard.jsx';
import { WeighInSheet } from './components/WeighInSheet.jsx';
import { SettingsSheet } from './components/SettingsSheet.jsx';
import { Celebration } from './components/Celebration.jsx';
import { GearIcon, LogoMark, PlusIcon } from './components/Icons.jsx';

const MILESTONES = [
  { at: 1, emoji: '🏆', title: 'Goal reached!', subtitle: 'You did it. Take a bow.' },
  { at: 0.75, emoji: '🔥', title: '75% there!', subtitle: 'The home stretch is yours.' },
  { at: 0.5, emoji: '⚡', title: 'Halfway hero!', subtitle: 'Half the mountain is behind you.' },
  { at: 0.25, emoji: '🚀', title: 'Quarter down!', subtitle: 'Momentum unlocked — keep rolling.' },
];

function App() {
  const store = useWeightStore();
  const stats = useMemo(
    () => deriveStats(store.goal, store.entries),
    [store.goal, store.entries],
  );

  const [weighSheet, setWeighSheet] = useState(null); // null | {entry?} — open when not null
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [celebration, setCelebration] = useState(null);

  // Milestone detection: celebrate when progress crosses a threshold upward.
  const prevRef = useRef(null);
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { progress: stats.progress, count: store.entries.length };
    if (!prev || !store.goal) return;
    if (prev.count === 0 && store.entries.length === 1) {
      haptics.celebrate();
      setCelebration({
        emoji: '🌱',
        title: 'Journey begun!',
        subtitle: 'Your first weigh-in is on the board.',
      });
      return;
    }
    if (store.entries.length < prev.count) return; // deletions don't celebrate
    const crossed = MILESTONES.find((m) => prev.progress < m.at && stats.progress >= m.at);
    if (crossed) {
      haptics.celebrate();
      setCelebration(crossed);
    }
  }, [stats.progress, store.entries.length, store.goal]);

  const handleSaveEntry = ({ date, weightKg, originalDate }) => {
    if (originalDate && originalDate !== date) {
      store.moveEntry(originalDate, date, weightKg);
    } else {
      store.upsertEntry(date, weightKg);
    }
  };

  if (!store.goal) {
    return (
      <Onboarding
        onComplete={({ goalWeight, targetDate, firstWeight }) => {
          store.setGoal(goalWeight, targetDate);
          if (firstWeight != null) store.upsertEntry(todayKey(), firstWeight);
        }}
      />
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-brand">
          <LogoMark size={30} />
          <span className="app-name">Adonis</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Goal & settings"
          onClick={() => {
            haptics.tap();
            setSettingsOpen(true);
          }}
        >
          <GearIcon />
        </button>
      </header>

      <main className="app-main">
        <Dashboard
          stats={stats}
          entries={store.entries}
          goal={store.goal}
          onAddEntry={() => setWeighSheet({})}
          onEditEntry={(entry) => setWeighSheet({ entry })}
          onDeleteEntry={store.deleteEntry}
        />
      </main>

      <button
        type="button"
        className="fab"
        onClick={() => {
          haptics.select();
          setWeighSheet({});
        }}
      >
        <PlusIcon width={22} height={22} />
        <span>Weigh in</span>
      </button>

      <WeighInSheet
        open={weighSheet != null}
        initial={weighSheet}
        entries={store.entries}
        onSave={handleSaveEntry}
        onClose={() => setWeighSheet(null)}
      />

      <SettingsSheet
        open={settingsOpen}
        goal={store.goal}
        onSaveGoal={store.setGoal}
        onClearAll={store.clearAll}
        onClose={() => setSettingsOpen(false)}
      />

      <Celebration celebration={celebration} onDone={() => setCelebration(null)} />
    </div>
  );
}

export default App;
