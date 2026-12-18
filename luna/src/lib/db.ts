// Archivio locale (IndexedDB). Nessun dato lascia il dispositivo.
import { openDB, type IDBPDatabase } from 'idb';
import type { DayLog, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';

const DB_NAME = 'luna';
let dbp: Promise<IDBPDatabase> | null = null;

function db() {
  dbp ??= openDB(DB_NAME, 1, {
    upgrade(d) {
      d.createObjectStore('logs', { keyPath: 'date' });
      d.createObjectStore('kv');
    },
  });
  return dbp;
}

export async function getSettings(): Promise<Settings> {
  const s = await (await db()).get('kv', 'settings');
  return { ...DEFAULT_SETTINGS, ...(s ?? {}), reminders: { ...DEFAULT_SETTINGS.reminders, ...(s?.reminders ?? {}) } };
}

export async function saveSettings(s: Settings) {
  await (await db()).put('kv', s, 'settings');
}

export async function getAllLogs(): Promise<DayLog[]> {
  return (await db()).getAll('logs');
}

export function isEmptyLog(l: DayLog) {
  return !l.flow && l.symptoms.length === 0 && l.moods.length === 0 && !l.note?.trim();
}

export async function saveLog(l: DayLog) {
  const d = await db();
  if (isEmptyLog(l)) await d.delete('logs', l.date);
  else await d.put('logs', l);
}

export interface Backup {
  app: 'luna';
  version: 1;
  exportedAt: string;
  settings: Settings;
  logs: DayLog[];
}

export async function exportBackup(): Promise<Backup> {
  return {
    app: 'luna',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: await getSettings(),
    logs: await getAllLogs(),
  };
}

export async function importBackup(b: unknown) {
  const data = b as Backup;
  if (!data || data.app !== 'luna' || !Array.isArray(data.logs) || !data.settings) {
    throw new Error('File di backup non valido');
  }
  const d = await db();
  const tx = d.transaction(['logs', 'kv'], 'readwrite');
  await tx.objectStore('logs').clear();
  for (const l of data.logs) {
    if (typeof l?.date === 'string') {
      await tx.objectStore('logs').put({ ...l, symptoms: l.symptoms ?? [], moods: l.moods ?? [] });
    }
  }
  await tx.objectStore('kv').put({ ...DEFAULT_SETTINGS, ...data.settings }, 'settings');
  await tx.done;
}

export async function wipeAll() {
  const d = await db();
  d.close();
  dbp = null;
  await new Promise<void>((res, rej) => {
    const r = indexedDB.deleteDatabase(DB_NAME);
    r.onsuccess = () => res();
    r.onerror = () => rej(r.error);
    r.onblocked = () => res();
  });
}
