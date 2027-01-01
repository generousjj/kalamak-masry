import { normalizeArabic, stripDiacritics } from './arabic';
import type { DictionaryIndex } from './search';
import { ENGLISH_STOP_WORDS, getEnglishBaseForms } from './synonyms';
import type { RawEntry } from './types';

// The free translator in translator/. It runs an open model on Cloudflare; this side picks the
// dictionary entries and real Egyptian lines to send along, and checks the words that come back.
export const TRANSLATOR_URL = 'https://kalamak-translate.jude-r-stjohn.workers.dev';
export const MAX_TRANSLATE_LENGTH = 400;

export type Line = [masry: string, english: string];
export type TranslateTo = 'masry' | 'english';

export interface Translation {
  to: TranslateTo;
  text: string;
  /** Formal Arabic words in a Masry answer */
  formal: string[];
  /** Words found in neither the dictionary nor the real lines */
  unknown: string[];
}

// Words every model already knows, so they'd only crowd out useful hints
const SKIP = new Set([
  ...ENGLISH_STOP_WORDS,
  ...'i you he she we they me him her us them my your his our their its im ive id ill youre hes shes were theyre dont doesnt didnt cant wont isnt arent wasnt not no so if but as by from up out have has had can will would should could am been being there here just s t m re ve ll d'.split(' '),
]);

// Formal Arabic words that shouldn't show up in Masry
const FORMAL = new Set(
  'ماذا لماذا اين الان هذا هذه هؤلاء ذلك تلك الذي التي الذين ليس ليست لست سوف اريد نريد يريد تريد كيف متي لان لكي ايضا جدا نحن هنالك يوجد توجد استطيع يستطيع اذهب يذهب حسنا'.split(' ').map(normalizeArabic)
);

const words = (text: string) => text.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(Boolean);
const arabicWords = (text: string) => normalizeArabic(text).split(/[^\u0621-\u064A]+/).filter(Boolean);

const FRONTS = ['و', 'ف', 'ب', 'ه', 'ال', 'وال', 'بال', 'لل', 'هي', 'هت', 'هن', 'بي', 'بت', 'بن', 'ي', 'ت', 'ن', 'ما', 'م'];
const BACKS = ['ني', 'وا', 'ك', 'ه', 'ها', 'هم', 'كم', 'نا', 'ي', 'ش', 'ت', 'تي', 'توا', 'ين', 'ات'];

export function createHintFinder(entries: RawEntry[], index: DictionaryIndex) {
  const byMeaning = new Map<string, RawEntry[]>();
  for (const e of entries) {
    const meanings = [e.e, ...((e.x as string[] | undefined) ?? [])].flatMap((g) => g.replace(/\([^)]*\)/g, ' ').split(/[,;/]/));
    for (const m of new Set(meanings.map((g) => words(g).join(' ').replace(/^(?:to|an?|the) (?=.)/, '')))) {
      if (!m) continue;
      const list = byMeaning.get(m);
      if (list) list.push(e);
      else byMeaning.set(m, [e]);
    }
  }

  const describe = (e: RawEntry) =>
    `${stripDiacritics(e.a)} = ${[e.e, ...((e.x as string[] | undefined) ?? [])].join('; ').slice(0, 90)}`;

  function wordsForEnglish(text: string): string[] {
    const tokens = words(text);
    const found = new Set<string>();
    const used = new Set<number>();
    tokens.forEach((t, i) => {
      for (const f of index.findOwnedByEnglish(`${t} ${tokens[i + 1] ?? ''}`).slice(0, 3)) found.add(`${f.arPlain} = ${f.label}`);
    });
    for (let size = Math.min(6, tokens.length); size >= 1; size--) {
      for (let at = 0; at + size <= tokens.length; at++) {
        const span = tokens.slice(at, at + size);
        if (size === 1 && (SKIP.has(span[0]) || used.has(at))) continue;
        const bases = [span[0], ...getEnglishBaseForms(span[0])];
        const last = span[size - 1];
        const keys = size === 1 ? bases : [
          ...bases.map((b) => [b, ...span.slice(1)].join(' ')),
          ...getEnglishBaseForms(last).map((b) => [...span.slice(0, -1), b].join(' ')),
        ];
        const matches = keys.map((k) => byMeaning.get(k)).find(Boolean);
        if (!matches) continue;
        matches.slice(0, 3).forEach((e) => found.add(describe(e)));
        if (size > 1) for (let i = at; i < at + size; i++) used.add(i);
      }
    }
    return [...found].slice(0, 24);
  }

  function wordsForMasry(text: string): string[] {
    const found = new Set<string>();
    for (const e of index.search(text, 3)) if (e.matchType === 'exact') found.add(describe(e.entry));
    for (const s of index.analyzePhrase(text)?.segments ?? []) if (s.entry) found.add(describe(s.entry));
    return [...found].slice(0, 24);
  }

  let lines: Line[] = [];
  let lineWords: [string[], string[]][] = [];
  let rarity: [Map<string, number>, Map<string, number>] = [new Map(), new Map()];

  const englishKeys = (t: string) => [...new Set(words(t).filter((w) => !SKIP.has(w)).map((w) => getEnglishBaseForms(w).find((b) => byMeaning.has(b)) ?? w))];

  function setLines(value: Line[]) {
    lines = value;
    lineWords = lines.map(([ar, en]) => [[...new Set(arabicWords(ar))], englishKeys(en)]);
    rarity = [0, 1].map((side) => {
      const count = new Map<string, number>();
      for (const l of lineWords) for (const w of l[side as 0 | 1]) count.set(w, (count.get(w) ?? 0) + 1);
      return new Map([...count].map(([w, n]) => [w, Math.log(lines.length / n)]));
    }) as typeof rarity;
  }

  /** Closest real lines, best first. `exact` when a person already translated this very sentence. */
  function similarLines(text: string, side: 0 | 1): { examples: Line[]; exact: Line | null } {
    const plain = (t: string) => (side ? words(t) : arabicWords(t)).join(' ');
    const want = plain(text);
    const exact = lines.find((l) => plain(l[side]) === want) ?? null;
    const keys = new Set(side ? englishKeys(text) : arabicWords(text));
    const weight = (w: string) => rarity[side].get(w) ?? 0;
    const total = [...keys].reduce((n, w) => n + (weight(w) || 8), 0) || 1;
    const examples = lineWords
      .map((l, i) => {
        const hit = l[side].reduce((n, w) => n + (keys.has(w) ? weight(w) : 0), 0);
        const all = l[side].reduce((n, w) => n + weight(w), 0) || 1;
        return { i, score: (hit / total) * 0.7 + (hit / all) * 0.3 };
      })
      .filter((s) => s.score > 0.25)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((s) => lines[s.i]);
    return { examples, exact };
  }

  function findHints(text: string, to: 'masry' | 'english') {
    const { examples, exact } = similarLines(text, to === 'masry' ? 1 : 0);
    return { words: to === 'masry' ? wordsForEnglish(text) : wordsForMasry(text), examples, exact };
  }

  /** اتجوزوا → اتجوز, هيجنني → يجنن: a known word under everyday endings and tense letters */
  function hasKnownStem(word: string): boolean {
    for (const front of ['', ...FRONTS]) {
      if (!word.startsWith(front)) continue;
      for (const back of ['', ...BACKS]) {
        const stem = word.slice(front.length, back ? -back.length : undefined);
        if (word.endsWith(back) && stem.length >= 3 && (known.has(stem) || rarity[0].has(stem))) return true;
      }
    }
    return false;
  }

  /** Words in a Masry answer that look formal, or that neither the dictionary nor the real lines contain. */
  function checkMasry(text: string): { formal: string[]; unknown: string[] } {
    const formal: string[] = [];
    const unknown: string[] = [];
    for (const w of new Set(arabicWords(text))) {
      if (FORMAL.has(w)) formal.push(w);
      else if (!rarity[0].has(w)) {
        const { analysis } = index.lookupWordWithMorphology(w);
        if (!analysis.entry && !analysis.core && !hasKnownStem(w)) unknown.push(w);
      }
    }
    return { formal, unknown };
  }

  const known = new Set(entries.flatMap((e) => (e.k === 's' ? [] : arabicWords(e.a))));

  return { setLines, findHints, checkMasry };
}

export type HintFinder = ReturnType<typeof createHintFinder>;

let finder: { index: DictionaryIndex; hints: HintFinder } | null = null;
let linesLoading: Promise<Line[]> | null = null;
const answers = new Map<string, Translation>();

/** Real lines only improve the wording, so a slow or failed download is skipped and tried again next time */
async function loadLines(): Promise<Line[] | null> {
  linesLoading ??= fetch(`${TRANSLATOR_URL}/lines.json`).then((r) => {
    if (!r.ok) throw new Error(`Example lines: ${r.status}`);
    return r.json() as Promise<Line[]>;
  });
  const current = linesLoading;
  current.catch(() => {
    if (linesLoading === current) linesLoading = null;
  });
  const timeout = new Promise<null>((resolve) => setTimeout(resolve, 5000, null));
  return Promise.race([current.catch(() => null), timeout]);
}

let linesReady = false;

export function getSavedTranslation(text: string, to: TranslateTo): Translation | null {
  return answers.get(`${to}:${text}`) ?? null;
}

/** Throws an Error whose message can be shown as is. */
export async function translate(
  text: string,
  to: TranslateTo,
  entries: RawEntry[],
  index: DictionaryIndex
): Promise<Translation> {
  if (text.length > MAX_TRANSLATE_LENGTH) throw new Error(`Keep it under ${MAX_TRANSLATE_LENGTH} characters.`);
  if (finder?.index !== index) {
    finder = { index, hints: createHintFinder(entries, index) };
    linesReady = false;
  }
  const { hints } = finder;
  if (!linesReady) {
    const lines = await loadLines();
    if (lines) {
      hints.setLines(lines);
      linesReady = true;
    }
  }
  const { words, examples } = hints.findHints(text, to);

  let response: Response;
  let data: { translation?: string; error?: string };
  try {
    response = await fetch(`${TRANSLATOR_URL}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, to, model: 'gemma', words, examples }),
      signal: AbortSignal.timeout?.(30000),
    });
    data = await response.json();
  } catch {
    throw new Error("Couldn't reach the translator. It needs an internet connection.");
  }
  if (!response.ok || !data.translation) {
    throw new Error(data.error || 'The translator had a problem. Try again.');
  }
  const check = to === 'masry' ? hints.checkMasry(data.translation) : { formal: [], unknown: [] };
  // Without the real lines too many ordinary words look unknown
  const result = { to, text: data.translation, formal: check.formal, unknown: linesReady ? check.unknown : [] };
  answers.set(`${to}:${text}`, result);
  return result;
}
