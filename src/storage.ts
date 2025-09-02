import { MoodEntry, Tag, Settings, ExportData } from './types';

const DB_NAME = 'mood-calendar';
const DB_VERSION = 1;
const ENTRY_STORE = 'entries';
const TAG_STORE = 'tags';
const SETTINGS_STORE = 'settings';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ENTRY_STORE)) {
        db.createObjectStore(ENTRY_STORE, { keyPath: 'dateISO' });
      }
      if (!db.objectStoreNames.contains(TAG_STORE)) {
        db.createObjectStore(TAG_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction, db: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error('Transaction error')); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error('Transaction aborted')); };
  });
}

export async function getSettings(): Promise<Settings> {
  const db = await openDB();
  const tx = db.transaction(SETTINGS_STORE, 'readwrite');
  const store = tx.objectStore(SETTINGS_STORE);
  let settings = await new Promise<Settings | undefined>((resolve) => {
    const req = store.get('settings');
    req.onsuccess = () => resolve(req.result as Settings | undefined);
    req.onerror = () => resolve(undefined);
  });
  if (!settings) {
    settings = {
      weekStart: 'sun',
      theme: 'system',
      reminderEnabled: true,
      reminderTime: '21:00',
      locale: (navigator.language === 'ja-JP' ? 'ja-JP' : 'en-US'),
      dataVersion: 1,
      deviceId: crypto.randomUUID(),
      id: 'settings' as any
    } as Settings & { id: string };
    // store with key id
    await new Promise<void>((resolve, reject) => {
      const addReq = store.put(settings!);
      addReq.onsuccess = () => resolve();
      addReq.onerror = () => reject(addReq.error);
    });
  }
  await txDone(tx, db);
  // remove internal id before returning
  const { id, ...rest } = settings as any;
  return rest as Settings;
}

export async function saveSettings(settings: Settings): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(SETTINGS_STORE, 'readwrite');
  const store = tx.objectStore(SETTINGS_STORE);
  await new Promise<void>((resolve, reject) => {
    const req = store.put({ ...(settings as any), id: 'settings' });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  await txDone(tx, db);
}

export async function saveEntry(entry: MoodEntry): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(ENTRY_STORE, 'readwrite');
  const store = tx.objectStore(ENTRY_STORE);
  await new Promise<void>((resolve, reject) => {
    const req = store.put(entry);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  await txDone(tx, db);
}

export async function getEntry(dateISO: string): Promise<MoodEntry | undefined> {
  const db = await openDB();
  const tx = db.transaction(ENTRY_STORE, 'readonly');
  const store = tx.objectStore(ENTRY_STORE);
  const entry = await new Promise<MoodEntry | undefined>((resolve) => {
    const req = store.get(dateISO);
    req.onsuccess = () => resolve(req.result as MoodEntry | undefined);
    req.onerror = () => resolve(undefined);
  });
  await txDone(tx, db);
  return entry;
}

export async function listEntries(startISO: string, endISO: string): Promise<MoodEntry[]> {
  const db = await openDB();
  const tx = db.transaction(ENTRY_STORE, 'readonly');
  const store = tx.objectStore(ENTRY_STORE);
  const entries: MoodEntry[] = [];
  const range = IDBKeyRange.bound(startISO, endISO);
  await new Promise<void>((resolve, reject) => {
    const req = store.openCursor(range);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        entries.push(cursor.value as MoodEntry);
        cursor.continue();
      } else {
        resolve();
      }
    };
  });
  await txDone(tx, db);
  return entries;
}

export async function exportData(): Promise<ExportData> {
  const settings = await getSettings();
  const db = await openDB();
  const tx = db.transaction([ENTRY_STORE, TAG_STORE], 'readonly');
  const entries: MoodEntry[] = await new Promise((resolve, reject) => {
    const store = tx.objectStore(ENTRY_STORE);
    const result: MoodEntry[] = [];
    const req = store.openCursor();
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        result.push(cursor.value as MoodEntry);
        cursor.continue();
      } else {
        resolve(result);
      }
    };
  });
  const tags: Tag[] = await new Promise((resolve, reject) => {
    const store = tx.objectStore(TAG_STORE);
    const result: Tag[] = [];
    const req = store.openCursor();
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        result.push(cursor.value as Tag);
        cursor.continue();
      } else {
        resolve(result);
      }
    };
  });
  await txDone(tx, db);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    tags,
    entries,
  };
}

export async function importData(data: ExportData): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([ENTRY_STORE, TAG_STORE, SETTINGS_STORE], 'readwrite');
  const entryStore = tx.objectStore(ENTRY_STORE);
  for (const e of data.entries) {
    await new Promise<void>((resolve, reject) => {
      const req = entryStore.get(e.dateISO);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const existing = req.result as MoodEntry | undefined;
        if (!existing || existing.updatedAt < e.updatedAt) {
          const putReq = entryStore.put(e);
          putReq.onsuccess = () => resolve();
          putReq.onerror = () => reject(putReq.error);
        } else {
          resolve();
        }
      };
    });
  }
  const tagStore = tx.objectStore(TAG_STORE);
  for (const t of data.tags) {
    await new Promise<void>((resolve, reject) => {
      const putReq = tagStore.put(t);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
  }
  const settingsStore = tx.objectStore(SETTINGS_STORE);
  await new Promise<void>((resolve, reject) => {
    const req = settingsStore.put({ ...(data.settings as any), id: 'settings' });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  await txDone(tx, db);
}
