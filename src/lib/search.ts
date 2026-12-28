import { hasArabic, normalizeArabic, normalizeLatin, normalizeLoose } from './arabic';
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

export class DictionaryIndex {
  private items: IndexedEntry[] = [];
  private byId = new Map<number, RawEntry>();
  private byArExact = new Map<string, RawEntry[]>();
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

      // Exact lookup map for word-tap popup inside example sentences
      if (entry.k !== 's' && arNorm) {
        const pushKey = (key: string) => {
          if (!key) return;
          const list = this.byArExact.get(key);
          if (list) list.push(entry);
          else this.byArExact.set(key, [entry]);
        };
        pushKey(arNorm);
        if (arNoAl !== arNorm) pushKey(arNoAl);
        if (plNorm && plNorm !== arNorm) pushKey(plNorm);
      }
    }
  }

  getById(id: number): RawEntry | undefined {
    return this.byId.get(id);
  }

  getTopic(id: number): Topic | undefined {
    return this.topicsById.get(id);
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

        // Exact English gloss (including "to <verb>")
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
          // Prefer concise headwords over full example sentences on ambiguous queries
          if (it.entry.k === 's') score -= 90;
          // Boost core everyday essentials slightly
          if (it.entry.t === 0) score += 20;
          // Prefer sense 1 over sense 2/3 when tied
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

  /** Lookup a tapped Arabic token from inside an example sentence (strips common prefixes like و، ب، ف، ل، ال). */
  lookupWordToken(token: string): RawEntry[] {
    const norm = normalizeArabic(token);
    if (!norm) return [];

    const candidates = new Set<string>([norm]);
    if (norm.startsWith('ال') && norm.length >= 4) candidates.add(norm.slice(2));

    // Strip common Egyptian Arabic single-letter prefixes (و، ف، ب، ل)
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

    // Also try singular stem stripping for common suffix pronouns (ه، ها، هم، ك، ني، ي، نا)
    const suffixStripped: string[] = [];
    for (const c of candidates) {
      for (const sfx of ['ها', 'هم', 'نا', 'ني', 'كم', 'ك', 'ه', 'ي']) {
        if (c.endsWith(sfx) && c.length - sfx.length >= 3) {
          suffixStripped.push(c.slice(0, -sfx.length));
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

    // Fallback to fuzzy substring search
    return this.search(norm, 5)
      .filter((r) => r.entry.k !== 's')
      .map((r) => r.entry);
  }
}
