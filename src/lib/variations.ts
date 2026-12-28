import { formatRawRomanization, stripDiacritics } from './arabic';
import type { PronunciationStyle, RawEntry } from './types';

export interface VariationItem {
  label: string;
  ar: string;
  arPlain: string;
  ro: string;
  group: 'possessive' | 'number';
  isDeckPlural?: boolean;
}

export interface WordVariations {
  possessives: VariationItem[];
  numbers: VariationItem[];
  totalCount: number;
}

const EXCLUDED_TOPICS = new Set([
  4,  // Names
  33, // Personality
  38, // Language
  39, // Countries and Nationalities
  40, // Egypt
  41, // Greater Cairo
  43, // Weather
  46, // Colors
  48, // Quantity
  49, // Numbers
  51, // Pronouns
  52, // Question Words
  53, // Adverbs
  54, // Conjunctions
  55, // Prepositions
  56, // Verbs
  57, // Adjectives
]);

const EXCLUDED_GRAMMAR_TAGS = new Set([
  'pl.', 'pl', 'dual', 'invar.', 'coll.', 'coll', 'f. or pl.',
]);

const OBVIOUS_ADJECTIVE_GLOSSES = new Set([
  'alive', 'dead', 'married', 'single', 'divorced', 'engaged', 'pregnant',
  'delicious', 'tasty', 'yummy', 'sweet', 'sour', 'spicy', 'salty', 'bitter',
  'big', 'large', 'small', 'little', 'tiny', 'huge', 'tall', 'short', 'long',
  'good', 'bad', 'great', 'nice', 'fine', 'okay', 'well', 'happy', 'sad', 'angry',
  'old', 'young', 'new', 'hot', 'cold', 'warm', 'cool', 'wet', 'dry',
  'clean', 'dirty', 'full', 'empty', 'busy', 'tired', 'hungry', 'thirsty',
  'fast', 'quick', 'slow', 'hard', 'soft', 'easy', 'difficult', 'heavy', 'light',
  'ready', 'free', 'open', 'closed', 'right', 'wrong', 'true', 'false',
  'beautiful', 'pretty', 'ugly', 'handsome', 'cute', 'cheap', 'expensive',
  'rich', 'poor', 'strong', 'weak', 'sick', 'ill', 'healthy', 'loud', 'quiet',
  'early', 'late', 'near', 'far', 'same', 'different', 'important', 'famous',
  'crazy', 'smart', 'clever', 'stupid', 'funny', 'polite', 'rude', 'kind',
  'broken', 'lost', 'sure', 'sorry', 'afraid', 'scared', 'excited', 'bored',
  'fresh', 'raw', 'ripe', 'rotten', 'fat', 'thin', 'skinny', 'thick', 'drunk',
  'fried', 'furnished', 'can',
]);

/** High-frequency countable Masry nouns that lack a `pl` field in the source Anki deck */
const EXTRA_COUNTABLE_KEYS = new Set([
  'عربيه', 'صاحبه', 'ساعه', 'دقيقه', 'مره', 'اخت', 'اخ', 'اب', 'ام',
  'خاله', 'عمه', 'عم', 'خال', 'سنه', 'شهر', 'اسبوع', 'يوم', 'ليله',
  'كلمه', 'جمله', 'حرف', 'عياده', 'روايه', 'هوايه', 'واحه', 'ضفضعه',
]);

/** Curated exact Cairene construct stems for high-frequency irregular nouns */
const IRREGULAR_OVERRIDES: Record<string, {
  stemAr: string;
  stemRo: string;
  myAr: string;
  myRo: string;
  dualAr: string;
  dualRo: string;
  /** Optional override for consonant-initial suffix stem (e.g. shortened ā before CC) */
  consStemRo?: string;
  /** Optional override for -i/-ak/-ik/-u suffix style */
  vowelSuffix?: boolean;
}> = {
  'اب': {
    stemAr: 'أبو',
    stemRo: 'ʔabū',
    myAr: 'أبويا',
    myRo: 'ʔabūya',
    dualAr: 'أبيْن',
    dualRo: 'ʔabēn',
  },
  'اخ': {
    stemAr: 'أخو',
    stemRo: 'ʔaxū',
    myAr: 'أخويا',
    myRo: 'ʔaxūya',
    dualAr: 'أخويْن',
    dualRo: 'ʔaxawēn',
  },
  'اداه': {
    stemAr: 'أدات',
    stemRo: 'ʔadāt',
    consStemRo: 'ʔadat',
    myAr: 'أداتي',
    myRo: 'ʔadāti',
    dualAr: 'أداتيْن',
    dualRo: 'ʔadatēn',
    vowelSuffix: true,
  },
  'قناه': {
    stemAr: 'قنات',
    stemRo: 'qanāt',
    consStemRo: 'qanat',
    myAr: 'قناتي',
    myRo: 'qanāti',
    dualAr: 'قناتيْن',
    dualRo: 'qanatēn',
    vowelSuffix: true,
  },
  'مباراه': {
    stemAr: 'مُبارات',
    stemRo: 'mubarāt',
    consStemRo: 'mubarat',
    myAr: 'مُباراتي',
    myRo: 'mubarāti',
    dualAr: 'مُباراتيْن',
    dualRo: 'mubaratēn',
    vowelSuffix: true,
  },
  'وفاه': {
    stemAr: 'وَفات',
    stemRo: 'wafāt',
    consStemRo: 'wafat',
    myAr: 'وَفاتي',
    myRo: 'wafāti',
    dualAr: 'وَفاتيْن',
    dualRo: 'wafatēn',
    vowelSuffix: true,
  },
};

const SHORT_VOWELS = new Set(['a', 'á', 'i', 'í', 'u', 'ú', 'e', 'é', 'o', 'ə']);
const LONG_VOWELS = new Set(['ā', 'ī', 'ū', 'ē', 'ō']);
const ALL_VOWELS = new Set([...SHORT_VOWELS, ...LONG_VOWELS]);

const SHORTEN_LONG: Record<string, string> = {
  ā: 'a',
  ī: 'i',
  ū: 'u',
  ē: 'e',
  ō: 'o',
};

function isVowel(ch: string | undefined): boolean {
  return Boolean(ch && ALL_VOWELS.has(ch));
}

function isLongVowel(ch: string | undefined): boolean {
  return Boolean(ch && LONG_VOWELS.has(ch));
}

function stripAccent(s: string): string {
  return s
    .replace(/á/g, 'a')
    .replace(/í/g, 'i')
    .replace(/ú/g, 'u')
    .replace(/é/g, 'e')
    .replace(/ó/g, 'o');
}

function shortenFinalLongVowel(s: string): string {
  // Shorten a long vowel in the final VC syllable when followed by a consonant cluster (e.g. kitāb + ha -> kitabha, bēt + na -> betna)
  const chars = Array.from(s);
  if (chars.length >= 2 && isLongVowel(chars[chars.length - 2]) && !isVowel(chars[chars.length - 1])) {
    chars[chars.length - 2] = SHORTEN_LONG[chars[chars.length - 2]] || chars[chars.length - 2];
    return chars.join('');
  }
  return s;
}

function shortenPreStress(s: string): string {
  // Shorten long vowels before stressed -ēn / -it- (e.g. kitāb -> kitabēn, xāla -> xalitha / xaltēn)
  return s.replace(/[āīūēō]/g, (m) => SHORTEN_LONG[m] || m);
}

/** Drop unstressed short i/u in open final syllable before vowel-initial suffix (ȿāɧib + i -> ȿāɧbi) */
function applySyncope(ro: string): string {
  const chars = Array.from(ro);
  const len = chars.length;
  if (len < 4) return ro;
  const last = chars[len - 1];
  const penult = chars[len - 2];
  const prev = chars[len - 3];
  if (!isVowel(last) && (penult === 'i' || penult === 'u') && !isVowel(prev)) {
    const prevPrev = chars[len - 4];
    if (prevPrev && isVowel(prevPrev)) {
      chars.splice(len - 2, 1);
      return chars.join('');
    }
  }
  return ro;
}

function dropFinalShortVowel(s: string): string {
  return s.replace(/[aá]$/, '');
}

function endsWithCC(s: string): boolean {
  const chars = Array.from(s);
  if (chars.length < 2) return false;
  return !isVowel(chars[chars.length - 1]) && !isVowel(chars[chars.length - 2]);
}

/** Preserve shadda (U+0651) so geminate nouns like أُمّ keep doubled consonants (أُمّي) */
function trimTrailingDiacritics(ar: string): string {
  return ar.replace(/[\u064B-\u0650\u0652-\u065F\u0670]+$/g, '');
}

function normalizeForOverride(ar: string): string {
  return stripDiacritics(ar)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

function isSimpleEligibleNoun(entry: RawEntry): boolean {
  if (entry.k !== 'w') return false;
  if (!entry.r) return false;
  if (EXCLUDED_TOPICS.has(entry.t)) return false;
  if (entry.g?.some((g) => EXCLUDED_GRAMMAR_TAGS.has(g.toLowerCase().trim()))) return false;

  const ar = entry.p.trim();
  const enRaw = entry.e.trim();
  const en = enRaw.toLowerCase();
  const ro = entry.r.trim();

  // Single word only (no spaces, slashes, blanks, brackets, hyphens, or comma-separated alternatives)
  if (!ar || /[\s/()_,—–-]/.test(ar)) return false;
  if (/[\s/,()[\]-]/.test(ro)) return false;
  if (en.startsWith('to ') || en.startsWith('very ') || en.startsWith('(')) return false;

  // Skip proper nouns (capitalized English gloss) and definite-article entries (الغرْدقة, etc.)
  if (/^[A-Z]/.test(enRaw)) return false;
  if (ar.startsWith('ال') && ar.length >= 4) return false;

  const firstGloss = en.split(/[,;/]/)[0].replace(/\([^)]*\)/g, '').replace(/^(a|an)\s+/, '').trim();
  if (OBVIOUS_ADJECTIVE_GLOSSES.has(firstGloss)) return false;
  if (/\b(adj|adv|prep|conj)\b/.test(en)) return false;

  // Skip source-deck Arabic/romanization shadda mismatches (e.g. قُريِّب paired with ʔarīb)
  if (entry.a.includes('ّ') && !/(.)\1/.test(ro)) return false;

  if (ar.length < 2) return false;

  // Strict trust gate: only show variations when the dictionary confirms it is a countable noun
  // (has a single-word plural field) or it is in our curated high-frequency Masry noun list.
  const normKey = normalizeForOverride(ar);
  const firstPl = entry.pl ? entry.pl.split(/[،,/]/)[0].trim() : '';
  const hasRealPlural = Boolean(firstPl && entry.plr && !/\s/.test(firstPl));
  if (!hasRealPlural && !EXTRA_COUNTABLE_KEYS.has(normKey)) {
    return false;
  }

  return true;
}

const IRREGULAR_EN_PLURALS: Record<string, string> = {
  child: 'children',
  man: 'men',
  'young man': 'young men',
  woman: 'women',
  person: 'people',
  people: 'people',
  wife: 'wives',
  knife: 'knives',
  life: 'lives',
  shelf: 'shelves',
  wolf: 'wolves',
  leaf: 'leaves',
  half: 'halves',
  foot: 'feet',
  tooth: 'teeth',
  mouse: 'mice',
  goose: 'geese',
  sheep: 'sheep',
  deer: 'deer',
  fish: 'fish',
  potato: 'potatoes',
  tomato: 'tomatoes',
};

function getShortEnglishLabel(en: string): string {
  // Strip parentheticals BEFORE splitting on commas so "(Catholic, Orthodox)" never breaks parens
  const cleaned = en
    .replace(/\([^)]*\)/g, '')
    .split(/[,;/]/)[0]
    .replace(/^(a|an|the)\s+/i, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.length <= 3 ? cleaned : words.slice(0, 3).join(' ');
}

function pluralizeEnglish(phrase: string): string {
  if (!phrase) return phrase;
  const lower = phrase.toLowerCase();
  if (IRREGULAR_EN_PLURALS[lower]) return IRREGULAR_EN_PLURALS[lower];
  const parts = phrase.split(/\s+/);
  const last = parts[parts.length - 1];
  const lastLower = last.toLowerCase();
  if (IRREGULAR_EN_PLURALS[lastLower]) {
    parts[parts.length - 1] = IRREGULAR_EN_PLURALS[lastLower];
    return parts.join(' ');
  }
  if (/[^aeiou]y$/i.test(last)) parts[parts.length - 1] = last.slice(0, -1) + 'ies';
  else if (/(s|sh|ch|x|z)$/i.test(last)) parts[parts.length - 1] = last + 'es';
  else if (!last.endsWith('s')) parts[parts.length - 1] = last + 's';
  return parts.join(' ');
}

function makeItem(
  label: string,
  ar: string,
  ro: string,
  group: 'possessive' | 'number',
  style: PronunciationStyle,
  isDeckPlural = false
): VariationItem {
  return {
    label,
    ar,
    arPlain: stripDiacritics(ar),
    ro: formatRawRomanization(ro, style),
    group,
    isDeckPlural,
  };
}

/** Attach standard Cairene possessive suffixes to a consonant-final noun stem */
function buildConsonantSuffixes(
  arBase: string,
  roBase: string,
  enLabel: string,
  style: PronunciationStyle,
  isPlural = false
): VariationItem[] {
  const roClean = stripAccent(roBase);
  const roVowelStem = applySyncope(roClean);
  const roConsStem = shortenFinalLongVowel(roClean);
  const clusterCC = endsWithCC(roConsStem);
  const ep = clusterCC ? 'ə' : '';

  const arClean = trimTrailingDiacritics(arBase);
  const arVowelStem =
    roVowelStem !== roClean
      ? arClean.replace(/[\u0650\u064F](?=[\u0621-\u064A]$)/, '\u0652')
      : arClean;

  if (isPlural) {
    return [makeItem(`their ${enLabel}`, `${arClean}هم`, `${roConsStem}${ep}hum`, 'number', style)];
  }

  return [
    makeItem(`my ${enLabel}`, `${arVowelStem}ي`, `${roVowelStem}i`, 'possessive', style),
    makeItem(`your (m.) ${enLabel}`, `${arVowelStem}\u064Eك`, `${roVowelStem}ak`, 'possessive', style),
    makeItem(`your (f.) ${enLabel}`, `${arVowelStem}\u0650ك`, `${roVowelStem}ik`, 'possessive', style),
    makeItem(`his ${enLabel}`, `${arVowelStem}\u064Fه`, `${roVowelStem}u`, 'possessive', style),
    makeItem(`her ${enLabel}`, `${arClean}ها`, `${roConsStem}${ep}ha`, 'possessive', style),
    makeItem(`our ${enLabel}`, `${arClean}نا`, `${roConsStem}${ep}na`, 'possessive', style),
    makeItem(`your (pl.) ${enLabel}`, `${arClean}كو`, `${roConsStem}${ep}ku`, 'possessive', style),
    makeItem(`their ${enLabel}`, `${arClean}هم`, `${roConsStem}${ep}hum`, 'possessive', style),
  ];
}

/**
 * Generate verified Cairene Egyptian Arabic noun variations (possessives, dual,
 * and dictionary-sourced plural + possessed plural). Returns null when unsure
 * so we never display fabricated or doubtful forms.
 */
export function generateNounVariations(
  entry: RawEntry,
  style: PronunciationStyle
): WordVariations | null {
  if (!isSimpleEligibleNoun(entry)) return null;

  const arRaw = entry.a.trim();
  const arPlain = entry.p.trim();
  const roRaw = entry.r!.trim();
  const roClean = stripAccent(roRaw);
  const enShort = getShortEnglishLabel(entry.e);
  if (!enShort) return null;
  const enPlural = pluralizeEnglish(enShort);

  const overrideKey = normalizeForOverride(arPlain);
  const override = IRREGULAR_OVERRIDES[overrideKey];
  const hasNoPlTag = Boolean(entry.g?.some((g) => g.toLowerCase().trim() === 'no pl.'));
  const showDual = !hasNoPlTag;

  let possessives: VariationItem[] = [];
  const numbers: VariationItem[] = [];

  if (override) {
    if (override.vowelSuffix) {
      const cRo = override.consStemRo || override.stemRo;
      possessives = [
        makeItem(`my ${enShort}`, override.myAr, override.myRo, 'possessive', style),
        makeItem(`your (m.) ${enShort}`, `${override.stemAr}\u064Eك`, `${override.stemRo}ak`, 'possessive', style),
        makeItem(`your (f.) ${enShort}`, `${override.stemAr}\u0650ك`, `${override.stemRo}ik`, 'possessive', style),
        makeItem(`his ${enShort}`, `${override.stemAr}\u064Fه`, `${override.stemRo}u`, 'possessive', style),
        makeItem(`her ${enShort}`, `${override.stemAr}ها`, `${cRo}ha`, 'possessive', style),
        makeItem(`our ${enShort}`, `${override.stemAr}نا`, `${cRo}na`, 'possessive', style),
        makeItem(`your (pl.) ${enShort}`, `${override.stemAr}كو`, `${cRo}ku`, 'possessive', style),
        makeItem(`their ${enShort}`, `${override.stemAr}هم`, `${cRo}hum`, 'possessive', style),
      ];
    } else {
      possessives = [
        makeItem(`my ${enShort}`, override.myAr, override.myRo, 'possessive', style),
        makeItem(`your (m.) ${enShort}`, `${override.stemAr}ك`, `${override.stemRo}k`, 'possessive', style),
        makeItem(`your (f.) ${enShort}`, `${override.stemAr}كي`, `${override.stemRo}ki`, 'possessive', style),
        makeItem(`his ${enShort}`, `${override.stemAr}ه`, `${override.stemRo}h`, 'possessive', style),
        makeItem(`her ${enShort}`, `${override.stemAr}ها`, `${override.stemRo}ha`, 'possessive', style),
        makeItem(`our ${enShort}`, `${override.stemAr}نا`, `${override.stemRo}na`, 'possessive', style),
        makeItem(`your (pl.) ${enShort}`, `${override.stemAr}كو`, `${override.stemRo}ku`, 'possessive', style),
        makeItem(`their ${enShort}`, `${override.stemAr}هم`, `${override.stemRo}hum`, 'possessive', style),
      ];
    }
    if (showDual) {
      numbers.push(makeItem(`2 ${enPlural}`, override.dualAr, override.dualRo, 'number', style));
    }
  } else if (arPlain.endsWith('ة') && /[aá]$/.test(roRaw)) {
    const arStem = trimTrailingDiacritics(arRaw).replace(/ة$/, 'ت');
    const roNoA = dropFinalShortVowel(roClean);
    const isCluster = endsWithCC(roNoA);

    if (roNoA.endsWith('iyy')) {
      // -iyya nouns (عربية 3arabíyya -> 3arabiyti / 3arabiyyitha / 3arabiyyitēn)
      const shortStem = roNoA.slice(0, -1) + 't';
      const fullStem = `${roNoA}it`;
      possessives = [
        makeItem(`my ${enShort}`, `${arStem}ي`, `${shortStem}i`, 'possessive', style),
        makeItem(`your (m.) ${enShort}`, `${arStem}\u064Eك`, `${shortStem}ak`, 'possessive', style),
        makeItem(`your (f.) ${enShort}`, `${arStem}\u0650ك`, `${shortStem}ik`, 'possessive', style),
        makeItem(`his ${enShort}`, `${arStem}\u064Fه`, `${shortStem}u`, 'possessive', style),
        makeItem(`her ${enShort}`, `${arStem}ها`, `${fullStem}ha`, 'possessive', style),
        makeItem(`our ${enShort}`, `${arStem}نا`, `${fullStem}na`, 'possessive', style),
        makeItem(`your (pl.) ${enShort}`, `${arStem}كو`, `${fullStem}ku`, 'possessive', style),
        makeItem(`their ${enShort}`, `${arStem}هم`, `${fullStem}hum`, 'possessive', style),
      ];
      if (showDual) {
        numbers.push(makeItem(`2 ${enPlural}`, `${arStem}يْن`, `${shortenPreStress(roNoA)}itēn`, 'number', style));
      }
    } else if (isCluster) {
      // Cluster or geminate before -a (šánʈa, ȿáɧba, ɧálla): keep -it- before all suffixes & dual
      const vStem = `${roNoA}it`;
      possessives = [
        makeItem(`my ${enShort}`, `${arStem}\u0650ي`, `${vStem}i`, 'possessive', style),
        makeItem(`your (m.) ${enShort}`, `${arStem}\u064Eك`, `${vStem}ak`, 'possessive', style),
        makeItem(`your (f.) ${enShort}`, `${arStem}\u0650ك`, `${vStem}ik`, 'possessive', style),
        makeItem(`his ${enShort}`, `${arStem}\u064Fه`, `${vStem}u`, 'possessive', style),
        makeItem(`her ${enShort}`, `${arStem}ها`, `${vStem}ha`, 'possessive', style),
        makeItem(`our ${enShort}`, `${arStem}نا`, `${vStem}na`, 'possessive', style),
        makeItem(`your (pl.) ${enShort}`, `${arStem}كو`, `${vStem}ku`, 'possessive', style),
        makeItem(`their ${enShort}`, `${arStem}هم`, `${vStem}hum`, 'possessive', style),
      ];
      if (showDual) {
        numbers.push(makeItem(`2 ${enPlural}`, `${arStem}يْن`, `${shortenPreStress(roNoA)}itēn`, 'number', style));
      }
    } else {
      // VC + a (xāla -> xalti / xalitha / xaltēn; barīza -> barizti / barizitha / bariztēn)
      const roShort = shortenPreStress(roNoA);
      const vStem = `${roShort}t`;
      const cStem = `${roShort}it`;
      possessives = [
        makeItem(`my ${enShort}`, `${arStem}ي`, `${vStem}i`, 'possessive', style),
        makeItem(`your (m.) ${enShort}`, `${arStem}\u064Eك`, `${vStem}ak`, 'possessive', style),
        makeItem(`your (f.) ${enShort}`, `${arStem}\u0650ك`, `${vStem}ik`, 'possessive', style),
        makeItem(`his ${enShort}`, `${arStem}\u064Fه`, `${vStem}u`, 'possessive', style),
        makeItem(`her ${enShort}`, `${arStem}ها`, `${cStem}ha`, 'possessive', style),
        makeItem(`our ${enShort}`, `${arStem}نا`, `${cStem}na`, 'possessive', style),
        makeItem(`your (pl.) ${enShort}`, `${arStem}كو`, `${cStem}ku`, 'possessive', style),
        makeItem(`their ${enShort}`, `${arStem}هم`, `${cStem}hum`, 'possessive', style),
      ];
      if (showDual) {
        numbers.push(makeItem(`2 ${enPlural}`, `${arStem}يْن`, `${roShort}tēn`, 'number', style));
      }
    }
  } else if (isVowel(Array.from(roClean)[roClean.length - 1])) {
    return null;
  } else {
    possessives = buildConsonantSuffixes(arRaw, roRaw, enShort, style, false);
    if (showDual) {
      const arDualBase = trimTrailingDiacritics(arRaw);
      const roDualBase = shortenPreStress(applySyncope(roClean));
      const arDualDisplay =
        applySyncope(roClean) !== roClean
          ? arDualBase.replace(/[\u0650\u064F](?=[\u0621-\u064A]$)/, '\u0652')
          : arDualBase;
      numbers.push(makeItem(`2 ${enPlural}`, `${arDualDisplay}يْن`, `${roDualBase}ēn`, 'number', style));
    }
  }

  // Only include plural forms when the source dictionary provides a clean, verified plural
  if (entry.pl && entry.plr) {
    const firstPlAr = entry.pl.split(/[،,/]/)[0].trim();
    const firstPlRo = entry.plr.split(/[،,/]/)[0].trim();
    const hasMalformedCluster = /[^aāáeēéiīíoōóuūúə]{3,}/i.test(firstPlRo);
    if (firstPlAr && firstPlRo && !/\s/.test(firstPlAr) && !/\s/.test(firstPlRo) && !hasMalformedCluster) {
      const sameAsDual = numbers.some((n) => n.arPlain === stripDiacritics(firstPlAr));
      if (!sameAsDual) {
        numbers.push(makeItem('plural', firstPlAr, firstPlRo, 'number', style, true));
      }
      const plRoClean = stripAccent(firstPlRo);
      if (!isVowel(Array.from(plRoClean)[plRoClean.length - 1])) {
        numbers.push(
          ...buildConsonantSuffixes(firstPlAr, firstPlRo, enPlural, style, true)
        );
      }
    }
  }

  return {
    possessives,
    numbers,
    totalCount: possessives.length + numbers.length,
  };
}
