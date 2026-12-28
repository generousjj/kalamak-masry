import { hasArabic, normalizeArabic, normalizeLatin, normalizeLoose } from './arabic';
import {
  analyzeWord,
  breakDownPhrase,
  type MorphemeAnalysis,
  type PhraseBreakdown,
} from './morphology';
import type { RawEntry, Topic } from './types';

interface IndexedEntry {
  entry: RawEntry;
  arNorm: string;
  plNorm: string;
  arNoAl: string;
  enLower: string;
  enWords: string[];
  roNorm: string;
  roLoose: string;
  frNorm: string;
  plRoLoose: string;
  topicLower: string;
}

export interface SearchResult {
  entry: RawEntry;
  score: number;
  matchType: 'exact' | 'prefix' | 'word' | 'contains';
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
]);

export class DictionaryIndex {
  private items: IndexedEntry[] = [];
  private byId = new Map<number, RawEntry>();
  private byArExact = new Map<string, RawEntry[]>();
  private byLatinExact = new Map<string, RawEntry[]>();
  private byLatinLoose = new Map<string, RawEntry[]>();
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
      const enWords = enLower.split(/[^a-z0-9]+/).filter(Boolean);
      for (const w of enWords) {
        if (w.length >= 2) this.allEnglishWords.add(w);
      }
      const roNorm = entry.r ? normalizeLatin(entry.r) : '';
      const roLoose = entry.r ? normalizeLoose(entry.r) : '';
      const frNorm = entry.f ? normalizeLatin(entry.f) : '';
      const plRoLoose = entry.plr ? normalizeLoose(entry.plr) : '';
      const topicLower = this.topicsById.get(entry.t)?.name.toLowerCase() || '';

      this.items.push({
        entry,
        arNorm,
        plNorm,
        arNoAl,
        enLower,
        enWords,
        roNorm,
        roLoose,
        frNorm,
        plRoLoose,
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
            pushMap(this.byLatinExact, rn);
            if (rl && rl.length >= 2) pushMap(this.byLatinLoose, rl);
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
      return this.pickBest(this.byLatinLoose.get(loose));
    }
    return null;
  };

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
      // If all tokens look like everyday English words with no Franco digits, don't clutter with a breakdown
      if (!hasFrancoDigit) {
        const englishHits = words.filter((w) => COMMON_ENGLISH_WORDS.has(w)).length;
        if (englishHits === words.length) return null;
        if (words.length >= 2 && englishHits >= words.length - 1 && !q.includes('-')) {
          return null;
        }
        // Single pure-English dictionary word check (e.g. "coffee", "alive", "house")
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

  /** Fast multi-script scored search across Arabic, Franco, linguistic, simple phonetics, and English. */
  search(rawQuery: string, limit = 60, kindFilter: 'all' | 'w' | 'v' | 's' = 'all'): SearchResult[] {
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
        } else if (it.arNorm.startsWith(qNorm) || it.arNoAl.startsWith(qNoAl)) {
          score = 720 - Math.min(it.arNorm.length, 60);
          matchType = 'prefix';
        } else if (
          it.arNorm.split(' ').some((w) => w === qNorm || w === qNoAl || w.startsWith(qNorm))
        ) {
          score = 540 - Math.min(it.arNorm.length, 60);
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
    } else {
      const qLower = q.toLowerCase();
      const qNorm = normalizeLatin(q);
      const qLoose = normalizeLoose(q);
      const qTokens = qLower.split(/\s+/).filter(Boolean);

      for (const it of this.items) {
        if (kindFilter !== 'all' && it.entry.k !== kindFilter) continue;
        let score = 0;
        let matchType: SearchResult['matchType'] = 'contains';

        if (it.enLower === qLower || it.enLower === `to ${qLower}`) {
          score = 1000;
          matchType = 'exact';
        } else if (
          it.roNorm === qNorm ||
          it.frNorm === qNorm ||
          (qLoose && it.roLoose === qLoose)
        ) {
          score = 980;
          matchType = 'exact';
        } else if (it.enLower.startsWith(qLower) || it.enLower.startsWith(`to ${qLower}`)) {
          score = 760 - Math.min(it.enLower.length, 80);
          matchType = 'prefix';
        } else if (it.enWords.includes(qLower)) {
          score = 700 - Math.min(it.enLower.length, 80);
          matchType = 'word';
        } else if (
          (qNorm && (it.roNorm.startsWith(qNorm) || it.frNorm.startsWith(qNorm))) ||
          (qLoose.length >= 2 && it.roLoose.startsWith(qLoose))
        ) {
          score = 680 - Math.min(it.roNorm.length, 80);
          matchType = 'prefix';
        } else if (
          qTokens.length === 1 &&
          it.enWords.some((w) => w.startsWith(qLower))
        ) {
          score = 520 - Math.min(it.enLower.length, 80);
          matchType = 'word';
        } else if (
          qNorm &&
          (it.roNorm.split(' ').some((w) => w === qNorm || w.startsWith(qNorm)) ||
            it.frNorm.split(' ').some((w) => w.startsWith(qNorm)) ||
            (qLoose.length >= 2 && it.roLoose.split(' ').some((w) => w.startsWith(qLoose))))
        ) {
          score = 480 - Math.min(it.roNorm.length, 80);
          matchType = 'word';
        } else if (it.enLower.includes(qLower)) {
          score = 320 - Math.min(it.enLower.length, 80);
          matchType = 'contains';
        } else if (
          (qNorm && (it.roNorm.includes(qNorm) || it.frNorm.includes(qNorm))) ||
          (qLoose.length >= 3 && (it.roLoose.includes(qLoose) || it.plRoLoose.includes(qLoose)))
        ) {
          score = 260 - Math.min(it.roNorm.length, 80);
          matchType = 'contains';
        } else if (qTokens.length >= 2 && qTokens.every((t) => it.enLower.includes(t))) {
          score = 290 - Math.min(it.enLower.length, 80);
          matchType = 'contains';
        } else if (qLower.length >= 4 && it.topicLower.includes(qLower)) {
          score = 90;
          matchType = 'contains';
        }

        if (score > 0) {
          if (it.entry.k === 's') score -= 90;
          if (it.entry.t === 0) score += 20;
          if (it.entry.sn && it.entry.sn > 1) score -= Math.min(it.entry.sn * 2, 10);
          results.push({ entry: it.entry, score, matchType });
        }
      }
    }

    results.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aEx = a.entry.ex?.length || 0;
      const bEx = b.entry.ex?.length || 0;
      if (bEx !== aEx) return bEx - aEx;
      return a.entry.i - b.entry.i;
    });

    const deduped: SearchResult[] = [];
    const seen = new Set<string>();
    for (const r of results) {
      const key = `${r.entry.p}|${r.entry.e.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(r);
      if (deduped.length >= limit) break;
    }
    return deduped;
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

    return this.search(norm, 5)
      .filter((r) => r.entry.k !== 's')
      .map((r) => r.entry);
  }
}
