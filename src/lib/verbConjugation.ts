import { formatRawRomanization, stripDiacritics } from './arabic';
import type { PronunciationStyle, RawEntry } from './types';

export type VerbTenseId = 'past' | 'present' | 'future' | 'negPast' | 'negPres' | 'imperative';

export interface ConjugationRow {
  pronoun: string;
  ar: string;
  arPlain: string;
  ro: string;
}

export interface VerbConjugation {
  tenses: {
    id: VerbTenseId;
    label: string;
    note: string;
    rows: ConjugationRow[];
  }[];
  totalForms: number;
  patternLabel: string;
}

interface RawRow {
  p: string;
  ar: string;
  ro: string;
}

interface FullParadigm {
  patternLabel: string;
  past: RawRow[];
  present: RawRow[];
  future: RawRow[];
  negPast: RawRow[];
  negPres: RawRow[];
  imperative: RawRow[];
}

const P_ALL = [
  'I (أنا)',
  'you m. (إنت)',
  'you f. (إنتي)',
  'he (هو)',
  'she (هي)',
  'we (إحنا)',
  'you pl. (إنتو)',
  'they (هم)',
] as const;

const P_IMP = ['you m. (إنت)', 'you f. (إنتي)', 'you pl. (إنتو)'] as const;

function stripStress(s: string): string {
  return s
    .replace(/á/g, 'a')
    .replace(/í/g, 'i')
    .replace(/ú/g, 'u')
    .replace(/é/g, 'e')
    .replace(/ó/g, 'o');
}

function lengthenFinal(s: string): string {
  return stripStress(s)
    .replace(/a$/, 'ā')
    .replace(/i$/, 'ī')
    .replace(/u$/, 'ū')
    .replace(/e$/, 'ē')
    .replace(/o$/, 'ō');
}

function trimEndDiacritics(ar: string): string {
  return ar.replace(/[\u064B-\u0650\u0652-\u065F\u0670]+$/g, '');
}

/** Extract bare Arabic consonant letters (preserving shadda positions separately) */
function arLetters(ar: string): string[] {
  return Array.from(stripDiacritics(ar).replace(/\s+/g, ''));
}

function negatePast(rows: RawRow[]): RawRow[] {
  // Cairene ma-…-š past negation:
  // - consonant-final -t -> -tiš (ma-katábtiš, ma-šúftiš)
  // - vowel-final (-a/-i/-u) -> lengthen vowel + š (ma-katabnāš, ma-katabtūš, ma-katabūš, ma-katabtīš)
  // - otherwise -> + š (ma-kátabš, ma-kátabitš -> ma-katabítš)
  return rows.map((r, idx) => {
    const arBase = trimEndDiacritics(r.ar);
    const roBase = stripStress(r.ro);
    // In Cairo Masry, ما- elides the prosthetic اِ- / i- on Forms V, VII, VIII, X (e.g. ماستنيتش / mastannētiš)
    const arElided = /^ا[\u064E\u0650]?/.test(arBase) && /^i[^aeiouāīūēō]/.test(roBase)
      ? arBase.replace(/^ا[\u064B-\u0652]?/, '')
      : arBase;
    const roElided = /^i[^aeiouāīūēō]/.test(roBase) && /^ا/.test(arBase)
      ? roBase.slice(1)
      : roBase;
    let negAr = `ما${arElided}ش`;
    let negRo = `ma${roElided}š`;
    if (idx === 0 || idx === 1) {
      // I / you m.: ends in -t -> -tiš (e.g. katabt -> makatábtiš)
      if (roElided.endsWith('t')) {
        negAr = `ما${arElided}\u0650ش`;
        negRo = `ma${roElided}iš`;
      }
    } else if (idx === 2) {
      // you f.: -ti -> -tīš
      negAr = `ما${arElided}ش`;
      negRo = `ma${lengthenFinal(roElided)}š`;
    } else if (idx === 5) {
      // we: -na -> -nāš
      negAr = `ما${arElided}ش`;
      negRo = `ma${lengthenFinal(roElided)}š`;
    } else if (idx === 6 || idx === 7) {
      // you pl. / they: -tu/-u -> -tūš/-ūš (drop silent alif in Arabic spelling when joining ش)
      negAr = `ما${arElided.replace(/ا$/, '')}ش`;
      negRo = `ma${lengthenFinal(roElided)}š`;
    } else if (idx === 3 && /[aiu]$/.test(roElided)) {
      negAr = `ما${arElided.replace(/ى$/, 'ا')}ش`;
      negRo = `ma${lengthenFinal(roElided)}š`;
    } else if (/([^aeiouāīūēō])\1$/.test(roElided)) {
      negAr = `ما${arElided}\u0650ش`;
      negRo = `ma${roElided}iš`;
    }
    return { p: r.p, ar: negAr, ro: negRo };
  });
}

function negatePres(rows: RawRow[]): RawRow[] {
  return rows.map((r, idx) => {
    const arBase = trimEndDiacritics(r.ar);
    const roBase = stripStress(r.ro);
    if (idx === 2 || idx === 6 || idx === 7) {
      return {
        p: r.p,
        ar: `ما${arBase.replace(/ا$/, '')}ش`,
        ro: `ma${lengthenFinal(roBase)}š`,
      };
    }
    if (/[aiu]$/.test(roBase)) {
      return {
        p: r.p,
        ar: `ما${arBase.replace(/ى$/, 'ا')}ش`,
        ro: `ma${lengthenFinal(roBase)}š`,
      };
    }
    // Geminate-final stems (e.g. baɧibb, barudd, bašimm) take epenthetic -i- before -š in Cairo
    if (/([^aeiouāīūēō])\1$/.test(roBase)) {
      return {
        p: r.p,
        ar: `ما${arBase}\u0650ش`,
        ro: `ma${roBase}iš`,
      };
    }
    return { p: r.p, ar: `ما${arBase}ش`, ro: `ma${roBase}š` };
  });
}

function makeFutureFromPresent(rows: RawRow[]): RawRow[] {
  // Pure Cairene future: هـ (ha-) + subjunctive (strip b-/bi- from present), negated with مِش هـ
  // Note: present 1sg ba- -> ha-, 2/3fs bit- -> hat-, 3ms bi- -> hay-, 1pl bin- -> han-
  return rows.map((r) => {
    const ar = r.ar.replace(/^ب/, 'ه');
    const ro = r.ro.replace(/^b/, 'h');
    return { p: r.p, ar, ro };
  });
}

function buildRows(
  past: [string, string][],
  present: [string, string][],
  imperative: [string, string][],
  patternLabel: string,
  futureOverride?: [string, string][],
  negPastOverride?: [string, string][],
  negPresOverride?: [string, string][]
): FullParadigm {
  const pastRows = past.map(([ar, ro], i) => ({ p: P_ALL[i], ar, ro }));
  const presRows = present.map(([ar, ro], i) => ({ p: P_ALL[i], ar, ro }));
  const impRows = imperative.map(([ar, ro], i) => ({ p: P_IMP[i], ar, ro }));
  const futRows = futureOverride
    ? futureOverride.map(([ar, ro], i) => ({ p: P_ALL[i], ar, ro }))
    : makeFutureFromPresent(presRows);
  const negPastRows = negPastOverride
    ? negPastOverride.map(([ar, ro], i) => ({ p: P_ALL[i], ar, ro }))
    : negatePast(pastRows);
  const negPresRows = negPresOverride
    ? negPresOverride.map(([ar, ro], i) => ({ p: P_ALL[i], ar, ro }))
    : negatePres(presRows);
  return {
    patternLabel,
    past: pastRows,
    present: presRows,
    future: futRows,
    negPast: negPastRows,
    negPres: negPresRows,
    imperative: impRows,
  };
}

/** Curated exact Cairene paradigms for high-frequency irregular & core verbs */
const CURATED_VERBS: Record<string, FullParadigm> = {
  // جِه (to come)
  جه: buildRows(
    [
      ['جيت', 'gēt'],
      ['جيت', 'gēt'],
      ['جيتي', 'gēti'],
      ['جِه', 'gih'],
      ['جَت', 'gat'],
      ['جينا', 'gēna'],
      ['جيتو', 'gētu'],
      ['جُم', 'gum'],
    ],
    [
      ['باجي', 'bāgi'],
      ['بِتيجي', 'bitīgi'],
      ['بِتيجي', 'bitīgi'],
      ['بِييجي', 'biyīgi'],
      ['بِتيجي', 'bitīgi'],
      ['بِنيجي', 'binīgi'],
      ['بِتيجو', 'bitīgu'],
      ['بِييجو', 'biyīgu'],
    ],
    [
      ['تَعالى', 'ta3āla'],
      ['تَعالي', 'ta3āli'],
      ['تَعالو', 'ta3ālu'],
    ],
    'Irregular · Cairene',
    undefined,
    [
      ['ماجيتِش', 'magētiš'],
      ['ماجيتِش', 'magētiš'],
      ['ماجيتيش', 'magētīš'],
      ['ماجاش', 'magāš'],
      ['ماجَتْش', 'magátš'],
      ['ماجيناش', 'magēnāš'],
      ['ماجيتوش', 'magētūš'],
      ['ماجُمْش', 'magúmš'],
    ]
  ),
  // إدّى (to give)
  ادي: buildRows(
    [
      ['إدّيت', 'iddēt'],
      ['إدّيت', 'iddēt'],
      ['إدّيتي', 'iddēti'],
      ['إدّى', 'ídda'],
      ['إدِّت', 'íddit'],
      ['إدّينا', 'iddēna'],
      ['إدّيتو', 'iddētu'],
      ['إدّو', 'íddu'],
    ],
    [
      ['بَدّي', 'báddi'],
      ['بِتِدّي', 'bitíddi'],
      ['بِتِدّي', 'bitíddi'],
      ['بِيِدّي', 'biyíddi'],
      ['بِتِدّي', 'bitíddi'],
      ['بِنِدّي', 'biníddi'],
      ['بِتِدّو', 'bitíddu'],
      ['بِيِدّو', 'biyíddu'],
    ],
    [
      ['إدّي', 'íddi'],
      ['إدّي', 'íddi'],
      ['إدّو', 'íddu'],
    ],
    'Irregular · Cairene',
    undefined,
    [
      ['مادّيتِش', 'maddētiš'],
      ['مادّيتِش', 'maddētiš'],
      ['مادّيتيش', 'maddētīš'],
      ['مادّاش', 'maddāš'],
      ['مادِّتْش', 'maddítš'],
      ['مادّيناش', 'maddēnāš'],
      ['مادّيتوش', 'maddētūš'],
      ['مادّوش', 'maddūš'],
    ]
  ),
  // أكل / كل (to eat)
  اكل: buildRows(
    [
      ['كَلْت', 'kalt'],
      ['كَلْت', 'kalt'],
      ['كَلْتي', 'kálti'],
      ['كَل', 'kal'],
      ['كَلِت', 'kálit'],
      ['كَلْنا', 'kálna'],
      ['كَلْتو', 'káltu'],
      ['كَلُو', 'kálu'],
    ],
    [
      ['باكُل', 'bākul'],
      ['بِتاكُل', 'bitākul'],
      ['بِتاكْلي', 'bitākli'],
      ['بِياكُل', 'biyākul'],
      ['بِتاكُل', 'bitākul'],
      ['بِناكُل', 'binākul'],
      ['بِتاكْلو', 'bitāklu'],
      ['بِياكْلو', 'biyāklu'],
    ],
    [
      ['كُل', 'kul'],
      ['كُلي', 'kúli'],
      ['كُلو', 'kúlu'],
    ],
    'Irregular · Cairene'
  ),
  // أخد / خد (to take)
  اخد: buildRows(
    [
      ['خَدْت', 'xadt'],
      ['خَدْت', 'xadt'],
      ['خَدْتي', 'xádti'],
      ['خَد', 'xad'],
      ['خَدِت', 'xádit'],
      ['خَدْنا', 'xádna'],
      ['خَدْتو', 'xádtu'],
      ['خَدُو', 'xádu'],
    ],
    [
      ['باخُد', 'bāxud'],
      ['بِتاخُد', 'bitāxud'],
      ['بِتاخْدي', 'bitāxdi'],
      ['بِياخُد', 'biyāxud'],
      ['بِتاخُد', 'bitāxud'],
      ['بِناخُد', 'bināxud'],
      ['بِتاخْدو', 'bitāxdu'],
      ['بِياخْدو', 'biyāxdu'],
    ],
    [
      ['خُد', 'xud'],
      ['خُدي', 'xúdi'],
      ['خُدو', 'xúdu'],
    ],
    'Irregular · Cairene'
  ),
  // وِقِف (to stand / stop)
  وقف: buildRows(
    [
      ['وِقِفْت', 'wiʔíft'],
      ['وِقِفْت', 'wiʔíft'],
      ['وِقِفْتي', 'wiʔífti'],
      ['وِقِف', 'wíʔif'],
      ['وِقْفِت', 'wíʔfit'],
      ['وِقِفْنا', 'wiʔífna'],
      ['وِقِفْتو', 'wiʔíftu'],
      ['وِقْفو', 'wíʔfu'],
    ],
    [
      ['بَأَقَف', 'báʔaf'],
      ['بِتُقَف', 'bitúʔaf'],
      ['بِتُقَفي', 'bitúʔafi'],
      ['بِيُقَف', 'biyúʔaf'],
      ['بِتُقَف', 'bitúʔaf'],
      ['بِنُقَف', 'binúʔaf'],
      ['بِتُقَفو', 'bitúʔafu'],
      ['بِيُقَفو', 'biyúʔafu'],
    ],
    [
      ['أُقَف', 'ʔúʔaf'],
      ['أُقَفي', 'ʔúʔafi'],
      ['أُقَفو', 'ʔúʔafu'],
    ],
    'Irregular · Cairene'
  ),
  // وِقِع (to fall)
  وقع: buildRows(
    [
      ['وِقِعْت', 'wiʔí3t'],
      ['وِقِعْت', 'wiʔí3t'],
      ['وِقِعْتي', 'wiʔí3ti'],
      ['وِقِع', 'wíʔi3'],
      ['وِقْعِت', 'wíʔ3it'],
      ['وِقِعْنا', 'wiʔí3na'],
      ['وِقِعْتو', 'wiʔí3tu'],
      ['وِقْعو', 'wíʔ3u'],
    ],
    [
      ['بَأَقَع', 'báʔa3'],
      ['بِتُقَع', 'bitúʔa3'],
      ['بِتُقَعي', 'bitúʔa3i'],
      ['بِيُقَع', 'biyúʔa3'],
      ['بِتُقَع', 'bitúʔa3'],
      ['بِنُقَع', 'binúʔa3'],
      ['بِتُقَعو', 'bitúʔa3u'],
      ['بِيُقَعو', 'biyúʔa3u'],
    ],
    [
      ['أُقَع', 'ʔúʔa3'],
      ['أُقَعي', 'ʔúʔa3i'],
      ['أُقَعو', 'ʔúʔa3u'],
    ],
    'Irregular · Cairene'
  ),
  // اِسْتنّى (to wait)
  استني: buildRows(
    [
      ['اِسْتَنّيت', 'istannēt'],
      ['اِسْتَنّيت', 'istannēt'],
      ['اِسْتَنّيتي', 'istannēti'],
      ['اِسْتَنّى', 'istánna'],
      ['اِسْتَنِّت', 'istánnit'],
      ['اِسْتَنّينا', 'istannēna'],
      ['اِسْتَنّيتو', 'istannētu'],
      ['اِسْتَنّو', 'istánnu'],
    ],
    [
      ['بَسْتَنّى', 'bastánna'],
      ['بِتِسْتَنّى', 'bitistánna'],
      ['بِتِسْتَنّي', 'bitistánni'],
      ['بِيِسْتَنّى', 'biyistánna'],
      ['بِتِسْتَنّى', 'bitistánna'],
      ['بِنِسْتَنّى', 'binistánna'],
      ['بِتِسْتَنّو', 'bitistánnu'],
      ['بِيِسْتَنّو', 'biyistánnu'],
    ],
    [
      ['اِسْتَنّى', 'istánna'],
      ['اِسْتَنّي', 'istánni'],
      ['اِسْتَنّو', 'istánnu'],
    ],
    'Form X (var.) · Cairene'
  ),
};

CURATED_VERBS['كل'] = CURATED_VERBS['اكل'];
CURATED_VERBS['خد'] = CURATED_VERBS['اخد'];

/** Confirmed imperfect vowels for high-frequency Form I geminate (doubled) verbs */
const GEMINATE_IMP_VOWEL: Record<string, { v: 'i' | 'u' | 'a'; vAr: string }> = {
  حب: { v: 'i', vAr: '\u0650' },
  شم: { v: 'i', vAr: '\u0650' },
  رن: { v: 'i', vAr: '\u0650' },
  هد: { v: 'i', vAr: '\u0650' },
  خس: { v: 'i', vAr: '\u0650' },
  شد: { v: 'i', vAr: '\u0650' },
  عد: { v: 'i', vAr: '\u0650' },
  لف: { v: 'i', vAr: '\u0650' },
  مد: { v: 'i', vAr: '\u0650' },
  حس: { v: 'i', vAr: '\u0650' },
  رد: { v: 'u', vAr: '\u064F' },
  زق: { v: 'u', vAr: '\u064F' },
  دق: { v: 'u', vAr: '\u064F' },
  عض: { v: 'u', vAr: '\u064F' },
  كح: { v: 'u', vAr: '\u064F' },
  بص: { v: 'u', vAr: '\u064F' },
  خش: { v: 'u', vAr: '\u064F' },
  فك: { v: 'u', vAr: '\u064F' },
  شك: { v: 'u', vAr: '\u064F' },
  نط: { v: 'u', vAr: '\u064F' },
};

function normKey(ar: string): string {
  return stripDiacritics(ar)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

function buildSoundFormI(
  ar: string,
  ro: string,
  pastStyle: 'a' | 'i',
  impVowel: 'a' | 'i' | 'u',
  label: string
): FullParadigm | null {
  const letters = arLetters(ar);
  if (letters.length !== 3) return null;
  if (ar.includes('ّ')) return null; // guard against mislabeled Form II (e.g. خلِّف)
  const [c1, c2, c3] = letters;
  const roClean = stripStress(ro);
  // Match CVCVC (e.g. bala3, simi3, tabax, daras, libis)
  const m = roClean.match(/^([^aeiouāīūēō]+)([aiu])([^aeiouāīūēō]+)([aiu])([^aeiouāīūēō]+)$/);
  if (!m) return null;
  const [, r1, pv1, r2, pv2, r3] = m;

  const pV1Ar = pastStyle === 'i' ? '\u0650' : '\u064E';
  const pV2Ar = pastStyle === 'i' ? '\u0650' : '\u064E';
  const impVAr = impVowel === 'u' ? '\u064F' : impVowel === 'i' ? '\u0650' : '\u064E';
  const impPrefAr = impVowel === 'u' ? '\u064F' : '\u0650';
  const impPrefRo = impVowel === 'u' ? 'u' : 'i';

  // 3fs & 3pl past: CiCiC undergoes unstressed i-syncope (sím3it, nízlit); CaCaC keeps a (kátabit)
  const past3fsAr =
    pastStyle === 'i'
      ? `${c1}${pV1Ar}${c2}\u0652${c3}\u0650ت`
      : `${c1}${pV1Ar}${c2}${pV2Ar}${c3}\u0650ت`;
  const past3fsRo =
    pastStyle === 'i' ? `${r1}${pv1}${r2}${r3}it` : `${r1}${pv1}${r2}${pv2}${r3}it`;
  const past3plAr =
    pastStyle === 'i'
      ? `${c1}${pV1Ar}${c2}\u0652${c3}و`
      : `${c1}${pV1Ar}${c2}${pV2Ar}${c3}و`;
  const past3plRo =
    pastStyle === 'i' ? `${r1}${pv1}${r2}${r3}u` : `${r1}${pv1}${r2}${pv2}${r3}u`;

  const pastStemAr = `${c1}${pV1Ar}${c2}${pV2Ar}${c3}`;
  const pastStemRo = `${r1}${pv1}${r2}${pv2}${r3}`;

  const impStemAr = `${c1}\u0652${c2}${impVAr}${c3}`;
  const impStemRo = `${r1}${r2}${impVowel}${r3}`;

  // Note: for 2fs/2pl/3pl of yiCCvC, Cairo keeps the vowel (`yíktibu`, `tísma3i`, `yíʈbuxu`)
  const past: [string, string][] = [
    [`${pastStemAr}\u0652ت`, `${pastStemRo}t`],
    [`${pastStemAr}\u0652ت`, `${pastStemRo}t`],
    [`${pastStemAr}\u0652تي`, `${pastStemRo}ti`],
    [pastStemAr, pastStemRo],
    [past3fsAr, past3fsRo],
    [`${pastStemAr}\u0652نا`, `${pastStemRo}na`],
    [`${pastStemAr}\u0652تو`, `${pastStemRo}tu`],
    [past3plAr, past3plRo],
  ];

  const present: [string, string][] = [
    [`بَ${impStemAr}`, `ba${impStemRo}`],
    [`بِتِ${impStemAr}`, `biti${impStemRo}`],
    [`بِتِ${impStemAr}ي`, `biti${impStemRo}i`],
    [`بِيِ${impStemAr}`, `biyi${impStemRo}`],
    [`بِتِ${impStemAr}`, `biti${impStemRo}`],
    [`بِنِ${impStemAr}`, `bini${impStemRo}`],
    [`بِتِ${impStemAr}و`, `biti${impStemRo}u`],
    [`بِيِ${impStemAr}و`, `biyi${impStemRo}u`],
  ];

  const future: [string, string][] = [
    [`هَ${impStemAr}`, `ha${impStemRo}`],
    [`هَتِ${impStemAr}`, `hati${impStemRo}`],
    [`هَتِ${impStemAr}ي`, `hati${impStemRo}i`],
    [`هَيِ${impStemAr}`, `hayi${impStemRo}`],
    [`هَتِ${impStemAr}`, `hati${impStemRo}`],
    [`هَنِ${impStemAr}`, `hani${impStemRo}`],
    [`هَتِ${impStemAr}و`, `hati${impStemRo}u`],
    [`هَيِ${impStemAr}و`, `hayi${impStemRo}u`],
  ];

  const imperative: [string, string][] = [
    [`ا${impPrefAr}${impStemAr}`, `${impPrefRo}${impStemRo}`],
    [`ا${impPrefAr}${impStemAr}ي`, `${impPrefRo}${impStemRo}i`],
    [`ا${impPrefAr}${impStemAr}و`, `${impPrefRo}${impStemRo}u`],
  ];

  return buildRows(past, present, imperative, label, future);
}

function buildHollowFormI(
  ar: string,
  ro: string,
  shortPast: 'u' | 'i',
  longPres: 'ū' | 'ī' | 'ā',
  label: string
): FullParadigm | null {
  const letters = arLetters(ar);
  if (letters.length !== 3 || letters[1] !== 'ا') return null;
  const [c1, , c3] = letters;
  const roClean = stripStress(ro);
  const m = roClean.match(/^([^aeiouāīūēō]+)ā([^aeiouāīūēō]+)$/);
  if (!m) return null;
  const [, r1, r3] = m;

  const pShortAr = shortPast === 'u' ? '\u064F' : '\u0650';
  const presMidAr = longPres === 'ū' ? 'و' : longPres === 'ī' ? 'ي' : 'ا';

  const past: [string, string][] = [
    [`${c1}${pShortAr}${c3}\u0652ت`, `${r1}${shortPast}${r3}t`],
    [`${c1}${pShortAr}${c3}\u0652ت`, `${r1}${shortPast}${r3}t`],
    [`${c1}${pShortAr}${c3}\u0652تي`, `${r1}${shortPast}${r3}ti`],
    [`${c1}ا${c3}`, `${r1}ā${r3}`],
    [`${c1}ا${c3}\u0650ت`, `${r1}ā${r3}it`],
    [`${c1}${pShortAr}${c3}\u0652نا`, `${r1}${shortPast}${r3}na`],
    [`${c1}${pShortAr}${c3}\u0652تو`, `${r1}${shortPast}${r3}tu`],
    [`${c1}ا${c3}و`, `${r1}ā${r3}u`],
  ];

  const stemAr = `${c1}${presMidAr}${c3}`;
  const stemRo = `${r1}${longPres}${r3}`;

  const present: [string, string][] = [
    [`بَ${stemAr}`, `ba${stemRo}`],
    [`بِتْ${stemAr}`, `bit${stemRo}`],
    [`بِتْ${stemAr}ي`, `bit${stemRo}i`],
    [`بِيْ${stemAr}`, `biy${stemRo}`],
    [`بِتْ${stemAr}`, `bit${stemRo}`],
    [`بِنْ${stemAr}`, `bin${stemRo}`],
    [`بِتْ${stemAr}و`, `bit${stemRo}u`],
    [`بِيْ${stemAr}و`, `biy${stemRo}u`],
  ];

  const imperative: [string, string][] = [
    [stemAr, stemRo],
    [`${stemAr}ي`, `${stemRo}i`],
    [`${stemAr}و`, `${stemRo}u`],
  ];

  return buildRows(past, present, imperative, label);
}

function buildGeminateFormI(ar: string, ro: string, key: string): FullParadigm | null {
  const info = GEMINATE_IMP_VOWEL[key];
  if (!info) return null;
  const letters = arLetters(ar);
  if (letters.length !== 2) return null;
  const [c1, c2] = letters;
  const roClean = stripStress(ro);
  const m = roClean.match(/^([^aeiouāīūēō]+)a([^aeiouāīūēō])\2$/);
  if (!m) return null;
  const [, r1, r2] = m;

  const past: [string, string][] = [
    [`${c1}\u064E${c2}\u0651يت`, `${r1}a${r2}${r2}ēt`],
    [`${c1}\u064E${c2}\u0651يت`, `${r1}a${r2}${r2}ēt`],
    [`${c1}\u064E${c2}\u0651يتي`, `${r1}a${r2}${r2}ēti`],
    [`${c1}\u064E${c2}\u0651`, `${r1}a${r2}${r2}`],
    [`${c1}\u064E${c2}\u0651\u0650ت`, `${r1}a${r2}${r2}it`],
    [`${c1}\u064E${c2}\u0651ينا`, `${r1}a${r2}${r2}ēna`],
    [`${c1}\u064E${c2}\u0651يتو`, `${r1}a${r2}${r2}ētu`],
    [`${c1}\u064E${c2}\u0651و`, `${r1}a${r2}${r2}u`],
  ];

  const stemAr = `${c1}${info.vAr}${c2}\u0651`;
  const stemRo = `${r1}${info.v}${r2}${r2}`;

  const present: [string, string][] = [
    [`بَ${stemAr}`, `ba${stemRo}`],
    [`بِتْ${stemAr}`, `bit${stemRo}`],
    [`بِتْ${stemAr}ي`, `bit${stemRo}i`],
    [`بِيْ${stemAr}`, `biy${stemRo}`],
    [`بِتْ${stemAr}`, `bit${stemRo}`],
    [`بِنْ${stemAr}`, `bin${stemRo}`],
    [`بِتْ${stemAr}و`, `bit${stemRo}u`],
    [`بِيْ${stemAr}و`, `biy${stemRo}u`],
  ];

  const imperative: [string, string][] = [
    [stemAr, stemRo],
    [`${stemAr}ي`, `${stemRo}i`],
    [`${stemAr}و`, `${stemRo}u`],
  ];

  return buildRows(past, present, imperative, 'Form I · Doubled');
}

function buildDefectiveFormI(
  ar: string,
  ro: string,
  past1Ro: 'ē' | 'ī',
  presEnd: 'i' | 'a',
  past3msArEnd: 'ى' | 'ي' | 'ا',
  label: string
): FullParadigm | null {
  const letters = arLetters(ar);
  if (letters.length !== 3) return null;
  if (!/[ىاي]$/.test(letters[2])) return null;
  const [c1, c2] = letters;
  const roClean = stripStress(ro);
  const m = roClean.match(/^([^aeiouāīūēō]+)([ai])([^aeiouāīūēō]+)([ai])$/);
  if (!m) return null;
  const [, r1, pv1, r2] = m;

  const pV1Ar = pv1 === 'i' ? '\u0650' : '\u064E';
  const past1Ar = `${c1}${pV1Ar}${c2}ي`;
  const past1BaseRo = `${r1}${pv1}${r2}${past1Ro}`;

  const past3msAr = `${c1}${pV1Ar}${c2}${past3msArEnd}`;
  const past3fsAr = `${c1}${pV1Ar}${c2}\u0650ت`;
  const past3plAr = `${c1}${pV1Ar}${c2}و`;

  const impEndAr = presEnd === 'i' ? 'ي' : 'ى';
  const impStemAr = `${c1}\u0652${c2}${impEndAr}`;
  const impStemRo = `${r1}${r2}${presEnd}`;

  const past: [string, string][] = [
    [`${past1Ar}ت`, `${past1BaseRo}t`],
    [`${past1Ar}ت`, `${past1BaseRo}t`],
    [`${past1Ar}تي`, `${past1BaseRo}ti`],
    [past3msAr, `${r1}${pv1}${r2}${pv1 === 'i' ? 'i' : 'a'}`],
    [past3fsAr, `${r1}${pv1}${r2}it`],
    [`${past1Ar}نا`, `${past1BaseRo}na`],
    [`${past1Ar}تو`, `${past1BaseRo}tu`],
    [past3plAr, `${r1}${pv1}${r2}u`],
  ];

  const present: [string, string][] = [
    [`بَ${impStemAr}`, `ba${impStemRo}`],
    [`بِتِ${impStemAr}`, `biti${impStemRo}`],
    [`بِتِ${c1}\u0652${c2}ي`, `biti${r1}${r2}i`],
    [`بِيِ${impStemAr}`, `biyi${impStemRo}`],
    [`بِتِ${impStemAr}`, `biti${impStemRo}`],
    [`بِنِ${impStemAr}`, `bini${impStemRo}`],
    [`بِتِ${c1}\u0652${c2}و`, `biti${r1}${r2}u`],
    [`بِيِ${c1}\u0652${c2}و`, `biyi${r1}${r2}u`],
  ];

  const imperative: [string, string][] = [
    [`ا\u0650${impStemAr}`, `i${impStemRo}`],
    [`ا\u0650${c1}\u0652${c2}ي`, `i${r1}${r2}i`],
    [`ا\u0650${c1}\u0652${c2}و`, `i${r1}${r2}u`],
  ];

  return buildRows(past, present, imperative, label);
}

/** Form II (2s1/2s2: CaCCiC / CaCCaC) and Form III (3s: CāCiC) */
function buildDerivedDirect(
  ar: string,
  ro: string,
  label: string,
  isDefective = false
): FullParadigm | null {
  const roClean = stripStress(ro);
  const arBase = trimEndDiacritics(ar);

  if (isDefective) {
    if (!/[ىا]$/.test(stripDiacritics(arBase))) return null;
    const arStem = arBase.replace(/[ىا]$/, '');
    const roStem = roClean.replace(/a$/, '');
    if (!roStem || roStem === roClean) return null;

    const past: [string, string][] = [
      [`${arStem}يت`, `${roStem}ēt`],
      [`${arStem}يت`, `${roStem}ēt`],
      [`${arStem}يتي`, `${roStem}ēti`],
      [arBase, roClean],
      [`${arStem}\u0650ت`, `${roStem}it`],
      [`${arStem}ينا`, `${roStem}ēna`],
      [`${arStem}يتو`, `${roStem}ētu`],
      [`${arStem}و`, `${roStem}u`],
    ];
    const present: [string, string][] = [
      [`بَ${arStem}ي`, `ba${roStem}i`],
      [`بِتْ${arStem}ي`, `bit${roStem}i`],
      [`بِتْ${arStem}ي`, `bit${roStem}i`],
      [`بِيْ${arStem}ي`, `biy${roStem}i`],
      [`بِتْ${arStem}ي`, `bit${roStem}i`],
      [`بِنْ${arStem}ي`, `bin${roStem}i`],
      [`بِتْ${arStem}و`, `bit${roStem}u`],
      [`بِيْ${arStem}و`, `biy${roStem}u`],
    ];
    const imperative: [string, string][] = [
      [`${arStem}ي`, `${roStem}i`],
      [`${arStem}ي`, `${roStem}i`],
      [`${arStem}و`, `${roStem}u`],
    ];
    return buildRows(past, present, imperative, label);
  }

  // Sound Form II / III (no trailing weak vowel)
  const past: [string, string][] = [
    [`${arBase}\u0652ت`, `${roClean}t`],
    [`${arBase}\u0652ت`, `${roClean}t`],
    [`${arBase}\u0652تي`, `${roClean}ti`],
    [arBase, roClean],
    [`${arBase}\u0650ت`, `${roClean}it`],
    [`${arBase}\u0652نا`, `${roClean}na`],
    [`${arBase}\u0652تو`, `${roClean}tu`],
    [`${arBase}و`, `${roClean}u`],
  ];

  // For Form III (sāfir) & Form II (dárris, náɖɖaf), Cairo uses ba-/bit-/biy-/bin- directly
  const present: [string, string][] = [
    [`بَ${arBase}`, `ba${roClean}`],
    [`بِتْ${arBase}`, `bit${roClean}`],
    [`بِتْ${arBase}ي`, `bit${roClean}i`],
    [`بِيْ${arBase}`, `biy${roClean}`],
    [`بِتْ${arBase}`, `bit${roClean}`],
    [`بِنْ${arBase}`, `bin${roClean}`],
    [`بِتْ${arBase}و`, `bit${roClean}u`],
    [`بِيْ${arBase}و`, `biy${roClean}u`],
  ];

  const imperative: [string, string][] = [
    [arBase, roClean],
    [`${arBase}ي`, `${roClean}i`],
    [`${arBase}و`, `${roClean}u`],
  ];

  return buildRows(past, present, imperative, label);
}

/** Form V (itCaCCiC/a), Form VII (in-/it-), Form VIII (iCtaCaC), Form X (ista-) */
function buildPrefixI(
  ar: string,
  ro: string,
  label: string,
  opts?: { isDefective?: boolean; isForm8Sound?: boolean }
): FullParadigm | null {
  const roClean = stripStress(ro);
  const arBase = trimEndDiacritics(ar);
  const arPlain = stripDiacritics(arBase);

  if (!arPlain.startsWith('ا') || !roClean.startsWith('i')) return null;

  // Strip leading alif / 'i' for present prefixes: ba-, bit-i-, biy-i-, bin-i-
  const arBody = arBase.replace(/^ا[\u064B-\u0652]*/, '');
  const roBody = roClean.slice(1); // e.g. "tgáwwiz" -> "tgawwiz", "stá3mil" -> "sta3mil"

  if (opts?.isDefective) {
    if (!/[ىا]$/.test(arPlain)) return null;
    const arStem = arBase.replace(/[ىا]$/, '');
    const roStem = roClean.replace(/a$/, '');
    const arBodyStem = arBody.replace(/[ىا]$/, '');
    const roBodyStem = roBody.replace(/a$/, '');
    const past: [string, string][] = [
      [`${arStem}يت`, `${roStem}ēt`],
      [`${arStem}يت`, `${roStem}ēt`],
      [`${arStem}يتي`, `${roStem}ēti`],
      [arBase, roClean],
      [`${arStem}\u0650ت`, `${roStem}it`],
      [`${arStem}ينا`, `${roStem}ēna`],
      [`${arStem}يتو`, `${roStem}ētu`],
      [`${arStem}و`, `${roStem}u`],
    ];
    const present: [string, string][] = [
      [`بَ${arBody}`, `ba${roBody}`],
      [`بِتِ${arBody}`, `biti${roBody}`],
      [`بِتِ${arBodyStem}ي`, `biti${roBodyStem}i`],
      [`بِيِ${arBody}`, `biyi${roBody}`],
      [`بِتِ${arBody}`, `biti${roBody}`],
      [`بِنِ${arBody}`, `bini${roBody}`],
      [`بِتِ${arBodyStem}و`, `biti${roBodyStem}u`],
      [`بِيِ${arBodyStem}و`, `biyi${roBodyStem}u`],
    ];
    const imperative: [string, string][] = [
      [arBase, roClean],
      [`${arStem}ي`, `${roStem}i`],
      [`${arStem}و`, `${roStem}u`],
    ];
    return buildRows(past, present, imperative, label);
  }

  // Form VIII sound (iCtaCaC -> yiCtiCiC in Cairo, e.g. iftákar -> yiftíkir)
  let impArBody = arBody;
  let impRoBody = roBody;
  if (opts?.isForm8Sound) {
    // Only adjust if roBody matches CCaCaC
    const m = roBody.match(/^([^aeiou]+t)a([^aeiou]+)a([^aeiou]+)$/);
    if (m) {
      impRoBody = `${m[1]}i${m[2]}i${m[3]}`;
    }
  }

  const past: [string, string][] = [
    [`${arBase}\u0652ت`, `${roClean}t`],
    [`${arBase}\u0652ت`, `${roClean}t`],
    [`${arBase}\u0652تي`, `${roClean}ti`],
    [arBase, roClean],
    [`${arBase}\u0650ت`, `${roClean}it`],
    [`${arBase}\u0652نا`, `${roClean}na`],
    [`${arBase}\u0652تو`, `${roClean}tu`],
    [`${arBase}و`, `${roClean}u`],
  ];

  const present: [string, string][] = [
    [`بَ${impArBody}`, `ba${impRoBody}`],
    [`بِتِ${impArBody}`, `biti${impRoBody}`],
    [`بِتِ${impArBody}ي`, `biti${impRoBody}i`],
    [`بِيِ${impArBody}`, `biyi${impRoBody}`],
    [`بِتِ${impArBody}`, `biti${impRoBody}`],
    [`بِنِ${impArBody}`, `bini${impRoBody}`],
    [`بِتِ${impArBody}و`, `biti${impRoBody}u`],
    [`بِيِ${impArBody}و`, `biyi${impRoBody}u`],
  ];

  const imperative: [string, string][] = opts?.isForm8Sound
    ? [
        [`ا\u0650${impArBody}`, `i${impRoBody}`],
        [`ا\u0650${impArBody}ي`, `i${impRoBody}i`],
        [`ا\u0650${impArBody}و`, `i${impRoBody}u`],
      ]
    : [
        [arBase, roClean],
        [`${arBase}ي`, `${roClean}i`],
        [`${arBase}و`, `${roClean}u`],
      ];

  return buildRows(past, present, imperative, label);
}

function formatParadigm(fp: FullParadigm, style: PronunciationStyle): VerbConjugation {
  const mapRow = (r: RawRow): ConjugationRow => ({
    pronoun: r.p,
    ar: r.ar,
    arPlain: stripDiacritics(r.ar),
    ro: formatRawRomanization(r.ro, style),
  });

  const tenses: VerbConjugation['tenses'] = [
    { id: 'past', label: 'Past', note: 'Completed action (الماضي)', rows: fp.past.map(mapRow) },
    { id: 'present', label: 'Present', note: 'Habitual / ongoing in Cairo (بِـ)', rows: fp.present.map(mapRow) },
    { id: 'future', label: 'Future', note: 'Planned / going to (هَـ) · negate with مِش', rows: fp.future.map(mapRow) },
    { id: 'negPast', label: 'Neg Past', note: 'Did not (ما…ش)', rows: fp.negPast.map(mapRow) },
    { id: 'negPres', label: 'Neg Pres', note: 'Does not / is not (ما…ش)', rows: fp.negPres.map(mapRow) },
    { id: 'imperative', label: 'Cmd', note: 'Command / request', rows: fp.imperative.map(mapRow) },
  ];

  return {
    tenses,
    totalForms: tenses.reduce((sum, t) => sum + t.rows.length, 0),
    patternLabel: fp.patternLabel,
  };
}

/**
 * Generate verified Cairene Masry verb conjugation tables.
 * Strictly gated: returns null unless the verb matches a curated irregular
 * paradigm OR a clean ECAV pattern code matching its actual stem shape.
 */
export function generateVerbConjugation(
  entry: RawEntry,
  style: PronunciationStyle
): VerbConjugation | null {
  if (entry.k !== 'v') return null;
  if (!entry.r) return null;

  const ar = entry.p.trim();
  const ro = entry.r.trim();
  if (!ar || ar.includes(' ') || ro.includes(' ') || ro.includes(',')) return null;

  const key = normKey(ar);
  if (CURATED_VERBS[key]) {
    return formatParadigm(CURATED_VERBS[key], style);
  }

  const vp = entry.vp?.toLowerCase().trim();
  if (!vp) return null;

  let fp: FullParadigm | null = null;

  if (vp === '1s1') fp = buildSoundFormI(entry.a, ro, 'a', 'a', 'Form I · Sound (a/a)');
  else if (vp === '1s2') fp = buildSoundFormI(entry.a, ro, 'a', 'i', 'Form I · Sound (a/i)');
  else if (vp === '1s3') fp = buildSoundFormI(entry.a, ro, 'a', 'u', 'Form I · Sound (a/u)');
  else if (vp === '1s4') fp = buildSoundFormI(entry.a, ro, 'i', 'a', 'Form I · Sound (i/a)');
  else if (vp === '1s5') fp = buildSoundFormI(entry.a, ro, 'i', 'i', 'Form I · Sound (i/i)');
  else if (vp === '1h1') fp = buildHollowFormI(entry.a, ro, 'u', 'ū', 'Form I · Hollow (ā/ū)');
  else if (vp === '1h2') fp = buildHollowFormI(entry.a, ro, 'i', 'ī', 'Form I · Hollow (ā/ī)');
  else if (vp === '1h3') fp = buildHollowFormI(entry.a, ro, 'i', 'ā', 'Form I · Hollow (ā/ā)');
  else if (vp === '1g2' || vp === '1g3') fp = buildGeminateFormI(entry.a, ro, key);
  else if (vp === '1d2') fp = buildDefectiveFormI(entry.a, ro, 'ē', 'i', 'ى', 'Form I · Defective (a/i)');
  else if (vp === '1d5') fp = buildDefectiveFormI(entry.a, ro, 'ī', 'i', 'ي', 'Form I · Defective (i/i)');
  else if (vp === '1d4') fp = buildDefectiveFormI(entry.a, ro, 'ī', 'a', 'ي', 'Form I · Defective (i/a)');
  else if (vp === '2s1' || vp === '2s2') {
    if (!ar.startsWith('ات') && entry.a.includes('ّ')) {
      fp = buildDerivedDirect(entry.a, ro, vp === '2s1' ? 'Form II · (i)' : 'Form II · (a)');
    }
  } else if (vp === '2d') {
    if (!ar.startsWith('ات') && entry.a.includes('ّ')) {
      fp = buildDerivedDirect(entry.a, ro, 'Form II · Defective', true);
    }
  } else if (vp === '3s') {
    if (!ar.startsWith('ات') && !ro.startsWith('it')) {
      fp = buildDerivedDirect(entry.a, ro, 'Form III · Sound');
    }
  } else if (vp === '5s1' || vp === '5s2') {
    if (ar.startsWith('ات') || ar.startsWith('اِت')) {
      fp = buildPrefixI(entry.a, ro, vp === '5s1' ? 'Form V · (i)' : 'Form V · (a)');
    }
  } else if (vp === '5d') {
    if (ar.startsWith('ات') || ar.startsWith('اِت')) {
      fp = buildPrefixI(entry.a, ro, 'Form V · Defective', { isDefective: true });
    }
  } else if (vp === '7s1' || vp === '7s2') {
    fp = buildPrefixI(entry.a, ro, 'Form VII · Passive');
  } else if (vp === '8s1') {
    fp = buildPrefixI(entry.a, ro, 'Form VIII · Reflexive', { isForm8Sound: true });
  } else if (vp === '10s1') {
    fp = buildPrefixI(entry.a, ro, 'Form X · Sound');
  }

  return fp ? formatParadigm(fp, style) : null;
}
