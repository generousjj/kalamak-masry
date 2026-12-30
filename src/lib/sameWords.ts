import { ENTRY_FIXES } from '../data/entryFixes';
import { SAME_WORD_GROUPS } from '../data/sameWords';
import { formatRawRomanization } from './arabic';
import type { RawEntry } from './types';

const groupById = new Map<number, number[]>();
for (const group of SAME_WORD_GROUPS) {
  for (const id of group) groupById.set(id, group);
}

/** Every entry ID for the same word, preferred one first. */
export function sameWordIds(id: number): number[] {
  return groupById.get(id) ?? [id];
}

/** The entry ID that stands for this word in search. */
export function mainWordId(id: number): number {
  return sameWordIds(id)[0];
}

/** Drop later repeats of a word, keeping the order. */
export function uniqueWords<T>(items: T[], idOf: (item: T) => number): T[] {
  const seen = new Set<number>();
  return items.filter((item) => {
    const main = mainWordId(idOf(item));
    if (seen.has(main)) return false;
    seen.add(main);
    return true;
  });
}

/** Turn a deck into one card per word, using the copy that already has study progress. */
export function studyIds(ids: number[], srs: Record<string, unknown>): number[] {
  return uniqueWords(ids, (id) => id).map(
    (id) => (srs[String(id)] ? id : sameWordIds(id).find((other) => srs[String(other)]) ?? id)
  );
}

/** "drink, (cold) beverage; soda" → ["drink", "(cold) beverage", "soda"], keeping notes intact */
function meanings(gloss: string): string[] {
  return (gloss.match(/(?:\([^)]*\)|[^,;(])+/g) ?? []).map((m) => m.trim()).filter(Boolean);
}

function meaningKey(text: string): string {
  return text
    .replace(/\([^)]*\)/g, ' ')
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^a-z0-9']+/g, ' ')
    .trim()
    .replace(/^(?:to|an?|the) (?=.)/, '');
}

/** Apply text corrections, then give each copy of a word the meanings and examples of all copies. */
export function prepareEntries(entries: RawEntry[]): RawEntry[] {
  const fixed = entries.map((entry) => {
    const fix = ENTRY_FIXES[entry.i];
    if (!fix) return entry;
    const next = { ...entry, ...fix };
    if (fix.r) {
      next.f = formatRawRomanization(fix.r, 'franco');
      next.m = formatRawRomanization(fix.r, 'simple');
    }
    return next;
  });
  const byId = new Map(fixed.map((e) => [e.i, e]));

  return fixed.map((entry) => {
    const ids = sameWordIds(entry.i);
    if (ids.length === 1) return entry;
    const copies = ids.map((id) => byId.get(id)).filter((e): e is RawEntry => Boolean(e));
    const known = new Set(meanings(entry.e).map(meaningKey));
    const extra: string[] = [];
    for (const m of copies.flatMap((c) => [...meanings(c.e), ...(c.x ?? [])])) {
      const key = meaningKey(m);
      if (!key || known.has(key)) continue;
      known.add(key);
      extra.push(m.replace(/^(?:an?|the) /, ''));
    }
    const examples = [...new Set([...(entry.ex ?? []), ...copies.flatMap((c) => c.ex ?? [])])];
    return {
      ...entry,
      ...(extra.length ? { x: extra } : {}),
      ...(examples.length ? { ex: examples } : {}),
    };
  });
}
