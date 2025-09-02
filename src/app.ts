import { saveEntry, getEntry, getSettings } from './storage';
import { MoodEntry, MoodScore } from './types';

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function init() {
  const todayISO = formatDate(new Date());
  const settings = await getSettings();
  const existing = await getEntry(todayISO);
  const statusEl = document.getElementById('status')!;
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-mood]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mood = Number(btn.dataset.mood) as MoodScore;
      const now = new Date().toISOString();
      const entry: MoodEntry = {
        id: existing?.id || crypto.randomUUID(),
        dateISO: todayISO,
        mood,
        tags: [],
        note: '',
        createdAt: existing?.createdAt || now,
        updatedAt: now,
        deviceId: settings.deviceId,
        version: (existing?.version ?? 0) + 1,
      };
      await saveEntry(entry);
      statusEl.textContent = `saved mood ${mood}`;
    });
  });
  if (existing) {
    statusEl.textContent = `current mood ${existing.mood}`;
  }
}

document.addEventListener('DOMContentLoaded', init);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./dist/sw.js').catch(() => {
    /* noop */
  });
}
