export type Locale = 'ja' | 'en';

const messages: Record<Locale, Record<string, string>> = {
  ja: {
    appTitle: '気分カレンダー',
    calendar: 'カレンダー',
    stats: '統計',
    settings: '設定',
    save: '保存',
    cancel: 'キャンセル',
    delete: '削除',
    deleteAll: '全削除',
    confirmDelete: '本当に削除しますか？',
    reminder: 'リマインダー',
    weekStart: '週の開始',
    theme: 'テーマ',
    language: '言語',
    light: 'ライト',
    dark: 'ダーク',
    system: 'システム',
    export: 'エクスポート',
    import: 'インポート',
    disclaimer: 'このアプリは医療目的ではありません。',
    noEntry: '記録なし',
    averages: '平均',
    dayAvg: '日平均',
    streaks: '連続',
    positive: 'ポジティブ',
    negative: 'ネガティブ',
    topTags: 'タグ上位5',
    mood1: '最悪',
    mood2: '悪い',
    mood3: '普通',
    mood4: '良い',
    mood5: '最高',
  },
  en: {
    appTitle: 'Mood Calendar',
    calendar: 'Calendar',
    stats: 'Stats',
    settings: 'Settings',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    deleteAll: 'Delete All',
    confirmDelete: 'Are you sure?',
    reminder: 'Reminder',
    weekStart: 'Week start',
    theme: 'Theme',
    language: 'Language',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    export: 'Export',
    import: 'Import',
    disclaimer: 'This app is not for medical use.',
    noEntry: 'No entry',
    averages: 'Averages',
    dayAvg: 'day avg',
    streaks: 'Streaks',
    positive: 'Positive',
    negative: 'Negative',
    topTags: 'Top tags',
    mood1: 'Terrible',
    mood2: 'Bad',
    mood3: 'Okay',
    mood4: 'Good',
    mood5: 'Great',
  },
};

let currentLocale: Locale =
  typeof navigator !== 'undefined' && navigator.language.startsWith('ja') ? 'ja' : 'en';

export function t(key: string): string {
  return messages[currentLocale][key] ?? key;
}

export function setLocale(locale: Locale) {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}
