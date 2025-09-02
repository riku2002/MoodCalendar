import { Settings, MoodEntry, Tag } from './types';

const DB_NAME = 'mood.db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function req<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('entries')) {
        const store = db.createObjectStore('entries', { keyPath: 'id' });
        store.createIndex('dateISO', 'dateISO', { unique: true });
      }
      if (!db.objectStoreNames.contains('tags')) {
        db.createObjectStore('tags', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'deviceId' });
      }
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = async () => {
      const db = open.result;
      await ensureSettings(db);
      resolve(db);
    };
  });
  return dbPromise;
}

async function ensureSettings(db: IDBDatabase) {
  const tx = db.transaction('settings', 'readwrite');
  const store = tx.objectStore('settings');
  const count = await req(store.count());
  if (count === 0) {
    const deviceId = crypto.randomUUID();
    const defaults: Settings = {
      weekStart: 'sun',
      theme: 'system',
      reminderEnabled: false,
      reminderTime: '21:00',
      locale: 'ja-JP',
      dataVersion: 1,
      deviceId,
    };
    store.put(defaults);
  }
  await txDone(tx);
}

// Entries
export async function getEntryByDate(dateISO: string): Promise<MoodEntry | undefined> {
  const db = await openDB();
  const tx = db.transaction('entries', 'readonly');
  const store = tx.objectStore('entries');
  const index = store.index('dateISO');
  const entry = await req(index.get(dateISO));
  await txDone(tx);
  return entry;
}

export async function putEntry(entry: MoodEntry): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('entries', 'readwrite');
  tx.objectStore('entries').put(entry);
  await txDone(tx);
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('entries', 'readwrite');
  tx.objectStore('entries').delete(id);
  await txDone(tx);
}

export async function rangeEntries(from: string, to: string): Promise<MoodEntry[]> {
  const db = await openDB();
  const tx = db.transaction('entries', 'readonly');
  const store = tx.objectStore('entries');
  const index = store.index('dateISO');
  const range = IDBKeyRange.bound(from, to);
  const entries = await req(index.getAll(range));
  await txDone(tx);
  return entries;
}

// Tags
export async function listTags(): Promise<Tag[]> {
  const db = await openDB();
  const tx = db.transaction('tags', 'readonly');
  const tags = await req(tx.objectStore('tags').getAll());
  await txDone(tx);
  return tags;
}

export async function upsertTag(tag: Tag): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('tags', 'readwrite');
  tx.objectStore('tags').put(tag);
  await txDone(tx);
}

export async function removeTag(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('tags', 'readwrite');
  tx.objectStore('tags').delete(id);
  await txDone(tx);
}

// Settings
export async function getSettings(): Promise<Settings> {
  const db = await openDB();
  const tx = db.transaction('settings', 'readonly');
  const store = tx.objectStore('settings');
  const all = await req(store.getAll());
  await txDone(tx);
  return all[0];
}

export async function saveSettings(settings: Settings): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('settings', 'readwrite');
  tx.objectStore('settings').put(settings);
  await txDone(tx);
}

export async function clearAll(): Promise<void> {
  const db = await openDB();
  db.close();
  await new Promise<void>((resolve, reject) => {
    const del = indexedDB.deleteDatabase(DB_NAME);
    del.onsuccess = () => resolve();
    del.onerror = () => reject(del.error);
  });
  dbPromise = null;
}

