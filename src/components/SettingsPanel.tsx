import React, { useRef } from 'react';
import { useStore } from '../store';
import { t, setLocale } from '../i18n';
import { MoodEntry, Tag, Settings } from '../types';

export const SettingsPanel: React.FC = () => {
  const { settings, saveSettings, entries, tags, upsertTag, removeTag, reload, clearAll, saveEntry } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  if (!settings) return null;

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    saveSettings(next);
    if (patch.locale) setLocale(patch.locale === 'ja-JP' ? 'ja' : 'en');
  };

  const exportData = () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      tags,
      entries: Object.values(entries),
    };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mood-data.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (file: File) => {
    const text = await file.text();
    const data = JSON.parse(text) as {
      settings: Settings;
      tags: Tag[];
      entries: MoodEntry[];
    };
    // merge settings
    update({ ...data.settings, deviceId: settings.deviceId });
    // merge tags by name
    const existingTags: Record<string, Tag> = {};
    tags.forEach((t) => (existingTags[t.name] = t));
    for (const tag of data.tags) {
      const ex = existingTags[tag.name];
      if (!ex || ex.updatedAt < tag.updatedAt) {
        await upsertTag({ ...tag, id: ex?.id || tag.id });
      }
    }
    // merge entries by date (LWW)
    const currentEntries = { ...entries };
    for (const e of data.entries) {
      const cur = currentEntries[e.dateISO];
      if (!cur || cur.updatedAt < e.updatedAt) {
        await saveEntry(e);
      }
    }
    reload();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) importData(file);
  };

  const confirmClear = async () => {
    if (confirm(t('confirmDelete'))) {
      await clearAll();
      reload();
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.reminderEnabled}
            onChange={(e) => update({ reminderEnabled: e.target.checked })}
          />
          {t('reminder')}
        </label>
        {settings.reminderEnabled && (
          <input
            type="time"
            value={settings.reminderTime}
            onChange={(e) => update({ reminderTime: e.target.value })}
            className="border p-1 mt-2"
          />
        )}
      </div>
      <div>
        <label>{t('weekStart')}</label>
        <select
          className="border ml-2"
          value={settings.weekStart}
          onChange={(e) => update({ weekStart: e.target.value as any })}
        >
          <option value="sun">Sun</option>
          <option value="mon">Mon</option>
        </select>
      </div>
      <div>
        <label>{t('theme')}</label>
        <select
          className="border ml-2"
          value={settings.theme}
          onChange={(e) => update({ theme: e.target.value as any })}
        >
          <option value="light">{t('light')}</option>
          <option value="dark">{t('dark')}</option>
          <option value="system">{t('system')}</option>
        </select>
      </div>
      <div>
        <label>{t('language')}</label>
        <select
          className="border ml-2"
          value={settings.locale}
          onChange={(e) => update({ locale: e.target.value as any })}
        >
          <option value="ja-JP">日本語</option>
          <option value="en-US">English</option>
        </select>
      </div>
      <div className="space-x-2">
        <button onClick={exportData} className="underline">
          {t('export')}
        </button>
        <button onClick={() => fileRef.current?.click()} className="underline">
          {t('import')}
        </button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImport} />
      </div>
      <div>
        <button onClick={confirmClear} className="text-red-600 underline">
          {t('deleteAll')}
        </button>
      </div>
    </div>
  );
};

export default SettingsPanel;
