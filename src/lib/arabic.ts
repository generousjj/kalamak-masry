import type { PronunciationStyle, RawEntry } from './types';

const DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640]/g;
const AR_PUNCT_RE = /[^\u0621-\u064A\s]/g;
const ARABIC_CHAR_RE = /[\u0621-\u064A]/;

export function stripDiacritics(text: string): string {
  return text.replace(DIACRITICS_RE, '').trim();
}

export function normalizeArabic(text: string): string {
  return text
    .replace(DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(AR_PUNCT_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeLatin(text: string): string {
  return text
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/[ʔ‘’']/g, '2')
    .replace(/ɧ/g, '7')
    .replace(/š/g, 'sh')
    .replace(/ɣ/g, 'gh')
    .replace(/ž/g, 'j')
    .replace(/ʈ/g, 't')
    .replace(/ȿ/g, 's')
    .replace(/ɖ/g, 'd')
    .replace(/ʐ/g, 'z')
    .replace(/ł/g, 'l')
    .replace(/[āá]/g, 'a')
    .replace(/[īí]/g, 'i')
    .replace(/[ūú]/g, 'u')
    .replace(/[ēé]/g, 'e')
    .replace(/[ōó]/g, 'o')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Loose plain ASCII form with phonetic + vowel folding (c↔k/s, p↔b, v↔f, e↔i, o↔u, ou↔u, q↔k) for forgiving Masry/Franco search */
export function normalizeLoose(text: string): string {
  return normalizeLatin(text)
    .replace(/2/g, '')
    .replace(/3/g, 'a')
    .replace(/7/g, 'h')
    .replace(/5/g, 'kh')
    .replace(/6/g, 't')
    .replace(/8/g, 'gh')
    .replace(/9/g, 's')
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/[cq]/g, 'k')
    .replace(/p/g, 'b')
    .replace(/v/g, 'f')
    .replace(/ou/g, 'u')
    .replace(/ie|ei|ee|y/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/e/g, 'i')
    .replace(/o/g, 'u')
    .replace(/([aiu])h\b/g, '$1')
    .replace(/([a-z])\1+/g, '$1');
}

/** Vowel-stripped consonant skeleton so "biscota", "baskoota", "beskota", and "baskuta" all map to "bskt" */
export function consonantSkeleton(text: string): string {
  return normalizeLoose(text)
    .replace(/sh|ch/g, 'S')
    .replace(/kh/g, 'X')
    .replace(/gh/g, 'G')
    .replace(/j/g, 'g')
    .replace(/[aeiou]/g, '')
    .replace(/([a-zA-Z])\1+/g, '$1');
}

/** Fast bounded Damerau-Levenshtein distance (returns maxDist + 1 early when exceeded) */
export function boundedEditDistance(a: string, b: string, maxDist: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  if (la === 0) return lb;
  if (lb === 0) return la;

  let prev2 = new Array<number>(lb + 1);
  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cb = b.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb) {
        val = Math.min(val, prev2[j - 2] + 1);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev2;
    prev2 = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb];
}

export function hasArabic(text: string): boolean {
  return ARABIC_CHAR_RE.test(text);
}

export function getDisplayArabic(entry: RawEntry, showTashkeel: boolean): string {
  return showTashkeel ? entry.a : entry.p;
}

export function getDisplayPlural(entry: RawEntry, showTashkeel: boolean): string {
  if (!entry.pl) return '';
  return showTashkeel ? entry.pl : stripDiacritics(entry.pl);
}

export function formatPronunciation(
  entry: RawEntry,
  style: PronunciationStyle
): string {
  if (!entry.r) return '';
  if (style === 'franco') return entry.f || entry.r;
  if (style === 'simple') return entry.m || entry.f || entry.r;
  return entry.r;
}

export function formatRawRomanization(
  ro: string | undefined,
  style: PronunciationStyle
): string {
  if (!ro) return '';
  if (style === 'linguistic') return ro;
  let s = ro
    .replace(/ə/g, 'e')
    .replace(/š/g, 'sh')
    .replace(/Š/g, 'Sh')
    .replace(/ɣ/g, 'gh')
    .replace(/Ɣ/g, 'Gh')
    .replace(/ž/g, 'j')
    .replace(/Ž/g, 'J')
    .replace(/x/g, 'kh')
    .replace(/X/g, 'Kh')
    .replace(/ʈ/g, 't')
    .replace(/ȿ/g, 's')
    .replace(/ɖ/g, 'd')
    .replace(/ʐ/g, 'z')
    .replace(/ł/g, 'l')
    .replace(/ā/g, 'aa')
    .replace(/á/g, 'a')
    .replace(/ī/g, 'ee')
    .replace(/í/g, 'i')
    .replace(/ū/g, 'oo')
    .replace(/ú/g, 'u')
    .replace(/ē/g, 'e')
    .replace(/é/g, 'e')
    .replace(/[ōó]/g, 'o');

  if (style === 'franco') {
    s = s.replace(/ʔ/g, '2').replace(/ɧ/g, '7').replace(/[‘’]/g, '2');
  } else {
    s = s
      .replace(/(^|[\s-])3(?=[aeiou])/g, '$1')
      .replace(/3(?=[aeiou])/g, "'")
      .replace(/3/g, 'a')
      .replace(/[ʔ‘’]/g, "'")
      .replace(/ɧ/g, 'h')
      .replace(/(^|[\s-])'/g, '$1')
      .replace(/'([\s,.;!?]|$)/g, '$1');
  }
  return s.replace(/([aeiou])\1{2,}/g, '$1$1').trim();
}

export function tokenizeArabicSentence(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

export function cleanToken(token: string): string {
  return token.replace(/^[^\u0621-\u064A\u064B-\u065F]+|[^\u0621-\u064A\u064B-\u065F]+$/g, '');
}

/**
 * Compare whole phrases regardless of how casual Franco splits and spells them:
 * drops the article (il/el/al, assimilated or not) and all spaces, so
 * "sabah el kheir", "saba7 elkher" and "sabaa7 ilkher" share one key.
 */
export function phraseKey(text: string): string {
  return normalizeLoose(
    normalizeLatin(text.replace(/-l(?=[^aeiouāīūēōáíúéó\s])/g, ' '))
      .replace(/\b2/g, '')
      .replace(/\balla+hu?\b/g, 'alla')
      .replace(/\b([bf])[ie]l(?: |(?=[tdszrn]))/g, '$1i')
      .replace(/q/g, '')
      .replace(/\b[iea]([tdszrn]) (?=\1)/g, '')
      .replace(/\b[iea]([tdszrn])(?=\1)/g, '')
      .replace(/\b[iea]sh ?(?=sh)/g, '')
      .replace(/\b[iea]l(?: |(?=[^aeiou\s]\w{2}))/g, '')
      .replace(/7/g, 'h')
  )
    .replace(/ /g, '')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/(?:sh)+/g, 'sh');
}

/** Consonants of a `phraseKey`, for matching phrases whose vowels are written differently. */
export function phraseSkeleton(key: string): string {
  return key
    .replace(/sh/g, 'S')
    .replace(/kh/g, 'X')
    .replace(/gh/g, 'G')
    .replace(/j/g, 'g')
    .replace(/[aeiou]/g, '')
    .replace(/(.)\1+/g, '$1');
}
