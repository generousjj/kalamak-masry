import { formatRawRomanization, stripDiacritics } from '../lib/arabic';
import type { EntryKind, RawEntry, Topic } from '../lib/types';

/**
 * Curated supplement of authentic spoken Cairene Egyptian Arabic (Masry)
 * entries missing from the base AnkiWeb deck (`Misr words Egyptian`).
 *
 * Strict quality rules:
 * - Genuine Cairene Masry only (no Levantine/Gulf/Maghrebi, no MSA fillers).
 * - Uses ECAV conventions (`ʔ` hamza/qaf, `3` ayn, `ɧ` haa, `š` sh, `x` kh,
 *   `ɣ` gh, `ʈ/ȿ/ɖ/ʐ` emphatics, hard `g` for ج) so Franco & Simple views
 *   are derived consistently via `formatRawRomanization`.
 * - Every entry sets `au: 0` (no fake/synthesized audio).
 * - Plurals (`pl`/`plr`) are only included when confirmed in Cairene usage.
 */

export const SLANG_TOPIC: Topic = {
  id: 58,
  code: '58',
  name: 'Everyday Spoken & Slang',
  count: 0,
};

interface SeedEntry {
  a: string;
  e: string;
  t: number;
  k: EntryKind;
  r: string;
  pl?: string;
  plr?: string;
  g?: string[];
  sn?: number;
}

const SEEDS: SeedEntry[] = [
  // =========================================================================
  // 6 · Clothing (everyday noun missing from deck; deck only has verb لِبِس)
  // =========================================================================
  { a: 'لِبْس', e: 'clothes, outfit', t: 6, k: 'w', r: 'libs', g: ['m.', 'coll.'] },

  // =========================================================================
  // 8 · Food and Drink (missing singulative -a unit nouns & Cairo staples)
  // =========================================================================
  { a: 'بسْكوتة', e: 'cookie, biscuit (single)', t: 8, k: 'w', r: 'baskōta', pl: 'بسْكوت', plr: 'baskōt', g: ['f.'] },
  { a: 'بسْكوت', e: 'cookies, biscuits', t: 8, k: 'w', r: 'baskōt', g: ['coll.'] },
  { a: 'بطاطْساية', e: 'a potato (single)', t: 8, k: 'w', r: 'baʈaʈsāya', pl: 'بطاطِس', plr: 'baʈāʈis', g: ['f.'] },
  { a: 'بَصَلاية', e: 'an onion (single)', t: 8, k: 'w', r: 'baȿalāya', pl: 'بَصَل', plr: 'báȿal', g: ['f.'] },
  { a: 'طماطْماية', e: 'a tomato (single)', t: 8, k: 'w', r: 'ʈamaʈmāya', pl: 'طماطِم', plr: 'ʈamāʈim', g: ['f.'] },
  { a: 'خِيارة', e: 'a cucumber (single)', t: 8, k: 'w', r: 'xiyāra', pl: 'خِيار', plr: 'xiyār', g: ['f.'] },
  { a: 'فِلْفِلاية', e: 'a pepper (single)', t: 8, k: 'w', r: 'filfilāya', pl: 'فِلْفِل', plr: 'fílfil', g: ['f.'] },
  { a: 'جَزَراية', e: 'a carrot (single)', t: 8, k: 'w', r: 'gazarāya', pl: 'جَزَر', plr: 'gázar', g: ['f.'] },
  { a: 'بَيضة', e: 'an egg (single)', t: 8, k: 'w', r: 'bēɖa', pl: 'بَيض', plr: 'bēɖ', g: ['f.'] },
  { a: 'تُفّاحة', e: 'an apple (single)', t: 8, k: 'w', r: 'tuffāɧa', pl: 'تُفّاح', plr: 'tuffāɧ', g: ['f.'] },
  { a: 'بُرْتُقانة', e: 'an orange (single)', t: 8, k: 'w', r: 'burtuʔāna', pl: 'بُرْتُقان', plr: 'burtuʔān', g: ['f.'] },
  { a: 'لَيمونة', e: 'a lemon, lime (single)', t: 8, k: 'w', r: 'lamūna', pl: 'لَيمون', plr: 'lamūn', g: ['f.'] },
  { a: 'نسْكافيه', e: 'instant coffee', t: 8, k: 'w', r: 'niskafē', g: ['m.'] },
  { a: 'تحْلية', e: 'dessert', t: 8, k: 'w', r: 'taɧliya', g: ['f.'] },

  // =========================================================================
  // 12 · Technology (missing everyday modern Cairo vocabulary)
  // =========================================================================
  { a: 'شاحِن', e: 'charger', t: 12, k: 'w', r: 'šāɧin', pl: 'شَواحِن', plr: 'šawāɧin', g: ['m.'] },
  { a: 'وصْلة', e: 'cable, adapter cord', t: 12, k: 'w', r: 'wáȿla', g: ['f.'] },
  { a: 'سمّاعة', e: 'earphone, headphone, speaker', t: 12, k: 'w', r: 'sammā3a', pl: 'سمّاعات', plr: 'samma3āt', g: ['f.'] },
  { a: 'باوَر بانْك', e: 'power bank', t: 12, k: 'w', r: 'bāwar bánk', g: ['m.'] },
  { a: 'راوْتَر', e: 'Wi-Fi router', t: 12, k: 'w', r: 'rāwtar', g: ['m.'] },
  { a: 'باقة', e: 'data plan, mobile bundle', t: 12, k: 'w', r: 'bāʔa', pl: 'باقات', plr: 'baʔāt', g: ['f.'] },
  { a: 'رَصيد', e: 'phone credit, balance', t: 12, k: 'w', r: 'raȿīd', g: ['m.'] },
  { a: 'نِتّ', e: 'internet', t: 12, k: 'w', r: 'nitt', g: ['m.'] },
  { a: 'لوكيشِن', e: 'location pin (maps)', t: 12, k: 'w', r: 'lukēšan', g: ['m.'] },
  { a: 'أبْليكيشِن', e: 'app (spoken)', t: 12, k: 'w', r: 'ablikēšan', g: ['m.'] },
  { a: 'تْرِنْد', e: 'trend, viral topic', t: 12, k: 'w', r: 'trínd', g: ['m.'] },

  // =========================================================================
  // 13 · Getting Around & 14 · Around Town (Cairo daily life)
  // =========================================================================
  { a: 'تُكْتُك', e: 'tuk-tuk (auto-rickshaw)', t: 13, k: 'w', r: 'túktuk', pl: 'تَكاتِك', plr: 'takātik', g: ['m.'] },
  { a: 'ميكْروباص', e: 'microbus (shared van)', t: 13, k: 'w', r: 'mikrobāȿ', pl: 'ميكْروباصات', plr: 'mikrobaȿāt', g: ['m.'] },
  { a: 'تَوْصيلة', e: 'a ride, lift', t: 13, k: 'w', r: 'tawȿīla', g: ['f.'] },
  { a: 'مِشْوار', e: 'errand, trip to run', t: 13, k: 'w', r: 'mišwār', pl: 'مَشاوير', plr: 'mašawīr', g: ['m.'] },
  { a: 'كُشْك', e: 'street kiosk, corner shop', t: 14, k: 'w', r: 'kušk', g: ['m.'] },
  { a: 'صَيْدَلية', e: 'pharmacy', t: 14, k: 'w', r: 'ȿayɖalíyya', g: ['f.'] },
  { a: 'سوبَر مارْكِت', e: 'supermarket', t: 14, k: 'w', r: 'subar márkit', g: ['m.'] },
  { a: 'طابور', e: 'line, queue', t: 14, k: 'w', r: 'ʈabūr', pl: 'طَوابير', plr: 'ʈawabīr', g: ['m.'] },
  { a: 'دِليفَري', e: 'delivery', t: 19, k: 'w', r: 'dilívari', g: ['m.'] },
  { a: 'أوْرْدَر', e: 'order (food / online)', t: 19, k: 'w', r: 'órdar', pl: 'أوْرْدَرات', plr: 'ordarāt', g: ['m.'] },
  { a: 'مِنيو', e: 'menu', t: 20, k: 'w', r: 'mínyu', g: ['m.'] },
  { a: 'كاش', e: 'cash', t: 27, k: 'w', r: 'kāš', g: ['m.'] },
  { a: 'فيزا', e: 'debit / credit card (spoken)', t: 27, k: 'w', r: 'fīza', g: ['f.'] },
  { a: 'تيبْس', e: 'tip (at cafés/restaurants)', t: 27, k: 'w', r: 'tíbs', g: ['m.'] },

  // =========================================================================
  // 32 · Feelings & 57 · Adjectives (everyday Cairo states)
  // =========================================================================
  { a: 'مَبْسوط', e: 'happy, pleased, glad', t: 32, k: 'w', r: 'mabsūʈ' },
  { a: 'زَهْقان', e: 'bored, fed up', t: 32, k: 'w', r: 'zahʔān' },
  { a: 'مَخْنوق', e: 'suffocated, fed up, down', t: 32, k: 'w', r: 'maxnūʔ' },
  { a: 'مِتْضايِق', e: 'upset, annoyed', t: 32, k: 'w', r: 'mitɖāyiʔ' },
  { a: 'مِرْتاح', e: 'comfortable, at ease, relieved', t: 32, k: 'w', r: 'mirtāɧ' },
  { a: 'رايِق', e: 'chill, in a good mood', t: 32, k: 'w', r: 'rāyiʔ' },
  { a: 'مَصْدوم', e: 'shocked', t: 32, k: 'w', r: 'maȿdūm' },
  { a: 'مُسْتَعْجِل', e: 'in a hurry, rushed', t: 32, k: 'w', r: 'mustá3gil' },
  { a: 'سَقْعان', e: 'feeling cold (person)', t: 32, k: 'w', r: 'saʔ3ān' },
  { a: 'حرّان', e: 'feeling hot (person)', t: 32, k: 'w', r: 'ɧarrān' },
  { a: 'مِكسِّل', e: 'feeling lazy', t: 32, k: 'w', r: 'mikássil' },
  { a: 'فاصِل', e: 'exhausted, drained (slang)', t: 32, k: 'w', r: 'fāȿil' },
  { a: 'هَلْكان', e: 'wiped out, dead tired', t: 32, k: 'w', r: 'halkān' },
  { a: 'مِفَلِّس', e: 'broke, out of money', t: 57, k: 'w', r: 'mifállis' },
  { a: 'مَزْنوق', e: 'stuck, pressed for time or cash', t: 57, k: 'w', r: 'maznūʔ' },
  { a: 'صاحي', e: 'awake', t: 57, k: 'w', r: 'ȿāɧi' },
  { a: 'فايِق', e: 'alert, sharp, wide awake', t: 57, k: 'w', r: 'fāyiʔ' },
  { a: 'عادي', e: 'normal, fine, no big deal', t: 57, k: 'w', r: '3ādi' },
  { a: 'مَعْقول', e: 'reasonable; really?!', t: 57, k: 'w', r: 'ma3ʔūl' },
  { a: 'بَسيط', e: 'simple, easygoing', t: 57, k: 'w', r: 'baȿīʈ' },
  { a: 'تُحْفة', e: 'amazing, gorgeous (colloquial)', t: 57, k: 'w', r: 'túɧfa' },
  { a: 'خَطير', e: 'awesome; dangerous', t: 57, k: 'w', r: 'xaʈīr' },

  // =========================================================================
  // 51 · Pronouns & Core Grammar Words missing standalone cards
  // =========================================================================
  { a: 'بِتاع', e: 'of, belonging to (m.sg. possessive linker)', t: 51, k: 'w', r: 'bitā3', g: ['m.'] },
  { a: 'بِتاعِة', e: 'of, belonging to (f.sg. possessive linker)', t: 51, k: 'w', r: 'bitā3it', g: ['f.'] },
  { a: 'بُتوع', e: 'of, belonging to (pl. possessive linker)', t: 51, k: 'w', r: 'butū3', g: ['pl.'] },
  { a: 'أهُو', e: 'there he/it is (m.)', t: 51, k: 'w', r: 'ʔahó', g: ['m.'] },
  { a: 'أهِي', e: 'there she/it is (f.)', t: 51, k: 'w', r: 'ʔahé', g: ['f.'] },
  { a: 'أهُم', e: 'there they are (pl.)', t: 51, k: 'w', r: 'ʔahóm', g: ['pl.'] },
  { a: 'مِش', e: 'not (negates nouns, adjectives, future)', t: 53, k: 'w', r: 'miš' },
  { a: 'مَفيش', e: 'there is no / there are no', t: 53, k: 'w', r: 'mafīš' },
  { a: 'إشْمِعْنى', e: 'why specifically? how come?', t: 52, k: 'w', r: 'išmí3na' },

  // =========================================================================
  // 58 · Everyday Spoken & Slang — Core Responses, Fillers & Politeness
  // =========================================================================
  { a: 'أيوة', e: 'yes', t: 58, k: 'w', r: 'ʔáywa' },
  { a: 'آه', e: 'yeah, yes (casual)', t: 58, k: 'w', r: 'ʔāh' },
  { a: 'لأ', e: 'no', t: 58, k: 'w', r: 'láʔ' },
  { a: 'ماشي', e: 'okay, alright, deal', t: 58, k: 'w', r: 'māši' },
  { a: 'حاضِر', e: 'okay, right away (polite agreement)', t: 58, k: 'w', r: 'ɧāɖir' },
  { a: 'مَعْلِشّ', e: 'sorry; never mind; it happens', t: 58, k: 'w', r: 'ma3líšš' },
  { a: 'آسِف', e: 'sorry (m.)', t: 58, k: 'w', r: 'ʔāsif', g: ['m.'] },
  { a: 'ميرْسي', e: 'thanks (French loan, very common in Cairo)', t: 58, k: 'w', r: 'mersī' },
  { a: 'العَفْو', e: "you're welcome; don't mention it", t: 58, k: 'w', r: 'il3áfw' },
  { a: 'لَو سَمَحْت', e: 'excuse me; please (to a man)', t: 58, k: 's', r: 'law samáɧt' },
  { a: 'لَو سَمَحْتي', e: 'excuse me; please (to a woman)', t: 58, k: 's', r: 'law samáɧti' },
  { a: 'بَعْد إذْنَك', e: 'excuse me, pardon me (m.)', t: 58, k: 's', r: 'ba3d ʔíznak' },
  { a: 'عَن إذْنَك', e: 'excuse me (stepping away / leaving, m.)', t: 58, k: 's', r: '3an ʔíznak' },
  { a: 'مِن فَضْلَك', e: 'please (m.)', t: 58, k: 's', r: 'min fáɖlak' },
  { a: 'يَعْني', e: 'I mean; like; sort of; so-so', t: 58, k: 'w', r: 'yá3ni' },
  { a: 'أصْل', e: 'actually, the thing is, because', t: 58, k: 'w', r: 'ʔaȿl' },
  { a: 'طَبْ', e: 'so, well, alright then (short for طيِّب)', t: 58, k: 'w', r: 'ʈab' },
  { a: 'خَلاص', e: 'enough, done, okay then, forget it', t: 58, k: 'w', r: 'xalāȿ', sn: 2 },
  { a: 'بِجَدّ', e: 'really? seriously', t: 58, k: 'w', r: 'bigádd' },
  { a: 'فِعْلاً', e: 'actually, truly, indeed', t: 58, k: 'w', r: 'fí3lan' },
  { a: 'طَبْعاً', e: 'of course', t: 58, k: 'w', r: 'ʈáb3an' },
  { a: 'أكيد', e: 'definitely, for sure', t: 58, k: 'w', r: 'ʔakīd', sn: 2 },
  { a: 'يَلّا', e: "let's go, come on, hurry up", t: 58, k: 'w', r: 'yálla' },
  { a: 'سَلام', e: 'bye, see ya', t: 58, k: 'w', r: 'salām', sn: 2 },
  { a: 'باي', e: 'bye', t: 58, k: 'w', r: 'bāy' },
  { a: 'نُصّ نُصّ', e: 'so-so', t: 58, k: 's', r: 'nuȿȿə núȿȿ' },
  { a: 'ماشي الحال', e: 'getting by, doing alright', t: 58, k: 's', r: 'māši -lɧāl' },

  // =========================================================================
  // 58 · Everyday Spoken & Slang — Greetings & Cultural Expressions
  // =========================================================================
  { a: 'صَباح الخَير', e: 'good morning', t: 58, k: 's', r: 'ȿabāɧ ilxēr' },
  { a: 'صَباح النّور', e: 'good morning (reply)', t: 58, k: 's', r: 'ȿabāɧ innūr' },
  { a: 'صَباح الفُلّ', e: 'good morning (warm/casual)', t: 58, k: 's', r: 'ȿabāɧ ilfúll' },
  { a: 'مَساء الخَير', e: 'good evening', t: 58, k: 's', r: 'masāʔ ilxēr' },
  { a: 'تِصْبَح عَلى خَير', e: 'good night (m.)', t: 58, k: 's', r: 'tíȿbaɧ 3ála xēr' },
  { a: 'وإنْت مِن أهْلُه', e: 'good night (reply, m.)', t: 58, k: 's', r: 'wínta min ʔáhlu' },
  { a: 'إزَّيَّك', e: 'how are you? (m.)', t: 58, k: 'w', r: 'ʔizzáyyak' },
  { a: 'إزَّيِّك', e: 'how are you? (f.)', t: 58, k: 'w', r: 'ʔizzáyyik' },
  { a: 'عامِل إيه', e: 'how are you doing? (m.)', t: 58, k: 's', r: '3āmil ʔē' },
  { a: 'إيه الأخْبار', e: "what's the news? what's new?", t: 58, k: 's', r: 'ʔē ilʔaxbār' },
  { a: 'إيه النِّظام', e: "what's the plan? what's going on?", t: 58, k: 's', r: 'ʔē inniʐām' },
  { a: 'إيه الدُّنْيا', e: "what's going on? how's life?", t: 58, k: 's', r: 'ʔē iddúnya' },
  { a: 'الحَمْدُ لِلّٰه', e: 'thank God; doing well (standard reply)', t: 58, k: 's', r: 'ilɧámdu lillāh' },
  { a: 'إن شاء الله', e: 'God willing; hopefully; maybe', t: 58, k: 's', r: 'inšāʔallāh' },
  { a: 'ما شاء الله', e: 'wonderful / God bless (admiration)', t: 58, k: 's', r: 'mašāʔallāh' },
  { a: 'بِسْمِ الله', e: 'in the name of God (before eating/starting)', t: 58, k: 's', r: 'bismillāh' },
  { a: 'مَبْروك', e: 'congratulations', t: 58, k: 'w', r: 'mabrūk' },
  { a: 'عُقْبالَك', e: 'same to you! / may you be next (m.)', t: 58, k: 'w', r: '3uʔbālak' },
  { a: 'ألْف سَلامة', e: 'get well soon / wishing safety', t: 58, k: 's', r: 'ʔalf salāma' },
  { a: 'تِسْلَم', e: 'thanks, bless you (m.)', t: 58, k: 'w', r: 'tíslam' },
  { a: 'تِسْلَم إيديك', e: 'bless your hands (for food/help)', t: 58, k: 's', r: 'tíslam ʔidēk' },
  { a: 'بالهَنا والشِّفا', e: 'enjoy your meal (bon appétit)', t: 58, k: 's', r: 'bilhána wiššífa' },
  { a: 'نَعيماً', e: 'said after a haircut or shower', t: 58, k: 'w', r: 'na3īman' },
  { a: 'وَلا يِهِمَّك', e: "don't worry about it, no problem (m.)", t: 58, k: 's', r: 'wála yihímmak' },
  { a: 'ما تِقْلَقْش', e: "don't worry (m.)", t: 58, k: 's', r: 'ma tiʔláʔš' },
  { a: 'عَلى مَهْلَك', e: 'take your time (m.)', t: 58, k: 's', r: '3ála máhlak' },
  { a: 'خَلّي بالَك', e: 'watch out, be careful, take care (m.)', t: 58, k: 's', r: 'xálli bālak' },
  { a: 'واخِد بالَك', e: 'do you follow? paying attention? (m.)', t: 58, k: 's', r: 'wāxid bālak' },
  { a: 'عَيب', e: 'shameful, rude, inappropriate', t: 58, k: 'w', r: '3ēb' },
  { a: 'حَرام', e: 'unfair, a shame; forbidden', t: 58, k: 'w', r: 'ɧarām' },

  // =========================================================================
  // 58 · Everyday Spoken & Slang — Authentic Cairene Street Slang
  // =========================================================================
  { a: 'قِشْطة', e: 'cool, awesome, deal! (slang)', t: 58, k: 'w', r: 'ʔíšʈa', sn: 2 },
  { a: 'جامِد', e: 'awesome, fire, really good (slang)', t: 58, k: 'w', r: 'gāmid' },
  { a: 'فُلّ', e: 'great, spotless, awesome', t: 58, k: 'w', r: 'fúll' },
  { a: 'زَيّ الفُلّ', e: 'great, going smoothly, spotless', t: 58, k: 's', r: 'zayy ilfúll' },
  { a: 'مِيّة مِيّة', e: '100%, awesome, totally fine', t: 58, k: 's', r: 'míyya míyya' },
  { a: 'زَيّ العَسَل', e: 'super sweet, lovely', t: 58, k: 's', r: 'zayy il3ásal' },
  { a: 'مالوش حَلّ', e: 'unbeatable, incredible (lit. no solution)', t: 58, k: 's', r: 'malūš ɧáll' },
  { a: 'في الجون', e: 'spot on, nailed it (lit. in the goal)', t: 58, k: 's', r: 'fi -lgōn' },
  { a: 'ياسْطا', e: 'dude, bro; driver/mechanic (casual)', t: 58, k: 'w', r: 'yásʈa' },
  { a: 'باشا', e: 'boss, buddy (friendly address to a man)', t: 58, k: 'w', r: 'bāša' },
  { a: 'يا باشا', e: 'hey boss / my friend (very Cairo)', t: 58, k: 's', r: 'ya bāša' },
  { a: 'يا عَمّ', e: 'come on man, dude', t: 58, k: 's', r: 'ya 3ámm' },
  { a: 'يا جَدَع', e: 'come on man / pal', t: 58, k: 's', r: 'ya gáda3' },
  { a: 'جَدَع', e: 'stand-up, decent, generous, reliable', t: 58, k: 'w', r: 'gáda3' },
  { a: 'جَدْعَنة', e: 'loyalty, stand-up generosity, having your back', t: 58, k: 'w', r: 'gad3ána' },
  { a: 'شِلّة', e: 'friend group, crew, squad', t: 58, k: 'w', r: 'šílla', g: ['f.'] },
  { a: 'فُكَّك', e: 'forget it, drop it, let it go (m.)', t: 58, k: 'w', r: 'fókkak' },
  { a: 'فُكَّك مِنّي', e: 'leave me alone, back off (m.)', t: 58, k: 's', r: 'fókkak mínni' },
  { a: 'سيبَك', e: 'leave it, forget about it (m.)', t: 58, k: 'w', r: 'sībak' },
  { a: 'طنِّش', e: 'ignore it, brush it off (imp. m.)', t: 58, k: 'v', r: 'ʈánniš' },
  { a: 'كَبَّر دِماغَك', e: "let it go, don't sweat it (m.)", t: 58, k: 's', r: 'kábbar dimāɣak' },
  { a: 'رِخِم', e: 'annoying, pushy, unpleasant', t: 58, k: 'w', r: 'ríxim' },
  { a: 'غِلِس', e: 'annoying, jerky, nosy', t: 58, k: 'w', r: 'ɣílis' },
  { a: 'دَمُّه تِقيل', e: 'annoying, unfunny (lit. heavy-blooded)', t: 58, k: 's', r: 'dámmu tiʔīl' },
  { a: 'هَرْي', e: 'nonsense, rambling, making stuff up', t: 58, k: 'w', r: 'háry' },
  { a: 'كَلام فاضي', e: 'nonsense, empty talk', t: 58, k: 's', r: 'kalām fāɖi' },
  { a: 'تافِه', e: 'petty, silly, trivial', t: 58, k: 'w', r: 'tāfih' },
  { a: 'عَبيط', e: 'goofy, silly, foolish', t: 58, k: 'w', r: '3abīʈ' },
  { a: 'أَفْوَرة', e: 'exaggeration, doing too much', t: 58, k: 'w', r: 'ʔafwára', g: ['f.'] },
  { a: 'أوْفَر', e: 'over the top, dramatic', t: 58, k: 'w', r: 'ōvar' },
  { a: 'حِوار', e: 'situation, story, whole drama', t: 58, k: 'w', r: 'ɧiwār', g: ['m.'] },
  { a: 'خِناقة', e: 'fight, big argument', t: 58, k: 'w', r: 'xināʔa', g: ['f.'] },
  { a: 'تَرْيَقة', e: 'mocking, teasing, making fun of', t: 58, k: 'w', r: 'taryáʔa', g: ['f.'] },
  { a: 'قَفَش', e: 'to catch; get annoyed / defensive', t: 58, k: 'v', r: 'ʔáfaš' },
  { a: 'زَوَّغ', e: 'to skip class/work, sneak out', t: 58, k: 'v', r: 'záwwaɣ' },
  { a: 'زَحْلَق', e: 'to blow off, brush someone off', t: 58, k: 'v', r: 'záɧlaʔ' },
  { a: 'ظبّط', e: 'to sort out, hook up, arrange (slang)', t: 58, k: 'v', r: 'ʐábbaʈ', sn: 2 },
  { a: 'اِتْصرَّف', e: 'figure it out, manage (imp. m.)', t: 58, k: 'v', r: 'itȿárraf' },
  { a: 'إنجِز', e: 'hurry up, get it done (imp. m.)', t: 58, k: 'v', r: 'ʔíngiz' },
  { a: 'اِخْلَع', e: 'bounce, leave quickly (imp. m., slang)', t: 58, k: 'v', r: 'ʔíxla3' },
  { a: 'هات مِن الآخِر', e: 'get to the point, cut to the chase', t: 58, k: 's', r: 'hāt min ilʔāxir' },
  { a: 'عَلى الله', e: 'leave it to God / winging it', t: 58, k: 's', r: '3ála -llāh' },
  { a: 'رِوِش', e: 'cool, stylish, trendy (slang)', t: 58, k: 'w', r: 'ríwiš' },
  { a: 'صايِع', e: 'street-smart; rascal, troublemaker', t: 58, k: 'w', r: 'ȿāyi3' },
  { a: 'حِمِش', e: 'bold, tough, gallant', t: 58, k: 'w', r: 'ɧímiš' },
];

export const MASRY_EXTRA_ENTRIES: RawEntry[] = SEEDS.map((s, idx) => ({
  i: 10001 + idx,
  a: s.a,
  p: stripDiacritics(s.a),
  e: s.e,
  t: s.t,
  k: s.k,
  r: s.r,
  f: formatRawRomanization(s.r, 'franco'),
  m: formatRawRomanization(s.r, 'simple'),
  ...(s.pl ? { pl: s.pl } : {}),
  ...(s.plr ? { plr: s.plr } : {}),
  ...(s.g ? { g: s.g } : {}),
  ...(s.sn ? { sn: s.sn } : {}),
  au: 0,
}));

/**
 * Authentic Cairene ECAV romanizations for the 96 `3amiya` entries in
 * `00 Everyday Essentials` that lacked romanization in the source Anki deck.
 * Franco (`f`) and Simple (`m`) are derived automatically at load time.
 */
export const MISSING_ROMANIZATIONS: Record<number, string> = {
  1: 'rāgil',
  2: 'ilqāhíra',
  4: 'sitt',
  5: 'yōm',
  6: 'sa3īd',
  7: 'ʔakīd',
  8: 'ʔána 3ārif',
  9: 'tazkára',
  10: 'ʈayyāra',
  11: 'márkib',
  12: 'malābis',
  13: 'ɧazīn',
  14: 'šánʈa',
  15: 'min ɣēr',
  16: 'ba3īd',
  17: 'ríɧla',
  19: 'kifāya',
  20: 'sirīr',
  22: 'bárra',
  23: 'yilāʔi',
  24: 'ʔána miɧtāg filūs',
  25: 'yibúȿȿə 3ála',
  26: 'šabāb',
  27: 'yíwȿal',
  28: 'mōza',
  29: 'ʔalʔān',
  30: 'ʔána ʔalʔān',
  31: 'muhímm',
  32: '3ēla',
  33: 'zayy',
  34: 'iʈʈíbb',
  35: 'máʈ3am (pl. maʈā3im)',
  36: 'ʔakl',
  37: 'mašrūb (pl. mašrubāt)',
  38: 'sahl',
  39: 'ȿa3b',
  40: 'waʔt',
  41: 'wišš',
  42: 'ʔaxbār',
  43: 'ʔōɖa (pl. ʔúwaɖ)',
  44: 'ilmaʈār',
  45: 'yíwȿal',
  46: 'ilɣáda',
  47: 'il3áša',
  48: 'ingilīzi',
  49: 'šuwáyya',
  50: 'yitkállim',
  51: 'faránsi',
  52: 'ʔáhwa',
  53: 'šāy',
  54: 'máyya',
  55: 'kubbāya',
  56: 'fingān',
  57: 'xášab',
  58: 'makān (pl. ʔamākin)',
  59: 'tarabēza',
  60: 'bisúr3a',
  61: 'issáma',
  62: 'bádri',
  63: 'mitʔáxxar',
  64: 'ʔakīd',
  65: '3ēlti',
  66: 'ʔílla',
  67: 'ʔarīb (pl. ʔarāyib)',
  68: 'magnūn (pl. maganīn)',
  69: 'bíʔi - yíbʔa',
  70: 'ɧazīn',
  71: 'maɧáddiš',
  72: 'xāyif',
  73: 'ilmōt',
  74: 'dukkān (pl. dakakīn)',
  75: 'ʈifl (pl. ʔaʈfāl)',
  76: 'ɧítta',
  77: 'bibalāš',
  78: 'ɧítta (pl. ɧítat)',
  79: 'risāla',
  80: 'yímkin',
  81: 'ɧayāh',
  82: 'ilɧayāh ɧílwa',
  83: 'muxtálif',
  84: 'ʈarīʔa',
  85: '3āmil (pl. 3ummāl)',
  86: 'za3lān',
  87: 'ilɧayāh ɧílwa',
  89: 'issa3āda',
  90: '3imāra',
  91: 'izzibāla',
  92: 'liɧádd ma',
  93: 'issígn',
  94: 'iȿȿíɧɧa',
  95: 'liɧádd',
  96: 'makān (pl. ʔamākin)',
  97: 'gamb',
  98: 'ʔá3ad',
  99: 'ittaklífa',
  100: 'il3áks',
};
