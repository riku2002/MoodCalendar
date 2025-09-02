export type MoodScore = 1|2|3|4|5; // 1=最悪, 5=最高

export interface MoodEntry {
  id: string;           // uuid
  dateISO: string;      // YYYY-MM-DD (local date)
  mood: MoodScore;      // required
  tags: string[];       // <=3, unique
  note?: string;        // <=140 chars
  createdAt: string;    // ISO8601 UTC
  updatedAt: string;    // ISO8601 UTC
  deviceId: string;     // generated on first run
  version: number;      // increment on update
}

export interface Tag {
  id: string;
  name: string;    // 1..20
  color: string;   // #RRGGBB
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  weekStart: "sun"|"mon";
  theme: "light"|"dark"|"system";
  reminderEnabled: boolean;
  reminderTime: string; // "21:00"
  locale: "ja-JP"|"en-US";
  dataVersion: number;  // for migrations
  deviceId: string;
}
