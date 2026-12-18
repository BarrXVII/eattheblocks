import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAllLogs, getSettings } from './lib/db';
import type { DayLog, Settings } from './lib/types';
import { cycleStats } from './lib/cycle';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import SettingsScreen from './screens/SettingsScreen';
import DayLogSheet from './components/DayLogSheet';
import type { ISODate } from './lib/dates';

type Tab = 'home' | 'settings';

export default function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [logs, setLogs] = useState<DayLog[]>([]);
  const [tab, setTab] = useState<Tab>('home');
  const [editing, setEditing] = useState<ISODate | null>(null);

  const reload = useCallback(async () => {
    const [s, l] = await Promise.all([getSettings(), getAllLogs()]);
    setSettings(s);
    setLogs(l);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const stats = useMemo(() => (settings ? cycleStats(logs, settings) : null), [logs, settings]);
  const logMap = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);

  if (!settings || !stats) return <div className="splash">🌙</div>;
  if (!settings.onboarded) return <Onboarding onDone={reload} />;

  return (
    <div className="app">
      <main className="content">
        {tab === 'home' && <Home stats={stats} logMap={logMap} onEdit={setEditing} />}
        {tab === 'settings' && <SettingsScreen settings={settings} onChange={reload} />}
      </main>

      <nav className="tabbar">
        <button className={tab === 'home' ? 'active' : ''} onClick={() => setTab('home')}>
          <span>🌙</span>Oggi
        </button>
        <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>
          <span>⚙️</span>Impostazioni
        </button>
      </nav>

      {editing && (
        <DayLogSheet
          date={editing}
          initial={logMap.get(editing)}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await reload();
          }}
        />
      )}
    </div>
  );
}
