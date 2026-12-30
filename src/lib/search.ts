import {
  boundedEditDistance,
  consonantSkeleton,
  hasArabic,
  normalizeArabic,
  normalizeLatin,
  normalizeLoose,
} from './arabic';
import {
  analyzeWord,
  breakDownPhrase,
  type MorphemeAnalysis,
  type PhraseBreakdown,
} from './morphology';
import { mainWordId, sameWordIds } from './sameWords';
import { ENGLISH_STOP_WORDS, getEnglishBaseForms, getEnglishSynonyms } from './synonyms';
import type { RawEntry, Topic } from './types';

interface IndexedEntry {
  entry: RawEntry;
  arNorm: string;
  plNorm: string;
  arNoAl: string;
  enLower: string;
  enWords: string[];
  enWordSet: Set<string>;
  /** Space-padded words of the gloss, for whole-word/phrase matching */
  enPadded: string;
  /** Individual meanings, e.g. "to do, make" → {"do", "make"} */
  enSenses: Set<string>;
  /** Normalized further meanings (`entry.x`) → their display text */
  extraSenses: Map<string, string>;
  /** Individual pronunciations (linguistic + Franco), strict and loose */
  latinForms: Set<string>;
  latinLooseForms: Set<string>;
  roNorm: string;
  roLoose: string;
  roSkel: string;
  frNorm: string;
  frLoose: string;
  frSkel: string;
  plRoLoose: string;
  plRoSkel: string;
  topicLower: string;
}

export interface SearchResult {
  entry: RawEntry;
  score: number;
  matchType: 'exact' | 'prefix' | 'word' | 'contains' | 'fuzzy' | 'synonym';
  matchNote?: string;
}

/** Which side of the dictionary a Latin-script query is matched against. */
export type SearchLang = 'all' | 'en' | 'ar';

function englishWords(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

/** Normalize one meaning, ignoring a leading "to" / article: "to do" → "do" */
function normalizeSense(text: string): string {
  return englishWords(text).join(' ').replace(/^(?:to|an?|the) (?=.)/, '');
}

/** Split a gloss into separate meanings, ignoring parenthetical notes. */
function splitSenses(gloss: string): string[] {
  return gloss
    .replace(/\([^)]*\)/g, ' ')
    .split(/[,;/]/)
    .map(normalizeSense)
    .filter(Boolean);
}

function splitForms(...sources: (string | undefined)[]): string[] {
  return sources.flatMap((s) => (s ? s.split(/[,;/]/) : []));
}

export interface EnglishWordGroup {
  word: string;
  matchedVia?: string;
  entries: RawEntry[];
}

const COMMON_ENGLISH_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it', 'for', 'not',
  'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from',
  'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would',
  'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which',
  'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know',
  'take', 'good', 'morning', 'night', 'evening', 'how', 'are', 'is', 'was', 'very',
  'live', 'eat', 'drink', 'sleep', 'work', 'house', 'home', 'coffee', 'tea', 'water',
  'food', 'book', 'car', 'man', 'woman', 'boy', 'girl', 'big', 'small', 'hot', 'cold',
  'new', 'old', 'day', 'love', 'friend', 'school', 'money', 'thanks', 'thank', 'please',
  'sorry', 'yes', 'where', 'why', 'help', 'open', 'close', 'ice', 'cream', 'bad', 'happy',
  'clothes', 'cookie', 'cookies', 'biscuit', 'outfit', 'charger', 'phone', 'bag',
]);

export class DictionaryIndex {
  private items: IndexedEntry[] = [];
  private byId = new Map<number, RawEntry>();
  private byArExact = new Map<string, RawEntry[]>();
  private byLatinExact = new Map<string, RawEntry[]>();
  private byLatinLoose = new Map<string, RawEntry[]>();
  private byLatinSkel = new Map<string, RawEntry[]>();
  private allEnglishWords = new Set<string>();
  private topicsById = new Map<number, Topic>();

  constructor(entries: RawEntry[], topics: Topic[]) {
    for (const t of topics) this.topicsById.set(t.id, t);

    for (const entry of entries) {
      this.byId.set(entry.i, entry);
      const arNorm = normalizeArabic(entry.a);
      const plNorm = entry.pl ? normalizeArabic(entry.pl) : '';
      const arNoAl =
        arNorm.startsWith('ال') && arNorm.length >= 4 ? arNorm.slice(2) : arNorm;
      const enLower = entry.e.toLowerCase();
      const enWords = englishWords(enLower);
      const enWordSet = new Set(enWords);
      for (const w of enWords) {
        if (w.length >= 2) this.allEnglishWords.add(w);
      }
      for (const w of (entry.x ?? []).flatMap(englishWords)) {
        if (w.length >= 2) this.allEnglishWords.add(w);
      }
      const roNorm = entry.r ? normalizeLatin(entry.r) : '';
      const roLoose = entry.r ? normalizeLoose(entry.r) : '';
      const roSkel = entry.r ? consonantSkeleton(entry.r) : '';
      const frNorm = entry.f ? normalizeLatin(entry.f) : '';
      const frLoose = entry.f ? normalizeLoose(entry.f) : '';
      const frSkel = entry.f ? consonantSkeleton(entry.f) : '';
      const plRoLoose = entry.plr ? normalizeLoose(entry.plr) : '';
      const plRoSkel = entry.plr ? consonantSkeleton(entry.plr) : '';
      const topicLower = this.topicsById.get(entry.t)?.name.toLowerCase() || '';

      const latinForms = splitForms(entry.r, entry.f);

      this.items.push({
        entry,
        arNorm,
        plNorm,
        arNoAl,
        enLower,
        enWords,
        enWordSet,
        enPadded: ` ${enWords.join(' ')} `,
        enSenses: new Set(
          entry.k === 's'
            ? [normalizeSense(entry.e), normalizeSense(entry.e.replace(/\([^)]*\)/g, ' '))]
            : splitSenses(entry.e)
        ),
        extraSenses: new Map((entry.x ?? []).map((x) => [normalizeSense(x), x])),
        latinForms: new Set(latinForms.map(normalizeLatin).filter(Boolean)),
        latinLooseForms: new Set(latinForms.map(normalizeLoose).filter(Boolean)),
        roNorm,
        roLoose,
        roSkel,
        frNorm,
        frLoose,
        frSkel,
        plRoLoose,
        plRoSkel,
        topicLower,
      });

      // Exact lookup maps for word-tap popup and morphological segmenter
      if (entry.k !== 's' && arNorm) {
        const pushMap = (map: Map<string, RawEntry[]>, key: string) => {
          if (!key) return;
          const list = map.get(key);
          if (list) list.push(entry);
          else map.set(key, [entry]);
        };
        pushMap(this.byArExact, arNorm);
        if (arNoAl !== arNorm) pushMap(this.byArExact, arNoAl);
        if (plNorm && plNorm !== arNorm) pushMap(this.byArExact, plNorm);

        if (entry.r) {
          const roParts = entry.r.split(',').map((s) => s.trim()).filter(Boolean);
          for (const rp of roParts) {
            const rn = normalizeLatin(rp).replace(/\s+/g, ' ').trim();
            const rl = normalizeLoose(rp).replace(/\s+/g, ' ').trim();
            const rs = consonantSkeleton(rp);
            pushMap(this.byLatinExact, rn);
            if (rl && rl.length >= 2) pushMap(this.byLatinLoose, rl);
            if (rs && rs.length >= 3) pushMap(this.byLatinSkel, rs);
          }
        }
        if (entry.f) {
          const frParts = entry.f.split(',').map((s) => s.trim()).filter(Boolean);
          for (const fp of frParts) {
            const fn = normalizeLatin(fp).replace(/\s+/g, ' ').trim();
            pushMap(this.byLatinExact, fn);
          }
        }
      }
    }
  }

  getById(id: number): RawEntry | undefined {
    return this.byId.get(id);
  }

  getTopic(id: number): Topic | undefined {
    return this.topicsById.get(id);
  }

  private isEnglishWord(w: string): boolean {
    return (
      COMMON_ENGLISH_WORDS.has(w) ||
      this.allEnglishWords.has(w) ||
      getEnglishSynonyms(w).length > 0 ||
      getEnglishBaseForms(w).some((b) => this.allEnglishWords.has(b))
    );
  }

  private pickBest(list: RawEntry[] | undefined): RawEntry | null {
    if (!list || list.length === 0) return null;
    const GRAMMAR_TOPICS = new Set([0, 51, 52, 53, 54, 55]);
    const sorted = [...list].sort((a, b) => {
      const aGram = GRAMMAR_TOPICS.has(a.t) && a.k !== 's' ? 1 : 0;
      const bGram = GRAMMAR_TOPICS.has(b.t) && b.k !== 's' ? 1 : 0;
      if (bGram !== aGram) return bGram - aGram;
      if (a.k !== b.k) return a.k === 's' ? 1 : -1;
      const aEx = a.ex?.length ? 1 : 0;
      const bEx = b.ex?.length ? 1 : 0;
      if (bEx !== aEx) return bEx - aEx;
      return a.p.length - b.p.length || a.i - b.i;
    });
    return sorted[0];
  }

  /** Exact stem lookup used by the morphological analyzer. */
  findExactStem = (stem: string, isAr: boolean): RawEntry | null => {
    if (!stem) return null;
    if (isAr) {
      const norm = normalizeArabic(stem);
      return this.pickBest(this.byArExact.get(norm));
    }
    const ln = normalizeLatin(stem);
    const exact = this.pickBest(this.byLatinExact.get(ln));
    if (exact) return exact;
    const loose = normalizeLoose(stem);
    if (loose.length >= 2) {
      const lh = this.pickBest(this.byLatinLoose.get(loose));
      if (lh) return lh;
    }
    return null;
  };

  /**
   * Break down a multi-word English query into top Arabic matches per word
   * (including synonyms and phonetic/typo fallbacks) so e.g. "clothes cookie"
   * or "outfit restroom" compiles multiple Arabic words side by side.
   */
  analyzeEnglishWords(rawQuery: string): EnglishWordGroup[] | null {
    const q = rawQuery.trim();
    if (!q || hasArabic(q)) return null;
    if (/[2356789]/.test(q)) return null;

    const rawWords = q
      .toLowerCase()
      .split(/\s+/)
      .map((w) => w.replace(/[^a-z']/g, ''))
      .filter((w) => w.length >= 2);
    if (rawWords.length < 2) return null;

    // Only activate when tokens look like English words (or known English synonyms / fuzzy English)
    const contentWords = rawWords.filter((w) => !ENGLISH_STOP_WORDS.has(w));
    const targetWords = contentWords.length >= 2 ? contentWords : rawWords;
    if (targetWords.length < 2) return null;

    const isLikelyEnglish = targetWords.every(
      (w) =>
        this.isEnglishWord(w)
    );
    if (!isLikelyEnglish) return null;

    const seen = new Set<string>();
    const groups: EnglishWordGroup[] = [];
    for (const w of targetWords) {
      if (seen.has(w)) continue;
      seen.add(w);
      const hits = this.search(w, 60, 'all')
        .filter((r) => r.entry.k !== 's' || r.score >= 880)
        .sort((a, b) => {
          const aSingle = /[^،,] /.test(a.entry.p) ? 0 : 1;
          const bSingle = /[^،,] /.test(b.entry.p) ? 0 : 1;
          if (bSingle !== aSingle && Math.abs(b.score - a.score) < 120) {
            return bSingle - aSingle;
          }
          return b.score - a.score;
        });
      // Offer real translations of the word; fall back to the closest hit when there are none
      const direct = hits.filter((h) => h.score >= 850);
      const dedupEntries = (direct.length > 0 ? direct.slice(0, 3) : hits.slice(0, 1)).map(
        (h) => h.entry
      );
      const via = hits[0]?.matchNote?.startsWith('syn:')
        ? hits[0].matchNote.slice(4).trim()
        : undefined;
      groups.push({ word: w, matchedVia: via, entries: dedupEntries });
    }
    return groups.some((g) => g.entries.length > 0) ? groups : null;
  }

  /**
   * Break down a multi-word Masry/Franco/Arabic phrase OR single affixed word
   * into morphemes and root entries — skipping obvious pure-English queries.
   */
  analyzePhrase(rawQuery: string): PhraseBreakdown | null {
    const q = rawQuery.trim();
    if (!q || q.length < 2) return null;

    const isAr = hasArabic(q);
    if (!isAr) {
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const hasFrancoDigit = /[2356789]/.test(q);
      if (!hasFrancoDigit) {
        const englishHits = words.filter(
          (w) =>
            this.isEnglishWord(w)
        ).length;
        if (englishHits === words.length) return null;
        if (words.length >= 2 && englishHits >= words.length - 1 && !q.includes('-')) {
          return null;
        }
        if (words.length === 1 && !q.includes('-')) {
          const w = words[0];
          const isExactEn = this.items.some((it) => it.enLower === w || it.enLower === `to ${w}`);
          if (isExactEn) return null;
        }
      }
    }

    const breakdown = breakDownPhrase(q, this.findExactStem);
    return breakdown.hasUsefulBreakdown ? breakdown : null;
  }

  /**
   * Fast multi-script scored search across Arabic, Franco, linguistic, simple phonetics,
   * English synonyms, and fuzzy approximations.
   *
   * Tiers: exact meaning/word (900+) > contains the query as a whole word (~600-850)
   * > synonym > starts with the query (<600) > contains it mid-word / fuzzy.
   * `lang` limits Latin-script queries to English meanings or Arabic pronunciations;
   * Arabic-script queries always match the Arabic side.
   */
  search(
    rawQuery: string,
    limit = 60,
    kindFilter: 'all' | 'w' | 'v' | 's' = 'all',
    lang: SearchLang = 'all'
  ): SearchResult[] {
    const q = rawQuery.trim();
    if (!q) return [];

    const isAr = hasArabic(q);
    const results: SearchResult[] = [];

    if (isAr) {
      const qNorm = normalizeArabic(q);
      if (!qNorm) return [];
      const qNoAl = qNorm.startsWith('ال') && qNorm.length >= 4 ? qNorm.slice(2) : qNorm;

      for (const it of this.items) {
        if (kindFilter !== 'all' && it.entry.k !== kindFilter) continue;
        let score = 0;
        let matchType: SearchResult['matchType'] = 'contains';

        if (it.arNorm === qNorm || (it.arNoAl === qNoAl && it.arNoAl.length > 0)) {
          score = 1000;
          matchType = 'exact';
        } else if (it.plNorm && it.plNorm === qNorm) {
          score = 920;
          matchType = 'exact';
        } else if (
          ` ${it.arNorm} `.includes(` ${qNorm} `) ||
          ` ${it.arNorm} `.includes(` ${qNoAl} `) ||
          ` ${it.arNorm} `.includes(` ال${qNoAl} `)
        ) {
          score = 800 - Math.min(it.arNorm.length, 60);
          matchType = 'word';
        } else if (it.arNorm.startsWith(qNorm) || it.arNoAl.startsWith(qNoAl)) {
          score = 600 - Math.min(it.arNorm.length, 60);
          matchType = 'prefix';
        } else if (it.arNorm.split(' ').some((w) => w.startsWith(qNorm))) {
          score = 480 - Math.min(it.arNorm.length, 60);
          matchType = 'word';
        } else if (it.arNorm.includes(qNorm) || (it.plNorm && it.plNorm.includes(qNorm))) {
          score = 320 - Math.min(it.arNorm.length, 60);
          matchType = 'contains';
        }

        if (score > 0) {
          if (it.entry.k === 's') score -= 90;
          if (it.entry.t === 0) score += 25;
          results.push({ entry: it.entry, score, matchType });
        }
      }

      // No exact hit: also offer close spellings (ضفدعة → ضفضعة, مسئول → مسؤول)
      const tight = (t: string) => t.replace(/ /g, '');
      const qTight = tight(qNoAl);
      const qFull = tight(qNorm);
      if (qFull.length >= 4 && !results.some((r) => r.matchType === 'exact')) {
        const found = new Set(results.map((r) => r.entry.i));
        const maxEdit = qTight.length >= 7 ? 2 : 1;
        for (const it of this.items) {
          if (it.entry.k === 's' || found.has(it.entry.i)) continue;
          if (kindFilter !== 'all' && it.entry.k !== kindFilter) continue;
          const cand = tight(it.arNoAl);
          const d = Math.min(
            qTight.length >= 4 ? boundedEditDistance(qTight, cand, maxEdit) : maxEdit + 1,
            boundedEditDistance(qFull, tight(it.arNorm), maxEdit)
          );
          if (d <= maxEdit) {
            results.push({
              entry: it.entry,
              score: 310 - d * 75 + (cand[0] === qTight[0] ? 5 : 0),
              matchType: 'fuzzy',
              matchNote: '≈',
            });
          }
        }
      }
    } else {
      const qLower = q.toLowerCase();
      const qNorm = normalizeLatin(q);
      const qLoose = normalizeLoose(q);
      const qSkel = consonantSkeleton(q);
      const qSense = normalizeSense(q);
      const qPadded = ` ${englishWords(q).join(' ')} `;
      const matchEn = lang !== 'ar';
      const matchAr = lang !== 'en';
      const qTokens = qLower.split(/\s+/).filter(Boolean);
      const singleToken = qTokens.length === 1 && !/[2356789]/.test(qLower);

      // Expand single-word English synonyms & multi-word synonym sets
      const directSyns = matchEn && singleToken ? getEnglishSynonyms(qLower) : [];
      const baseForms =
        matchEn && singleToken
          ? getEnglishBaseForms(qLower).filter((b) => this.allEnglishWords.has(b))
          : [];
      const tokenContent =
        qTokens.length >= 2
          ? qTokens.filter((t) => t.length >= 2 && !ENGLISH_STOP_WORDS.has(t))
          : [];
      const tokenSynSets = tokenContent.map((t) => ({
        word: t,
        alts: [t, ...getEnglishSynonyms(t)],
      }));

      // Thresholds for forgiving phonetic / typo distance across ALL words
      const canFuzzy = qLoose.length >= 4 && !qLower.includes(' ');
      const maxEdit = qLoose.length >= 7 ? 2 : 1;

      for (const it of this.items) {
        if (kindFilter !== 'all' && it.entry.k !== kindFilter) continue;
        let score = 0;
        let matchType: SearchResult['matchType'] = 'contains';
        let matchNote: string | undefined;

        if (matchEn && (it.enLower === qLower || it.enLower === `to ${qLower}`)) {
          score = 1000;
          matchType = 'exact';
        } else if (matchEn && qSense && it.enSenses.has(qSense)) {
          score = 990;
          matchType = 'exact';
        } else if (matchEn && qSense && it.extraSenses.has(qSense)) {
          score = 985;
          matchType = 'exact';
          matchNote = `also: ${it.extraSenses.get(qSense)}`;
        } else if (matchAr && qNorm && (it.roNorm === qNorm || it.latinForms.has(qNorm))) {
          score = 980;
          matchType = 'exact';
        } else if (matchAr && qLoose && it.latinLooseForms.has(qLoose)) {
          score = 910;
          matchType = 'exact';
        } else if (baseForms.some((b) => it.enSenses.has(b) || it.extraSenses.has(b))) {
          score = 870;
          matchType = 'word';
          const viaExtra = baseForms.find((b) => !it.enSenses.has(b) && it.extraSenses.has(b));
          if (viaExtra) matchNote = `also: ${it.extraSenses.get(viaExtra)}`;
        } else if (matchEn && qPadded.trim() && it.enPadded.includes(qPadded)) {
          const atStart =
            it.enPadded.startsWith(qPadded) || it.enPadded.startsWith(` to${qPadded}`);
          score = (atStart ? 850 : 810) - Math.min(it.enLower.length, 80);
          matchType = 'word';
        } else if (
          matchAr &&
          qNorm &&
          (` ${it.roNorm} `.includes(` ${qNorm} `) || ` ${it.frNorm} `.includes(` ${qNorm} `))
        ) {
          score = 780 - Math.min(it.roNorm.length, 80);
          matchType = 'word';
        } else if (baseForms.some((b) => it.enWordSet.has(b))) {
          score = 700 - Math.min(it.enLower.length, 80);
          matchType = 'word';
        } else if (
          matchEn &&
          (it.enLower.startsWith(qLower) || it.enLower.startsWith(`to ${qLower}`))
        ) {
          score = 600 - Math.min(it.enLower.length, 80);
          matchType = 'prefix';
        } else if (
          matchAr &&
          ((qNorm && (it.roNorm.startsWith(qNorm) || it.frNorm.startsWith(qNorm))) ||
            (qLoose.length >= 2 &&
              (it.roLoose.startsWith(qLoose) || it.frLoose.startsWith(qLoose))))
        ) {
          score = 580 - Math.min(it.roNorm.length, 80);
          matchType = 'prefix';
        } else if (
          matchEn &&
          qTokens.length === 1 &&
          it.enWords.some((w) => w.startsWith(qLower))
        ) {
          score = 520 - Math.min(it.enLower.length, 80);
          matchType = 'word';
        } else if (
          matchAr &&
          qNorm &&
          (it.roNorm.split(' ').some((w) => w === qNorm || w.startsWith(qNorm)) ||
            it.frNorm.split(' ').some((w) => w.startsWith(qNorm)) ||
            (qLoose.length >= 2 &&
              (it.roLoose.split(' ').some((w) => w.startsWith(qLoose)) ||
                it.frLoose.split(' ').some((w) => w.startsWith(qLoose)))))
        ) {
          score = 480 - Math.min(it.roNorm.length, 80);
          matchType = 'word';
        } else if (matchEn && it.enLower.includes(qLower)) {
          score = 320 - Math.min(it.enLower.length, 80);
          matchType = 'contains';
        } else if (
          matchAr &&
          ((qNorm && (it.roNorm.includes(qNorm) || it.frNorm.includes(qNorm))) ||
            (qLoose.length >= 3 &&
              (it.roLoose.includes(qLoose) ||
                it.frLoose.includes(qLoose) ||
                it.plRoLoose.includes(qLoose))))
        ) {
          score = 260 - Math.min(it.roNorm.length, 80);
          matchType = 'contains';
        } else if (
          matchEn &&
          qTokens.length >= 2 &&
          tokenContent.length >= 2 &&
          tokenSynSets.every((s) =>
            s.alts.some((alt) =>
              alt.includes(' ') ? it.enLower.includes(alt) : it.enWordSet.has(alt)
            )
          )
        ) {
          score = 590 - Math.min(it.enLower.length, 80);
          matchType = 'synonym';
        } else if (
          matchEn &&
          qTokens.length >= 2 &&
          qTokens.every((t) => it.enLower.includes(t))
        ) {
          score = 290 - Math.min(it.enLower.length, 80);
          matchType = 'contains';
        } else if (directSyns.length > 0) {
          for (const syn of directSyns) {
            if (it.enLower === syn || it.enLower === `to ${syn}`) {
              score = 620;
              matchType = 'synonym';
              matchNote = `syn: ${syn}`;
              break;
            }
            if (syn.includes(' ') ? it.enLower.includes(syn) : it.enWordSet.has(syn)) {
              score = 430 - Math.min(it.enLower.length, 80);
              matchType = 'synonym';
              matchNote = `syn: ${syn}`;
              break;
            }
          }
        }

        // Phonetic consonant-skeleton & fuzzy edit-distance approximations across ALL words
        if (score === 0 && !qLower.includes(' ') && it.entry.k !== 's') {
          if (
            matchAr &&
            qSkel.length >= 3 &&
            (it.roSkel === qSkel || it.frSkel === qSkel || (it.plRoSkel && it.plRoSkel === qSkel))
          ) {
            const dRo = it.roLoose ? boundedEditDistance(qLoose, it.roLoose, 3) : 3;
            const dFr = it.frLoose ? boundedEditDistance(qLoose, it.frLoose, 3) : 3;
            const bestD = Math.min(dRo, dFr);
            if (bestD <= 2 || qSkel.length >= 4) {
              score = 450 - bestD * 40;
              matchType = 'fuzzy';
              matchNote = '≈';
            }
          }

          if (score === 0 && canFuzzy) {
            let bestDist = maxEdit + 1;
            let bestLen = qLoose.length;
            const candidates: string[] = [];
            if (matchAr && it.roLoose && !it.roLoose.includes(' ')) candidates.push(it.roLoose);
            if (matchAr && it.frLoose && !it.frLoose.includes(' ')) candidates.push(it.frLoose);
            if (matchAr && it.plRoLoose && !it.plRoLoose.includes(' ')) candidates.push(it.plRoLoose);
            for (const cand of candidates) {
              const d = boundedEditDistance(qLoose, cand, maxEdit);
              if (d < bestDist) {
                bestDist = d;
                bestLen = Math.max(qLoose.length, cand.length);
              }
            }
            // Also check English word typos (e.g. "coffie" → "coffee", "resturant" → "restaurant")
            if (matchEn && bestDist > maxEdit && !/[2356789]/.test(qLower)) {
              for (const ew of it.enWords) {
                if (ew.length < 4) continue;
                const d = boundedEditDistance(qLower, ew, maxEdit);
                if (d < bestDist) {
                  bestDist = d;
                  bestLen = Math.max(qLower.length, ew.length);
                }
              }
            }
            if (bestDist <= maxEdit && 1 - bestDist / bestLen >= 0.68) {
              score = Math.round(310 - bestDist * 75);
              // Among equally close spellings, prefer the one whose consonants agree best
              if (matchAr) {
                score -=
                  5 *
                  Math.min(
                    boundedEditDistance(qSkel, it.roSkel, 3),
                    boundedEditDistance(qSkel, it.frSkel, 3)
                  );
              }
              matchType = 'fuzzy';
              matchNote = '≈';
            }
          }
        }

        if (matchEn && score === 0 && qLower.length >= 4 && it.topicLower.includes(qLower)) {
          score = 90;
          matchType = 'contains';
        }

        if (score > 0) {
          if (it.entry.k === 's') score -= 90;
          if (it.entry.t === 0) score += 20;
          if (it.entry.sn && it.entry.sn > 1) score -= Math.min(it.entry.sn * 2, 10);
          results.push({ entry: it.entry, score, matchType, matchNote });
        }
      }
    }

    // The same word can be listed in several chapters: show it once, under its main entry
    const best = new Map<number, SearchResult>();
    for (const r of results) {
      const main = this.byId.get(mainWordId(r.entry.i)) ?? r.entry;
      const prev = best.get(main.i);
      if (main === r.entry) {
        if (!prev || r.score >= 870 || r.score > prev.score) best.set(main.i, r);
      } else if (!prev || (r.score > prev.score && prev.score < 870)) {
        best.set(main.i, { ...r, entry: main });
      }
    }

    const words = [...best.values()].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aEx = a.entry.ex?.length || 0;
      const bEx = b.entry.ex?.length || 0;
      if (bEx !== aEx) return bEx - aEx;
      return a.entry.i - b.entry.i;
    });

    const deduped: SearchResult[] = [];
    const seen = new Set<string>();
    for (const r of words) {
      const key = `${r.entry.p}|${r.entry.e.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(r);
      if (deduped.length >= limit) break;
    }
    return deduped;
  }

  /** Other Arabic words that share a main English meaning with this entry. */
  sameMeaning(entry: RawEntry, limit = 6): RawEntry[] {
    if (entry.k === 's') return [];
    const senses = splitSenses(entry.e);
    const own = new Set(sameWordIds(entry.i));
    const found: { entry: RawEntry; rank: number }[] = [];
    for (const it of this.items) {
      if (it.entry.k !== entry.k || own.has(it.entry.i)) continue;
      if (mainWordId(it.entry.i) !== it.entry.i) continue;
      const rank = senses.findIndex((s) => it.enSenses.has(s));
      if (rank >= 0) found.push({ entry: it.entry, rank });
    }
    return found
      .sort((a, b) => a.rank - b.rank || a.entry.i - b.entry.i)
      .slice(0, limit)
      .map((f) => f.entry);
  }

  /** Lookup a tapped Arabic token from inside an example sentence with full morphology info. */
  lookupWordWithMorphology(token: string): { analysis: MorphemeAnalysis; matches: RawEntry[] } {
    const analysis = analyzeWord(token, this.findExactStem);
    const matches = this.lookupWordToken(token);
    if (analysis.entry && !matches.some((m) => m.i === analysis.entry!.i)) {
      matches.unshift(analysis.entry);
    }
    return { analysis, matches: matches.slice(0, 6) };
  }

  /** Lookup a tapped Arabic token from inside an example sentence (strips common prefixes/suffixes). */
  lookupWordToken(token: string): RawEntry[] {
    const norm = normalizeArabic(token);
    if (!norm) return [];

    const candidates = new Set<string>([norm]);
    if (norm.startsWith('ال') && norm.length >= 4) candidates.add(norm.slice(2));

    const prefixStripped: string[] = [];
    for (const c of candidates) {
      if (/^[وبفل]/.test(c) && c.length >= 4) {
        const rest = c.slice(1);
        prefixStripped.push(rest);
        if (rest.startsWith('ال') && rest.length >= 4) {
          prefixStripped.push(rest.slice(2));
        }
      }
    }
    prefixStripped.forEach((p) => candidates.add(p));

    const suffixStripped: string[] = [];
    for (const c of candidates) {
      for (const sfx of ['ها', 'هم', 'نا', 'ني', 'كم', 'ك', 'ه', 'ي', 'ش']) {
        if (c.endsWith(sfx) && c.length - sfx.length >= 3) {
          const base = c.slice(0, -sfx.length);
          suffixStripped.push(base);
          if (base.endsWith('ت') && base.length >= 3) {
            suffixStripped.push(base.slice(0, -1) + 'ه');
          }
        }
      }
    }
    suffixStripped.forEach((s) => candidates.add(s));

    const found: RawEntry[] = [];
    const seen = new Set<number>();
    for (const c of candidates) {
      const exact = this.byArExact.get(c);
      if (exact) {
        for (const e of exact) {
          if (!seen.has(e.i)) {
            seen.add(e.i);
            found.push(e);
          }
        }
      }
    }

    if (found.length > 0) return found.slice(0, 6);

    return this.search(norm, 60)
      .filter((r) => r.entry.k !== 's')
      .slice(0, 5)
      .map((r) => r.entry);
  }
}
