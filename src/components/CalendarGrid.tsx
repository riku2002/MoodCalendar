import React, { useEffect, useRef, useState } from 'react';
import { MoodEntry } from '../types';
import { getMonthGrid } from '../lib/date';
import { useStore } from '../store';
import { t } from '../i18n';

interface Props {
  year: number;
  month: number; // 1-12
  entries: Record<string, MoodEntry>;
  onSelect: (dateISO: string) => void;
}

const moodColor: Record<number, string> = {
  1: 'bg-red-500',
  2: 'bg-orange-500',
  3: 'bg-yellow-300',
  4: 'bg-green-300',
  5: 'bg-green-600',
};

export const CalendarGrid: React.FC<Props> = ({ year, month, entries, onSelect }) => {
  const { settings } = useStore();
  const grid = getMonthGrid(year, month - 1, settings?.weekStart || 'sun');
  const flat = grid.flat();
  const today = new Date().toISOString().slice(0, 10);
  const initial = flat.includes(today) ? flat.indexOf(today) : 0;
  const [focus, setFocus] = useState(initial);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    refs.current[focus]?.focus();
  }, [focus]);

  const move = (delta: number) => {
    let next = focus + delta;
    if (next < 0) next = 0;
    if (next >= flat.length) next = flat.length - 1;
    setFocus(next);
  };

  const onKey = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        move(1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        move(-1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        move(7);
        break;
      case 'ArrowUp':
        e.preventDefault();
        move(-7);
        break;
      case 'Enter':
      case ' ': // Space
        e.preventDefault();
        onSelect(flat[focus]);
        break;
    }
  };

  return (
    <div role="grid" className="grid grid-cols-7 gap-1" onKeyDown={onKey}>
      {flat.map((d, i) => {
        const entry = entries[d];
        const mood = entry?.mood ? moodColor[entry.mood] : 'bg-gray-200';
        const label = `${d}: ${entry ? t('mood' + entry.mood) : t('noEntry')}`;
        return (
          <button
            key={d}
            ref={(el) => (refs.current[i] = el)}
            tabIndex={i === focus ? 0 : -1}
            aria-label={label}
            className={`w-10 h-10 ${mood} rounded`} // size placeholder
            onClick={() => onSelect(d)}
          >
            {parseInt(d.slice(-2), 10)}
          </button>
        );
      })}
    </div>
  );
};

export default CalendarGrid;
