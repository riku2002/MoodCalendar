export type MoodScore = 1 | 2 | 3 | 4 | 5;

export interface MoodEntry {
  id: string;
  dateISO: string; // YYYY-MM-DD
  mood: MoodScore;
  tags: string[];
  note?: string;
  createdAt: string;
  updatedAt: string;
  deviceId: string;
  version: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  weekStart: 'sun' | 'mon';
  theme: 'light' | 'dark' | 'system';
  reminderEnabled: boolean;
  reminderTime: string; // HH:MM
  locale: 'ja-JP' | 'en-US';
  dataVersion: number;
  deviceId: string;
}

export interface ExportData {
  version: number;
  exportedAt: string;
  settings: Settings;
  tags: Tag[];
  entries: MoodEntry[];
}
