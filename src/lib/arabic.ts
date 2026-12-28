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

/** Loose plain ASCII form with vowel folding (e↔i, o↔u) and silent trailing -ah for forgiving Masry/Franco search */
export function normalizeLoose(text: string): string {
  return normalizeLatin(text)
    .replace(/2/g, '')
    .replace(/3/g, 'a')
    .replace(/7/g, 'h')
    .replace(/5/g, 'kh')
    .replace(/6/g, 't')
    .replace(/8/g, 'gh')
    .replace(/9/g, 's')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/e/g, 'i')
    .replace(/o/g, 'u')
    .replace(/([aiu])h\b/g, '$1')
    .replace(/([a-z])\1+/g, '$1');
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
