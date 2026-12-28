import { formatRawRomanization, stripDiacritics } from '../lib/arabic';
import type { RawEntry } from '../lib/types';

/**
 * Natural Cairene Masry example sentences linked to curated entries in
 * `masryExtras.ts` (`au: 0`, IDs starting at 20001). Every sentence uses
 * authentic spoken Cairo Egyptian — no MSA fillers, no Levantine/Gulf forms.
 */

interface ExampleSeed {
  id: number;
  /** Target curated entry's plain normalized Arabic headword (`p`) to link `ex` onto */
  targetAr: string;
  /** Optional target English fragment to disambiguate intentional distinct senses (e.g. قِشْطة slang vs cream) */
  targetEnMatch?: string;
  a: string;
  e: string;
  r: string;
  t: number;
}

const EXAMPLE_SEEDS: ExampleSeed[] = [
  { id: 20001, targetAr: 'لبس', a: 'لِبْسَك حِلْو أَوي النّهارْده.', e: 'Your outfit looks really nice today.', r: 'líbsak ɧilw ʔáwi innahárda.', t: 6 },
  { id: 20002, targetAr: 'بسكوته', a: 'عايِز بسْكوتة مَع الشّاي.', e: 'I want a cookie with the tea.', r: '3āyiz baskōta má3a -ššāy.', t: 8 },
  { id: 20003, targetAr: 'بسكوت', a: 'جِبْت بسْكوت لِلْبَيت.', e: 'I brought cookies for home.', r: 'gibt baskōt lilbēt.', t: 8 },
  { id: 20004, targetAr: 'شاحن', a: 'مِحْتاج شاحِن، موبايْلي هَيِفْصِل.', e: "I need a charger, my phone is about to die.", r: 'miɧtāg šāɧin, mubāyli hayífȿil.', t: 12 },
  { id: 20005, targetAr: 'تكتك', a: 'هَناخُد تُكْتُك لِحَدّ أوِّل الشّارِع.', e: "We'll take a tuk-tuk to the start of the street.", r: 'hanāxud túktuk liɧádd ʔáwwil iššāri3.', t: 13 },
  { id: 20006, targetAr: 'مشوار', a: 'عَنْدي مِشْوار بَسْ بُكْره الصُّبْح.', e: 'I just have an errand tomorrow morning.', r: '3ándi mišwār bass búkra -ȿȿúbɧ.', t: 13 },
  { id: 20007, targetAr: 'طابور', a: 'الطّابور طَويل أَوي النّهارْده.', e: 'The line is really long today.', r: 'iʈʈabūr ʈawīl ʔáwi innahárda.', t: 14 },
  { id: 20008, targetAr: 'دليفري', a: 'ما تيجي نُطْلُب دِليفَري بَدَل ما نُطْبُخ؟', e: "How about we order delivery instead of cooking?", r: 'ma tīgi núʈlub dilívari bádal ma núʈbux?', t: 19 },
  { id: 20009, targetAr: 'اوردر', a: 'الأوْرْدَر لِسّه ما وَصَلْش.', e: "The order hasn't arrived yet.", r: 'ilórdar líssa ma waȿálš.', t: 19 },
  { id: 20010, targetAr: 'باقه', a: 'الباقة خِلْصِت عَلى آخِر الشَّهْر.', e: 'The data plan ran out by the end of the month.', r: 'ilbāʔa xílȿit 3ála ʔāxir iššáhr.', t: 12 },
  { id: 20011, targetAr: 'مبسوط', a: 'أنا مَبْسوط أَوي إِنِّك جيت.', e: "I'm really happy you came.", r: 'ʔána mabsūʈ ʔáwi ʔínnak gēt.', t: 32 },
  { id: 20012, targetAr: 'زهقان', a: 'أنا زَهْقان، ما تيجي نُخْرُج شُوَيّة.', e: "I'm bored, let's go out for a bit.", r: 'ʔána zahʔān, ma tīgi núxrug šuwáyya.', t: 32 },
  { id: 20013, targetAr: 'مخنوق', a: 'مَخْنوق شُوَيّة مِن الشُّغْل النّهارْده.', e: "I'm a bit fed up with work today.", r: 'maxnūʔ šuwáyya min iššuɣl innahárda.', t: 32 },
  { id: 20014, targetAr: 'رايق', a: 'مَزاجي رايِق أَوي النّهارْده.', e: "I'm in a really chill, good mood today.", r: 'mazāgi rāyiʔ ʔáwi innahárda.', t: 32 },
  { id: 20015, targetAr: 'مفلس', a: 'مَعْلِشّ، أنا مِفَلِّس لِحَدّ المُرَتَّب.', e: "Sorry, I'm broke until payday.", r: 'ma3líšš, ʔána mifállis liɧádd ilmuráttab.', t: 57 },
  { id: 20016, targetAr: 'مزنوق', a: 'أنا مَزْنوق في الوَقْت خالِص.', e: "I'm super pressed for time.", r: 'ʔána maznūʔ fi -lwáʔt xāliȿ.', t: 57 },
  { id: 20017, targetAr: 'فاصل', a: 'أنا فاصِل، مِش قادِر أكَمِّل.', e: "I'm completely drained, can't keep going.", r: 'ʔána fāȿil, miš ʔādir ʔakámmil.', t: 32 },
  { id: 20018, targetAr: 'ماشي', a: 'ماشي، نِتْقابِل السّاعة سَبْعة.', e: "Alright, let's meet at seven.", r: 'māši, nitʔābil issā3a sáb3a.', t: 58 },
  { id: 20019, targetAr: 'معلش', a: 'مَعْلِشّ، حَصَل خَير.', e: "It's okay, no harm done.", r: 'ma3líšš, ɧáȿal xēr.', t: 58 },
  { id: 20020, targetAr: 'يعني', a: 'الأكْل كان يَعْني، مِش جامِد أَوي.', e: "The food was just so-so, not that great.", r: 'ilʔakl kān yá3ni, miš gāmid ʔáwi.', t: 58 },
  { id: 20021, targetAr: 'بجد', a: 'بِجَدّ؟ ما كُنْتِش أعْرَف!', e: "Seriously? I didn't know!", r: 'bigádd? ma kuntiš ʔá3raf!', t: 58 },
  { id: 20022, targetAr: 'يلا', a: 'يَلّا بِينا عَشان مِتْأخَّرين.', e: "Let's go because we're running late.", r: 'yálla bīna 3ašān mitʔaxxarīn.', t: 58 },
  { id: 20023, targetAr: 'قشطه', targetEnMatch: 'cool', a: 'قِشْطة، أنا موافِق عَلى الخُطّة دي.', e: "Cool, I'm down with that plan.", r: 'ʔíšʈa, ʔána muwāfiʔ 3ála -lxúʈʈa di.', t: 58 },
  { id: 20024, targetAr: 'جامد', a: 'الفيلم ده جامِد أَوي!', e: 'This movie is really awesome!', r: 'ilfilm da gāmid ʔáwi!', t: 58 },
  { id: 20025, targetAr: 'فل', a: 'كُلُّه فُلّ، ما تِقْلَقْش.', e: "Everything's great, don't worry.", r: 'kúllu fúll, ma tiʔláʔš.', t: 58 },
  { id: 20026, targetAr: 'ياسطا', a: 'بِكام المِشْوار ده ياسْطا؟', e: 'How much is this ride, boss/driver?', r: 'bikām ilmišwār da yásʈa?', t: 58 },
  { id: 20027, targetAr: 'باشا', a: 'تِسْلَم يا باشا عَلى المُساعْدة.', e: 'Thanks boss for the help.', r: 'tíslam ya bāša 3ála -lmusá3da.', t: 58 },
  { id: 20028, targetAr: 'جدع', a: 'صاحْبي ده جَدَع أَوي، دايماً في ضَهْري.', e: "That friend of mine is so stand-up, always has my back.", r: 'ȿāɧbi da gáda3 ʔáwi, dāyman fi ɖáhri.', t: 58 },
  { id: 20029, targetAr: 'شله', a: 'هَنُخْرُج مَع الشِّلّة باللّيل.', e: "We're going out with the crew tonight.", r: 'hanúxrug má3a -ššílla billēl.', t: 58 },
  { id: 20030, targetAr: 'فكك', a: 'فُكَّك مِن الكَلام ده وِخَلّينا نِشْتَغَل.', e: "Forget about that talk and let's get to work.", r: 'fókkak min ilkalām da wixallīna ništáɣal.', t: 58 },
  { id: 20031, targetAr: 'سيبك', a: 'سيبَك مِنُّه، هوّ بيْحِبّ يِتْكَلِّم.', e: "Ignore him, he just likes to talk.", r: 'sībak mínnu, húwwa biyɧíbb yitkállim.', t: 58 },
  { id: 20032, targetAr: 'طنش', a: 'طنِّش كَلامُه وِكَبَّر دِماغَك.', e: "Ignore what he says and don't sweat it.", r: 'ʈánniš kalāmu wikábbar dimāɣak.', t: 58 },
  { id: 20033, targetAr: 'رخم', a: 'الزّحْمة الصُّبْح رِخْمة أَوي.', e: 'Morning traffic is super annoying.', r: 'izzáɧma -ȿȿúbɧ ríxma ʔáwi.', t: 58 },
  { id: 20034, targetAr: 'هري', a: 'بَلاش هَرْي وِهات مِن الآخِر.', e: 'Cut the rambling and get to the point.', r: 'balāš háry wihāt min ilʔāxir.', t: 58 },
  { id: 20035, targetAr: 'حوار', a: 'الحِوار ده طَلَع كِبير أَوي.', e: 'That whole situation turned out to be huge.', r: 'ilɧiwār da ʈála3 kibīr ʔáwi.', t: 58 },
  { id: 20036, targetAr: 'خناقه', a: 'حَصَلِت خِناقة في الشّارِع إمْبارِح.', e: 'There was a fight in the street yesterday.', r: 'ɧáȿalit xināʔa fi -ššāri3 imbāriɧ.', t: 58 },
  { id: 20037, targetAr: 'قفش', a: 'هوّ قَفَش لِيه؟ أنا كُنْت بَهَزَّر!', e: 'Why did he get defensive? I was just joking!', r: 'húwwa ʔáfaš lē? ʔána kunt baházzar!', t: 58 },
  { id: 20038, targetAr: 'ظبط', targetEnMatch: 'hook up', a: 'ما تِقْلَقْش، هَظبّط لَك المَوضوع.', e: "Don't worry, I'll sort the whole thing out for you.", r: 'ma tiʔláʔš, haʐábbaʈlak ilmawɖū3.', t: 58 },
  { id: 20039, targetAr: 'انجز', a: 'إنجِز، مَفيش وَقْت خالِص!', e: "Hurry up, there's no time at all!", r: 'ʔíngiz, mafīš waʔt xāliȿ!', t: 58 },
  { id: 20040, targetAr: 'اخلع', a: 'الجَوّ بَقا رِخِم، يَلّا نِخْلَع.', e: "The vibe got awkward, let's bounce.", r: 'ilgáwwə báʔa ríxim, yálla níxla3.', t: 58 },
];

export const MASRY_EXTRA_EXAMPLES: RawEntry[] = EXAMPLE_SEEDS.map((s) => ({
  i: s.id,
  a: s.a,
  p: stripDiacritics(s.a),
  e: s.e,
  t: s.t,
  k: 's',
  r: s.r,
  f: formatRawRomanization(s.r, 'franco'),
  m: formatRawRomanization(s.r, 'simple'),
  au: 0,
}));

export function attachCuratedExamples(entries: RawEntry[]): RawEntry[] {
  const norm = (s: string) =>
    stripDiacritics(s)
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .trim();

  const byTarget = new Map<string, ExampleSeed[]>();
  for (const s of EXAMPLE_SEEDS) {
    const k = norm(s.targetAr);
    const list = byTarget.get(k);
    if (list) list.push(s);
    else byTarget.set(k, [s]);
  }

  return entries.map((entry) => {
    if (entry.i < 10000) return entry; // only attach onto curated extras
    const candidates = byTarget.get(norm(entry.p));
    if (!candidates) return entry;
    const matched = candidates.filter(
      (c) => !c.targetEnMatch || entry.e.toLowerCase().includes(c.targetEnMatch.toLowerCase())
    );
    if (!matched.length) return entry;
    const existing = entry.ex || [];
    const merged = Array.from(new Set([...existing, ...matched.map((m) => m.id)]));
    return { ...entry, ex: merged };
  });
}
