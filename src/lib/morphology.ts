import { hasArabic, normalizeArabic, normalizeLatin, normalizeLoose } from './arabic';
import type { RawEntry } from './types';

/** A conjugated verb form, e.g. ba7ibb → 7abb, "I · present". */
export interface VerbForm {
  entry: RawEntry;
  label: string;
  /** Set for forms from the conjugation tables, so the exact word can be shown */
  tense?: string;
  /** Everyone this spelling serves: رحت is "I" and "you m." */
  who?: string[];
  ar?: string;
  arPlain?: string;
  ro?: string;
  /** Same Arabic spelling, said differently: كتبت is katabt (I) and katabit (she) */
  alts?: VerbForm[];
}

export interface Affix {
  form: string;
  label: string;
  role: 'prefix' | 'suffix';
}

export interface CoreLexeme {
  ar: string;
  fr: string;
  en: string;
}

export interface MorphemeAnalysis {
  original: string;
  stemText: string;
  prefixes: Affix[];
  suffixes: Affix[];
  entry: RawEntry | null;
  core: CoreLexeme | null;
  isAffixed: boolean;
  /** Set when the word is a conjugated verb: who and when */
  verbForm?: string;
}

export interface PhraseBreakdown {
  query: string;
  segments: MorphemeAnalysis[];
  hasUsefulBreakdown: boolean;
}

/**
 * Compact core Egyptian Arabic grammar & high-frequency glue lexicon
 * used when compiling multi-word phrases or stripping affixes from
 * stems that aren't standalone headwords in the ECAV deck.
 */
const CORE_WORDS: { keys: string[]; arKeys: string[]; lex: CoreLexeme }[] = [
  { keys: ['ta7ya', 'te7ya'], arKeys: ['تحيا'], lex: { ar: 'تَحْيا', fr: 'ta7ya', en: 'long live' } },
  { keys: ['kheir', 'kher', 'khair', '5eir'], arKeys: ['خير'], lex: { ar: 'خِير', fr: 'kheer', en: 'good, goodness' } },
  { keys: ['saba7', 'sabah'], arKeys: ['صباح'], lex: { ar: 'صَباح', fr: 'sabaa7', en: 'morning' } },
  { keys: ['feek', 'fik'], arKeys: ['فيك'], lex: { ar: 'فيك', fr: 'feek', en: 'in you' } },
  { keys: ['fel', 'fil'], arKeys: [], lex: { ar: 'في الـ', fr: 'fi -l', en: 'in the' } },
  { keys: ['bel', 'bil'], arKeys: [], lex: { ar: 'بالـ', fr: 'bi -l', en: 'with the, by' } },
  { keys: ['khalas', 'khalaas', '5alas'], arKeys: ['خلاص'], lex: { ar: 'خَلاص', fr: 'khalaas', en: 'enough; okay; done' } },
  { keys: ['ma3rafsh'], arKeys: ['معرفش'], lex: { ar: 'مَعْرَفْش', fr: 'ma3rafsh', en: "I don't know" } },
  { keys: ['ma'], arKeys: [], lex: { ar: 'ما', fr: 'ma', en: 'not (with -sh)' } },
  { keys: ['ma3aya', 'ma3aaya'], arKeys: ['معايا'], lex: { ar: 'مَعايا', fr: 'ma3aaya', en: 'with me' } },
  { keys: ['akhoya', 'akhouya', '2akhuya'], arKeys: ['اخويا'], lex: { ar: 'أَخويا', fr: '2akhooya', en: 'my brother' } },
  { keys: ['gdeed', 'gdid', 'gedid'], arKeys: ['جديد'], lex: { ar: 'جِديد', fr: 'gideed', en: 'new' } },
  { keys: ['il', 'el', 'al'], arKeys: ['ال'], lex: { ar: 'الـ', fr: 'il', en: 'the' } },
  { keys: ['3ala', 'ala'], arKeys: ['علي', 'على'], lex: { ar: 'عَلى', fr: '3ala', en: 'on, upon, at' } },
  { keys: ['mihl', 'mahl', 'mehl'], arKeys: ['مهل'], lex: { ar: 'مِهْل', fr: 'mihl', en: 'ease, slowness, patience' } },
  { keys: ['bita3', 'beta3', 'bta3', 'btaa3'], arKeys: ['بتاع'], lex: { ar: 'بِتاع', fr: 'bitaa3', en: 'of, belonging to (m.)' } },
  { keys: ['bita3t', 'beta3t', 'bita3it', 'bta3t'], arKeys: ['بتاعه', 'بتاعت'], lex: { ar: 'بِتاعة', fr: 'bitaa3it', en: 'of, belonging to (f.)' } },
  { keys: ['bita3at', 'bito3', 'bitu3', 'btoo3'], arKeys: ['بتوع'], lex: { ar: 'بِتوع', fr: 'bitoo3', en: 'of, belonging to (pl.)' } },
  { keys: ['fi', 'fe', 'fii'], arKeys: ['في'], lex: { ar: 'في', fr: 'fi', en: 'in, at' } },
  { keys: ['min', 'men'], arKeys: ['من'], lex: { ar: 'مِن', fr: 'min', en: 'from' } },
  { keys: ['ma3a', 'ma3'], arKeys: ['مع'], lex: { ar: 'مَعَ', fr: 'ma3a', en: 'with' } },
  { keys: ['3and', 'and'], arKeys: ['عند'], lex: { ar: 'عَنْد', fr: '3and', en: 'at; to have' } },
  { keys: ['mish', 'mesh', 'mush'], arKeys: ['مش'], lex: { ar: 'مِش', fr: 'mish', en: 'not' } },
  { keys: ['da', 'dah'], arKeys: ['ده', 'دا'], lex: { ar: 'ده', fr: 'da', en: 'this (m.)' } },
  { keys: ['di', 'dee'], arKeys: ['دي'], lex: { ar: 'دي', fr: 'di', en: 'this (f.)' } },
  { keys: ['dol', 'dool', 'doal'], arKeys: ['دول'], lex: { ar: 'دول', fr: 'dool', en: 'these, those' } },
  { keys: ['elli', 'illi', 'li'], arKeys: ['اللي', 'يلي'], lex: { ar: 'اللي', fr: 'illi', en: 'that, who, which' } },
  { keys: ['ya'], arKeys: ['يا'], lex: { ar: 'يا', fr: 'ya', en: 'oh (addressing someone)' } },
  { keys: ['bas', 'bass'], arKeys: ['بس'], lex: { ar: 'بَسّ', fr: 'bass', en: 'but; only; enough' } },
  { keys: ['kida', 'keda'], arKeys: ['كده', 'كدا'], lex: { ar: 'كِده', fr: 'kida', en: 'like this, so' } },
  { keys: ['kaman', 'kamaan'], arKeys: ['كمان'], lex: { ar: 'كمان', fr: 'kamaan', en: 'also, too' } },
  { keys: ['3ashan', '3alashan', 'ashan', 'alashan'], arKeys: ['عشان', 'علشان'], lex: { ar: 'عَشان', fr: '3ashaan', en: 'because; in order to' } },
  { keys: ['lamma'], arKeys: ['لما'], lex: { ar: 'لَمّا', fr: 'lamma', en: 'when' } },
  { keys: ['izzay', 'ezay', 'izzayy'], arKeys: ['ازاي'], lex: { ar: 'إزّاي', fr: 'izzay', en: 'how' } },
  { keys: ['fen', 'fein', 'feen'], arKeys: ['فين'], lex: { ar: 'فِين', fr: 'feen', en: 'where' } },
  { keys: ['leh', 'le', 'leih'], arKeys: ['ليه'], lex: { ar: 'لِيه', fr: 'leeh', en: 'why' } },
  { keys: ['imta', 'emta'], arKeys: ['امتي', 'امتى'], lex: { ar: 'إمْتى', fr: 'imta', en: 'when' } },
  { keys: ['eh', '2eh', '2eih', 'eih'], arKeys: ['ايه'], lex: { ar: 'إيه', fr: '2eeh', en: 'what' } },
  { keys: ['meen'], arKeys: ['مين'], lex: { ar: 'مين', fr: 'meen', en: 'who' } },
  { keys: ['giddan', 'geddan'], arKeys: ['جدا'], lex: { ar: 'جِدّاً', fr: 'giddan', en: 'very' } },
  { keys: ['khales', 'khalis', '5ales'], arKeys: ['خالص'], lex: { ar: 'خالِص', fr: 'khaalis', en: 'very; at all' } },
  { keys: ['shwayya', 'shwaya', 'shwya'], arKeys: ['شويه'], lex: { ar: 'شُوَيّة', fr: 'shuwayya', en: 'a little, a bit' } },
  { keys: ['kwayyis', 'kwayes', 'kwys'], arKeys: ['كويس'], lex: { ar: 'كُوَيِّس', fr: 'kuwayyis', en: 'good, well' } },
  { keys: ['aywa', '2aywa'], arKeys: ['ايوه', 'ايوا'], lex: { ar: 'أيوه', fr: '2aywa', en: 'yes' } },
  { keys: ['la2', 'la2a', 'laa'], arKeys: ['لا'], lex: { ar: 'لأ', fr: 'la2', en: 'no' } },
  { keys: ['yalla'], arKeys: ['يلا', 'يالله'], lex: { ar: 'يَلّا', fr: 'yalla', en: "let's go, come on" } },
  { keys: ['tayyib', 'tayeb', 'tab'], arKeys: ['طيب', 'طب'], lex: { ar: 'طَيِّب', fr: 'tayyib', en: 'okay, well' } },
  { keys: ['kul', 'kull'], arKeys: ['كل'], lex: { ar: 'كُلّ', fr: 'kull', en: 'every, all' } },
  { keys: ['gheer', 'gher', 'gheir'], arKeys: ['غير'], lex: { ar: 'غِير', fr: 'gheer', en: 'other than, without' } },
  { keys: ['gowa', 'guwwa'], arKeys: ['جوه', 'جوا'], lex: { ar: 'جُوّه', fr: 'guwwa', en: 'inside' } },
  { keys: ['barra'], arKeys: ['بره', 'برا'], lex: { ar: 'بَرّه', fr: 'barra', en: 'outside' } },
  { keys: ['fok', 'fo2', 'foo2'], arKeys: ['فوق'], lex: { ar: 'فُوق', fr: 'foo2', en: 'above, up' } },
  { keys: ['ta7t', 'taht'], arKeys: ['تحت'], lex: { ar: 'تَحْت', fr: 'ta7t', en: 'under, down' } },
  { keys: ['ba3d', 'baad'], arKeys: ['بعد'], lex: { ar: 'بَعْد', fr: 'ba3d', en: 'after' } },
  { keys: ['2abl', 'abl'], arKeys: ['قبل'], lex: { ar: 'قَبْل', fr: '2abl', en: 'before' } },
  { keys: ['aw', '2aw'], arKeys: ['او'], lex: { ar: 'أَوْ', fr: '2aw', en: 'or' } },
  { keys: ['wi', 'wa', 'we'], arKeys: ['و'], lex: { ar: 'و', fr: 'wi', en: 'and' } },
  { keys: ['3ayiz', '3ayez', '3awez', 'ayiz', 'ayez'], arKeys: ['عايز', 'عاوز'], lex: { ar: 'عايِز', fr: '3aayiz', en: 'wanting, want (m.)' } },
  { keys: ['3ayza', '3awza', 'ayza'], arKeys: ['عايزه', 'عاوزه'], lex: { ar: 'عايْزة', fr: '3aayza', en: 'wanting, want (f.)' } },
  { keys: ['3aref', '3arif', 'aref'], arKeys: ['عارف'], lex: { ar: 'عارِف', fr: '3aarif', en: 'knowing, know (m.)' } },
  { keys: ['raye7', 'rayi7'], arKeys: ['رايح'], lex: { ar: 'رايِح', fr: 'raayi7', en: 'going (m.)' } },
  { keys: ['momkin', 'mumkin'], arKeys: ['ممكن'], lex: { ar: 'مُمْكِن', fr: 'mumkin', en: 'possible; can/may' } },
  { keys: ['lazim', 'lazem'], arKeys: ['لازم'], lex: { ar: 'لازِم', fr: 'laazim', en: 'must, have to' } },
  { keys: ['7aga', 'haga'], arKeys: ['حاجه'], lex: { ar: 'حاجة', fr: '7aaga', en: 'thing, something' } },
  { keys: ['wa2t', 'wa3t'], arKeys: ['وقت'], lex: { ar: 'وَقْت', fr: 'wa2t', en: 'time' } },
  { keys: ['shughl', 'shoghl', 'shu3l'], arKeys: ['شغل'], lex: { ar: 'شُغْل', fr: 'shughl', en: 'work, job' } },
  { keys: ['akol', 'akul', '2akol', '2akul', 'akl'], arKeys: ['اكل'], lex: { ar: 'أَكْل', fr: '2akl', en: 'eat / food' } },
  { keys: ['kalam', 'kalaam'], arKeys: ['كلام'], lex: { ar: 'كَلام', fr: 'kalaam', en: 'speech, talk' } },
  { keys: ['kallim', 'kalim'], arKeys: ['كلم'], lex: { ar: 'كَلِّم', fr: 'kallim', en: 'to speak to, call' } },
  { keys: ['sa7b', 'sa7eb', 'saa7ib', 'sahib'], arKeys: ['صاحب'], lex: { ar: 'صاحِب', fr: 'saa7ib', en: 'friend (m.)' } },
  { keys: ['bet', 'beit', 'beet', 'bayt'], arKeys: ['بيت'], lex: { ar: 'بَيْت', fr: 'beet', en: 'house, home' } },
  { keys: ['shanta', 'shanṭa'], arKeys: ['شنطه'], lex: { ar: 'شَنْطَة', fr: 'shanta', en: 'bag' } },
  { keys: ['ra7a', 'raa7a', 'raha'], arKeys: ['راحه'], lex: { ar: 'راحَة', fr: 'raa7a', en: 'comfort, ease' } },
  { keys: ['qalb', '2alb', 'alb'], arKeys: ['قلب'], lex: { ar: 'قَلْب', fr: '2alb', en: 'heart' } },
  { keys: ['nafs'], arKeys: ['نفس'], lex: { ar: 'نَفْس', fr: 'nafs', en: 'self, soul; feel like' } },
  { keys: ['2eed', 'eed', 'id', 'eid'], arKeys: ['ايد'], lex: { ar: 'إيد', fr: '2eed', en: 'hand' } },
  { keys: ['rigl', 'regl'], arKeys: ['رجل'], lex: { ar: 'رِجْل', fr: 'rigl', en: 'leg, foot' } },
  { keys: ['yom', 'yoom', 'yum'], arKeys: ['يوم'], lex: { ar: 'يُوم', fr: 'yoom', en: 'day' } },
  { keys: ['sana'], arKeys: ['سنه'], lex: { ar: 'سَنَة', fr: 'sana', en: 'year' } },
  { keys: ['shwaya'], arKeys: ['شويه'], lex: { ar: 'شُوَيّة', fr: 'shuwayya', en: 'a little' } },
  { keys: ['fiha'], arKeys: ['فيها'], lex: { ar: 'فيها', fr: 'feeha', en: 'in it (f.)' } },
  { keys: ['fih', 'feeh'], arKeys: ['فيه'], lex: { ar: 'فيه', fr: 'feeh', en: 'there is; in him/it' } },
];

const CORE_BY_LATIN = new Map<string, CoreLexeme>();
const CORE_BY_LOOSE = new Map<string, CoreLexeme>();
const CORE_BY_AR = new Map<string, CoreLexeme>();

/** Function words that always beat a same-sounding dictionary word (ya "oh", not "yuck") */
const GLUE = new Set(['يا', 'و', 'في', 'مِن', 'الـ', 'ده', 'دي', 'اللي', 'عَلى', 'صَباح', 'خِير', 'في الـ', 'بالـ']);

for (const item of CORE_WORDS) {
  for (const k of item.keys) {
    // Earlier rows win, so e.g. "min" stays "from" and not "meen"
    const strict = normalizeLatin(k);
    const loose = normalizeLoose(k);
    if (!CORE_BY_LATIN.has(strict)) CORE_BY_LATIN.set(strict, item.lex);
    if (!CORE_BY_LOOSE.has(loose)) CORE_BY_LOOSE.set(loose, item.lex);
  }
  for (const ak of item.arKeys) {
    CORE_BY_AR.set(normalizeArabic(ak), item.lex);
  }
}

interface Rule {
  text: string;
  label: string;
  minStem: number;
  /** Optional replacement appended to stem (e.g. construct -it -> -a/ة) */
  restore?: string;
}

const LATIN_PREFIXES: Rule[] = [
  { text: 'ma', label: 'neg.', minStem: 3 },
  { text: 'm', label: 'neg.', minStem: 4 },
  { text: 'wi', label: 'and', minStem: 3 },
  { text: 'wa', label: 'and', minStem: 3 },
  { text: 'we', label: 'and', minStem: 3 },
  { text: 'w', label: 'and', minStem: 4 },
  { text: 'fa', label: 'so', minStem: 3 },
  { text: 'li', label: 'to/for', minStem: 3 },
  { text: 'la', label: 'to/for', minStem: 3 },
  { text: '7a', label: 'will', minStem: 3 },
  { text: 'ha', label: 'will', minStem: 3 },
  { text: 'ba', label: 'I (pres.)', minStem: 3 },
  { text: 'bti', label: 'you/she (pres.)', minStem: 3 },
  { text: 'bte', label: 'you/she (pres.)', minStem: 3 },
  { text: 'bt', label: 'you/she (pres.)', minStem: 3 },
  { text: 'byi', label: 'he (pres.)', minStem: 3 },
  { text: 'bye', label: 'he (pres.)', minStem: 3 },
  { text: 'by', label: 'he (pres.)', minStem: 3 },
  { text: 'bni', label: 'we (pres.)', minStem: 3 },
  { text: 'bne', label: 'we (pres.)', minStem: 3 },
  { text: 'bn', label: 'we (pres.)', minStem: 3 },
  { text: 'bi', label: 'with / pres.', minStem: 3 },
  { text: 'b', label: 'with / pres.', minStem: 3 },
  { text: 'il', label: 'the', minStem: 2 },
  { text: 'el', label: 'the', minStem: 2 },
  { text: 'al', label: 'the', minStem: 2 },
  // Sun-letter assimilation (ish-shams, id-dunya, it-tarabeza...)
  { text: 'ish', label: 'the', minStem: 3 },
  { text: 'esh', label: 'the', minStem: 3 },
  { text: 'id', label: 'the', minStem: 3 },
  { text: 'it', label: 'the', minStem: 3 },
  { text: 'is', label: 'the', minStem: 3 },
  { text: 'in', label: 'the', minStem: 3 },
  { text: 'ir', label: 'the', minStem: 3 },
  { text: 'iz', label: 'the', minStem: 3 },
];

const LATIN_SUFFIXES: Rule[] = [
  // Verbs only: 2ult-e-lak "I told you"
  { text: 'lak', label: 'to you', minStem: 3 },
  { text: 'lek', label: 'to you', minStem: 3 },
  { text: 'lik', label: 'to you', minStem: 3 },
  { text: 'laha', label: 'to her', minStem: 3 },
  { text: 'luhum', label: 'to them', minStem: 3 },
  { text: 'lohom', label: 'to them', minStem: 3 },
  { text: 'lu', label: 'to him', minStem: 3 },
  { text: 'lo', label: 'to him', minStem: 3 },
  { text: 'li', label: 'to me', minStem: 3 },
  { text: 'sh', label: 'neg.', minStem: 3 },
  { text: 'hum', label: 'their/them', minStem: 2 },
  { text: 'hom', label: 'their/them', minStem: 2 },
  { text: 'kum', label: 'your (pl.)', minStem: 2 },
  { text: 'kom', label: 'your (pl.)', minStem: 2 },
  { text: 'na', label: 'our/us', minStem: 2 },
  { text: 'ni', label: 'me', minStem: 2 },
  { text: 'ha', label: 'her/its', minStem: 2 },
  { text: 'ak', label: 'your (m.)', minStem: 2 },
  { text: 'ek', label: 'your (m.)', minStem: 2 },
  { text: 'ik', label: 'your (f.)', minStem: 2 },
  { text: 'hu', label: 'his/him', minStem: 2 },
  { text: 'uh', label: 'his/him', minStem: 2 },
  { text: 'u', label: 'his/him', minStem: 3 },
  { text: 'o', label: 'his/him', minStem: 3 },
  { text: 'ya', label: 'my', minStem: 2 },
  { text: 'ti', label: 'my (f.)', minStem: 2, restore: 'a' },
  { text: 'i', label: 'my', minStem: 3 },
  { text: 'e', label: 'my', minStem: 4 },
  { text: 'it', label: 'fem.', minStem: 3, restore: 'a' },
  { text: 'et', label: 'fem.', minStem: 3, restore: 'a' },
  { text: 'at', label: 'pl. (f.)', minStem: 3 },
  { text: 'aat', label: 'pl. (f.)', minStem: 3 },
  { text: 'een', label: 'pl. / dual', minStem: 3 },
  { text: 'in', label: 'pl.', minStem: 3 },
  { text: 'en', label: 'dual', minStem: 3 },
];

const AR_PREFIXES: Rule[] = [
  { text: 'وال', label: 'and the', minStem: 2 },
  { text: 'بال', label: 'with the', minStem: 2 },
  { text: 'لل', label: 'to the', minStem: 2 },
  { text: 'فال', label: 'so the', minStem: 2 },
  { text: 'ال', label: 'the', minStem: 2 },
  { text: 'مب', label: 'neg. pres.', minStem: 3 },
  { text: 'مبت', label: 'neg. you/she', minStem: 3 },
  { text: 'مبي', label: 'neg. he', minStem: 3 },
  { text: 'مبن', label: 'neg. we', minStem: 3 },
  { text: 'بت', label: 'you/she (pres.)', minStem: 3 },
  { text: 'بي', label: 'he (pres.)', minStem: 3 },
  { text: 'بن', label: 'we (pres.)', minStem: 3 },
  { text: 'ما', label: 'neg.', minStem: 3 },
  { text: 'م', label: 'neg.', minStem: 3 },
  { text: 'و', label: 'and', minStem: 2 },
  { text: 'ف', label: 'so', minStem: 2 },
  { text: 'ل', label: 'to/for', minStem: 2 },
  { text: 'ب', label: 'with / pres.', minStem: 2 },
  { text: 'ه', label: 'will', minStem: 3 },
  { text: 'ح', label: 'will', minStem: 3 },
];

const AR_SUFFIXES: Rule[] = [
  { text: 'لك', label: 'to you', minStem: 3 },
  { text: 'له', label: 'to him', minStem: 3 },
  { text: 'لي', label: 'to me', minStem: 3 },
  { text: 'لها', label: 'to her', minStem: 3 },
  { text: 'لهم', label: 'to them', minStem: 3 },
  { text: 'هم', label: 'their/them', minStem: 2 },
  { text: 'كم', label: 'your (pl.)', minStem: 2 },
  { text: 'ها', label: 'her/its', minStem: 2 },
  { text: 'نا', label: 'our/us', minStem: 2 },
  { text: 'ني', label: 'me', minStem: 2 },
  { text: 'تك', label: 'your (f. noun)', minStem: 2, restore: 'ه' },
  { text: 'تي', label: 'my (f. noun)', minStem: 2, restore: 'ه' },
  { text: 'ته', label: 'his (f. noun)', minStem: 2, restore: 'ه' },
  { text: 'ش', label: 'neg.', minStem: 3 },
  { text: 'ك', label: 'your', minStem: 2 },
  { text: 'ه', label: 'his/him', minStem: 2 },
  { text: 'ي', label: 'my', minStem: 2 },
  { text: 'ت', label: 'fem.', minStem: 3, restore: 'ه' },
  { text: 'ات', label: 'pl. (f.)', minStem: 2 },
  { text: 'ين', label: 'pl. / dual', minStem: 2 },
];

/** How far a lookup may stray from the typed spelling. */
export type Closeness = 'strict' | 'loose' | 'near';
export type StemLookupFn = (stem: string, isAr: boolean, how?: Closeness) => RawEntry | null;
/** A noun with its owner attached: مراتي → wife + my */
export interface PossessedNoun {
  entry: RawEntry;
  suffix: Affix;
}
export type PossessedLookupFn = (word: string, isAr: boolean, how?: Closeness) => PossessedNoun | null;
export type VerbLookupFn = (word: string, isAr: boolean, how?: Closeness) => VerbForm | null;

const PRONOUN_SUFFIXES = new Set([
  'hum', 'hom', 'kum', 'kom', 'na', 'ni', 'ha', 'ak', 'ek', 'ik', 'hu', 'uh', 'u', 'o',
  'هم', 'كم', 'ها', 'نا', 'ني', 'ك', 'ه',
]);

/** The same endings mean "my/your" on nouns but "me/you" on verbs. */
function objectLabel(label: string): string {
  return label
    .replace(/^your/, 'you')
    .replace(/^my$/, 'me')
    .replace('their/them', 'them')
    .replace('his/him', 'him/it')
    .replace('her/its', 'her/it')
    .replace('our/us', 'us');
}

function lookupCore(stem: string, isAr: boolean, how: Closeness = 'loose'): CoreLexeme | null {
  if (isAr) {
    return CORE_BY_AR.get(normalizeArabic(stem)) || null;
  }
  return (
    CORE_BY_LATIN.get(normalizeLatin(stem)) ||
    (how === 'strict' ? null : CORE_BY_LOOSE.get(normalizeLoose(stem))) ||
    null
  );
}

interface Candidate {
  stem: string;
  prefixes: Affix[];
  suffixes: Affix[];
  entry: RawEntry | null;
  core: CoreLexeme | null;
  verbForm?: string;
  score: number;
}

/**
 * Analyze a single Arabic or Franco/Latin word by testing exact match first,
 * then valid Egyptian Arabic prefix + stem + suffix combinations (including
 * construct-state `t -> a/ة` restoration, `al-` sun assimilation, and `ma-...-sh`).
 */
export function analyzeWord(
  rawToken: string,
  findExact: StemLookupFn,
  findVerb: VerbLookupFn = () => null,
  findPossessed: PossessedLookupFn = () => null
): MorphemeAnalysis {
  const cleaned = rawToken.replace(/^[^\u0621-\u064A\u064B-\u065Fa-zA-Z0-9ʔɧšɣžʈȿɖʐł]+|[^\u0621-\u064A\u064B-\u065Fa-zA-Z0-9ʔɧšɣžʈȿɖʐł]+$/g, '');
  const isAr = hasArabic(cleaned);
  if (!cleaned) {
    return { original: rawToken, stemText: '', prefixes: [], suffixes: [], entry: null, core: null, isAffixed: false };
  }

  const normWord = isAr ? normalizeArabic(cleaned) : normalizeLatin(cleaned).replace(/\s+/g, '');

  const whole = (entry: RawEntry | null, core: CoreLexeme | null, verb?: VerbForm): MorphemeAnalysis => ({
    original: cleaned,
    stemText: entry ? entry.a : core!.ar,
    prefixes: [],
    suffixes: [],
    entry,
    core,
    isAffixed: Boolean(verb),
    verbForm: verb?.label,
  });

  // 1) The whole word: exact spellings first (dictionary, core table, conjugated verbs), then loose
  for (const how of ['strict', 'loose'] as const) {
    const entry = findExact(normWord, isAr, how);
    const core = lookupCore(normWord, isAr, how);
    if (entry && !(core && GLUE.has(core.ar))) return whole(entry, core);
    if (core) return whole(null, core);
    // Before verbs: ابني is "my son" far more often than "build!"
    const owned = findPossessed(normWord, isAr, how);
    if (owned) return { ...whole(owned.entry, null), suffixes: [owned.suffix], isAffixed: true };
    const verb = findVerb(normWord, isAr, how);
    if (verb) return whole(verb.entry, null, verb);
  }

  const ownedNear = isAr ? null : findPossessed(normWord, isAr, 'near');
  if (ownedNear) return { ...whole(ownedNear.entry, null), suffixes: [ownedNear.suffix], isAffixed: true };

  // 2) Generate affix-stripped candidates (up to 2 prefixes + 2 suffixes)
  const prefixRules = isAr ? AR_PREFIXES : LATIN_PREFIXES;
  const suffixRules = isAr ? AR_SUFFIXES : LATIN_SUFFIXES;
  const candidates: Candidate[] = [];

  const testStem = (stemRaw: string, prefixes: Affix[], suffixes: Affix[]) => {
    if (stemRaw.length < 2) return;
    if (prefixes.length > 0 && suffixes.length === 0) {
      const owned = findPossessed(stemRaw, isAr);
      if (owned) {
        candidates.push({
          stem: owned.entry.a,
          prefixes,
          suffixes: [owned.suffix],
          entry: owned.entry,
          core: null,
          score: 130 + stemRaw.length * 10 - prefixes.length * 16,
        });
      }
    }
    // Also check un-doubled initial letter after sun-letter assimilation (e.g. ish+shughl or is+sana)
    const variants = [stemRaw];
    if (!isAr && stemRaw.length >= 4 && stemRaw[0] === stemRaw[1]) {
      variants.push(stemRaw.slice(1));
    }
    if (!isAr && stemRaw.startsWith('sh') && prefixes.some((p) => p.label === 'the')) {
      variants.push(stemRaw);
    }

    // "-ya" (my) only follows a vowel: ma3aaya, not tahya
    if (suffixes.some((s) => s.form === 'ya') && !/[aeiou]$/.test(stemRaw)) return;

    // Conjugated verb + object or "and": ba7ibb-ak, wi-raa7
    if (
      stemRaw.length >= 3 &&
      suffixes.every((s) => PRONOUN_SUFFIXES.has(s.form) || s.label.startsWith('to ')) &&
      prefixes.every((p) => p.label === 'and' || p.label === 'so')
    ) {
      // Long endings add a linking vowel: ba7ibb-a-ha
      const linked = !isAr && suffixes.some((s) => /^(?:ha|na|hum|hom|kum|kom|l.*)$/.test(s.form));
      const hit =
        (linked && /[aeiou]$/.test(stemRaw) ? findVerb(stemRaw.slice(0, -1), isAr) : null) ??
        findVerb(stemRaw, isAr);
      if (hit) {
        candidates.push({
          stem: hit.entry.a,
          prefixes,
          suffixes: suffixes.map((s) => ({ ...s, label: objectLabel(s.label) })),
          entry: hit.entry,
          core: null,
          verbForm: hit.label,
          score: 130 + stemRaw.length * 10 - (prefixes.length + suffixes.length) * 16,
        });
      }
    }

    if (suffixes.some((s) => s.label.startsWith('to '))) return;

    for (const v of variants) {
      const entry = findExact(v, isAr);
      const core = lookupCore(v, isAr);
      if (!entry && !core) continue;

      const affixCount = prefixes.length + suffixes.length;
      // Prefer real dictionary matches, shorter affix chains, and longer matched stems
      let score = (entry ? 120 : 100) + v.length * 10 - affixCount * 16;
      // Bonus for matched ma-...-sh negation pair
      const hasMa = prefixes.some((p) => p.label.startsWith('neg.'));
      const hasSh = suffixes.some((s) => s.label === 'neg.');
      if (hasMa && hasSh) score += 28;
      if (hasSh && !hasMa) score -= 24;
      // Slight penalty if single-letter prefix left a tiny stem
      if (v.length === 2 && !core) score -= 18;
      // Bonus for feminine construct restoration hit
      if (entry && suffixRules.some((r) => r.restore && suffixes.some((s) => s.form === r.text))) {
        score += 8;
      }

      candidates.push({
        stem: entry ? entry.a : core!.ar,
        prefixes,
        suffixes,
        entry,
        core,
        score,
      });
    }
  };

  // Single-level and two-level prefix/suffix combinations
  const prefixStates: { rest: string; list: Affix[] }[] = [{ rest: normWord, list: [] }];
  for (const p of prefixRules) {
    if (normWord.startsWith(p.text) && normWord.length - p.text.length >= p.minStem) {
      const rest = normWord.slice(p.text.length);
      prefixStates.push({ rest, list: [{ form: p.text, label: p.label, role: 'prefix' }] });
      // Allow stripping `il-` or present marker after `wi-`/`fa-`/`li-`/`ma-`
      if (['wi', 'wa', 'fa', 'li', 'ma', 'و', 'ف', 'ل', 'ما'].includes(p.text)) {
        for (const p2 of prefixRules) {
          if (p2.text === p.text) continue;
          if (rest.startsWith(p2.text) && rest.length - p2.text.length >= p2.minStem) {
            prefixStates.push({
              rest: rest.slice(p2.text.length),
              list: [
                { form: p.text, label: p.label, role: 'prefix' },
                { form: p2.text, label: p2.label, role: 'prefix' },
              ],
            });
          }
        }
      }
    }
  }

  for (const ps of prefixStates) {
    // Prefix only
    if (ps.list.length > 0) testStem(ps.rest, ps.list, []);

    // Suffix (and optional 2nd suffix like -it + -ak or -ha + -sh)
    for (const s of suffixRules) {
      if (ps.rest.endsWith(s.text) && ps.rest.length - s.text.length >= s.minStem) {
        const base = ps.rest.slice(0, -s.text.length);
        const sfx: Affix = { form: s.text, label: s.label, role: 'suffix' };
        testStem(base + (s.restore || ''), ps.list, [sfx]);
        if (s.restore) testStem(base, ps.list, [sfx]);

        // Allow peeling a second suffix (e.g. -sh after pronoun, or construct -it/-et after pronoun peeled)
        if (s.text === 'sh' || s.text === 'ش') {
          for (const s2 of suffixRules) {
            if (s2.text === s.text) continue;
            if (base.endsWith(s2.text) && base.length - s2.text.length >= s2.minStem) {
              const base2 = base.slice(0, -s2.text.length);
              const sfx2: Affix = { form: s2.text, label: s2.label, role: 'suffix' };
              testStem(base2 + (s2.restore || ''), ps.list, [sfx2, sfx]);
            }
          }
        } else if (['ak', 'ek', 'ik', 'ha', 'na', 'ni', 'hum', 'hom', 'kum', 'kom', 'u', 'o', 'uh', 'i', 'ك', 'ها', 'نا', 'ني', 'هم', 'كم', 'ه', 'ي'].includes(s.text)) {
          for (const s2 of suffixRules) {
            if (!s2.restore) continue;
            if (base.endsWith(s2.text) && base.length - s2.text.length >= s2.minStem) {
              const base2 = base.slice(0, -s2.text.length);
              testStem(base2 + s2.restore, ps.list, [sfx]);
            }
          }
        }
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];

  if (best) {
    return {
      original: cleaned,
      stemText: best.stem,
      prefixes: best.prefixes,
      suffixes: best.suffixes,
      entry: best.entry,
      core: best.core,
      isAffixed: best.prefixes.length > 0 || best.suffixes.length > 0,
      verbForm: best.verbForm,
    };
  }

  // 3) Last resort: same consonants, one vowel off (floos / filoos)
  const near = findExact(normWord, isAr, 'near');
  if (near) return whole(near, null);

  return {
    original: cleaned,
    stemText: cleaned,
    prefixes: [],
    suffixes: [],
    entry: null,
    core: null,
    isAffixed: false,
  };
}

/**
 * Compile a multi-word phrase (or single affixed word) into a clean Pleco-style breakdown.
 * Uses longest-span exact matching first so known idioms stay together.
 */
export function breakDownPhrase(
  rawQuery: string,
  findExact: StemLookupFn,
  findVerb?: VerbLookupFn,
  findPossessed?: PossessedLookupFn
): PhraseBreakdown {
  const q = rawQuery.trim();
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return { query: q, segments: [], hasUsefulBreakdown: false };
  }

  // Handle hyphenated single input like "il-bet" or "ma-bakolsh" gracefully
  const segments: MorphemeAnalysis[] = [];
  let idx = 0;

  while (idx < tokens.length) {
    // Only try multi-word spans when there are 3+ tokens, or 2 tokens that aren't the full query
    let matchedSpan = false;
    const maxLen = Math.min(3, tokens.length - idx);
    for (let len = maxLen; len >= 2; len--) {
      if (len === tokens.length) continue; // full-query exact hits already sit in main results
      const span = tokens.slice(idx, idx + len).join(' ');
      const isAr = hasArabic(span);
      const norm = isAr ? normalizeArabic(span) : normalizeLatin(span);
      const entry = findExact(norm, isAr);
      if (entry) {
        segments.push({
          original: span,
          stemText: entry.a,
          prefixes: [],
          suffixes: [],
          entry,
          core: null,
          isAffixed: false,
        });
        idx += len;
        matchedSpan = true;
        break;
      }
    }

    if (!matchedSpan) {
      const tok = tokens[idx].replace(/-/g, '');
      segments.push(analyzeWord(tok, findExact, findVerb, findPossessed));
      idx += 1;
    }
  }

  const recognized = segments.filter((s) => s.entry || s.core).length;
  const anyAffixed = segments.some((s) => s.isAffixed);
  const isMultiWord = tokens.length >= 2;

  return {
    query: q,
    segments,
    hasUsefulBreakdown:
      (isMultiWord && recognized >= 1) || (!isMultiWord && anyAffixed && recognized === 1),
  };
}
