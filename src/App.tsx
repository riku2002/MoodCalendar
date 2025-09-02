import React, { useEffect, useState } from 'react';
import { useStore } from './store';
import CalendarGrid from './components/CalendarGrid';
import EntryModal from './components/EntryModal';
import Stats from './components/Stats';
import SettingsPanel from './components/SettingsPanel';
import { useReminder } from './notify';
import { t, setLocale } from './i18n';

const App: React.FC = () => {
  const { entries, settings, saveEntry, deleteEntry } = useStore();
  const [view, setView] = useState<'calendar' | 'stats' | 'settings'>('calendar');
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (settings) setLocale(settings.locale === 'ja-JP' ? 'ja' : 'en');
    useReminder(settings || null);
  }, [settings]);

  const changeMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y--;
    }
    if (m > 12) {
      m = 1;
      y++;
    }
    setMonth(m);
    setYear(y);
  };

  const entriesArray = Object.values(entries);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="p-2 flex justify-between items-center bg-gray-200 dark:bg-gray-700">
        <div className="flex items-center gap-2">
          <button onClick={() => changeMonth(-1)}>&lt;</button>
          <span>
            {year}/{month}
          </span>
          <button onClick={() => changeMonth(1)}>&gt;</button>
        </div>
        <nav className="space-x-2">
          <button onClick={() => setView('calendar')}>{t('calendar')}</button>
          <button onClick={() => setView('stats')}>{t('stats')}</button>
          <button onClick={() => setView('settings')}>{t('settings')}</button>
        </nav>
      </header>
      <main className="flex-1 p-2">
        {view === 'calendar' && (
          <CalendarGrid
            year={year}
            month={month}
            entries={entries}
            onSelect={(d) => setSelected(d)}
          />
        )}
        {view === 'stats' && (
          <Stats entries={entriesArray} from="0000-01-01" to="9999-12-31" />
        )}
        {view === 'settings' && <SettingsPanel />}
      </main>
      <footer className="p-2 text-center text-xs text-gray-500 dark:text-gray-400">
        {t('disclaimer')}
      </footer>
      {selected && (
        <EntryModal
          dateISO={selected}
          initial={entries[selected]}
          onSave={(e) => saveEntry({ ...e, dateISO: selected })}
          onDelete={deleteEntry}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
};

export default App;
