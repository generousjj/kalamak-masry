import {
  boundedEditDistance,
  consonantSkeleton,
  hasArabic,
  normalizeArabic,
  normalizeLatin,
  normalizeLoose,
  phraseKey,
  phraseSkeleton,
} from './arabic';
import {
  analyzeWord,
  breakDownPhrase,
  type MorphemeAnalysis,
  type Closeness,
  type PhraseBreakdown,
  type PossessedNoun,
  type VerbForm,
} from './morphology';
import { mainWordId, sameWordIds } from './sameWords';
import { ENGLISH_STOP_WORDS, getEnglishBaseForms, getEnglishSynonyms } from './synonyms';
import type { RawEntry, Topic } from './types';
import { generateNounVariations } from './variations';
import { generateVerbConjugation } from './verbConjugation';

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
  /** Each meaning without spaces, see compoundKeys */
  enCompounds: Set<string>;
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
  /** Spacing- and article-free pronunciations */
  phraseKeys: { key: string; skel: string }[];
}

export interface SearchResult {
  entry: RawEntry;
  score: number;
  matchType: 'exact' | 'prefix' | 'word' | 'contains' | 'fuzzy' | 'synonym';
  matchNote?: string;
  /** Set when the answer is a form of the word: "my wife" → مراتي, "bags" → شنط, "I went" → رحت */
  form?: OwnedForm;
}

export interface OwnedForm {
  entry: RawEntry;
  label: string;
  ar: string;
  arPlain: string;
  /** Franco */
  ro: string;
  /** The dictionary meaning, when the label doesn't already say it */
  note?: string;
  /** Conjugation table the form is from */
  tense?: string;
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

/** Compounds are written both ways and in the plural: "sugarcane" = "sugar cane", "seat belts" = "seatbelt" */
function compoundKeys(sense: string): string[] {
  const tight = sense.replace(/ /g, '');
  if (tight.length < 6) return [];
  return tight.endsWith('s') && !tight.endsWith('ss') ? [tight, tight.slice(0, -1)] : [tight];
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

interface OwnedForms {
  byEntry: Map<number, OwnedForm[]>;
  plurals: Map<number, { plural?: OwnedForm; dual?: OwnedForm; owned: OwnedForm[] }>;
  latin: Map<string, OwnedForm>;
  loose: Map<string, OwnedForm>;
  ar: Map<string, OwnedForm>;
}

export interface EnglishWordGroup {
  word: string;
  matchedVia?: string;
  entries: RawEntry[];
  forms?: OwnedForm[];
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

/** Which entry a breakdown shows when several are spelled alike: Egypt (not Cairo), work (not business) */
const PREFERRED_STEMS = new Set([3273, 1302, 3274, 717]);

/** "your (m.) wife" → "your (m.)" */
const ownerOf = (f: OwnedForm) => f.label.match(/^\S+(?: \((?:m|f|pl)\.\))?/)![0];
const isOwnedLabel = (f: OwnedForm) => OWNERS.has(f.label.split(' ')[0]);
const OWNERS = new Set(['my', 'your', 'his', 'her', 'our', 'their']);

const lightLatin = (t: string) =>
  normalizeLatin(t).replace(/\b2/g, '').replace(/7/g, 'h').replace(/5/g, 'kh').replace(/([a-z])\1+/g, '$1');

const TENSE_NAMES: Record<string, string> = {
  past: 'past',
  present: 'present',
  future: 'future',
  negPast: 'past, not',
  negPres: 'present, not',
  imperative: 'command',
};

const SAY = 4433;
const PARTICIPLE_VERBS = new Set(
  'go come leave travel sit stand sleep live wait wear walk stay know understand want need remember carry hold lie return hear see'.split(' ')
);

interface VerbForms {
  latin: Map<string, VerbForm>;
  loose: Map<string, VerbForm>;
  ar: Map<string, VerbForm>;
}

/** A generator, so it can be made in small steps while the app is idle */
function* buildVerbForms(entries: RawEntry[], { latin, loose, ar }: VerbForms): Generator<void> {
  const add = (map: Map<string, VerbForm>, key: string, form: VerbForm) => {
    if (key.length < 3) return;
    const first = map.get(key);
    if (!first) map.set(key, form);
    else if (first.entry === form.entry && first.tense === form.tense && first.arPlain === form.arPlain) {
      const same = [first, ...(first.alts ?? [])].find((f) => f.ro === form.ro);
      if (!same) (first.alts ??= []).push(form);
      else if (!same.who!.includes(form.who![0])) same.who!.push(form.who![0]);
    }
  };
  // Verbs with example sentences first: they are the common ones when forms collide
  const verbs = entries
    .filter((e) => e.k === 'v')
    .sort(
      (a, b) =>
        // قلت is "I said", not "she fried"
        Number(b.i === SAY) - Number(a.i === SAY) ||
        // Unvowelled هقدر is far more often 2idir than 2addar
        Number(a.a.includes('ّ')) - Number(b.a.includes('ّ')) ||
        (b.ex?.length ?? 0) - (a.ex?.length ?? 0) ||
        a.i - b.i
    );
  for (const entry of verbs) {
    yield;
    for (const tense of generateVerbConjugation(entry, 'franco')?.tenses ?? []) {
      for (const row of tense.rows) {
        const who = row.pronoun.replace(/\s*\([^)]*\)/, '');
        const shown = { tense: tense.id, ar: row.ar, arPlain: row.arPlain, ro: row.ro };
        const form: VerbForm = { entry, label: `${who} · ${TENSE_NAMES[tense.id] ?? tense.id}`, who: [who], ...shown };
        const addLatin = (t: string, f = form) => {
          add(latin, normalizeLatin(t), f);
          add(loose, normalizeLoose(t), f);
        };
        addLatin(row.ro);
        // hanroo7 as well as hinroo7
        if (tense.id === 'future') addLatin(row.ro.replace(/^hi/, 'ha'));
        if (tense.id === 'negPres') addLatin(row.ro.replace(/^mab/, 'ma'));
        add(ar, normalizeArabic(row.arPlain), form);
        if (tense.id === 'negPres') add(ar, normalizeArabic(row.arPlain.replace(/^ماب/, 'ما')), form);
        if (tense.id.startsWith('neg')) add(ar, normalizeArabic(row.arPlain.replace(/^ما/, 'م')), form);
        if (tense.id === 'present') {
          // Casual spelling drops the vowel (bt7ebb), and the bare form follows
          // 3aayiz, laazim, mumkin... (3aayiz aroo7)
          const bare: VerbForm = {
            entry,
            label: who,
            who: [who],
            tense: 'present',
            ar: who === 'I' ? row.ar.replace(/^ب[\u064B-\u0652]*ا?/, row.ro.startsWith('baa') ? 'آ' : 'أ') : row.ar.replace(/^ب[\u064B-\u0652]*/, ''),
            arPlain: who === 'I' ? row.arPlain.replace(/^با?/, row.ro.startsWith('baa') ? 'آ' : 'أ') : row.arPlain.replace(/^ب/, ''),
            ro: row.ro.replace(/^b(?:i(?=[tyn]))?/, '').replace(/^([tyn])(?=[^aeiou])/, '$1i'),
          };
          const m = row.ro.match(/^bi([tyn])(.+)$/);
          if (m) {
            addLatin(`b${m[1]}${m[2]}`);
            addLatin(`${m[1]}i${m[2]}`, bare);
            addLatin(`${m[1]}${m[2]}`, bare);
          } else if (row.ro.startsWith('ba')) {
            addLatin(row.ro.slice(1), bare);
          }
          if (row.arPlain.startsWith('ب')) {
            const rest = row.arPlain.slice(1);
            add(ar, normalizeArabic(who === 'I' && !rest.startsWith('ا') ? `ا${rest}` : rest), bare);
          }
        }
      }
    }
  }
}

export class DictionaryIndex {
  private items: IndexedEntry[] = [];
  private byId = new Map<number, RawEntry>();
  private byArExact = new Map<string, RawEntry[]>();
  private byLatinExact = new Map<string, RawEntry[]>();
  private byLatinLoose = new Map<string, RawEntry[]>();
  private byLatinSkel = new Map<string, RawEntry[]>();
  private byPhrase = new Map<string, RawEntry[]>();
  private byArTight = new Map<string, RawEntry[]>();
  private verbForms: VerbForms = { latin: new Map(), loose: new Map(), ar: new Map() };
  private verbSteps: Generator<void> | null = null;
  private owned: OwnedForms = { byEntry: new Map(), plurals: new Map(), latin: new Map(), loose: new Map(), ar: new Map() };
  private ownedSteps: Generator<void> | null = null;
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
      const enCompounds =
        entry.k === 's'
          ? []
          : [...splitSenses(entry.e), ...(entry.x ?? []).map(normalizeSense)].flatMap(compoundKeys);
      for (const c of enCompounds) this.allEnglishWords.add(c);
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
      // Commas separate alternatives in word entries but are punctuation in sentences
      const isPhrase = roNorm.includes(' ') || entry.k === 's';
      const phraseKeys = [
        ...new Set(
          (entry.k === 's' ? [entry.r, entry.f] : latinForms)
            // ق is 2 or q in Franco, and k in English-style spelling
            .flatMap((f) => (f ? [f, f.replace(/q/g, 'k')] : []))
            .map(phraseKey)
        ),
      ]
        .filter(Boolean)
        .map((key) => ({ key, skel: isPhrase ? phraseSkeleton(key) : '' }));

      this.items.push({
        entry,
        arNorm,
        plNorm,
        arNoAl,
        enLower,
        enWords,
        enWordSet,
        enPadded: ` ${enWords.join(' ')} `,
        enCompounds: new Set(enCompounds),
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
        phraseKeys,
      });

      if (isPhrase) {
        for (const { key } of phraseKeys) {
          this.byPhrase.set(key, [...(this.byPhrase.get(key) ?? []), entry]);
        }
        const tightAr = arNorm.replace(/ /g, '');
        this.byArTight.set(tightAr, [...(this.byArTight.get(tightAr) ?? []), entry]);
      }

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
      const pref = Number(PREFERRED_STEMS.has(b.i)) - Number(PREFERRED_STEMS.has(a.i));
      if (pref) return pref;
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
  findExactStem = (stem: string, isAr: boolean, how: Closeness = 'loose'): RawEntry | null => {
    if (!stem) return null;
    if (stem.includes(' ')) {
      const hit = isAr
        ? this.byArTight.get(normalizeArabic(stem).replace(/ /g, ''))
        : this.byPhrase.get(phraseKey(stem));
      if (hit) return this.pickBest(hit);
    }
    if (isAr) {
      const norm = normalizeArabic(stem);
      return this.pickBest(this.byArExact.get(norm));
    }
    const ln = normalizeLatin(stem);
    const exact = this.pickBest(this.byLatinExact.get(ln));
    if (exact || how === 'strict') return exact;
    const loose = normalizeLoose(stem);
    if (loose.length >= 2) {
      // Several words can share a loose key (saba7 / saba2): keep the closest spelling
      const close = (r: string) =>
        Math.min(...r.split(',').map((f) => boundedEditDistance(lightLatin(f), lightLatin(stem), 6)));
      const list = (this.byLatinLoose.get(loose) ?? []).map((e) => ({ e, d: close(e.r ?? '') }));
      const min = Math.min(...list.map((x) => x.d));
      const lh = this.pickBest(list.filter((x) => x.d === min).map((x) => x.e));
      if (lh) return lh;
    }
    // Vowels are what casual spelling varies most: floos / filoos
    if (how === 'near' && loose.length >= 4) {
      const near = (this.byLatinSkel.get(consonantSkeleton(stem)) ?? []).filter((e) =>
        (e.r ?? '')
          .split(',')
          .some((f) => boundedEditDistance(normalizeLoose(f), loose, 1) <= 1)
      );
      return this.pickBest(near);
    }
    return null;
  };

  /** Every "my / your / his ..." form the dictionary can build. Made on first use. */
  private ownedForms(): OwnedForms {
    this.ownedSteps ??= this.buildOwnedForms();
    while (!this.ownedSteps.next().done);
    return this.owned;
  }

  /** Makes the form tables bit by bit, so the first search that needs them isn't slow. Returns a cancel function. */
  warmUp(): () => void {
    let timer = 0;
    const step = () => {
      const until = performance.now() + 8;
      this.ownedSteps ??= this.buildOwnedForms();
      this.verbSteps ??= buildVerbForms(this.items.map((it) => it.entry), this.verbForms);
      while (performance.now() < until) {
        if (this.ownedSteps.next().done && this.verbSteps.next().done) return;
      }
      timer = window.setTimeout(step, 30);
    };
    timer = window.setTimeout(step, 800);
    return () => window.clearTimeout(timer);
  }

  private *buildOwnedForms(): Generator<void> {
    const owned = this.owned;
    const add = (map: Map<string, OwnedForm>, key: string, form: OwnedForm) => {
      if (key.length >= 3 && !map.has(key)) map.set(key, form);
    };
    // People first: عمي is "my uncle" before anything else spelled that way
    const nouns = this.items
      .map((it) => it.entry)
      .filter((e) => e.k === 'w' && mainWordId(e.i) === e.i)
      .sort((a, b) => Number(b.t === 2) - Number(a.t === 2) || (b.ex?.length ?? 0) - (a.ex?.length ?? 0) || a.i - b.i);
    for (const entry of nouns) {
      yield;
      const made = generateNounVariations(entry, 'franco');
      if (!made) continue;
      const toForm = ({ label, ar, arPlain, ro }: (typeof made.possessives)[number]): OwnedForm => ({ entry, label, ar, arPlain, ro });
      const forms = made.possessives.map(toForm);
      const numbers = made.numbers.map(toForm);
      const many = made.pluralPossessives.map(toForm);
      owned.byEntry.set(entry.i, forms);
      owned.plurals.set(entry.i, {
        plural: numbers.find((f) => f.label === 'plural'),
        dual: numbers.find((f) => f.label.startsWith('2 ')),
        owned: many,
      });
      for (const form of [...forms, ...numbers, ...many]) {
        add(owned.ar, normalizeArabic(form.arPlain), form);
        add(owned.latin, normalizeLatin(form.ro), form);
        add(owned.loose, normalizeLoose(form.ro), form);
      }
    }
  }

  private findOwnedForm(word: string, isAr: boolean, how: Closeness = 'loose'): OwnedForm | null {
    if (word.length < 3) return null;
    const owned = this.ownedForms();
    if (isAr) return owned.ar.get(normalizeArabic(word)) ?? null;
    const strict = owned.latin.get(normalizeLatin(word)) ?? null;
    if (strict || how === 'strict') return strict;
    const key = normalizeLoose(word);
    const loose = owned.loose.get(key);
    if (loose || how === 'loose') return loose ?? null;
    // The first vowel is what people spell differently: marati / merati / mirati
    if (key.length < 5) return null;
    for (const [k, form] of owned.loose) {
      if (k.length === key.length && k[0] === key[0] && k.slice(2) === key.slice(2) && /[aeiou]/.test(k[1]) && /[aeiou]/.test(key[1])) {
        return form;
      }
    }
    return null;
  }

  findPossessed = (word: string, isAr: boolean, how: Closeness = 'loose'): PossessedNoun | null => {
    const form = this.findOwnedForm(word, isAr, how);
    if (!form || !isOwnedLabel(form)) return null;
    const owner = ownerOf(form);
    const plain = normalizeArabic(form.arPlain);
    const ending = plain.match(/(?:ها|نا|كو|هم|كي|يا|ي|ك|ه)$/)?.[0] ?? '';
    const roEnding = form.ro.match(/(?:ha|na|ku|hum|ya|ki|ak|ik|i|u|k|h)$/)?.[0] ?? '';
    // كلمتك is usually "I talked to you", not "your word"
    if (form.entry.t !== 2 && form.entry.p.endsWith('ة')) {
      const stem = isAr ? normalizeArabic(word).slice(0, -ending.length) : normalizeLatin(word).slice(0, -roEnding.length);
      if (this.findVerbForm(stem, isAr, 'strict')) return null;
    }
    return { entry: form.entry, suffix: { form: isAr ? ending : roEnding, label: owner, role: 'suffix' } };
  };

  /** "my wife" → مراتي, زوجتي. Everyday words come before formal ones. */
  findOwnedByEnglish(text: string): OwnedForm[] {
    const words = englishWords(text);
    const owner = OWNERS.has(words[0]) ? words[0] : '';
    const two = !owner && (words[0] === 'two' || words[0] === '2');
    const rest = owner || two ? words.slice(1) : words;
    if (rest.length === 0 || rest.length > 3) return [];
    const noun = rest.join(' ');
    // "bags", "my school bags": the plural of the last word
    const ones = getEnglishBaseForms(rest[rest.length - 1]).map((b) => [...rest.slice(0, -1), b].join(' '));
    if (!owner && !two) {
      if (ones.length === 0 || !/s$|^(?:children|men|women|people|feet|teeth|mice)$/.test(rest[rest.length - 1])) return [];
      if (this.items.some((it) => it.enSenses.has(noun) || it.extraSenses.has(noun))) return [];
    }
    const { byEntry, plurals } = this.ownedForms();
    for (const sense of owner ? [noun, ...ones] : ones) {
      const all = this.items
        .filter((it) => byEntry.has(it.entry.i) && (it.enSenses.has(sense) || it.extraSenses.has(sense)))
        .sort(
          (a, b) =>
            Number(a.enLower.includes('(formal)')) - Number(b.enLower.includes('(formal)')) ||
            Number(b.enSenses.has(sense)) - Number(a.enSenses.has(sense)) ||
            (b.entry.ex?.length ?? 0) - (a.entry.ex?.length ?? 0) ||
            a.entry.i - b.entry.i
        );
      // "head" is the first meaning of راس but a side meaning of رئيس
      const main = all.filter((it) => splitSenses(it.entry.e)[0] === sense || it.entry.e.toLowerCase().startsWith(sense));
      const matches = main.length > 0 ? main : all;
      if (matches.length === 0) continue;
      if (sense !== noun) {
        const seen = new Set<string>();
        const many = matches.slice(0, 4).flatMap(({ entry }): OwnedForm[] => {
          const p = plurals.get(entry.i)!;
          const list = owner ? p.owned.filter((f) => f.label.startsWith(`${owner} `)) : [two ? p.dual : p.plural];
          return list
            .filter((f): f is OwnedForm => Boolean(f) && !seen.has(f!.arPlain + (owner && ownerOf(f!))))
            .map((f) => (seen.add(f.arPlain + (owner && ownerOf(f))), { ...f, label: owner ? `${ownerOf(f)} ${noun}` : two ? `two ${noun}` : noun }));
        });
        if (many.length > 0 || !owner) {
          if (many.length > 0) return many;
          continue;
        }
      }
      const shown = new Set<string>();
      const formal = (e: RawEntry) => (/\(formal\)/i.test(e.e) ? ' (formal)' : '');
      return matches.slice(0, 4).flatMap(({ entry }) =>
        byEntry
          .get(entry.i)!
          .filter((f) => f.label.startsWith(`${owner} `) && !shown.has(ownerOf(f) + normalizeArabic(f.arPlain)))
          .map((f) => (shown.add(ownerOf(f) + normalizeArabic(f.arPlain)), f))
          .map((f) => ({ ...f, label: `${ownerOf(f)} ${sense}${formal(entry)}` }))
      );
    }
    return [];
  }

  /** "I went" → رحت, "she doesn't eat" → مابتاكلش, "you will see" → one row each for m., f. and pl. */
  findVerbByEnglish(text: string): OwnedForm[] {
    const q = text
      .toLowerCase()
      .replace(/[’`]/g, "'")
      .replace(/[.!?]+$/, '')
      .replace(/\bwon't\b/, 'will not')
      .replace(/n't\b/, ' not')
      .replace(/'m\b/, ' am')
      .replace(/'re\b/, ' are')
      .replace(/'ll\b/, ' will')
      .replace(/^(he|she)'s\b/, '$1 is')
      .replace(/\b(dont|doesnt|didnt)\b/, (m) => `${m.slice(0, -2)} not`);
    const m = q.match(
      /^(i|you|he|she|we|they) (?:(am|is|are)( not)?( going to)? |(will)( not)? |(do|does|did) not )?([a-z]+(?: (?:up|down|out|off|on|in|back|away|over))?)$/
    );
    if (!m) return [];
    const [, who, be, beNot, goingTo, will, willNot, aux, verb] = m;
    const [head, ...tail] = verb.split(' ');
    const after = tail.length > 0 ? ` ${tail[0]}` : '';
    const bases = getEnglishBaseForms(head).map((b) => b + after);
    let tenses: string[];
    let senses = [verb];
    if (goingTo || will) tenses = ['future'];
    else if (aux) tenses = [aux === 'did' ? 'negPast' : 'negPres'];
    else if (be) {
      if (!head.endsWith('ing')) return [];
      senses = bases;
      // رايح, قاعد, نايم: these are said with a participle, which the tables don't have
      if (bases.some((b) => PARTICIPLE_VERBS.has(b))) return [];
      tenses = [beNot ? 'negPres' : 'present'];
    } else if (/^(?:put|cut|let|hit|set|shut|hurt|cost|quit|read)$/.test(head)) tenses = ['past', 'present'];
    else if (bases.length > 0 && !/ing$/.test(head) && (!/s$/.test(head) || /^(?:was)$/.test(head))) {
      tenses = ['past'];
      senses = bases;
    } else {
      tenses = ['present'];
      senses = [verb, ...bases];
    }
    for (const sense of senses) {
      // عايز, عنده, كان: not ordinary verbs in the present
      if (tenses[0] !== 'past' && tenses[0] !== 'negPast' && /^(?:want|have|be|need)$/.test(sense)) return [];
      const all = this.items.filter(
        (it) => it.entry.k === 'v' && mainWordId(it.entry.i) === it.entry.i && (it.enSenses.has(sense) || it.extraSenses.has(sense))
      );
      const main = all.filter((it) => splitSenses(it.entry.e)[0] === sense);
      const ranked = (main.length > 0 ? main : all).sort(
        (a, b) =>
          Number(a.enLower.includes('(formal)')) - Number(b.enLower.includes('(formal)')) ||
          (b.entry.ex?.length ?? 0) - (a.entry.ex?.length ?? 0) ||
          a.entry.i - b.entry.i
      );
      const limit = who === 'you' ? 2 : 3;
      const out: OwnedForm[] = [];
      const seen = new Set<string>();
      for (const { entry } of ranked) {
        if (seen.size >= limit) break;
        const made = generateVerbConjugation(entry, 'franco');
        if (!made) continue;
        const key = normalizeArabic(made.tenses[0].rows[3].arPlain);
        if (seen.has(key)) continue;
        seen.add(key);
        for (const id of tenses) {
          for (const row of made.tenses.find((t) => t.id === id)?.rows ?? []) {
            const [, person, kind] = row.pronoun.match(/^(\w+)(?: (m|f|pl)\.)?/)!;
            if (person.toLowerCase() !== who) continue;
            const not = (willNot || beNot) && id === 'future';
            const label = text.trim().replace(/^i\b/, 'I').replace(/[.!?]+$/, '');
            out.push({
              entry,
              label: (kind ? label.replace(/^(you)/i, `$1 (${kind}.)`) : label) + (tenses.length > 1 ? ` · ${TENSE_NAMES[id]}` : ''),
              ar: not ? `مِش ${row.ar}` : row.ar,
              arPlain: not ? `مش ${row.arPlain}` : row.arPlain,
              ro: not ? `mish ${row.ro}` : row.ro,
              note: entry.e,
              tense: id,
            });
          }
        }
      }
      if (out.length > 0) return out;
    }
    return [];
  }

  /** Rows found by typing the form itself also say what the word means */
  private describeForm(form: OwnedForm): OwnedForm {
    const noun = form.label.replace(/^\S+(?: \((?:m|f|pl)\.\))? /, '');
    const label = form.label === 'plural' ? `${form.entry.e} · plural` : form.label;
    return { ...form, label, note: form.label === 'plural' || form.entry.e.toLowerCase() === noun.toLowerCase() ? undefined : form.entry.e };
  }

  /** رحت / ru7t → "to go · I / you m. · past" */
  private verbFormRows(word: string, isAr: boolean): OwnedForm[] {
    const english = !isAr && this.isEnglishWord(word.toLowerCase());
    if (english) return [];
    const f = this.findVerbForm(word, isAr);
    if (!f?.ar) return [];
    const when = f.label.includes('·') ? ` · ${TENSE_NAMES[f.tense!]}` : '';
    return [f, ...(isAr ? f.alts ?? [] : [])].map((v) => ({
      entry: v.entry,
      label: `${v.who!.join(' / ')}${when}`,
      ar: v.ar!,
      arPlain: v.arPlain!,
      ro: v.ro!,
      note: v.entry.e,
      tense: v.tense,
    }));
  }

  /** Which verb a conjugated form belongs to. Tables are built on first use. */
  findVerbForm = (word: string, isAr: boolean, how: Closeness = 'loose'): VerbForm | null => {
    if (word.length < 3) return null;
    this.verbSteps ??= buildVerbForms(this.items.map((it) => it.entry), this.verbForms);
    while (!this.verbSteps.next().done);
    const f = this.verbForms;
    if (isAr) return f.ar.get(normalizeArabic(word)) ?? null;
    const strict = f.latin.get(normalizeLatin(word)) ?? null;
    return strict || how === 'strict' ? strict : f.loose.get(normalizeLoose(word)) ?? null;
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
    // "you went" is one answer
    if (this.findVerbByEnglish(q).length > 0) return null;

    const seen = new Set<string>();
    const groups: EnglishWordGroup[] = [];
    // "my wife" is one answer, not "my" and "wife"
    const ownedPairs = new Map<string, OwnedForm[]>();
    rawWords.forEach((w, i) => {
      if (!OWNERS.has(w) || !rawWords[i + 1]) return;
      const forms = this.findOwnedByEnglish(`${w} ${rawWords[i + 1]}`);
      if (forms.length === 0) return;
      ownedPairs.set(w, forms);
      seen.add(rawWords[i + 1]);
    });
    for (const w of targetWords) {
      const forms = ownedPairs.get(w);
      if (forms) {
        const noun = rawWords[rawWords.indexOf(w) + 1];
        if (!seen.has(w)) groups.push({ word: `${w} ${noun}`, entries: [], forms: forms.slice(0, 3) });
        seen.add(w);
        continue;
      }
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
      const direct = hits.filter((h) => h.score >= (OWNERS.has(w) ? 980 : 850));
      const dedupEntries = (direct.length > 0 ? direct.slice(0, 3) : hits.slice(0, 1)).map(
        (h) => h.entry
      );
      const via = hits[0]?.matchNote?.startsWith('syn:')
        ? hits[0].matchNote.slice(4).trim()
        : undefined;
      groups.push({ word: w, matchedVia: via, entries: dedupEntries });
    }
    return groups.some((g) => g.entries.length > 0 || g.forms) ? groups : null;
  }

  /**
   * Break down a multi-word Masry/Franco/Arabic phrase OR single affixed word
   * into morphemes and root entries — skipping obvious pure-English queries.
   */
  analyzePhrase(rawQuery: string): PhraseBreakdown | null {
    const q = rawQuery.trim();
    if (!q || q.length < 2) return null;

    const isAr = hasArabic(q);
    const isMulti = /\s/.test(q);
    const isKnownPhrase =
      isMulti &&
      (isAr
        ? this.byArTight.has(normalizeArabic(q).replace(/ /g, ''))
        : this.byPhrase.has(phraseKey(q)));
    if (!isAr && !isKnownPhrase) {
      // A phrase the dictionary answers in English needs no Arabic breakdown
      const sense = normalizeSense(q);
      if (this.items.some((it) => it.enSenses.has(sense) || it.extraSenses.has(sense))) return null;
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

    const breakdown = breakDownPhrase(q, this.findExactStem, this.findVerbForm, this.findPossessed);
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
        } else if (
          qNorm.includes(' ') !== it.arNorm.includes(' ') &&
          it.arNorm.replace(/ /g, '') === qNorm.replace(/ /g, '')
        ) {
          score = 960;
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
      const matchEn = lang !== 'ar';
      const qLower = q.toLowerCase();
      const qNorm = normalizeLatin(q);
      const qLoose = normalizeLoose(q);
      const qSkel = consonantSkeleton(q);
      const qSense = normalizeSense(q);
      const qCompounds = matchEn ? compoundKeys(qSense) : [];
      const qPhrase = phraseKey(q);
      const isMulti = /\s/.test(q);
      const qPhraseSkel = phraseSkeleton(qPhrase);
      const phraseEdits = Math.min(3, Math.floor(qPhrase.length / 4));
      const qPadded = ` ${englishWords(q).join(' ')} `;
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
      // "wife" is an English word here, so a sound-alike (wifi) shouldn't rank as a match
      const isMeaning = matchEn && this.items.some((it) => it.enSenses.has(qSense));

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
        } else if (qCompounds.some((c) => it.enCompounds.has(c))) {
          score = 975;
          matchType = 'exact';
        } else if (matchAr && qNorm && (it.roNorm === qNorm || it.latinForms.has(qNorm))) {
          score = 980;
          matchType = 'exact';
        } else if (matchAr && qLoose && it.latinLooseForms.has(qLoose)) {
          score = isMeaning ? 640 : 910;
          matchType = isMeaning ? 'fuzzy' : 'exact';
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

        // The whole phrase in casual Franco: "sabah el kheir", "kol sana wenta tayeb"
        if (matchAr && qPhrase.length >= (isMulti ? 3 : 5) && (isMulti || it.roNorm.includes(' '))) {
          for (const { key, skel } of it.phraseKeys) {
            const same = key === qPhrase;
            if (same && !skel && key.length < (/^[iea]l\s/i.test(q) ? 3 : 5)) continue;
            if (!same && (qPhraseSkel.length < 2 || skel !== qPhraseSkel)) continue;
            const d = same ? 0 : boundedEditDistance(qPhrase, key, phraseEdits);
            if (d > (qPhraseSkel.length < 3 ? Math.min(1, phraseEdits) : phraseEdits)) continue;
            const s = (same ? 940 : 890 - d * 10) + (it.entry.k === 's' ? 90 : 0);
            if (s > score) {
              score = s;
              matchType = 'exact';
              matchNote = undefined;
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
          if (it.enLower.endsWith('(formal)')) score -= 10;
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
    if (kindFilter === 'all' || kindFilter === 'w') {
      const exact = words.filter((r) => r.matchType === 'exact');
      let forms: OwnedForm[] = [];
      if (!isAr && lang !== 'ar') forms = this.findOwnedByEnglish(q);
      if (!isAr && lang !== 'ar' && kindFilter === 'all' && forms.length === 0) forms = this.findVerbByEnglish(q);
      if (forms.length === 0 && (isAr || lang !== 'en') && !/\s/.test(q) && exact.every((r) => r.score < 960)) {
        const form = isAr || !this.isEnglishWord(q.toLowerCase()) ? this.findOwnedForm(q, isAr, 'near') : null;
        if (form) forms = [this.describeForm(form)];
        const verb = kindFilter === 'all' ? this.verbFormRows(q, isAr) : [];
        if (verb.length > 0) {
          // beity / بيتي is "my house" before "you spent the night", but كتبت is a verb first
          const sure = !isAr && this.findVerbForm(q, false, 'strict') !== null;
          if (form && !sure && !(isOwnedLabel(form) && form.entry.p.endsWith('ة') && isAr)) forms.push(...verb);
          else forms.unshift(...verb);
        }
      }
      // Some are entries of their own (عيلتي, اسمي): those are shown as usual
      const own = new Set(exact.map((r) => normalizeArabic(r.entry.p)));
      // ... and come first
      for (const r of exact) {
        if (forms.length > 1 && !isAr && forms.some((f) => normalizeArabic(f.arPlain) === normalizeArabic(r.entry.p))) {
          seen.add(`${r.entry.p}|${r.entry.e.toLowerCase()}`);
          deduped.push(r);
        }
      }
      for (const form of forms) {
        if (own.has(normalizeArabic(form.arPlain)) && !form.tense) continue;
        deduped.push({ entry: form.entry, score: 1000, matchType: 'exact', form });
      }
    }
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
    const analysis = analyzeWord(token, this.findExactStem, this.findVerbForm, this.findPossessed);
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
