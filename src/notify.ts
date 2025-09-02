import { Settings } from './types';

let timer: number | null = null;

export function useReminder(settings: Settings | null) {
  if (typeof window === 'undefined') return;
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (!settings || !settings.reminderEnabled) return;
  if (Notification.permission !== 'granted') return;

  timer = window.setInterval(() => {
    const now = new Date();
    const [h, m] = settings.reminderTime.split(':').map(Number);
    if (now.getHours() === h && now.getMinutes() === m) {
      if (document.visibilityState === 'visible') {
        new Notification('Mood Reminder');
      } else if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'REMIND', title: 'Mood Reminder' });
      }
    }
  }, 60_000);
}
