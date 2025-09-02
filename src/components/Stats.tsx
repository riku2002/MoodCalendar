import React, { useMemo } from 'react';
import { MoodEntry } from '../types';
import { calcStreak } from '../lib/date';
import { t } from '../i18n';

interface Props {
  entries: MoodEntry[];
  from: string;
  to: string;
}

export const Stats: React.FC<Props> = ({ entries, from, to }) => {
  const period = useMemo(() => {
    return entries.filter((e) => e.dateISO >= from && e.dateISO <= to);
  }, [entries, from, to]);

  const avg = (days: number) => {
    const slice = period.slice(-days);
    if (slice.length === 0) return 0;
    return slice.reduce((sum, e) => sum + e.mood, 0) / slice.length;
  };

  const posStreak = calcStreak(period, 'positive');
  const negStreak = calcStreak(period, 'negative');

  const tagStats = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    period.forEach((e) => {
      e.tags.forEach((t) => {
        map[t] = map[t] || { total: 0, count: 0 };
        map[t].total += e.mood;
        map[t].count++;
      });
    });
    return Object.entries(map)
      .map(([tag, v]) => ({ tag, avg: v.total / v.count }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 5);
  }, [period]);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-bold">{t('averages')}</h3>
        <p>
          7{t('dayAvg')}: {avg(7).toFixed(2)} / 30{t('dayAvg')}: {avg(30).toFixed(2)}
        </p>
      </div>
      <div>
        <h3 className="font-bold">{t('streaks')}</h3>
        <p>
          {t('positive')}: {posStreak} / {t('negative')}: {negStreak}
        </p>
      </div>
      <div>
        <h3 className="font-bold">{t('topTags')}</h3>
        <ul>
          {tagStats.map((t) => (
            <li key={t.tag}>
              {t.tag}: {t.avg.toFixed(2)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Stats;
