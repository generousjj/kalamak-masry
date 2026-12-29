import { normalizeArabic } from './arabic';
import type { RawEntry, SpeechCheckMode } from './types';

export type ReadingVerdict = 'match' | 'close' | 'miss';

export interface ReadingScore {
  bestTranscript: string;
  /** A similar word that fits the recording better than the target did */
  closerTo?: RawEntry;
  /** Missing when the score comes from the speech model, which doesn't measure a percentage */
  scorePct?: number;
  verdict: ReadingVerdict;
  normalizedTarget: string;
  normalizedHeard: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

function getSpeechCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getSpeechCtor());
}

/**
 * Tried in order. iPhones appear to offer only Saudi Arabic, and report a missing
 * language as "service-not-allowed" rather than as a language error.
 */
export const ARABIC_SPEECH_LANGS = ['ar-EG', 'ar-SA'];

export function isIos(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/** Opened from the iPhone Home Screen, where speech recognition often doesn't work */
export function isIosHomeScreenApp(): boolean {
  return isIos() && (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function resolveSpeechCheck(mode: SpeechCheckMode): 'browser' | 'device' {
  if (mode !== 'auto') return mode;
  return isIos() ? 'browser' : 'device';
}

const READ_ALOUD_LINK = /^#read-(\d+)$/;

/** The word to open Read Aloud on, when the page was opened by openReadAloudInSafari */
let linkedReadAloudId: number | null = null;
if (typeof window !== 'undefined') {
  const match = READ_ALOUD_LINK.exec(window.location.hash);
  if (match) {
    linkedReadAloudId = Number(match[1]);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}

export const getLinkedReadAloudId = () => linkedReadAloudId;
export const clearLinkedReadAloudId = () => {
  linkedReadAloudId = null;
};

/**
 * Leave a Home Screen app for Safari. An ordinary link would stay inside the app. The
 * scheme isn't documented by Apple, so `onStillHere` runs if nothing seems to happen.
 */
export function openReadAloudInSafari(entryId: number, onStillHere: () => void): void {
  const page = window.location.href.split('#')[0];
  window.location.href = `x-safari-${page}#read-${entryId}`;
  window.setTimeout(() => {
    if (document.visibilityState === 'visible') onStillHere();
  }, 2500);
}

export function createArabicRecognizer(lang: string): SpeechRecognitionLike | null {
  const Ctor = getSpeechCtor();
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = lang;
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  return rec;
}

/** Normalize Arabic specifically for Cairene spoken comparison (allows ق <-> ا/ء glottal equivalence). */
function normalizeForSpeech(text: string): string {
  return normalizeArabic(text)
    .replace(/ق/g, 'ا')
    .replace(/ء/g, '')
    .replace(/ه\b/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

export function scoreArabicReading(targetAr: string, alternatives: string[]): ReadingScore {
  const cleanAlts = alternatives.map((a) => a.trim()).filter(Boolean);
  const tRaw = normalizeArabic(targetAr);
  const tSp = normalizeForSpeech(targetAr);

  if (cleanAlts.length === 0) {
    return {
      bestTranscript: '',
      scorePct: 0,
      verdict: 'miss',
      normalizedTarget: tRaw,
      normalizedHeard: '',
    };
  }

  let best: (ReadingScore & { scorePct: number }) | null = null;

  for (const alt of cleanAlts) {
    const hRaw = normalizeArabic(alt);
    const hSp = normalizeForSpeech(alt);

    let ratio = 0;
    if (hRaw === tRaw || (tSp && hSp === tSp)) {
      ratio = 1;
    } else if (tSp.length > 0 && hSp.length > 0) {
      const dist = levenshtein(tSp.replace(/\s+/g, ''), hSp.replace(/\s+/g, ''));
      const maxLen = Math.max(tSp.replace(/\s+/g, '').length, hSp.replace(/\s+/g, '').length);
      ratio = Math.max(0, 1 - dist / maxLen);
    }

    const scorePct = Math.round(ratio * 100);
    const verdict: ReadingVerdict =
      scorePct >= 85 ? 'match' : scorePct >= 55 ? 'close' : 'miss';

    if (!best || scorePct > best.scorePct) {
      best = {
        bestTranscript: alt,
        scorePct,
        verdict,
        normalizedTarget: tRaw,
        normalizedHeard: hRaw,
      };
    }
  }

  return best!;
}
