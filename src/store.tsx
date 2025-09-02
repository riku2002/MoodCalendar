import React, { createContext, useContext, useEffect, useState } from 'react';
import type { MoodEntry, Settings, Tag } from './types';
import {
  getEntryByDate,
  putEntry,
  deleteEntry as dbDeleteEntry,
  rangeEntries,
  listTags as dbListTags,
  upsertTag as dbUpsertTag,
  removeTag as dbRemoveTag,
  getSettings as dbGetSettings,
  saveSettings as dbSaveSettings,
  clearAll,
} from './db';

interface StoreState {
  entries: Record<string, MoodEntry>;
  tags: Tag[];
  settings: Settings | null;
  saveEntry: (entry: Partial<MoodEntry> & { dateISO: string; mood: number }) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  saveSettings: (s: Settings) => Promise<void>;
  upsertTag: (tag: Partial<Tag>) => Promise<void>;
  removeTag: (id: string) => Promise<void>;
  reload: () => Promise<void>;
  clearAll: () => Promise<void>;
}

const StoreContext = createContext<StoreState | null>(null);

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('Store not ready');
  return ctx;
};

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [entries, setEntries] = useState<Record<string, MoodEntry>>({});
  const [tags, setTags] = useState<Tag[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  const load = async () => {
    const s = await dbGetSettings();
    const t = await dbListTags();
    const allEntries = await rangeEntries('0000-01-01', '9999-12-31');
    const map: Record<string, MoodEntry> = {};
    allEntries.forEach((e) => (map[e.dateISO] = e));
    setSettings(s);
    setTags(t);
    setEntries(map);
  };

  useEffect(() => {
    load();
  }, []);

  const saveEntry = async (input: Partial<MoodEntry> & { dateISO: string; mood: number }) => {
    const existing = entries[input.dateISO];
    const now = new Date().toISOString();
    const entry: MoodEntry = {
      id: existing?.id || crypto.randomUUID(),
      dateISO: input.dateISO,
      mood: input.mood as any,
      tags: input.tags || existing?.tags || [],
      note: input.note ?? existing?.note,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      deviceId: existing?.deviceId || settings!.deviceId,
      version: existing ? existing.version + 1 : 1,
    };
    await putEntry(entry);
    setEntries((prev) => ({ ...prev, [entry.dateISO]: entry }));
  };

  const deleteEntry = async (id: string) => {
    await dbDeleteEntry(id);
    setEntries((prev) => {
      const copy = { ...prev };
      for (const k in copy) if (copy[k].id === id) delete copy[k];
      return copy;
    });
  };

  const saveSettings = async (s: Settings) => {
    await dbSaveSettings(s);
    setSettings(s);
  };

  const upsertTag = async (input: Partial<Tag>) => {
    const now = new Date().toISOString();
    const existing = input.id ? tags.find((t) => t.id === input.id) : undefined;
    const tag: Tag = {
      id: existing?.id || crypto.randomUUID(),
      name: input.name || existing?.name || '',
      color: input.color || existing?.color || '#cccccc',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    await dbUpsertTag(tag);
    setTags((prev) => {
      const others = prev.filter((t) => t.id !== tag.id);
      return [...others, tag];
    });
  };

  const removeTag = async (id: string) => {
    await dbRemoveTag(id);
    setTags((prev) => prev.filter((t) => t.id !== id));
  };

  const reload = load;

  return (
    <StoreContext.Provider
      value={{
        entries,
        tags,
        settings,
        saveEntry,
        deleteEntry,
        saveSettings,
        upsertTag,
        removeTag,
        reload,
        clearAll,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export default StoreProvider;
