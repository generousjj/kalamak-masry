import { normalizeArabic } from './arabic';
import { levenshtein, type ReadingScore } from './speech';
import type { WorkerRequest, WorkerResponse } from './speechModel.worker';
import { SPEECH_MODEL_CACHE } from './speechModelInfo';
import type { RawEntry } from './types';

/**
 * Pronunciation check that runs in the browser: no server, account or key, and unlike
 * Apple's speech recognition it works in iPhone Home Screen apps.
 *
 * A recording is scored on how much better it fits the word on screen than silence does.
 * On 98 native recordings (clean, noisy, higher and lower voices), 97% of right words
 * reached MATCH_SCORE and 2% of wrong ones did. Learners' voices haven't been measured.
 */
const MATCH_SCORE = 0.6;
const CLOSE_SCORE = 0.3;
/** A similar word has to win by this much before we say it sounded closer */
const SIMILAR_LEAD = 0.3;
const SIMILAR_COUNT = 3;

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let nextId = 1;
const waiting = new Map<number, { resolve: (s: number[]) => void; reject: (e: Error) => void }>();

export async function isSpeechModelDownloaded(): Promise<boolean> {
  try {
    if (!(await caches.has(SPEECH_MODEL_CACHE))) return false;
    const keys = await (await caches.open(SPEECH_MODEL_CACHE)).keys();
    return keys.filter((k) => k.url.endsWith('.onnx')).length >= 2;
  } catch {
    return false;
  }
}

/** Download (first time) and start the model. Safe to call repeatedly. */
export function loadSpeechModel(onProgress: (percent: number) => void): Promise<void> {
  if (ready) return ready;
  const w = new Worker(new URL('./speechModel.worker.ts', import.meta.url), { type: 'module' });
  worker = w;
  const send = (m: WorkerRequest) => w.postMessage(m);
  ready = new Promise<void>((resolve, reject) => {
    const fail = (message: string) => {
      const error = new Error(message);
      reject(error);
      if (worker === w) unloadSpeechModel(error);
    };
    w.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (data.type === 'progress') onProgress(data.percent);
      else if (data.type === 'ready') resolve();
      else if (data.type === 'failed') fail(data.message);
      else {
        const request = waiting.get(data.id);
        waiting.delete(data.id);
        if (data.type === 'scores') request?.resolve(data.scores);
        else request?.reject(new Error(data.message));
      }
    };
    w.onerror = (e) => fail(e.message || 'The speech model could not start');
    send({ type: 'load' });
  });
  return ready;
}

/** Free the memory it uses. The download is kept. */
export function unloadSpeechModel(reason = new Error('Speech model closed')): void {
  worker?.terminate();
  worker = null;
  ready = null;
  waiting.forEach((r) => r.reject(reason));
  waiting.clear();
}

/** Arabic letters only: no vowel marks, punctuation or "__" placeholders */
function spokenText(entry: RawEntry): string {
  return entry.a
    .normalize('NFC')
    .replace(/[\u064b-\u0652\u0670\u0640]/g, '')
    .replace(/[^\u0621-\u064a\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const comparable = (entry: RawEntry) => normalizeArabic(spokenText(entry)).replace(/ق/g, 'ا');

function pickSimilarWords(target: RawEntry, entries: RawEntry[]): RawEntry[] {
  const goal = comparable(target);
  const seen = new Set([goal]);
  const others: { entry: RawEntry; distance: number }[] = [];
  for (const entry of entries) {
    const word = comparable(entry);
    if (!word || Math.abs(word.length - goal.length) > 2 || seen.has(word)) continue;
    seen.add(word);
    others.push({ entry, distance: levenshtein(goal, word) / Math.max(goal.length, word.length) });
  }
  others.sort((a, b) => a.distance - b.distance);
  return others.slice(0, SIMILAR_COUNT).map((o) => o.entry);
}

/** Do the part of the check that doesn't need the recording while the person speaks */
export function prepareReading(target: RawEntry, entries: RawEntry[]): void {
  const texts = [target, ...pickSimilarWords(target, entries)].map(spokenText);
  worker?.postMessage({ type: 'prepare', texts } satisfies WorkerRequest);
}

export async function checkReading(
  target: RawEntry,
  audio: Float32Array,
  entries: RawEntry[]
): Promise<ReadingScore> {
  const w = worker;
  if (!w) throw new Error('Speech model is not loaded');
  const similar = pickSimilarWords(target, entries);
  const texts = [target, ...similar].map(spokenText);
  const id = nextId++;
  const scores = await new Promise<number[]>((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    w.postMessage({ type: 'score', id, audio, texts } satisfies WorkerRequest, [audio.buffer]);
  });

  const [own, ...similarScores] = scores;
  const best = similarScores.indexOf(Math.max(...similarScores));
  const closerTo =
    own >= CLOSE_SCORE && similarScores[best] - own > SIMILAR_LEAD ? similar[best] : undefined;
  return {
    bestTranscript: '',
    closerTo,
    verdict: own < CLOSE_SCORE ? 'miss' : own < MATCH_SCORE || closerTo ? 'close' : 'match',
    normalizedTarget: normalizeArabic(target.a),
    normalizedHeard: '',
  };
}
