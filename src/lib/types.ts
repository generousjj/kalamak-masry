export type EntryKind = 'w' | 'v' | 's';

export interface RawEntry {
  /** Unique numeric ID (1..N) */
  i: number;
  /** Vocalized Arabic headword */
  a: string;
  /** Unvocalized Arabic headword */
  p: string;
  /** English gloss */
  e: string;
  /** Further English meanings, searchable and shown as "Also" */
  x?: string[];
  /** Topic ID */
  t: number;
  /** Kind: word ('w'), verb ('v'), sentence/phrase ('s') */
  k: EntryKind;
  /** Plural or alternate Arabic form */
  pl?: string;
  /** ECAV linguistic romanization */
  r?: string;
  /** Franco-Arabic (Arabizi) */
  f?: string;
  /** Simple English-friendly phonetics */
  m?: string;
  /** Plural/alt romanization */
  plr?: string;
  /** ECAV verb pattern code, e.g. '1h2', '7s1' */
  vp?: string;
  /** Grammar tags, e.g. ['coll.'], ['f.'] */
  g?: string[];
  /** Sense disambiguation number when multiple entries share English gloss */
  sn?: number;
  /** Audio file ID when different from i; 0 if missing */
  au?: number;
  /** Linked example sentence entry IDs */
  ex?: number[];
}

export interface Topic {
  id: number;
  code: string;
  name: string;
  count: number;
}

export interface DictionaryData {
  meta: {
    title: string;
    source: string;
    sourceUrl: string;
    count: number;
    audioCount: number;
    topicsCount: number;
  };
  topics: Topic[];
  entries: RawEntry[];
}

export type PronunciationStyle = 'linguistic' | 'franco' | 'simple';
export type ThemeMode = 'system' | 'light' | 'dark';
/** auto: Apple's recognition on iPhone and iPad, the in-app checker elsewhere */
export type SpeechCheckMode = 'auto' | 'browser' | 'device';
export type TabId = 'search' | 'browse' | 'study' | 'saved' | 'settings';

export interface UserSettings {
  pronunciation: PronunciationStyle;
  showTashkeel: boolean;
  theme: ThemeMode;
  autoPlayAudio: boolean;
  /** iPhone: heard with the ringer off, but stops other apps' audio. Off: the reverse. */
  ignoreRinger: boolean;
  speechCheck: SpeechCheckMode;
  flashcardPrompt: 'arabic' | 'english';
  showPronunciationOnCard: boolean;
}

export interface SrsCard {
  entryId: number;
  reps: number;
  interval: number; // days
  ease: number;
  lapses: number;
  due: number; // timestamp ms
  lastReview: number;
}

export interface UserList {
  id: string;
  name: string;
  entryIds: number[];
  createdAt: number;
}

export interface UserBackup {
  version: 1;
  exportedAt: string;
  settings: UserSettings;
  bookmarks: number[];
  lists: UserList[];
  srs: Record<string, SrsCard>;
  history: number[];
  recentSearches: string[];
  reviewStats: ReviewStats;
}

export interface ReviewStats {
  todayKey: string;
  reviewedToday: number;
  streak: number;
  lastStudyKey: string;
  totalReviews: number;
}
