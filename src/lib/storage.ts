import type { ReviewStats, SrsCard, UserBackup, UserList, UserSettings } from './types';

const DB_NAME = 'kalamak-db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';

export const DEFAULT_SETTINGS: UserSettings = {
  pronunciation: 'franco',
  showTashkeel: true,
  theme: 'system',
  autoPlayAudio: true,
  ignoreRinger: true,
  speechCheck: 'auto',
  flashcardPrompt: 'arabic',
  showPronunciationOnCard: true,
};

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultStats(): ReviewStats {
  return {
    todayKey: getTodayKey(),
    reviewedToday: 0,
    streak: 0,
    lastStudyKey: '',
    totalReviews: 0,
  };
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function kvGet<T>(key: string, fallback: T): Promise<T> {
  const db = await openDb();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result !== undefined ? (req.result as T) : fallback);
        req.onerror = () => resolve(fallback);
      } catch {
        resolve(fallback);
      }
    });
  }
  try {
    const raw = localStorage.getItem(`kalamak:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function kvSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  try {
    localStorage.setItem(`kalamak:${key}`, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export interface HydratedUserState {
  settings: UserSettings;
  bookmarks: number[];
  lists: UserList[];
  srs: Record<string, SrsCard>;
  history: number[];
  recentSearches: string[];
  reviewStats: ReviewStats;
}

export async function loadUserState(): Promise<HydratedUserState> {
  const [settings, bookmarks, lists, srs, history, recentSearches, reviewStats] =
    await Promise.all([
      kvGet<Partial<UserSettings>>('settings', {}),
      kvGet<number[]>('bookmarks', []),
      kvGet<UserList[]>('lists', []),
      kvGet<Record<string, SrsCard>>('srs', {}),
      kvGet<number[]>('history', []),
      kvGet<string[]>('recentSearches', []),
      kvGet<ReviewStats>('reviewStats', getDefaultStats()),
    ]);

  const today = getTodayKey();
  const normalizedStats: ReviewStats =
    reviewStats.todayKey === today
      ? reviewStats
      : { ...reviewStats, todayKey: today, reviewedToday: 0 };

  return {
    settings: { ...DEFAULT_SETTINGS, ...settings },
    bookmarks,
    lists,
    srs,
    history,
    recentSearches,
    reviewStats: normalizedStats,
  };
}

export function buildBackup(state: HydratedUserState): UserBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...state,
  };
}

export function parseBackup(json: string): UserBackup | null {
  try {
    const data = JSON.parse(json) as Partial<UserBackup>;
    if (!data || typeof data !== 'object' || data.version !== 1) return null;
    return {
      version: 1,
      exportedAt: data.exportedAt || new Date().toISOString(),
      settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
      bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks : [],
      lists: Array.isArray(data.lists) ? data.lists : [],
      srs: data.srs && typeof data.srs === 'object' ? data.srs : {},
      history: Array.isArray(data.history) ? data.history : [],
      recentSearches: Array.isArray(data.recentSearches) ? data.recentSearches : [],
      reviewStats: data.reviewStats || getDefaultStats(),
    };
  } catch {
    return null;
  }
}

export function bumpReviewStats(prev: ReviewStats): ReviewStats {
  const today = getTodayKey();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getTodayKey(yesterdayDate);

  const reviewedToday = prev.todayKey === today ? prev.reviewedToday + 1 : 1;
  let streak = prev.streak;
  if (prev.lastStudyKey === today) {
    streak = Math.max(1, prev.streak);
  } else if (prev.lastStudyKey === yesterday) {
    streak = prev.streak + 1;
  } else {
    streak = 1;
  }

  return {
    todayKey: today,
    reviewedToday,
    streak,
    lastStudyKey: today,
    totalReviews: prev.totalReviews + 1,
  };
}
