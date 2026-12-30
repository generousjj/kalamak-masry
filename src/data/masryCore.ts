import { formatRawRomanization, stripDiacritics } from '../lib/arabic';
import type { EntryKind, RawEntry } from '../lib/types';

/**
 * Core vocabulary supplement: common words missing from the base deck.
 *
 * `evidence` lists the independent sources that support each row:
 *   w  used 3+ times (any inflection) in a 1.4M-word Egyptian Arabic Wikipedia corpus
 *      (github.com/motazsaad/egy-arb-dialect-id, CC BY-SA 4.0)
 *   f  common in general Arabic text (wordfreq zipf >= 2.5); not specific to Egypt
 *   d  used in Egyptian songs, novels or TV subtitles (ArzEn-MultiGenre, CC BY 4.0)
 *   t  human English translations of those lines contain this meaning
 *   k  listed with this meaning in Wiktionary's Egyptian Arabic entries (CC BY-SA)
 *   e  3x+ more frequent in Egyptian than in Standard Arabic Wikipedia (same corpus),
 *      i.e. a distinctly Masry form rather than a word shared with MSA
 *   l  listed with this meaning in Lisaan Masry, an Egyptian Arabic dictionary
 *      (www.lisaanmasry.org, copyright 2007-2020 Mike Green; consulted to verify words,
 *      only looked up where no other Egyptian source was found)
 *   c  used 3+ times in clearly dialectal Egyptian web text (FineWeb2 arz_Arab, ODC-By);
 *      spelling variants counted, sample matches skimmed by hand; mostly checked
 *      only where w, d and k found nothing
 * Matching is automatic, so it is supporting evidence, not proof. Only t and k speak
 * to the meaning. Pronunciations are editorial and not reviewed by a native speaker.
 *
 * IDs are positional (11001 + index) and saved in users' bookmarks: append only,
 * never reorder or delete rows.
 */
type CoreRow = [
  topic: number,
  kind: EntryKind,
  arabic: string,
  romanization: string,
  english: string,
  evidence: string,
  plural?: string,
  pluralRomanization?: string,
  grammar?: string,
];

const ROWS: CoreRow[] = [
  [3, "w", "حَبيبي", "ɧabībi", "my dear, my love; buddy (to a man)", "wfdt", "حَبايْبي", "ɧabáybi", "m."],
  [3, "w", "حَبيبْتي", "ɧabíbti", "my dear, my love (to a woman)", "wfdt", "حَبايْبي", "ɧabáybi", "f."],
  [58, "w", "يا حَبيبي", "ya ɧabībi", "my dear, buddy (addressing a man)", "wfdt"],
  [58, "w", "يا حَبيبْتي", "ya ɧabíbti", "my dear, sweetheart (addressing a woman)", "wfdt"],
  [33, "w", "مُحْتَرَم", "muɧtáram", "respectable, decent, respectful", "wfdt", "مُحْتَرَمين", "muɧtaramīn", "m."],
  [57, "w", "جامِد", "gāmid", "hard, solid; strong, intense", "wfdt", "جامْدين", "gamdīn", "m."],
  [57, "w", "حَقيقي", "ɧaʔīʔi", "real, true, genuine", "wfdt", "حَقيقِيّين", "ɧaʔiʔiyyīn", "m."],
  [57, "w", "أَصْلي", "ʔáȿli", "original, genuine, authentic", "wfd", undefined, undefined, "m."],
  [53, "w", "بِصَحيح", "biȿaɧīɧ", "for real, truly", "fd"],
  [31, "w", "حَقيقة", "ɧaʔīʔa", "truth, reality, fact", "wfdt", "حَقايِق", "ɧaʔāyiʔ", "f."],
  [31, "w", "فِكْرة", "fíkra", "idea, thought", "wfdtk", "أَفْكار", "ʔafkār", "f."],
  [31, "w", "سِرّ", "sirr", "secret", "wfdt", "أَسْرار", "ʔasrār", "m."],
  [31, "w", "حِكاية", "ɧikāya", "story, tale; matter", "wfdt", "حِكايات", "ɧikayāt", "f."],
  [31, "w", "سَبَب", "sábab", "reason, cause", "wfdt", "أَسْباب", "ʔasbāb", "m."],
  [31, "w", "نَتيجة", "natīga", "result, outcome", "wfdt", "نَتايِج", "natāyig", "f."],
  [31, "w", "فَرْق", "farʔ", "difference", "wfdt", "فُروق", "furūʔ", "m."],
  [31, "w", "حَلّ", "ɧall", "solution", "wfdt", "حُلول", "ɧulūl", "m."],
  [31, "w", "غَلْطة", "ɣálʈa", "mistake, error", "wfdt", "غَلَطات", "ɣalaʈāt", "f."],
  [31, "w", "فُرْصة", "fúrȿa", "chance, opportunity", "wfdt", "فُرَص", "fúraȿ", "f."],
  [31, "w", "نَصيحة", "naȿīɧa", "advice, piece of advice", "wfdt", "نَصايِح", "naȿāyiɧ", "f."],
  [31, "w", "تَجْرُبة", "tagrúba", "experience; experiment, trial", "wfdt", "تَجارِب", "tagārib", "f."],
  [31, "w", "مَعْلومة", "ma3lūma", "piece of information, fact", "wf", "مَعْلومات", "ma3lumāt", "f."],
  [31, "w", "هَدَف", "hádaf", "goal, aim, target", "wfd", "أَهْداف", "ʔahdāf", "m."],
  [31, "w", "تَفْكير", "tafkīr", "thinking", "wfdt", undefined, undefined, "m."],
  [31, "w", "تَرْكيز", "tarkīz", "focus, concentration", "wfd", undefined, undefined, "m."],
  [31, "w", "مَعْنى", "má3na", "meaning, sense", "wfdt", "مَعاني", "ma3āni", "m."],
  [31, "w", "تَفْصيلة", "tafȿīla", "detail", "fdt", "تَفاصيل", "tafaȿīl", "f."],
  [31, "v", "رَكِّز", "rákkiz", "to focus, concentrate", "wfdt"],
  [31, "v", "اكْتَشَف", "iktášaf", "to discover, find out", "wfdt"],
  [31, "v", "لاحِظ", "lāɧiʐ", "to notice", "wfdt"],
  [31, "v", "شَكّ", "šakk", "to doubt, suspect", "wfdt"],
  [32, "w", "مَشاعِر", "mašā3ir", "feelings, emotions", "wfdt", undefined, undefined, "pl."],
  [32, "w", "فَرْحة", "fárɧa", "joy, happiness", "wfdt", undefined, undefined, "f."],
  [32, "w", "غَضَب", "ɣáɖab", "anger", "wfdt", undefined, undefined, "m."],
  [32, "w", "زَعَل", "zá3al", "upset, hurt feelings", "wfdtk", undefined, undefined, "m."],
  [32, "w", "أَمَل", "ʔámal", "hope", "wfdt", "آمال", "ʔāmāl", "m."],
  [32, "w", "ثِقة", "síqa", "trust, confidence", "wfdt", undefined, undefined, "f."],
  [32, "w", "راحة", "rāɧa", "comfort, rest", "wfdt", undefined, undefined, "f."],
  [32, "w", "ضَغْط", "ɖaɣʈ", "pressure, stress", "wfdt", "ضُغوط", "ɖuɣūʈ", "m."],
  [32, "w", "تَوَتُّر", "tawáttur", "tension, stress", "wfdt", undefined, undefined, "m."],
  [32, "w", "مِتْوَتَّر", "mitwáttar", "tense, stressed, nervous", "fdt", "مِتْوَتَّرين", "mitwattarīn", "m."],
  [32, "w", "وِحْدة", "wíɧda", "loneliness; unity", "wfdt", undefined, undefined, "f."],
  [32, "w", "غيرة", "ɣīra", "jealousy", "wfdt", undefined, undefined, "f."],
  [32, "w", "غَيْران", "ɣayrān", "jealous", "fdt", "غَيْرانين", "ɣayranīn", "m."],
  [32, "w", "فَخور", "faxūr", "proud", "wfdt", "فَخورين", "faxurīn", "m."],
  [32, "w", "مُحْرَج", "múɧrag", "embarrassed, awkward", "wfdt", "مُحْرَجين", "muɧragīn", "m."],
  [32, "w", "مِتْحَمِّس", "mitɧámmis", "excited, enthusiastic", "wfdt", "مِتْحَمِّسين", "mitɧammisīn", "m."],
  [32, "w", "مِسْتَغْرَب", "mistáɣrab", "surprised, puzzled", "wfdt", "مِسْتَغْرَبين", "mistaɣrabīn", "m."],
  [32, "w", "مُفاجْأة", "mufágʔa", "surprise", "wfdt", "مُفاجَآت", "mufagaʔāt", "f."],
  [32, "w", "نَدْمان", "nadmān", "regretful, sorry", "wdt", "نَدْمانين", "nadmanīn", "m."],
  [32, "w", "مُحْبَط", "múɧbaʈ", "frustrated, discouraged", "fdt", "مُحْبَطين", "muɧbaʈīn", "m."],
  [32, "w", "مُكْتَئِب", "muktáʔib", "depressed", "wf", "مُكْتَئِبين", "muktaʔibīn", "m."],
  [32, "w", "مُمِلّ", "mumíll", "boring", "fd", undefined, undefined, "m."],
  [32, "w", "مَلَل", "málal", "boredom", "wf", undefined, undefined, "m."],
  [32, "v", "وَحَش", "wáɧaš", "to be missed by (someone)", "wfd"],
  [32, "v", "زِعِل", "zí3il", "to get upset, be hurt", "wfdtk"],
  [32, "v", "فِرِح", "fíriɧ", "to be happy, rejoice", "wfdt"],
  [32, "v", "اتْضايِق", "itɖāyiʔ", "to get annoyed, upset", "wf"],
  [32, "v", "اتْعَصَّب", "it3áȿȿab", "to lose one's temper, get angry", "f"],
  [32, "v", "هِدي", "hídi", "to calm down", "wfdt"],
  [32, "v", "طَمِّن", "ʈámmin", "to reassure", "wdt"],
  [32, "v", "نِدِم", "nídim", "to regret", "wfdt"],
  [32, "v", "اسْتَغْرَب", "istáɣrab", "to be surprised, find strange", "wfdtk"],
  [33, "w", "صَريح", "ȿarīɧ", "frank, honest, direct", "wfd", "صُرَحا", "ȿúraɧa", "m."],
  [33, "w", "كَدّاب", "kaddāb", "liar", "w", "كَدّابين", "kaddabīn", "m."],
  [33, "w", "أَمين", "ʔamīn", "honest, trustworthy", "wfdt", "أُمَنا", "ʔúmana", "m."],
  [33, "w", "بَخيل", "baxīl", "stingy, cheap (person)", "wfdt", "بُخَلا", "búxala", "m."],
  [33, "w", "أَناني", "ʔanāni", "selfish", "fdt", "أَنانيّين", "ʔananiyyīn", "m."],
  [33, "w", "مَغْرور", "maɣrūr", "arrogant, conceited", "wfdt", "مَغْرورين", "maɣrurīn", "m."],
  [33, "w", "شُجاع", "šugā3", "brave", "wfd", "شُجْعان", "šug3ān", "m."],
  [33, "w", "جَبان", "gabān", "cowardly, coward", "wfdt", "جُبَنا", "gúbana", "m."],
  [33, "w", "عَنيد", "3anīd", "stubborn", "f", undefined, undefined, "m."],
  [33, "w", "لَطيف", "laʈīf", "nice, kind, pleasant", "wfdt", "لُطاف", "luʈāf", "m."],
  [33, "w", "قَليل الأَدَب", "ʔalīl ilʔádab", "rude, ill-mannered", "wfdt"],
  [33, "w", "فُضولي", "fuɖūli", "curious, nosy", "f", "فُضوليّين", "fuɖuliyyīn", "m."],
  [33, "w", "مَوْهوب", "mawhūb", "talented, gifted", "wf", "مَوْهوبين", "mawhubīn", "m."],
  [33, "w", "مَوْهِبة", "mawhíba", "talent, gift", "wfdt", "مَواهِب", "mawāhib", "f."],
  [33, "w", "شاطِر", "šāʈir", "clever, good at something", "wfd", "شُطّار", "šuʈʈār", "m."],
  [33, "w", "ناجِح", "nāgiɧ", "successful", "wf", "ناجْحين", "nagɧīn", "m."],
  [33, "w", "فاشِل", "fāšil", "failure, unsuccessful", "wfd", "فاشْلين", "fašlīn", "m."],
  [33, "w", "مَسْؤول", "masʔūl", "responsible; official", "wfdt", "مَسْؤولين", "masʔulīn", "m."],
  [33, "w", "مَسْؤولِيّة", "masʔulíyya", "responsibility", "wfdt", "مَسْؤولِيّات", "masʔuliyyāt", "f."],
  [35, "w", "اخْتيار", "ixtiyār", "choice", "wfdt", "اخْتيارات", "ixtiyarāt", "m."],
  [35, "w", "عِنْدَك حَقّ", "3ándak ɧaʔʔ", "you're right (m.)", "wfdt"],
  [35, "w", "مِتَّفِق", "mittífiʔ", "in agreement, agreed", "wfdt", "مِتَّفْقين", "mittifʔīn", "m."],
  [35, "w", "اِتِّفاق", "ittifāʔ", "agreement, deal", "wfd", "اِتِّفاقات", "ittifaʔāt", "m."],
  [35, "w", "مُناقْشة", "munáqša", "discussion", "wfd", "مُناقْشات", "munaqšāt", "f."],
  [35, "v", "اعْتَرَض", "i3táraɖ", "to object", "wfd"],
  [35, "v", "اِتَّفَق", "ittáfaʔ", "to agree, make a deal", "wfdt"],
  [36, "w", "مُحاوْلة", "muɧáwla", "attempt, try", "wfdt", "مُحاوْلات", "muɧawlāt", "f."],
  [0, "w", "مُساعْدة", "musá3da", "help, assistance", "wfdt", "مُساعْدات", "musa3dāt", "f."],
  [0, "w", "حَقّ", "ɧaʔʔ", "right, entitlement; price", "wfdt", "حُقوق", "ɧuʔūʔ", "m."],
  [0, "w", "قيمة", "qīma", "value, worth", "wfdt", "قِيَم", "qíyam", "f."],
  [0, "w", "أَهَمِّيّة", "ʔahammíyya", "importance", "wfdt", undefined, undefined, "f."],
  [0, "w", "نوْع", "nō3", "type, kind, sort", "wfdtk", "أَنْواع", "ʔanwā3", "m."],
  [0, "w", "وَضْع", "waɖ3", "situation, status", "wfdt", "أَوْضاع", "ʔawɖā3", "m."],
  [0, "w", "مَوْضوع", "mawɖū3", "subject, topic, matter", "wfdt", "مَواضيع", "mawaɖī3", "m."],
  [0, "w", "مِثال", "misāl", "example", "wfdt", "أَمْثِلة", "ʔamsíla", "m."],
  [0, "w", "مَثَلاً", "másalan", "for example", "wfdt"],
  [0, "w", "بِداية", "bidāya", "beginning, start", "wfdt", "بِدايات", "bidayāt", "f."],
  [0, "w", "نِهاية", "nihāya", "end, ending", "wfdt", "نِهايات", "nihayāt", "f."],
  [0, "w", "جُزْء", "guzʔ", "part", "wfdt", "أَجْزاء", "ʔagzāʔ", "m."],
  [0, "w", "باقي", "bāʔi", "rest, remainder; change (money)", "wfdt", undefined, undefined, "m."],
  [0, "w", "قايْمة", "qáyma", "list", "wfdt", "قَوايِم", "qawāyim", "f."],
  [0, "w", "خَبَر", "xábar", "piece of news", "wfdt", "أَخْبار", "ʔaxbār", "m."],
  [0, "w", "حَظّ", "ɧaʐʐ", "luck", "wfdt", "حُظوظ", "ɧuʐūʐ", "m."],
  [0, "w", "مَحْظوظ", "maɧʐūʐ", "lucky", "wfdtk", "مَحْظوظين", "maɧʐuʐīn", "m."],
  [0, "w", "صُدْفة", "ȿúdfa", "coincidence, chance", "wfdt", "صُدَف", "ȿúdaf", "f."],
  [0, "w", "خَطَر", "xáʈar", "danger, risk", "wfdt", "أَخْطار", "ʔaxʈār", "m."],
  [0, "w", "أَمان", "ʔamān", "safety, security", "wfdt", undefined, undefined, "m."],
  [0, "w", "قُوّة", "quwwa", "strength, power", "wfdt", "قُوّات", "quwwāt", "f."],
  [0, "w", "طاقة", "ʈāqa", "energy", "wfdt", "طاقات", "ʈaqāt", "f."],
  [0, "w", "نِظام", "niʐām", "system, order", "wfdt", "أَنْظِمة", "ʔanʐíma", "m."],
  [0, "w", "قاعْدة", "qá3da", "rule, base", "wfd", "قَواعِد", "qawā3id", "f."],
  [0, "w", "اِحْتِرام", "iɧtirām", "respect", "wfdt", undefined, undefined, "m."],
  [0, "w", "كَرامة", "karāma", "dignity, self-respect", "wfdt", undefined, undefined, "f."],
  [0, "w", "سُمْعة", "súm3a", "reputation", "wfdt", undefined, undefined, "f."],
  [0, "w", "هِدِيّة", "hidíyya", "gift, present", "wfdt", "هَدايا", "hadāya", "f."],
  [0, "w", "لِسْتة", "lísta", "list", "wfd", "لِسَت", "lísat", "f."],
  [0, "w", "مُحْتَرِف", "muɧtárif", "professional, pro", "wfd", "مُحْتَرِفين", "muɧtarifīn", "m."],
  [57, "w", "خاصّ", "xāȿȿ", "private; special", "wfdt", undefined, undefined, "m."],
  [57, "w", "عامّ", "3āmm", "public, general", "wfdt", undefined, undefined, "m."],
  [57, "w", "مَعْروف", "ma3rūf", "known, well-known", "wfdt", "مَعْروفين", "ma3rufīn", "m."],
  [57, "w", "كامِل", "kāmil", "complete, full", "wfdt", "كامْلين", "kamlīn", "m."],
  [57, "w", "ناقِص", "nāʔiȿ", "missing, incomplete", "wfdt", "ناقْصين", "naʔȿīn", "m."],
  [57, "w", "مَوْجود", "mawgūd", "present, available, there", "wfdt", "مَوْجودين", "mawgudīn", "m."],
  [57, "w", "مُناسِب", "munāsib", "suitable, appropriate", "wfd", "مُناسْبين", "munasbīn", "m."],
  [57, "w", "مَكْسور", "maksūr", "broken", "wfdt", "مَكْسورين", "maksurīn", "m."],
  [57, "w", "مِسْتَعْمَل", "mistá3mal", "used, second-hand", "wfdt", undefined, undefined, "m."],
  [57, "w", "فَظيع", "faʐī3", "terrible, awful; terrific", "wfdk", undefined, undefined, "m."],
  [57, "w", "رائِع", "rāʔi3", "wonderful, splendid", "wfdt", undefined, undefined, "m."],
  [57, "w", "مُمْتاز", "mumtāz", "excellent", "wfdt", "مُمْتازين", "mumtazīn", "m."],
  [57, "w", "هايِل", "hāyil", "great, terrific", "wfdt", "هايْلين", "haylīn", "m."],
  [57, "w", "مُقْرِف", "múʔrif", "disgusting, gross", "fd", undefined, undefined, "m."],
  [57, "w", "مُؤْلِم", "múʔlim", "painful", "wfdt", undefined, undefined, "m."],
  [57, "w", "مُرْهَق", "múrhaq", "exhausted", "wfdt", "مُرْهَقين", "murhaqīn", "m."],
  [57, "w", "حَلال", "ɧalāl", "permissible, lawful (in Islam)", "wfd", undefined, undefined, "m."],
  [57, "w", "مُباشِر", "mubāšir", "direct; live (broadcast)", "wfd", undefined, undefined, "m."],
  [57, "w", "مُؤَقَّت", "muʔáqqat", "temporary", "wfdt", undefined, undefined, "m."],
  [57, "w", "طَبيعي", "ʈabī3i", "natural, normal", "wfdt", undefined, undefined, "m."],
  [57, "w", "مُهْتَمّ", "muhtámm", "interested, concerned", "wfdt", "مُهْتَمّين", "muhtammīn", "m."],
  [57, "w", "جاي", "gayy", "coming; next (e.g. next week)", "wfdtk", "جايّين", "gayyīn", "m."],
  [57, "w", "مُعَيَّن", "mu3áyyan", "specific, particular, certain", "wfdt", undefined, undefined, "m."],
  [53, "w", "بِالظَّبْط", "biʐʐábʈ", "exactly", "wfdt"],
  [53, "w", "بِالذّات", "bizzāt", "especially, in particular", "wfdt"],
  [53, "w", "لِلْأَسَف", "lilʔásaf", "unfortunately", "wfdt"],
  [53, "w", "فَجْأة", "fágʔa", "suddenly", "wfdt"],
  [53, "w", "مَع بَعْض", "má3a ba3ɖ", "together", "wfdt"],
  [53, "w", "لِوَحْدي", "liwáɧdi", "alone, by myself", "wfdt"],
  [53, "w", "بِصَراحة", "biȿarāɧa", "honestly, frankly", "wfdtk"],
  [53, "w", "بِالصُّدْفة", "biȿȿúdfa", "by chance, accidentally", "wfdt"],
  [53, "w", "عَلى فِكْرة", "3ála fíkra", "by the way", "wfdt"],
  [53, "w", "في الآخِر", "fi -lʔāxir", "in the end, finally", "wfdt"],
  [53, "w", "في الأَوِّل", "fi -lʔáwwil", "at first, in the beginning", "wfdt"],
  [53, "w", "قُرَيِّب", "ʔuráyyib", "near, close; soon", "wfdt"],
  [53, "w", "كُلّ شُوَيّة", "kúllə šuwáyya", "every little while, constantly", "wfdt"],
  [53, "w", "يا دوْب", "ya dōb", "barely, just about", "wfdt"],
  [53, "w", "حَوالي", "ɧawāli", "about, around, approximately", "wfdtk"],
  [53, "w", "أَبَداً", "ʔábadan", "never, not at all", "wfdt"],
  [53, "w", "زَيّ بَعْضُه", "zayyə bá3ɖu", "it's all the same, makes no difference", "wfd"],
  [54, "w", "عَلى حَسَب", "3ála ɧásab", "depending on, it depends", "wfdk"],
  [54, "w", "بَدَل ما", "bádal ma", "instead of", "wfdt"],
  [54, "w", "طالَما", "ʈālama", "as long as", "wfdt"],
  [54, "w", "مَع إِنّ", "má3a ʔinn", "although, even though", "wfdt"],
  [54, "w", "لَوْلا", "lōla", "if not for", "wfd"],
  [55, "w", "ضِدّ", "ɖidd", "against", "wfdt"],
  [55, "w", "بِسَبَب", "bisábab", "because of, due to", "wfdtk"],
  [55, "w", "وِسْط", "wisʈ", "middle, among", "wfdt", undefined, undefined, "m."],
  [58, "w", "أَهْلاً", "ʔáhlan", "hello, hi", "wfdt"],
  [58, "w", "أَهْلاً وَسَهْلاً", "ʔáhlan wasáhlan", "welcome, hello", "fdt"],
  [58, "s", "السَّلامُ عَلَيْكُم", "issalāmu 3alēkum", "hello, peace be upon you", "wfdt"],
  [58, "w", "أَلو", "ʔalō", "hello (on the phone)", "wfdtk"],
  [58, "w", "شُكْراً", "šúkran", "thank you, thanks", "wfdtk"],
  [58, "w", "نَوَّرْت", "nawwárt", "welcome, great to have you (m., lit. you brought light)", "fdt"],
  [58, "w", "رَبِّنا مَعاك", "rabbína ma3āk", "God be with you, good luck (to a man)", "wfdt"],
  [58, "w", "رَبِّنا يُسْتُر", "rabbína yústur", "God help us, let's hope for the best", "fdt"],
  [58, "w", "يا خَسارة", "ya xusāra", "what a pity, too bad", "wfd"],
  [58, "w", "يا سَلام", "ya salām", "wow, how nice; oh really? (sarcastic)", "wfdt"],
  [58, "w", "يا نْهار أَبْيَض", "ya nhār ʔábyaɖ", "oh my goodness!", "wf"],
  [58, "w", "بِالتَّوْفيق", "bittawfīq", "good luck", "f"],
  [58, "w", "كُلّ سَنة وإنْت طَيِّب", "kullə sána winta ʈáyyib", "happy birthday, happy holidays (to a man)", "wfdtk"],
  [58, "w", "مَفيش مُشْكِلة", "mafīš muškíla", "no problem", "wfd"],
  [58, "w", "أَيّ خِدْمة", "ʔáyyə xídma", "any time, at your service", "wf"],
  [58, "w", "يا رَبّ", "ya rabb", "oh God, please God, I hope so", "wfdt"],
  [58, "w", "وَاللهِ", "wallāhi", "I swear, honestly; really?", "wfdtk"],
  [58, "w", "بُصّ", "buȿȿ", "look! listen (imp. m.)", "wfdtk"],
  [58, "w", "مُزّة", "múzza", "hot girl, babe (slang)", "f", "مُزَز", "múzaz", "f."],
  [58, "w", "واد", "wād", "boy, kid; dude (casual)", "wfdt", undefined, undefined, "m."],
  [58, "w", "بِتّ", "bitt", "girl (casual, can be rude)", "wfdtk", undefined, undefined, "f."],
  [58, "w", "بَلْطَجي", "balʈági", "thug", "wfdk", "بَلْطَجِيّة", "balʈagíyya", "m."],
  [58, "w", "نَصّاب", "naȿȿāb", "con man, swindler", "wfdt", "نَصّابين", "naȿȿabīn", "m."],
  [58, "w", "عَبْقَري", "3abqári", "genius", "wfdtk", "عَباقْرة", "3abáqra", "m."],
  [58, "w", "مَصْلَحة", "maȿláɧa", "interest, benefit; favor", "wfdt", "مَصالِح", "maȿāliɧ", "f."],
  [58, "w", "واسْطة", "wásʈa", "connections, pull (to get things done)", "fd", undefined, undefined, "f."],
  [58, "w", "دَوْشة", "dáwša", "noise, racket", "wdt", undefined, undefined, "f."],
  [58, "w", "لَخْبَطة", "laxbáʈa", "mess, confusion", "wf", undefined, undefined, "f."],
  [58, "w", "هِزار", "hizār", "joking, kidding", "fd", undefined, undefined, "m."],
  [58, "w", "نُكْتة", "núkta", "joke", "wfdtk", "نُكَت", "núkat", "f."],
  [58, "w", "إِشاعة", "ʔišā3a", "rumor", "wfdt", "إِشاعات", "ʔiša3āt", "f."],
  [58, "w", "فَضيحة", "faɖīɧa", "scandal", "wfd", "فَضايِح", "faɖāyiɧ", "f."],
  [58, "w", "مُصيبة", "muȿība", "disaster, calamity", "wfdt", "مَصايِب", "maȿāyib", "f."],
  [58, "w", "وَرْطة", "wárʈa", "predicament, tight spot", "f", undefined, undefined, "f."],
  [58, "v", "لَخْبَط", "láxbaʈ", "to confuse, mix up", "wfdtk"],
  [58, "v", "اتْخانِق", "itxāniʔ", "to fight, argue", "wd"],
  [58, "v", "صالِح", "ȿāliɧ", "to make up with, reconcile", "wfd"],
  [58, "v", "فَضَح", "fáɖaɧ", "to expose, disgrace", "wfdk"],
  [58, "v", "دَلَّع", "dálla3", "to spoil, pamper", "wfdt"],
  [58, "v", "زَهَّق", "záhhaʔ", "to bore, annoy", "wfdtk"],
  [56, "v", "خِلِص", "xíliȿ", "to be finished, run out", "wfdt"],
  [56, "v", "لَقى", "láʔa", "to find", "wfdt"],
  [56, "v", "ضاع", "ɖā3", "to be lost", "wfdt"],
  [56, "v", "ضَيَّع", "ɖáyya3", "to lose, waste", "wfdt"],
  [56, "v", "رَدّ", "radd", "to answer, reply", "wfdtk"],
  [56, "v", "جاوِب", "gāwib", "to answer", "wfdt"],
  [56, "v", "شَرَح", "šáraɧ", "to explain", "wfdt"],
  [56, "v", "حَسّ", "ɧass", "to feel", "wfdtk"],
  [56, "v", "اسْتَلَم", "istálam", "to receive", "wfd"],
  [56, "v", "دَفَع", "dáfa3", "to pay; to push", "wfdt"],
  [56, "v", "شارِك", "šārik", "to share, participate", "wfdt"],
  [56, "v", "أَنْقَذ", "ʔánqaz", "to rescue, save", "wfdt"],
  [56, "v", "حَمى", "ɧáma", "to protect", "wfdt"],
  [56, "v", "حافِظ عَلى", "ɧāfiʐ 3ála", "to preserve, take care of", "wf"],
  [56, "v", "حَضَّر", "ɧáɖɖar", "to prepare", "wfdt"],
  [56, "v", "رَتِّب", "ráttib", "to arrange, organize", "wfd"],
  [56, "v", "فَرَّق", "fárraʔ", "to separate; to matter", "wfdt"],
  [56, "v", "زَوِّد", "záwwid", "to increase", "wfdtk"],
  [56, "v", "قَلِّل", "ʔállil", "to reduce", "wfd"],
  [56, "v", "كَبَّر", "kábbar", "to enlarge, make bigger", "wfd"],
  [56, "v", "دَخَل", "dáxal", "to enter, go in", "wfdt"],
  [56, "v", "خَرَج", "xárag", "to go out, exit", "wfdk"],
  [56, "v", "هِرِب", "hírib", "to escape, run away", "wfdt"],
  [56, "v", "اسْتَخَبّى", "istaxábba", "to hide (oneself)", "wdt"],
  [56, "v", "خَبّى", "xábba", "to hide (something)", "wfdt"],
  [56, "v", "دَوَّر عَلى", "dáwwar 3ála", "to look for, search", "wfdt"],
  [56, "v", "وَعَد", "wá3ad", "to promise", "wfdtk"],
  [56, "w", "وَعْد", "wa3d", "promise", "wfdtk", "وُعود", "wu3ūd", "m."],
  [56, "v", "وِثِق في", "wísiq fi", "to trust", "f"],
  [56, "v", "سامِح", "sāmiɧ", "to forgive", "wfdt"],
  [56, "v", "أَجْبَر", "ʔágbar", "to force", "wfdt"],
  [56, "v", "احْتاج", "iɧtāg", "to need", "wfdk"],
  [56, "v", "عَلِّم", "3állim", "to teach", "wfdt"],
  [56, "v", "اسْتَعْجِل", "istá3gil", "to hurry, rush", "wfdk"],
  [56, "v", "فَضَّل", "fáɖɖal", "to prefer", "wfd"],
  [56, "v", "احْتَرَم", "iɧtáram", "to respect", "wfdt"],
  [56, "v", "سِكِت", "síkit", "to be quiet, shut up", "wfdt"],
  [56, "v", "دافِع عَن", "dāfi3 3an", "to defend", "wf"],
  [56, "v", "فِشِل", "fíšil", "to fail", "wfdt"],
  [56, "v", "رِجِع", "rígi3", "to return, come back", "wfdtk"],
  [56, "v", "سَلِّف", "sállif", "to lend", "wfd"],
  [56, "v", "اسْتَلَف", "istálaf", "to borrow", "wdt"],
  [56, "v", "لَبِّس", "lábbis", "to dress (someone)", "wfdtk"],
  [56, "v", "دَعَم", "dá3am", "to support", "wf"],
  [56, "v", "حَكى", "ɧáka", "to tell (a story)", "wfdt"],
  [56, "v", "سَجِّل", "sággil", "to record, register", "wfdt"],
  [9, "w", "مَشْروع", "mašrū3", "project", "wfdtk", "مَشاريع", "mašarī3", "m."],
  [9, "w", "مَجْهود", "maghūd", "effort", "wfdt", undefined, undefined, "m."],
  [9, "w", "مَهارة", "mahāra", "skill", "wf", "مَهارات", "maharāt", "f."],
  [9, "w", "نَجاح", "nagāɧ", "success", "wfd", "نَجاحات", "nagaɧāt", "m."],
  [9, "w", "فَشَل", "fášal", "failure", "wfdt", undefined, undefined, "m."],
  [9, "w", "مُنافْسة", "munáfsa", "competition", "wf", "مُنافْسات", "munafsāt", "f."],
  [9, "w", "تَحَدّي", "taɧáddi", "challenge", "wf", "تَحَدِّيات", "taɧaddiyāt", "m."],
  [9, "w", "تَطْوير", "taʈwīr", "development, improvement", "wf", undefined, undefined, "m."],
  [9, "w", "تَجْهيز", "taghīz", "preparation", "wf", "تَجْهيزات", "taghizāt", "m."],
  [9, "w", "فَري لانْس", "firi láns", "freelance", "wf"],
  [9, "w", "انْتِرْڤيو", "intirvyū", "job interview", "wdt", undefined, undefined, "m."],
  [9, "w", "شيفْت", "šift", "shift (at work)", "f", "شيفْتات", "šiftāt", "m."],
  [28, "w", "مُنْتَج", "múntag", "product", "wfd", "مُنْتَجات", "muntagāt", "m."],
  [28, "w", "تَسْويق", "taswīq", "marketing", "wf", undefined, undefined, "m."],
  [28, "w", "ماركة", "márka", "brand", "wfdtk", "مارْكات", "markāt", "f."],
  [27, "w", "مِيزانِيّة", "mizaníyya", "budget", "wf", "مِيزانِيّات", "mizaniyyāt", "f."],
  [27, "w", "مَكْسَب", "máksab", "profit, gain", "wf", "مَكاسِب", "makāsib", "m."],
  [27, "w", "خُسارة", "xusāra", "loss", "wfd", "خَسايِر", "xasāyir", "f."],
  [12, "w", "لابْتوب", "labtōb", "laptop", "wf", undefined, undefined, "m."],
  [12, "w", "واتْساب", "watsāb", "WhatsApp", "fdt", undefined, undefined, "m."],
  [12, "w", "فيس بوك", "fēs būk", "Facebook", "wf", undefined, undefined, "m."],
  [12, "w", "بوسْت", "bōst", "post (on social media)", "wfd", "بوسْتات", "bostāt", "m."],
  [12, "w", "كومِنْت", "kōmint", "comment (online)", "f", "كومِنْتات", "komintāt", "m."],
  [12, "w", "فيدْيو", "vídyu", "video", "wfdt", "فيدْيوهات", "vidyuhāt", "m."],
  [12, "w", "سِلْفي", "sílfi", "selfie", "wf", undefined, undefined, "m."],
  [12, "w", "لينْك", "link", "link (online)", "wf", "لينْكات", "linkāt", "m."],
  [12, "w", "جْروب", "grūb", "group (chat, social)", "wfdt", "جْروبات", "grubāt", "m."],
  [12, "w", "شَبَكة", "šábaka", "network, reception; engagement jewelry", "wfd", "شَبَكات", "šabakāt", "f."],
  [12, "w", "بَطّارِيّة", "baʈʈaríyya", "battery", "wfk", "بَطّارِيّات", "baʈʈariyyāt", "f."],
  [12, "w", "ذَكاء اصْطِناعي", "zakāʔ iȿʈinā3i", "artificial intelligence, AI", "wf", undefined, undefined, "m."],
  [12, "v", "شَحَن", "šáɧan", "to charge (a phone), top up", "wfd"],
  [12, "v", "نَزِّل", "názzil", "to download", "wfdk"],
  [26, "w", "دَليل", "dalīl", "evidence, proof; guide", "wfdt", "أَدِلّة", "ʔadílla", "m."],
  [26, "w", "ضَحِيّة", "ɖaɧíyya", "victim", "wfd", "ضَحايا", "ɖaɧāya", "f."],
  [26, "w", "عُنْف", "3unf", "violence", "wfd", undefined, undefined, "m."],
  [26, "w", "حادْثة", "ɧádsa", "accident", "wf", "حَوادِث", "ɧawādis", "f."],
  [26, "w", "بَريء", "barīʔ", "innocent", "wfdt", "أَبْرِيا", "ʔabríya", "m."],
  [26, "w", "مُذْنِب", "múznib", "guilty", "wfdt", "مُذْنِبين", "muznibīn", "m."],
  [42, "w", "بيئة", "bīʔa", "environment; low-class, tacky (slang)", "wf", undefined, undefined, "f."],
  [42, "w", "طَبيعة", "ʈabī3a", "nature", "wfdt", undefined, undefined, "f."],
  [42, "w", "دُنْيا", "dúnya", "world, life; weather", "wfdtk", undefined, undefined, "f."],
  [42, "w", "مَنْطِقة", "manʈíʔa", "area, region, neighborhood", "wfdt", "مَناطِق", "manāʈiʔ", "f."],
  [42, "w", "ناحْية", "náɧya", "side, direction", "wfdtk", "نَواحي", "nawāɧi", "f."],
  [42, "w", "اتِّجاه", "ittigāh", "direction", "wfdt", "اتِّجاهات", "ittigahāt", "m."],
  [50, "w", "ماضي", "māɖi", "past", "wfdt", undefined, undefined, "m."],
  [50, "w", "مُسْتَقْبَل", "mustáqbal", "future", "wfdt", undefined, undefined, "m."],
  [50, "w", "لَحْظة", "láɧʐa", "moment, second", "wfdtk", "لَحَظات", "laɧaʐāt", "f."],
  [50, "w", "مَرّة", "márra", "time, once", "wfdtk", "مَرّات", "marrāt", "f."],
  [50, "w", "مُناسْبة", "munásba", "occasion", "wfdt", "مُنَاسْبات", "munasbāt", "f."],
  [50, "w", "تاريخ", "tarīx", "date; history", "wfdt", "تَواريخ", "tawarīx", "m."],
  [2, "w", "قَرايِب", "ʔarāyib", "relatives", "wdt", undefined, undefined, "pl."],
  [3, "w", "عَلاقة", "3ilāqa", "relationship", "wfdtk", "عَلاقات", "3ilaqāt", "f."],
  [3, "w", "صَداقة", "ȿadāqa", "friendship", "wfd", "صَداقات", "ȿadaqāt", "f."],
  [3, "w", "حُضْن", "ɧuɖn", "hug, embrace", "wfd", "أَحْضان", "ʔaɧɖān", "m."],
  [3, "w", "خِيانة", "xiyāna", "betrayal, cheating", "wf", undefined, undefined, "f."],
  [3, "v", "خان", "xān", "to betray, cheat on", "wf"],
  [3, "v", "حَضَن", "ɧáɖan", "to hug", "wfdt"],
  [11, "w", "ڤَيْروس", "vayrūs", "virus", "wfdtk", "ڤَيْروسات", "vayrusāt", "m."],
  [11, "w", "كُورونا", "kurōna", "coronavirus, COVID", "wf", undefined, undefined, "f."],
  [11, "w", "دُكْتور نَفْساني", "duktōr nafsāni", "psychiatrist, therapist", "wfdt"],
  [11, "v", "خَفّ", "xaff", "to recover, get better", "wfdt"],
  [13, "w", "أوبَر", "ʔūbar", "Uber", "wf", undefined, undefined, "m."],
  [21, "w", "حَفْلة", "ɧáfla", "party, concert", "wfdtk", "حَفَلات", "ɧafalāt", "f."],
  [21, "w", "خُروجة", "xurūga", "outing, night out", "wfd", "خُروجات", "xurugāt", "f."],
  [23, "w", "لَعّيب", "la33īb", "player", "wd", "لَعّيبة", "la33ība", "m."],
  [48, "w", "أَغْلَب", "ʔáɣlab", "most of", "wfdt"],
  [37, "w", "رَبِّنا", "rabbína", "God, our Lord", "wfdt"],
  [58, "w", "كِده", "kída", "like this, like that, so", "wfdt"],
  [58, "w", "أُمّال", "ʔummāl", "then, so (in questions); of course", "wfdt"],
  [58, "w", "هُوَّ إيه", "húwwa ʔē", "what is it?", "wfdt"],
  [58, "w", "بَلاوي", "balāwi", "troubles, disasters", "wd", undefined, undefined, "pl."],
  [58, "w", "هَيْصة", "hēȿa", "commotion, noisy fun", "wd", undefined, undefined, "f."],
  [58, "w", "سايِب", "sāyib", "loose, unattended", "wfd", undefined, undefined, "m."],
  [6, "w", "شيك", "šīk", "elegant, chic", "f", undefined, undefined, "m."],
  [58, "w", "مِعَلِّم", "mi3állim", "boss, master of a trade; dude (slang)", "wfd", "مِعَلِّمين", "mi3allimīn", "m."],
  [58, "w", "رَيِّس", "ráyyis", "boss, chief (address to a man)", "wf", undefined, undefined, "m."],
  [58, "w", "كابْتِن", "kábtin", "captain, coach; buddy (address)", "wfdt", undefined, undefined, "m."],
  [58, "w", "حاجّ", "ɧagg", "pilgrim; respectful address to an older man", "wfdt", "حُجّاج", "ɧuggāg", "m."],
  [58, "w", "سِتّ الكُلّ", "sitt ilkúll", "respectful, affectionate address to a woman", "wfd"],
  [58, "w", "بيه", "bēh", "sir (address to a man)", "wfd", "بَهَوات", "bahawāt", "m."],
  [58, "w", "هانِم", "hānim", "lady, madam", "wfdtk", "هَوانِم", "hawānim", "f."],
  [58, "w", "عَمّو", "3ámmu", "uncle (address to an older man)", "fk", undefined, undefined, "m."],
  [58, "w", "يا لَهْوي", "ya láhwi", "oh no! (mostly said by women)", "fd"],
  [58, "w", "يا خَبَر", "ya xábar", "oh my! good heavens!", "wfd"],
  [58, "w", "إِخْص عَليك", "ʔíxȿə 3alēk", "shame on you (to a man)", "wfdt"],
  [58, "w", "إيه دَه", "ʔē da", "what is this?!", "wfdt"],
  [58, "w", "مالَك", "mālak", "what's wrong with you? (to a man)", "wfdt"],
  [58, "w", "مالِك", "mālik", "what's wrong with you? (to a woman)", "wfdt"],
  [58, "w", "فيه إيه", "fī ʔē", "what's going on? what's the matter?", "wfdt"],
  [58, "w", "مِش مُهِمّ", "miš muhímm", "it doesn't matter, not important", "wfdt"],
  [58, "w", "مِش عارِف", "miš 3ārif", "I don't know (said by a man)", "wfdt"],
  [58, "w", "عَلى راسي", "3ála rāsi", "with pleasure, gladly (lit. on my head)", "wf"],
  [58, "w", "مِن عينَيَّ", "min 3enáyya", "with pleasure (lit. from my eyes)", "wf"],
  [58, "w", "تَحْت أَمْرَك", "taɧtə ʔámrak", "at your service (to a man)", "wfd"],
  [58, "w", "اتْفَضَّل", "itfáɖɖal", "go ahead, here you are, come in (to a man)", "fdtk"],
  [58, "w", "رَبِّنا يِخَلّيك", "rabbína yixallīk", "God keep you, thank you (to a man)", "wf"],
  [58, "w", "البَقِيّة في حَياتَك", "ilbaʔíyya fi ɧayātak", "my condolences (to a man)", "wfdt"],
  [58, "w", "حَمْد الله عَلى السَّلامة", "ɧamdilla 3ála -ssalāma", "welcome back, glad you're safe", "wfdt"],
  [58, "w", "مَع السَّلامة", "má3a -ssalāma", "goodbye", "wfdt"],
  [58, "w", "تَشَرَّفْنا", "tašarráfna", "nice to meet you", "f"],
  [58, "w", "فُرْصة سَعيدة", "fúrȿa sa3īda", "nice to meet you", "wf"],
  [58, "v", "بَهْدِل", "báhdil", "to mess up; to humiliate, scold", "w"],
  [58, "v", "زِهِق", "zíhiʔ", "to get bored, fed up", "wfdtk"],
  [58, "v", "خَرْبِش", "xárbiš", "to scratch", "fk"],
  [56, "v", "فَرْقَع", "fárʔa3", "to pop, explode, burst", "wfdt"],
  [58, "v", "عاكِس", "3ākis", "to flirt with, catcall, harass", "f"],
  [58, "v", "اتْشَيِّك", "itšáyyik", "to dress up", "w"],
  [58, "v", "اتْفَسَّح", "itfássaɧ", "to go out for fun, go on an outing", "wd"],
  [56, "v", "رَوَّح", "ráwwaɧ", "to go home", "wfdtk"],
  [56, "v", "نَسّى", "nássa", "to make (someone) forget", "wfdtk"],
  [56, "v", "بَطَّل", "báʈʈal", "to quit, stop (doing)", "wfdt"],
  [56, "v", "لِحِق", "líɧiʔ", "to catch up, make it in time", "wfdt"],
  [56, "v", "فات", "fāt", "to pass, go by", "wfdt"],
  [56, "v", "عَزَم", "3ázam", "to invite, treat", "wfd"],
  [56, "v", "فاصِل", "fāȿil", "to haggle, bargain", "wfd"],
  [56, "v", "صَرَف", "ȿáraf", "to spend (money)", "wfd"],
  [56, "v", "بَصّ", "baȿȿ", "to look", "wfdtk"],
  [56, "v", "فَرَّج", "fárrag", "to show (something to someone)", "wfd"],
  [56, "v", "اتْفَرَّج", "itfárrag", "to watch", "wfdt"],
  [56, "v", "طَفّى", "ʈáffa", "to turn off, put out", "wfdt"],
  [56, "v", "كَبّ", "kabb", "to pour out, spill", "wf"],
  [56, "v", "وَلَّع", "wálla3", "to light, set on fire", "wfdt"],
  [56, "v", "لَفّ", "laff", "to wrap; to turn, go around", "wfdtk"],
  [56, "v", "عَلَّق", "3állaʔ", "to hang; to comment", "wfdt"],
  [56, "v", "قَصّ", "ʔaȿȿ", "to cut (with scissors)", "wfd"],
  [56, "v", "نَقّى", "náʔʔa", "to pick out, choose", "wfdt"],
  [56, "v", "اسْتاهِل", "istāhil", "to deserve", "fd"],
  [56, "v", "اتْعَوِّد", "it3áwwid", "to get used to", "wfdt"],
  [56, "v", "اعْتَذَر", "i3tázar", "to apologize", "wfdt"],
  [56, "v", "حَذَّر", "ɧázzar", "to warn", "wf"],
  [56, "v", "هَدِّد", "háddid", "to threaten", "wfdk"],
  [56, "v", "اتَّهَم", "ittáham", "to accuse", "wfdt"],
  [56, "v", "تَرْجِم", "tárgim", "to translate", "wfk"],
  [56, "v", "لِعِب", "lí3ib", "to play", "wfdt"],
  [56, "v", "سِبِق", "sábaʔ", "to get ahead of, precede", "wfd"],
  [56, "v", "تابِع", "tābi3", "to follow, keep up with", "wfdt"],
  [56, "v", "مَلى", "mála", "to fill", "wfd"],
  [56, "v", "فَضّى", "fáɖɖa", "to empty; to free up", "wfdt"],
  [56, "v", "ناقِش", "nāqiš", "to discuss", "wf"],
  [56, "v", "كَلِّم", "kállim", "to talk to, call (someone)", "wfdt"],
  [21, "w", "مَنْظَر", "mánʐar", "view, scenery; appearance", "wfd", "مَناظِر", "manāʐir", "m."],
  [5, "w", "ريحة", "rīɧa", "smell, scent", "wfdt", "رَوايِح", "rawāyiɧ", "f."],
  [48, "w", "كِمِّيّة", "kimmíyya", "amount, quantity", "wfd", "كِمِّيّات", "kimmiyyāt", "f."],
  [0, "w", "عَلامة", "3alāma", "sign, mark", "wfdt", "عَلامات", "3alamāt", "f."],
  [7, "w", "خُرْم", "xurm", "hole", "wfk", "خْرام", "xrām", "m."],
  [0, "w", "تَأْثير", "taʔsīr", "effect, influence", "wfdt", undefined, undefined, "m."],
  [0, "w", "تَغْيير", "taɣyīr", "change", "wfdt", "تَغْييرات", "taɣyirāt", "m."],
  [0, "w", "سَيْطَرة", "sayʈára", "control, domination", "wfdt", undefined, undefined, "f."],
  [0, "w", "حِماية", "ɧimāya", "protection", "wfd", undefined, undefined, "f."],
  [33, "w", "مُعامْلة", "mu3ámla", "treatment, dealings", "wfdt", "مُعامْلات", "mu3amlāt", "f."],
  [33, "w", "تَعامُل", "ta3āmul", "dealing with, interaction", "wfdt", undefined, undefined, "m."],
  [32, "w", "رَدّ فِعْل", "raddə fi3l", "reaction", "wf"],
  [33, "w", "سُلوك", "sulūk", "behavior", "wf", undefined, undefined, "m."],
  [33, "w", "عادة", "3āda", "habit, custom", "wfdt", "عادات", "3adāt", "f."],
  [5, "w", "جَمال", "gamāl", "beauty", "wfdt", undefined, undefined, "m."],
  [28, "w", "جَوْدة", "gáwda", "quality", "wfdt", undefined, undefined, "f."],
  [0, "w", "مَرْحَلة", "marɧála", "stage, phase", "wfdt", "مَراحِل", "marāɧil", "f."],
  [28, "w", "شَرْط", "šarʈ", "condition, term", "wfd", "شُروط", "šurūʈ", "m."],
  [28, "w", "عَقْد", "3aʔd", "contract", "wfdt", "عُقود", "3uʔūd", "m."],
  [35, "w", "إِذْن", "ʔizn", "permission", "wfdt", undefined, undefined, "m."],
  [0, "w", "مُشارْكة", "mušárka", "participation, sharing", "wf", "مُشارْكات", "mušarkāt", "f."],
  [23, "w", "جايْزة", "gáyza", "prize, award", "wf", "جَوايِز", "gawāyiz", "f."],
  [30, "w", "عَدوّ", "3adúww", "enemy", "wfdt", "أَعْداء", "ʔa3dāʔ", "m."],
  [37, "w", "جِنّ", "ginn", "jinn, spirits", "wfd", undefined, undefined, "coll."],
  [37, "w", "عَفْريت", "3afrīt", "ghost, demon; little devil (naughty child)", "wfdt", "عَفاريت", "3afarīt", "m."],
  [44, "w", "وَحْش", "waɧš", "monster, beast", "wfdtk", "وُحوش", "wuɧūš", "m."],
  [21, "w", "سِحْر", "siɧr", "magic", "wfdt", undefined, undefined, "m."],
  [31, "w", "جُنون", "gunūn", "madness, insanity", "wfd", undefined, undefined, "m."],
  [23, "w", "لُغْز", "luɣz", "riddle, puzzle, mystery", "wfdt", "أَلْغاز", "ʔalɣāz", "m."],
  [24, "w", "مُغامْرة", "muɣámra", "adventure", "wfdt", "مُغامْرات", "muɣamrāt", "f."],
  [21, "w", "شُهْرة", "šúhra", "fame", "wfdt", undefined, undefined, "f."],
  [21, "w", "مَشْهَد", "mášhad", "scene", "wfd", "مَشاهِد", "mašāhid", "m."],
  [23, "w", "مُسابْقة", "musábqa", "contest, competition", "wfdt", "مُسابْقات", "musabqāt", "f."],
  [0, "w", "حَدّ", "ɧadd", "someone, anyone; limit", "wfdtk"],
  [0, "w", "كُلّ واحِد", "kullə wāɧid", "each one, everyone", "wfdt"],
  [0, "w", "نَفْس", "nafs", "same; self", "wfdt"],
  [0, "w", "حاجات كْتير", "ɧagāt kitīr", "lots of things", "wfdt"],
  [0, "w", "عالَم", "3ālam", "world", "wfdt", undefined, undefined, "m."],
  [0, "w", "اِسْتِعْمال", "isti3māl", "use, usage", "wf", "اِسْتِعْمالات", "isti3malāt", "m."],
  [0, "w", "ميزة", "mīza", "advantage, feature", "wfd", "مُمَيِّزات", "mumayyizāt", "f."],
  [0, "w", "عيب", "3ēb", "flaw, fault, disadvantage", "wfdt", "عُيوب", "3uyūb", "m."],
  [0, "w", "سِلاح", "silāɧ", "weapon", "wfdt", "أَسْلِحة", "ʔaslíɧa", "m."],
  [0, "w", "مُؤَسَّسة", "muʔassása", "institution, organization", "wfdt", "مُؤَسَّسات", "muʔassasāt", "f."],
  [0, "w", "جَمْعِيّة", "gam3íyya", "association, charity; money-saving circle", "wf", "جَمْعِيّات", "gam3iyyāt", "f."],
  [0, "w", "مَصْدَر", "máȿdar", "source", "wfd", "مَصادِر", "maȿādir", "m."],
  [0, "w", "نَموذَج", "namūzag", "model, sample, form", "wfd", "نَماذِج", "namāzig", "m."],
  [0, "w", "تَجْميع", "tagmī3", "collecting, assembly", "wfd", undefined, undefined, "m."],
  [0, "w", "إِنْتاج", "ʔintāg", "production", "wf", undefined, undefined, "m."],
  [0, "w", "أَداء", "ʔadāʔ", "performance", "wf", undefined, undefined, "m."],
  [0, "w", "مُقابِل", "muqābil", "in exchange for, opposite", "wfd"],
  [0, "w", "نَقْص", "naʔȿ", "lack, shortage", "wfd", undefined, undefined, "m."],
  [0, "w", "سِلْبِيّات", "silbiyyāt", "negatives, downsides", "f", undefined, undefined, "pl."],
  [0, "w", "إيجابي", "ʔigābi", "positive", "wf", undefined, undefined, "m."],
  [0, "w", "سَلْبي", "sálbi", "negative; passive", "wfdt", undefined, undefined, "m."],
  [0, "w", "إِمْكانِيّة", "ʔimkaníyya", "possibility, potential", "wfdt", "إِمْكانِيّات", "ʔimkaniyyāt", "f."],
  [0, "w", "اِحْتِمال", "iɧtimāl", "possibility, probability", "wfdt", "اِحْتِمالات", "iɧtimalāt", "m."],
  [0, "w", "سُلْطة", "súlʈa", "authority, power", "wfdt", "سُلْطات", "sulʈāt", "f."],
  [0, "w", "حِوار", "ɧiwār", "dialogue, conversation", "wfdt", "حِوارات", "ɧiwarāt", "m."],
  [0, "w", "خِلاف", "xilāf", "disagreement, dispute", "wf", "خِلافات", "xilafāt", "m."],
  [0, "w", "حَضارة", "ɧaɖāra", "civilization", "wf", "حَضارات", "ɧaɖarāt", "f."],
  [0, "w", "تَقاليد", "taqalīd", "traditions", "wf", undefined, undefined, "pl."],
  [0, "w", "جيل", "gīl", "generation", "wfdt", "أَجْيال", "ʔagyāl", "m."],
  [0, "w", "عادِل", "3ādil", "fair, just", "wfd", undefined, undefined, "m."],
  [0, "w", "عَدْل", "3adl", "justice, fairness", "wfdt", undefined, undefined, "m."],
  [0, "w", "ظُلْم", "ʐulm", "injustice", "wfd", undefined, undefined, "m."],
  [0, "w", "مَظْلوم", "maʐlūm", "wronged, treated unfairly", "wf", "مَظْلومين", "maʐlumīn", "m."],
  [0, "w", "ظالِم", "ʐālim", "unjust, cruel", "wfd", "ظَلَمة", "ʐálama", "m."],
  [57, "w", "ثابِت", "sābit", "fixed, stable, constant", "wfdt", "ثابْتين", "sabtīn", "m."],
  [57, "w", "نادِر", "nādir", "rare", "wfdt", undefined, undefined, "m."],
  [57, "w", "واطي", "wāʈi", "low; mean, despicable", "wdt", "واطْيين", "waʈyīn", "m."],
  [57, "w", "لازِق", "lāziʔ", "sticky, stuck", "wdt", "لازْقين", "lazʔīn", "m."],
  [57, "w", "فَخْم", "faxm", "luxurious, grand", "wfd", undefined, undefined, "m."],
  [57, "w", "عالَمي", "3alámi", "global, world-class", "wf", undefined, undefined, "m."],
  [57, "w", "مَحَلّي", "maɧálli", "local", "wfdt", undefined, undefined, "m."],
  [57, "w", "رَئيسي", "raʔīsi", "main, principal", "wfdt", undefined, undefined, "m."],
  [57, "w", "أَساسي", "ʔasāsi", "basic, essential", "wf", undefined, undefined, "m."],
  [57, "w", "رَسْمي", "rásmi", "official, formal", "wfdt", undefined, undefined, "m."],
  [57, "w", "حالي", "ɧāli", "current, present", "wfdt", undefined, undefined, "m."],
  [57, "w", "سابِق", "sābiʔ", "former, previous, ex-", "wfd", "سابْقين", "sabʔīn", "m."],
  [57, "w", "مُتاح", "mutāɧ", "available", "wfd", undefined, undefined, "m."],
  [57, "w", "مَمْنوع", "mamnū3", "forbidden, not allowed", "wfdt", undefined, undefined, "m."],
  [57, "w", "مَسْموح", "masmūɧ", "allowed, permitted", "wfdt", undefined, undefined, "m."],
  [57, "w", "مَطْلوب", "maʈlūb", "required, wanted", "wfdk", "مَطْلوبين", "maʈlubīn", "m."],
  [57, "w", "مُعَقَّد", "mu3áqqad", "complicated, complex", "wfdt", "مُعَقَّدين", "mu3aqqadīn", "m."],
  [57, "w", "مُمَيَّز", "mumáyyaz", "special, distinctive", "wfd", "مُمَيَّزين", "mumayyazīn", "m."],
  [57, "w", "وَحيد", "waɧīd", "only, lonely", "wfdt", undefined, undefined, "m."],
  [53, "w", "فَوْراً", "fáwran", "immediately, right away", "wfd"],
  [53, "w", "تَماماً", "tamāman", "completely, totally", "wfdt"],
  [53, "w", "في نَفْس الوَقْت", "fi náfs ilwáʔt", "at the same time, meanwhile", "wfdt"],
  [53, "w", "مِن قَبْل كِده", "min ʔáblə kída", "before, previously", "wfd"],
  [53, "w", "بِسُهولة", "bisuhūla", "easily", "wfdt"],
  [53, "w", "قَدّ إيه", "ʔaddə ʔē", "how much, how long", "wfdtk"],
  [54, "w", "وَإِلّا", "wílla", "or else, otherwise", "wfdt"],
  [54, "w", "يا إِمّا", "yaʔímma", "either, or else", "wfd"],
  [56, "v", "طَوَّر", "ʈáwwar", "to develop, improve", "wf"],
  [56, "v", "أَنْتَج", "ʔántag", "to produce", "wf"],
  [56, "v", "اعْتَبَر", "i3tábar", "to consider", "wfdt"],
  [56, "v", "اتْفاوِض", "itfāwiɖ", "to negotiate", "wfd"],
  [56, "v", "خَطَّط", "xáʈʈaʈ", "to plan", "wfdt"],
  [56, "v", "أَعْلَن", "ʔá3lan", "to announce", "wfdt"],
  [56, "v", "انْتَشَر", "intášar", "to spread, become widespread", "wfdt"],
  [56, "v", "وَفَّر", "wáffar", "to save (time, money); to provide", "wfdt"],
  [56, "v", "اعْتَمَد عَلى", "i3támad 3ála", "to depend on, rely on", "wf"],
  [56, "v", "سَبَّب", "sábbib", "to cause", "wfdt"],
  [56, "v", "وَصَل", "wáȿal", "to connect", "wfd"],
  [56, "v", "فَصَل", "fáȿal", "to separate, disconnect; to fire (from a job)", "wfd"],
  [56, "v", "راقِب", "rāqib", "to watch, monitor", "wfdt"],
  [56, "v", "اتْحَكِّم في", "itɧákkim fi", "to control", "wfdt"],
  [56, "v", "انْضَمّ", "inɖámm", "to join", "wf"],
  [56, "v", "انْسَحَب", "insáɧab", "to withdraw", "wfd"],
  [56, "v", "تَجاهِل", "tagāhil", "to ignore", "wf"],
  [56, "v", "عاتِب", "3ātib", "to reproach (a friend)", "wfd"],
  [56, "v", "واسى", "wāsa", "to console", "fdt"],
  [56, "v", "هَنّى", "hánna", "to congratulate", "wfd"],
  [56, "v", "بارِك", "bārik", "to bless; to congratulate", "wfd"],
  [56, "v", "احْتَفَل", "iɧtáfal", "to celebrate", "wfdt"],
  [56, "v", "اسْتَفاد", "istafād", "to benefit", "wfd"],
  [56, "v", "ضَحّى", "ɖáɧɧa", "to sacrifice", "wf"],
  [56, "v", "قِلِق", "ʔíliʔ", "to worry", "wfdt"],
  [32, "w", "قَلَق", "ʔálaʔ", "worry, anxiety", "wfdt", undefined, undefined, "m."],
  [32, "w", "صَدْمة", "ȿádma", "shock, trauma", "wf", "صَدَمات", "ȿadamāt", "f."],
  [12, "w", "بَيانات", "bayanāt", "data", "wfd", undefined, undefined, "pl."],
  [12, "w", "كود", "kōd", "code", "wf", "أَكْواد", "ʔakwād", "m."],
  [28, "w", "اِسْتِثْمار", "istismār", "investment", "wf", "اِسْتِثْمارات", "istismarāt", "m."],
  [28, "w", "شَريك", "širīk", "partner", "wfdt", "شُرَكا", "šúraka", "m."],
  [28, "w", "بِضاعة", "biɖā3a", "goods, merchandise", "f", "بَضايِع", "baɖāyi3", "f."],
  [42, "w", "مَكان عامّ", "makān 3āmm", "public place", "wf"],
  [42, "w", "حُفْرة", "ɧúfra", "hole, pit", "wfd", "حُفَر", "ɧúfar", "f."],
  [0, "w", "شَجَرة", "šágara", "tree", "wfdtk", "شَجَر", "šágar", "f."],
  [50, "w", "ليل", "lēl", "night, nighttime", "wfdtk", undefined, undefined, "m."],
  [55, "w", "عَنْد", "3and", "at (someone's place); to have", "wfdtk"],
  [8, "w", "لِبّ", "libb", "edible seeds (sunflower, melon)", "wfdk", undefined, undefined, "m."],
  [12, "w", "موتور", "mutōr", "motor, engine", "wfdtk", undefined, undefined, "m."],
  [6, "w", "كُحْل", "kuɧl", "kohl (eyeliner)", "wfdtk", undefined, undefined, "m."],
  [56, "v", "لَمّ", "lamm", "to collect, gather", "wfdk"],
  [6, "w", "عِطْر", "3iʈr", "perfume, cologne", "wfk", "عُطور", "3uʈūr", "m."],
  [8, "w", "كَرْكَديه", "karkadē", "hibiscus tea", "wk", undefined, undefined, "m."],
  [18, "w", "دَفْتَر", "dáftar", "notebook, register", "wfdtk", "دَفاتِر", "dafātir", "m."],
  [44, "w", "قِرْد", "ʔird", "monkey", "wfdk", "قُرود", "ʔurūd", "m."],
  [58, "w", "نَعَم", "ná3am", "yes? (answering when called); pardon?", "wfdtk"],
  [52, "w", "مِنين", "minēn", "from where?", "wfdtk"],
  [58, "w", "بِرافو", "bravo", "bravo, well done", "wfdtk"],
  [7, "w", "بَلَكونة", "balakōna", "balcony", "wfdtk", "بَلَكونات", "balakonāt", "f."],
  [7, "w", "طُرْقة", "ʈúrʔa", "corridor, hallway", "fdtk", undefined, undefined, "f."],
  [42, "w", "دُخّان", "duxxān", "smoke", "wfdtk", undefined, undefined, "m."],
  [7, "w", "إِزاز", "ʔizāz", "glass (material)", "wdt", undefined, undefined, "m."],
  [56, "v", "خاف", "xāf", "to be afraid, to fear", "wfdtk"],
  [53, "w", "بَرّا", "bárra", "outside, outdoors; abroad", "wfdtk"],
  [6, "w", "روج", "rōž", "lipstick", "wfk", undefined, undefined, "m."],
  [44, "w", "تور", "tōr", "bull, ox", "wfk", "تيران", "tirān", "m."],
  [7, "w", "بَرّاد", "barrād", "teapot", "wfk", undefined, undefined, "m."],
  [8, "w", "شَبَت", "šábat", "dill", "wfk", undefined, undefined, "m."],
  [56, "v", "صَرَخ", "ȿárax", "to scream, shout", "wfdtk"],
  [44, "w", "جاموس", "gamūs", "buffalo", "fk", undefined, undefined, "coll."],
  [56, "v", "لام", "lām", "to blame", "wfdk"],
  [58, "w", "حَضْرِتَك", "ɧaɖrítak", "you (polite, to a man)", "fdtk"],
  [58, "w", "حَضْرِتِك", "ɧaɖrítik", "you (polite, to a woman)", "fdtk"],
  [54, "w", "إِذا", "ʔíza", "if, whether", "wfdtk"],
  [37, "w", "تَوْبة", "tōba", "repentance; never again!", "wfdk", undefined, undefined, "f."],
  [33, "w", "ذوق", "zōʔ", "taste; good manners, tact", "wfdtk", undefined, undefined, "m."],
  [54, "w", "حَتّى", "ɧátta", "even", "wfdtk"],
  [56, "v", "أَصَرّ", "ʔaȿárr", "to insist", "wfdtk"],
  [56, "v", "نَفَع", "náfa3", "to be useful, work, be suitable", "wfdt"],
  [13, "w", "مَغْسَلة", "maɣsála", "car wash", "fk", undefined, undefined, "f."],
  [57, "w", "شَديد", "šidīd", "strong, intense, severe", "wfdk", undefined, undefined, "m."],
  [44, "w", "ناموس", "namūs", "mosquitoes", "wfdtk", undefined, undefined, "coll."],
  [33, "w", "صَراحة", "ȿarāɧa", "frankness, honesty", "wfdtk", undefined, undefined, "f."],
  [53, "w", "قَوام", "ʔawām", "quickly, right away", "wfk"],
  [15, "w", "طوبة", "ʈūba", "brick", "wfk", "طوب", "ʈūb", "f."],
  [56, "v", "أَثْبَت", "ʔásbat", "to prove", "wfdtk"],
  [56, "v", "اسْتَرَيَّح", "istaráyyaɧ", "to rest, relax", "wfdtk"],
  [10, "w", "تَخَرُّج", "taxárrug", "graduation", "wfdk", undefined, undefined, "m."],
  [8, "w", "تَمْر هِنْدي", "támrə híndi", "tamarind (drink)", "wfk"],
  [7, "w", "بُرْواز", "birwāz", "picture frame", "fk", "بَراويز", "barawīz", "m."],
  [58, "w", "يَع", "ya3", "yuck!", "wfdtk"],
  [10, "w", "أَبْلة", "ʔábla", "female teacher; older sister (address)", "wfdk", undefined, undefined, "f."],
  [57, "w", "مَتين", "matīn", "solid, sturdy, durable", "wfdtk", undefined, undefined, "m."],
  [0, "w", "كَنْز", "kanz", "treasure", "wfdtk", "كُنوز", "kunūz", "m."],
  [7, "w", "مَرْوَحة", "marwáɧa", "fan (cooling)", "wfdtk", "مَراوِح", "marāwiɧ", "f."],
  [21, "w", "مُهَرِّج", "muhárrig", "clown", "wfk", undefined, undefined, "m."],
  [8, "w", "سيخ", "sīx", "skewer", "wfdtk", "أَسْياخ", "ʔasyāx", "m."],
  [56, "v", "قَشَّر", "ʔáššar", "to peel", "wfdk"],
  [7, "w", "جَرْدَل", "gárdal", "bucket", "wdtk", "جَرادِل", "garādil", "m."],
  [56, "v", "صَبَغ", "ȿábaɣ", "to dye", "wfk"],
  [15, "w", "زَلَط", "zálaʈ", "pebbles, gravel", "wdk", undefined, undefined, "coll."],
  [11, "w", "بِنْج", "bing", "anesthetic", "wfk", undefined, undefined, "m."],
  [58, "w", "زِفْت", "zift", "tar; awful, rubbish (slang)", "wfdtk", undefined, undefined, "m."],
  [58, "v", "رَوَّق", "ráwwaʔ", "to calm down, relax; to tidy up", "fdk"],
  [53, "w", "تَمَلّي", "tamálli", "always", "fdk"],
  [8, "w", "جيلاتي", "žilāti", "ice cream", "wdtk", undefined, undefined, "m."],
  [6, "w", "كوتْشي", "kútši", "sneakers, running shoes", "fk", "كَواتْشي", "kawátši", "m."],
  [58, "w", "نوتي", "nōti", "naughty (of a child)", "fdk", undefined, undefined, "m."],
  [58, "w", "بَقى", "báʔa", "so, then (adds emphasis)", "wfdt"],
  [8, "w", "كاسْتَر", "kástar", "custard", "fk", undefined, undefined, "m."],
  [7, "w", "مَلّاحة", "mallāɧa", "salt shaker", "wfk", undefined, undefined, "f."],
  [58, "w", "لِنْج", "lang", "brand-new", "wk"],
  [8, "w", "عِرْقِسوس", "3irʔisūs", "licorice (drink)", "wfk", undefined, undefined, "m."],
  [8, "w", "عيش الغُراب", "3ēš ilɣurāb", "mushrooms", "wf"],
  [0, "w", "طَوارِئ", "ʈawāriʔ", "emergency", "wfdk", undefined, undefined, "pl."],
  [15, "w", "بوية", "bōya", "paint", "wfdk", undefined, undefined, "f."],
  [7, "w", "بِنْسة", "bínsa", "pliers; hairpin", "fk", undefined, undefined, "f."],
  [31, "w", "مَنْطِقي", "manʈíqi", "logical, sensible", "wfdtk", undefined, undefined, "m."],
  [44, "w", "دَكَر", "dákar", "male", "wfdtk", "دُكورة", "dukūra", "m."],
  [44, "w", "نِتاية", "nitāya", "female (animal)", "wdtk", undefined, undefined, "f."],
  [7, "w", "خَزْنة", "xázna", "safe, vault", "wfk", undefined, undefined, "f."],
  [58, "v", "فَشّ", "fašš", "to deflate; to vent (anger)", "wfdk"],
  [7, "w", "تَرابيزة", "ʈarabēza", "table", "wdt", "تَرابيزات", "ʈarabezāt", "f."],
  [58, "w", "بَني آدَم", "bani ʔādam", "human being, person", "wfdtk", undefined, undefined, "m."],
  [53, "w", "أَكْتَر", "ʔáktar", "more, most", "wfdtk"],
  [58, "w", "أَوَنْطة", "ʔawánʈa", "trickery, deceit, for nothing", "wk", undefined, undefined, "f."],
  [2, "w", "حَما", "ɧáma", "father-in-law", "wfk", undefined, undefined, "m."],
  [53, "w", "جايِز", "gāyiz", "maybe, perhaps", "wfdtk"],
  [7, "w", "أُكْرة", "ʔúkra", "doorknob, handle", "fdk", undefined, undefined, "f."],
  [55, "w", "وَيّا", "wáyya", "with, together with", "wfdk"],
  [55, "w", "قُصاد", "ʔuȿād", "in front of, opposite", "wdk"],
  [23, "w", "كوتْشينة", "kutšīna", "playing cards", "wdtk", undefined, undefined, "f."],
  [58, "w", "كادوه", "kadō", "gift", "fdt", undefined, undefined, "m."],
  [23, "w", "بِلْيارْدو", "bilyárdu", "billiards, pool", "fdtk", undefined, undefined, "m."],
  [58, "w", "يا تَرى", "ya tára", "I wonder…", "wfdt"],
  [58, "w", "ياما", "yāma", "how often! how many!", "wfdk"],
  [58, "w", "في المِشْمِش", "fi -lmíšmiš", "when pigs fly, never (lit. in apricot season)", "wfk"],
  [44, "w", "دِبّانة", "dibbāna", "fly (insect)", "wk", "دِبّان", "dibbān", "f."],
  [58, "v", "بَحْلَق", "báɧlaʔ", "to stare", "fdtk"],
  [44, "w", "بُرْص", "burȿ", "gecko", "fk", "أَبْراص", "ʔabrāȿ", "m."],
  [23, "w", "جُمْباز", "gumbāz", "gymnastics", "fk", undefined, undefined, "m."],
  [11, "w", "ريجيم", "rižīm", "diet", "fk", undefined, undefined, "m."],
  [56, "v", "اتْعَرَّف عَلى", "it3árraf 3ála", "to get to know, meet", "wfd"],
  [58, "v", "اتْبَسَط", "itbásaʈ", "to enjoy oneself, have fun", "wdtk"],
  [7, "w", "سِلِّمة", "sillíma", "step, stair", "wfdtk", "سَلالِم", "salālim", "f."],
  [58, "w", "في سِتّين داهْية", "fi sittīn dáhya", "good riddance, to hell with it", "fdtk"],
  [58, "w", "فالْصو", "fálȿu", "fake (jewelry, goods)", "wk", undefined, undefined, "m."],
  [46, "w", "موڤ", "mōv", "purple", "wfk", undefined, undefined, "m."],
  [7, "w", "موبيلْيا", "mubílya", "furniture", "wdtk", undefined, undefined, "f."],
  [56, "v", "اتْمَتَّع", "itmátta3", "to enjoy", "wfk"],
  [13, "w", "أوتوبيس", "ʔutubīs", "bus", "wdtk", "أوتوبيسات", "ʔutubisāt", "m."],
  [15, "w", "مُحارة", "maɧāra", "plaster", "wfk", undefined, undefined, "f."],
  [58, "w", "أَرْجوك", "ʔargūk", "please, I beg you (to a man)", "wfdtk"],
  [58, "w", "حَدّوتة", "ɧaddūta", "bedtime story, tale", "wfdt", "حَواديت", "ɧawadīt", "f."],
  [58, "v", "اتْعَدَل", "it3ádal", "to straighten up, behave better", "wdk"],
  [56, "w", "شايِف", "šāyif", "seeing, (I) see", "wfdt", "شايْفين", "šayfīn", "m."],
  [56, "v", "ابْتَدى", "ibtáda", "to begin, start", "wfdt"],
  [55, "w", "لِغايِة", "liɣāyit", "until, up to", "wfdt"],
  [53, "w", "سَوا", "sáwa", "together", "wfdt"],
  [58, "w", "ما يِنْفَعْش", "ma yinfá3š", "it won't work, that's not okay", "wd"],
  [58, "w", "ينْفَع", "yínfa3", "it works, it's possible; is it okay?", "wfdt"],
  [56, "w", "لابِس", "lābis", "wearing, dressed", "wfdt", "لابْسين", "labsīn", "m."],
  [56, "w", "واقِف", "wāʔif", "standing", "wfdt", "واقْفين", "waʔfīn", "m."],
  [56, "w", "ساكِت", "sākit", "silent, quiet (person)", "fdt", "ساكْتين", "saktīn", "m."],
  [56, "w", "طالِع", "ʈāli3", "going up, coming out", "wfdt", "طالْعين", "ʈal3īn", "m."],
  [49, "w", "مِلْيون", "milyōn", "million", "wfdt", "مَلايين", "malayīn", "m."],
  [42, "w", "ضوء", "ɖōʔ", "light", "wfdt", "أَضْواء", "ʔaɖwāʔ", "m."],
  [21, "w", "مَهْرَجان", "mahragān", "festival; Egyptian street-music style", "wfd", "مَهْرَجانات", "mahraganāt", "m."],
  [53, "w", "بِالعافْية", "bil3áfya", "by force; barely, with difficulty", "wfdt"],
  [58, "w", "أَوْعى", "ʔíw3a", "don't you dare! watch out! (imp. m.)", "wfdt"],
  [58, "w", "عَشَم", "3ášam", "hope or expectation from a friend", "fd", undefined, undefined, "m."],
  [58, "w", "خاطِر", "xāʈir", "sake, feelings (e.g. for my sake)", "wfd", undefined, undefined, "m."],
  [58, "w", "سَنَد", "sánad", "support, someone to lean on", "wfdt", undefined, undefined, "m."],
  [57, "w", "مُسْتَعِدّ", "musta3ídd", "ready, prepared", "wfdt", "مُسْتَعِدّين", "musta3iddīn", "m."],
  [53, "w", "مُجَرَّد", "mugárrad", "just, merely", "wfdt"],
  [58, "w", "مَفْهوم", "mafhūm", "understood, clear", "wfd", undefined, undefined, "m."],
  [1, "w", "إِنْسان", "ʔinsān", "human being, person", "wfdt", "ناس", "nās", "m."],
  [57, "w", "غَويط", "ɣawīʈ", "deep", "wdt", undefined, undefined, "m."],
  [10, "w", "اخْتِبار", "ixtibār", "test, quiz", "wfdt", "اخْتِبارات", "ixtibarāt", "m."],
  [58, "w", "نَصيب", "naȿīb", "fate, destiny; share", "wfdt", undefined, undefined, "m."],
  [57, "w", "مَكْتوب", "maktūb", "written; destined", "wfdt", "مَكْتوبين", "maktubīn", "m."],
  [33, "w", "شَريف", "šarīf", "honorable, honest", "wfd", "شُرَفا", "šúrafa", "m."],
  [56, "v", "خَلّى", "xálla", "to let, allow; to make (someone do)", "wfdt"],
  [18, "w", "جُرْنال", "gurnāl", "newspaper", "wdt", "جَرانيل", "garanīl", "m."],
  [58, "w", "يِخْرِب بيتَك", "yíxrib bētak", "damn you! (often joking; lit. may your house be ruined)", "fdt"],
  [3, "w", "فِراق", "firāʔ", "parting, separation", "wfd", undefined, undefined, "m."],
  [32, "w", "شوق", "šōʔ", "longing, yearning", "wfd", undefined, undefined, "m."],
  [33, "w", "جاهِل", "gāhil", "ignorant", "wfdt", "جَهَلة", "gáhala", "m."],
  [26, "w", "تَحْقيق", "taɧʔīʔ", "investigation", "wfd", "تَحْقيقات", "taɧʔiʔāt", "m."],
  [0, "w", "أَزْمة", "ʔázma", "crisis", "wfdt", "أَزَمات", "ʔazamāt", "f."],
  [57, "w", "مُسْتَقِرّ", "mustaqírr", "stable, settled", "wfdt", undefined, undefined, "m."],
  [0, "w", "موديل", "mudēl", "model (car, fashion)", "wfdt", "موديلات", "mudelāt", "m."],
  [0, "w", "فَراغ", "farāɣ", "empty space; free time", "wfd", undefined, undefined, "m."],
  [56, "v", "حَلَف", "ɧílif", "to swear (an oath)", "wfdt"],
  [26, "w", "بوليس", "bulīs", "police", "wfdt", undefined, undefined, "m."],
  [32, "w", "اكْتِئاب", "iktiʔāb", "depression", "wfdt", undefined, undefined, "m."],
  [53, "w", "أَخيراً", "ʔaxīran", "finally, at last", "wfdt"],
  [58, "w", "رَبِّنا يِرْحَمُه", "rabbína yirɧámu", "may God have mercy on him (of someone who died)", "f"],
  [58, "w", "الله يِبارِك فيك", "ʔallāh yibārik fīk", "thank you (reply to mabruuk, to a man)", "fdt"],
  [55, "w", "مِعايا", "mi3āya", "with me", "wfd"],
  [36, "w", "عايِز", "3āyiz", "wanting; I want (said by a man)", "wfdtk", "عايْزين", "3ayzīn", "m."],
  [32, "w", "مَكْسوف", "maksūf", "shy, embarrassed", "dt", "مَكْسوفين", "maksufīn", "m."],
  [57, "w", "بايِظ", "bāyiʐ", "spoiled, broken, not working", "dt", "بايْظين", "bayʐīn", "m."],
  [58, "w", "وَحَشْتِني", "waɧáštini", "I missed you (to a man)", "dt"],
  [58, "v", "هَزَّر", "házzar", "to joke, kid around", "dt"],
  [56, "v", "زَعَّق", "zá33aʔ", "to shout, yell", "dt"],
  [58, "w", "مِتْلَخْبَط", "mitláxbaʈ", "confused, mixed up", "dt", "مِتْلَخْبَطين", "mitlaxbaʈīn", "m."],
  [58, "w", "مِبَهْدِل", "mibáhdil", "messy, scruffy", "dt", "مِبَهْدِلين", "mibahdilīn", "m."],
  [58, "w", "طَنْط", "ʈanʈ", "aunt (address to an older woman)", "dt", undefined, undefined, "f."],
  [58, "w", "اتْفَضَّلي", "itfaɖɖáli", "go ahead, here you are, come in (to a woman)", "dt"],
  [58, "v", "كَرْمِش", "kármiš", "to wrinkle, crumple", "dt"],
  [56, "v", "دَلَق", "dálaʔ", "to spill", "dt"],
  [58, "v", "بَرْطَم", "bárʈam", "to mutter, grumble", "d"],
  [58, "v", "رَغى", "ráɣa", "to chatter, chat", "dt"],
  [33, "w", "رَغّاي", "raɣɣāy", "talkative, chatterbox", "dt", "رَغّايين", "raɣɣayīn", "m."],
  [58, "v", "طَفِّش", "ʈáffiš", "to drive (someone) away", "dt"],
  [8, "w", "عُزومة", "3uzūma", "invitation, dinner party", "dt", "عُزومات", "3uzumāt", "f."],
  [6, "w", "سُتْيان", "sutyān", "bra", "k", undefined, undefined, "m."],
  [58, "v", "عَصْلَج", "3áȿlag", "to jam, get stuck; to be stubborn", "dk"],
  [7, "w", "كُبّايَة", "kubbāya", "glass, cup", "k", "كُبّايات", "kubbayāt", "f."],
  [58, "w", "عَسّول", "3assūl", "cute, sweet", "k", undefined, undefined, "m."],
  [33, "w", "حَسود", "ɧasūd", "envious", "k", undefined, undefined, "m."],
  [7, "w", "مَرْيَلة", "maryála", "apron, bib", "dtk", undefined, undefined, "f."],
  [8, "w", "سُبّيط", "subbēʈ", "squid, calamari", "dk", undefined, undefined, "m."],
  [53, "w", "دُغْري", "dúɣri", "straight, straight ahead; straightforward", "k"],
  [40, "w", "ويكة", "wēka", "a dish of minced okra", "k", undefined, undefined, "f."],
  [58, "w", "عَبَط", "3ábaʈ", "silliness, foolishness", "dk", undefined, undefined, "m."],
  [13, "w", "حَنْطور", "ɧanʈūr", "horse-drawn carriage", "k", undefined, undefined, "m."],
  [58, "w", "مايِع", "māyi3", "wishy-washy, effeminate", "k", undefined, undefined, "m."],
  [43, "w", "شَبّورة", "šabbūra", "fog", "k", undefined, undefined, "f."],
  [11, "w", "أَجْزاخانة", "ʔagzaxāna", "pharmacy", "k", undefined, undefined, "f."],
  [58, "v", "تَهْتِه", "táhtih", "to stutter", "k"],
  [9, "w", "نَبَطْشِيّة", "nabaʈšíyya", "(work) shift, duty", "k", undefined, undefined, "f."],
  [56, "v", "سِقِع", "síʔi3", "to be cold", "dk"],
  [58, "v", "فَرْفِش", "fárfiš", "to cheer up, have fun", "k"],
  [13, "w", "شَكْمان", "šakmān", "exhaust pipe", "k", undefined, undefined, "m."],
  [58, "v", "شَقْلِب", "šáʔlib", "to flip over", "dk"],
  [19, "w", "ڤاتْرينة", "vatrīna", "shop window", "k", undefined, undefined, "f."],
  [58, "w", "روبابيكْيا", "rubabíkya", "junk, second-hand scrap", "k", undefined, undefined, "f."],
  [58, "w", "جِتّة", "gítta", "body; corpse", "dk", "جِتَت", "gítat", "f."],
  [8, "w", "ياميش", "yamīš", "dried fruit and nuts (for Ramadan)", "k", undefined, undefined, "m."],
  [8, "w", "شَفّاطة", "šaffāʈa", "drinking straw", "k", undefined, undefined, "f."],
  [53, "w", "عَمْنَوِّل", "3amnáwwil", "last year", "k"],
  [58, "w", "شَقْلَباز", "šaʔlabāz", "somersault, acrobatics", "k", undefined, undefined, "m."],
  [7, "w", "أَباجورة", "ʔabažūra", "lamp (bedside, table)", "dtk", undefined, undefined, "f."],
  [8, "w", "كازوزة", "kazūza", "soft drink", "k", undefined, undefined, "f."],
  [11, "w", "زُغُطّة", "zuɣúʈʈa", "hiccup", "k", undefined, undefined, "f."],
  [2, "w", "بِبْرونة", "bibrūna", "baby bottle", "k", undefined, undefined, "f."],
  [13, "w", "بِسْكِلِتّة", "biskilítta", "bicycle", "k", undefined, undefined, "f."],
  [6, "w", "بابْيون", "babyōn", "bow tie", "dtk", undefined, undefined, "m."],
  [50, "w", "اللّيلادي", "illelādi", "tonight", "k"],
  [13, "w", "كَلاكْس", "kaláks", "car horn", "k", undefined, undefined, "m."],
  [13, "w", "بوجيه", "bužēh", "spark plug", "k", undefined, undefined, "m."],
  [58, "w", "صَعْبان عَلَيَّ", "ȿa3bān 3aláyya", "I feel sorry for (him)", "dt"],
  [58, "w", "بِيِتْهَيَّأْلي", "biyithayyáʔli", "I think, it seems to me", "dt"],
  [53, "w", "بِالنِّسْبالي", "binnisbāli", "for me, as far as I'm concerned", "d"],  // Common-word audit (Dec 2026): high-frequency words that searched empty.
  [36, "w", "لازِم", "lāzim", "must, have to; necessary", "we"],
  [36, "w", "مِش لازِم", "miš lāzim", "don't have to, not necessary", ""],
  [36, "w", "المَفْروض", "ilmafrūɖ", "supposed to, should, ought to", "we"],
  [57, "w", "أَحْسَن", "ʔáɧsan", "better; best", "we"],
  [57, "w", "أَوْحَش", "ʔáwɧaš", "worse; worst", "we"],
  [51, "w", "اللّي", "illi", "who, which, that (relative); the one who", "we"],
  [53, "w", "عُمْرَك", "3úmrak", "ever (in questions, to a man: have you ever…?)", "we"],
  [54, "w", "أَكْمِن", "ʔákmin", "because, since", "we"],
  [53, "w", "الظّاهِر", "iʐʐāhir", "apparently, it seems", "we"],
  [53, "w", "باين", "bāyin", "apparent, obvious; it seems", "w"],
  [57, "w", "الأَوِّلاني", "ilʔawwilāni", "the first one", "we"],
  [48, "w", "الاِتْنين", "litnēn", "both, the two of them", "we"],
  [53, "w", "وِمَعَ كِده", "wi má3a kída", "however, even so, nevertheless", ""],
  [54, "w", "إلّا لَوْ", "ʔílla law", "unless", ""],
  [53, "w", "في أَيّ حِتّة", "fi ʔayy ɧítta", "anywhere, wherever", ""],
  [53, "w", "اليومين دول", "ilyumēn dōl", "lately, these days", ""],
  [53, "w", "مِن قُرَيِّب", "min ʔuráyyib", "recently, not long ago", ""],
  [53, "w", "بِالكِتير", "bilkitīr", "at most, maximum", "we"],
  [53, "w", "أَساساً", "ʔasāsan", "basically; in the first place", "w"],
  [54, "w", "لا … وَلا", "la … wala", "neither … nor", ""],
  [55, "w", "قُدّام", "ʔuddām", "in front (of); ahead", "we"],
  [25, "w", "عَلَم", "3álam", "flag", "w", "أَعْلام", "ʔa3lām", "m."],
  [7, "w", "غَطا", "ɣáʈa", "lid, cover; blanket", "we", "أَغْطِيَة", "ʔaɣʈíya", "m."],
  [7, "w", "قَعْر", "ʔa3r", "bottom (of a pot, well, etc.)", "w", undefined, undefined, "m."],
  [42, "w", "طين", "ʈīn", "mud, clay", "w", undefined, undefined, "m."],
  [8, "w", "بَطّيخ", "baʈʈīx", "watermelon", "w", undefined, undefined, "coll."],
  [8, "w", "بَطّيخة", "baʈʈīxa", "a watermelon (single)", "", "بَطّيخ", "baʈʈīx", "f."],
  [56, "v", "وَشْوِش", "wášwiš", "to whisper", "we"],
  [42, "w", "رَماد", "ramād", "ash, ashes", "w", undefined, undefined, "m."],
  [7, "w", "سَلّة", "sálla", "basket", "w", "سِلَل", "sílal", "f."],
  [7, "w", "سَبَت", "sábat", "basket (wicker, for bread or produce)", "w", undefined, undefined, "m."],
  [18, "w", "كُلّة", "kúlla", "glue", "w", undefined, undefined, "f."],
  [45, "w", "نَجيلة", "nagīla", "grass, lawn", "", undefined, undefined, "f."],
  [2, "w", "ابْن أَخ", "ibn ʔax", "nephew (brother's son)", "", undefined, undefined, "m."],
  [2, "w", "ابْن أُخْت", "ibn ʔuxt", "nephew (sister's son)", "", undefined, undefined, "m."],
  [2, "w", "بِنْت أَخ", "bint ʔax", "niece (brother's daughter)", "", undefined, undefined, "f."],
  [2, "w", "بِنْت أُخْت", "bint ʔuxt", "niece (sister's daughter)", "", undefined, undefined, "f."],
  [14, "w", "جار", "gār", "neighbor (m.)", "w", "جيران", "girān", "m."],
  [14, "w", "جارة", "gāra", "neighbor (f.)", "w", "جارات", "garāt", "f."],
  [14, "w", "ضيف", "ɖēf", "guest", "we", "ضُيوف", "ɖuyūf", "m."],
  [11, "w", "سُخونِيّة", "suxuníyya", "fever, temperature", "we", undefined, undefined, "f."],
  [11, "w", "صُداع", "ȿudā3", "headache", "w", undefined, undefined, "m."],
  [11, "w", "إسْعاف", "ʔis3āf", "ambulance; first aid", "w", undefined, undefined, "m."],
  [11, "w", "إصابة", "ʔiȿāba", "injury; (infection) case", "w", "إصابات", "ʔiȿabāt", "f."],
  [8, "w", "عَدْس", "3ads", "lentils", "w", undefined, undefined, "coll."],
  [8, "v", "شَوى", "šáwa", "to grill, roast", "we"],
  [8, "v", "خَلَط", "xálaʈ", "to mix", "w"],
  [8, "v", "صَبّ", "ȿabb", "to pour", "w"],
  [42, "w", "حَجَر", "ɧágar", "stone, rock", "w", "حِجارة", "ɧigāra", "m."],
  [7, "w", "حَبْل", "ɧabl", "rope", "w", "حِبال", "ɧibāl", "m."],
  [8, "w", "سَنْدِوِتْش", "sandiwítš", "sandwich", "", "سَنْدِوِتْشات", "sandiwitšāt", "m."],
  [7, "w", "دوبارة", "dubāra", "string, twine", "", undefined, undefined, "f."],
  [9, "w", "تَرْزي", "tárzi", "tailor", "w", "تَرْزِيّة", "tarzíyya", "m."],
  [23, "w", "إسْتاد", "ʔistād", "stadium", "w", undefined, undefined, "m."],
  [23, "w", "حَكَم", "ɧákam", "referee", "w", "حُكّام", "ɧukkām", "m."],
  [21, "w", "جِنينِةْ الحَيَوانات", "ginēnit ilɧayawanāt", "zoo", "", undefined, undefined, "f."],
  [25, "w", "سِفارة", "sifāra", "embassy", "w", "سِفارات", "sifarāt", "f."],
  [49, "w", "دَسْتة", "dásta", "dozen", "we", undefined, undefined, "f."],
  [12, "w", "كَهْرَبا", "kahrába", "electricity, power", "we", undefined, undefined, "f."],
  [48, "w", "لِتْر", "litr", "liter", "w", undefined, undefined, "m."],
  [31, "w", "سُكوت", "sukūt", "silence", "w", undefined, undefined, "m."],
  [35, "w", "اعْتِذار", "i3tizār", "apology", "w", undefined, undefined, "m."],
  [31, "w", "حُجّة", "ɧúgga", "excuse, pretext", "w", "حُجَج", "ɧúgag", "f."],
  [33, "w", "فَخْر", "faxr", "pride", "w", undefined, undefined, "m."],
  [28, "w", "مُكافْأة", "mukáfʔa", "reward, bonus", "w", undefined, undefined, "f."],
  [12, "w", "ريموت", "rimōt", "remote control", "w", undefined, undefined, "m."],
  [6, "w", "مِكْياج", "mikyāž", "makeup", "", undefined, undefined, "m."],
  [10, "w", "تَعْليمات", "ta3limāt", "instructions", "w", undefined, undefined, "pl."],
  [50, "w", "روتين", "rutīn", "routine", "w", undefined, undefined, "m."],
  [57, "w", "حَسّاس", "ɧassās", "sensitive", "w", "حَسّاسين", "ɧassasīn", "m."],
  [57, "w", "مَسْخَرة", "masxára", "ridiculous; a farce, a joke", "we", undefined, undefined, "f."],
  [50, "w", "يومي", "yōmi", "daily", "w"],
  [50, "w", "إسْبوعي", "ʔisbū3i", "weekly", "w"],
  [50, "w", "شَهْري", "šáhri", "monthly", "w"],
  [42, "w", "ضِلّ", "ɖill", "shade, shadow", "we", undefined, undefined, "m."],
  [12, "w", "جِهاز", "gihāz", "device, appliance; bride's trousseau", "w", "أَجْهِزة", "ʔaghíza", "m."],
  [10, "w", "جَدْوَل", "gádwal", "schedule, timetable; table, chart", "w", "جَداوِل", "gadāwil", "m."],
  [26, "w", "مُسَدَّس", "musáddas", "pistol, handgun", "w", undefined, undefined, "m."],
  [56, "v", "بَوَّظ", "báwwaʐ", "to ruin, break, mess up", "we"],
  [56, "v", "اتْجَنِّب", "itgánnib", "to avoid", "we"],
  [9, "w", "حارِس", "ɧāris", "guard; goalkeeper", "w", "حُرّاس", "ɧurrās", "m."],
  [12, "w", "أَبْدِيت", "ʔabdēt", "update (app, phone)", "", undefined, undefined, "m."],
  [57, "w", "عَشْوائي", "3ašwāʔi", "random; unplanned, informal (housing)", "w"],
  [57, "w", "لايِق", "lāyiʔ", "suits, fits, looks good (on someone)", "we"],
  [31, "w", "غَرَض", "ɣáraɖ", "purpose, aim", "w", "أَغْراض", "ʔaɣrāɖ", "m."],
  [10, "w", "بَحْث", "baɧs", "research; search; paper (school)", "w", "أَبْحاث", "ʔabɧās", "m."],
  [37, "w", "صيام", "ȿiyām", "fasting", "w", undefined, undefined, "m."],
  [37, "v", "صام", "ȿām", "to fast", ""],
  [6, "w", "موضة", "mōɖa", "fashion, style, trend", "w", undefined, undefined, "f."],
  [50, "w", "المِسا", "ilmísa", "evening", "we", undefined, undefined, "m."],
  [56, "v", "غَسَل", "ɣásal", "to wash", "w"],
  [7, "w", "فُرْشة", "fúrša", "brush", "", "فُرَش", "fúraš", "f."],
  [13, "w", "جَراج", "garāž", "garage, parking garage", "w", undefined, undefined, "m."],
  [55, "w", "أَثْناء", "ʔasnāʔ", "during, while", "w"],
  [48, "w", "جوز", "gōz", "pair, couple (of things): جوز جِزَم a pair of shoes", "we", undefined, undefined, "m."],
  [0, "w", "اسْمَك إيه؟", "ísmak ʔē?", "what's your name? (to a man)", ""],
  [0, "w", "اسْمِك إيه؟", "ísmik ʔē?", "what's your name? (to a woman)", ""],
  [23, "w", "بَلّونة", "ballōna", "balloon", "fd", "بَلالين", "balalīn", "f."],
  [37, "w", "مَعْبَد", "má3bad", "temple", "wfdt", "مَعابِد", "ma3ābid", "m."],
  [15, "w", "قَصْر", "ʔaȿr", "palace, mansion, castle", "wf", "قُصور", "ʔuȿūr", "m."],
  [15, "w", "قَلْعة", "ʔál3a", "castle, fortress, citadel", "wfdt", "قِلاع", "qilā3", "f."],
  [15, "w", "مَخْزَن", "máxzan", "warehouse, storeroom, storage", "wfd", "مَخازِن", "maxāzin", "m."],
  [15, "w", "سَقّالة", "saʔʔāla", "scaffolding", "wdk", "سَقّالات", "saʔʔalāt", "f."],
  [15, "w", "خَرَسانة", "xaraȿāna", "concrete", "wf", undefined, undefined, "f."],
  [15, "w", "عَمود", "3amūd", "column, pillar, pole", "wfd", "عِمْدان", "3imdān", "m."],
  [15, "w", "تَصْميم", "taȿmīm", "design; determination", "wfd", "تَصْميمات", "taȿmimāt", "m."],
  [15, "w", "مُوَلِّد", "muwállid", "generator", "wf", "مُوَلِّدات", "muwallidāt", "m."],
  [14, "w", "تِمْثال", "timsāl", "statue, sculpture", "wf", "تَماثيل", "tamasīl", "m."],
  [14, "w", "مَعْرَض", "má3raɖ", "exhibition, fair, gallery, showroom", "wfd", "مَعارِض", "ma3āriɖ", "m."],
  [14, "w", "سِفير", "safīr", "ambassador", "wfdt", "سُفَرا", "súfara", "m."],
  [14, "w", "كاتِدْرائِيّة", "katidraʔíyya", "cathedral", "wf", "كاتِدْرائِيّات", "katidraʔiyyāt", "f."],
  [14, "w", "ديْر", "dēr", "monastery", "wf", "أَدْيِرة", "ʔadyíra", "m."],
  [14, "w", "حَيّ", "ɧayy", "neighborhood, district", "wfd", "أَحْياء", "ʔaɧyāʔ", "m."],
  [14, "w", "ضَواحي", "ɖawāɧi", "suburbs, outskirts", "wfd", undefined, undefined, "pl."],
  [14, "w", "إِقْليم", "ʔiqlīm", "region, territory, province", "wf", "أَقاليم", "ʔaqalīm", "m."],
  [14, "w", "لافِتة", "lāfita", "sign, banner", "wf", "لافِتات", "lafitāt", "f."],
  [14, "w", "بَلّاعة", "ballā3a", "drain, sewer, manhole", "l", "بَلّاعات", "balla3āt", "f."],
  [14, "w", "مَجاري", "magāri", "sewage, sewers", "wf", undefined, undefined, "pl."],
  [42, "w", "بِرْكة", "bírka", "pond, puddle", "wfd", "بِرَك", "bírak", "f."],
  [42, "w", "كَهْف", "kahf", "cave", "wfdt", "كُهوف", "kuhūf", "m."],
  [42, "w", "صَخْرة", "ȿáxra", "rock, boulder", "wfdt", "صُخور", "ȿuxūr", "f."],
  [42, "w", "تُرْبة", "túrba", "soil, earth; tomb", "wf", undefined, undefined, "f."],
  [42, "w", "قَمَر صِناعي", "ʔámar ȿinā3i", "satellite", "fl", "أَقْمار صِناعِيّة", "ʔaʔmār ȿina3íyya", "m."],
  [42, "w", "مَجَرّة", "magárra", "galaxy", "wf", "مَجَرّات", "magarrāt", "f."],
  [42, "w", "جاذْبِيّة", "gazbíyya", "gravity; attractiveness, charm", "wfdt", undefined, undefined, "f."],
  [42, "w", "أُفُق", "ʔúfuq", "horizon", "wfdt", "آفاق", "ʔāfāq", "m."],
  [42, "w", "شُعاع", "šu3ā3", "ray, beam", "wfd", "أَشِعّة", "ʔaší33a", "m."],
  [42, "w", "بِتْرول", "bitrōl", "petroleum, oil", "wf", undefined, undefined, "m."],
  [42, "w", "نِحاس", "niɧās", "copper, brass", "wfdtk", undefined, undefined, "m."],
  [42, "w", "بُرونْز", "burónz", "bronze", "wf", undefined, undefined, "m."],
  [42, "w", "رُصاص", "ruȿāȿ", "lead; bullets", "wfdk", undefined, undefined, "m."],
  [42, "w", "رُخام", "ruxām", "marble", "wf", undefined, undefined, "m."],
  [42, "w", "أُكْسُجين", "ʔuksižīn", "oxygen", "wfd", undefined, undefined, "m."],
  [42, "w", "هَيْدْروجين", "hidružīn", "hydrogen", "wf", undefined, undefined, "m."],
  [42, "w", "تَلَوُّث", "taláwwus", "pollution", "wf", undefined, undefined, "m."],
  [42, "w", "كارْثة", "kārsa", "disaster, catastrophe", "wfdt", "كَوارِث", "kawāris", "f."],
  [42, "w", "ساحِل", "sāɧil", "coast, shore", "wfdt", "سَواحِل", "sawāɧil", "m."],
  [42, "w", "مَوْجة", "mōga", "wave", "wfdt", "مَوْج", "mōg", "f."],
  [43, "w", "نِسْمة", "nísma", "breeze", "wfdt", "نَسايِم", "nasāyim", "f."],
  [43, "w", "رُطوبة", "ruʈūba", "humidity, moisture", "wfd", undefined, undefined, "f."],
  [43, "w", "قوس قُزَح", "qōs qúzaɧ", "rainbow", "fl", undefined, undefined, "m."],
  [43, "w", "نَدى", "náda", "dew", "wf", undefined, undefined, "m."],
  [44, "w", "مَخْلوق", "maxlūʔ", "creature", "wfd", "مَخْلوقات", "maxluʔāt", "m."],
  [44, "w", "نَحْلة", "náɧla", "bee (single)", "fl", "نَحْل", "naɧl", "f."],
  [44, "w", "نَمْلة", "námla", "ant (single)", "fl", "نَمْل", "naml", "f."],
  [44, "w", "دودة", "dūda", "worm (single)", "wfd", "دود", "dūd", "f."],
  [44, "w", "دَرْفيل", "darfīl", "dolphin", "dt", "دَرافيل", "darafīl", "m."],
  [44, "w", "بومة", "būma", "owl", "wfd", "بوم", "būm", "f."],
  [44, "w", "وَطْواط", "waʈwāʈ", "bat (animal)", "fl", "وَطاويط", "waʈawīʈ", "m."],
  [44, "w", "وِزّة", "wízza", "goose (single)", "wk", "وِزّ", "wizz", "f."],
  [44, "w", "قُنْفُد", "ʔúnfud", "hedgehog", "l", "قَنافِد", "ʔanāfid", "m."],
  [44, "w", "ديناصور", "dinaȿōr", "dinosaur", "wfdt", "ديناصورات", "dinaȿorāt", "m."],
  [44, "w", "فَرْوة", "fárwa", "fur, scalp", "wf", undefined, undefined, "f."],
  [44, "w", "فَرِيسة", "farīsa", "prey", "fdt", "فَرايِس", "farāyis", "f."],
  [44, "w", "عِشّ", "3išš", "nest", "wfdt", "أَعْشاش", "ʔa3šāš", "m."],
  [44, "w", "سُلالة", "sulāla", "breed, dynasty", "wfd", "سُلالات", "sulalāt", "f."],
  [45, "w", "حَشيش", "ɧašīš", "grass; hashish, cannabis", "wfdt", undefined, undefined, "m."],
  [45, "w", "غُصْن", "ɣuȿn", "branch, twig", "wfd", "غُصون", "ɣuȿūn", "m."],
  [45, "w", "جِدْر", "gidr", "root", "wf", "جُدور", "gudūr", "m."],
  [45, "w", "شوك", "šōk", "thorns", "wfdt", undefined, undefined, "m. coll."],
  [45, "w", "زَهْرة", "záhra", "flower, blossom", "wfdt", "زُهور", "zuhūr", "f."],
  [45, "w", "نَخْلة", "náxla", "palm tree (single)", "wf", "نَخْل", "naxl", "f."],
  [29, "w", "مَحْصول", "maɧȿūl", "crop, harvest", "wfdt", "مَحاصيل", "maɧaȿīl", "m."],
  [29, "w", "زِراعي", "zirā3i", "agricultural", "wf", undefined, undefined, "m."],
  [29, "w", "عَلَف", "3álaf", "animal feed", "wf", "أَعْلاف", "ʔa3lāf", "m."],
  [29, "w", "سَماد", "samād", "fertilizer", "wf", undefined, undefined, "m."],
  [29, "w", "زِريبة", "zirība", "barn, stable, pen (for animals)", "fc", "زَرايِب", "zarāyib", "f."],
  [5, "w", "خَلِيّة", "xalíyya", "cell; beehive", "wfd", "خَلايا", "xalāya", "f."],
  [5, "w", "مَلامِح", "malāmiɧ", "facial features", "wfdt", undefined, undefined, "pl."],
  [5, "w", "نَبْض", "nabɖ", "pulse, heartbeat", "wf", undefined, undefined, "m."],
  [5, "w", "قَبْضة", "ʔábɖa", "fist, grip", "wfdt", undefined, undefined, "f."],
  [5, "w", "جَسَد", "gásad", "body, flesh", "wfdt", "أَجْساد", "ʔagsād", "m."],
  [5, "w", "حاسّة", "ɧāssa", "sense (sight, hearing…)", "wfd", "حَواسّ", "ɧawāss", "f."],
  [5, "w", "بَصَر", "báȿar", "sight, eyesight, vision", "wfdt", undefined, undefined, "m."],
  [5, "w", "لَمْسة", "lámsa", "touch", "wfdt", "لَمَسات", "lamasāt", "f."],
  [5, "w", "اِبْتِسامة", "ibtisāma", "smile", "wfdt", "اِبْتِسامات", "ibtisamāt", "f."],
  [5, "w", "صَرْخة", "ȿárxa", "scream, shout", "wfde", "صَرَخات", "ȿaraxāt", "f."],
  [5, "w", "هَمْسة", "hámsa", "whisper", "wfe", "هَمَسات", "hamasāt", "f."],
  [11, "w", "مُخَدِّرات", "muxaddirāt", "drugs, narcotics", "wf", undefined, undefined, "pl."],
  [11, "w", "إِدْمان", "ʔidmān", "addiction", "wfdt", undefined, undefined, "m."],
  [11, "w", "مُدْمِن", "múdmin", "addict, addicted", "wfe", "مُدْمِنين", "mudminīn", "m."],
  [11, "w", "عِلاج طَبيعي", "3ilāg ʈabī3i", "physiotherapy", "fl", undefined, undefined, "m."],
  [11, "w", "وَباء", "wabāʔ", "epidemic, plague", "wfdt", "أَوْبِئة", "ʔawbíʔa", "m."],
  [11, "w", "جُرْثومة", "gursūma", "germ", "fl", "جَراثيم", "garasīm", "f."],
  [11, "w", "بَكْتيرْيا", "baktírya", "bacteria", "wfdt", undefined, undefined, "f."],
  [11, "w", "تَطْعيم", "taʈ3īm", "vaccine, vaccination", "wf", "تَطْعيمات", "taʈ3imāt", "m."],
  [11, "w", "مَناعة", "manā3a", "immunity, immune system", "wfdt", undefined, undefined, "f."],
  [11, "w", "سِمّ", "simm", "poison, venom", "wfdt", "سُموم", "sumūm", "m."],
  [11, "w", "جُرْعة", "gúr3a", "dose", "wfdt", "جُرْعات", "gur3āt", "f."],
  [11, "w", "مَرْهَم", "márham", "ointment", "fdt", "مَراهِم", "marāhim", "m."],
  [11, "w", "شاش", "šāš", "gauze", "wfd", undefined, undefined, "m."],
  [11, "w", "غَيْبوبة", "ɣaybūba", "coma", "wf", undefined, undefined, "f."],
  [11, "w", "سِمْنة", "símna", "obesity", "wfd", undefined, undefined, "f."],
  [11, "w", "إِعاقة", "ʔi3āʔa", "disability", "wf", "إِعاقات", "ʔi3aʔāt", "f."],
  [11, "w", "أَعْمى", "ʔá3ma", "blind", "wfdt", "عُمْي", "3umy", "m."],
  [11, "w", "أَطْرَش", "ʔáʈraš", "deaf", "wf", "طُرْش", "ʈurš", "m."],
  [11, "w", "أَخْرَس", "ʔáxras", "mute", "fd", "خُرْس", "xurs", "m."],
  [11, "w", "إِسْعافات أَوَّلِيّة", "ʔis3afāt ʔawwalíyya", "first aid", "wfdt", undefined, undefined, "pl."],
  [11, "w", "تَنَفُّس", "tanáffus", "breathing", "wf", undefined, undefined, "m."],
  [11, "w", "هُرْمون", "hurmōn", "hormone", "wfdt", "هُرْمونات", "hurmonāt", "m."],
  [11, "w", "تَغْذِية", "taɣzíya", "nutrition", "wfd", undefined, undefined, "f."],
  [11, "w", "فيتامين", "vitamīn", "vitamin", "wf", "فيتامينات", "vitamināt", "m."],
  [11, "w", "نَفْسي", "náfsi", "psychological", "wfdt", undefined, undefined, "m."],
  [11, "w", "جِراحي", "girāɧi", "surgical", "wf", undefined, undefined, "m."],
  [11, "w", "كِشْف", "kašf", "checkup, examination", "wf", "كُشوف", "kušūf", "m."],
  [8, "w", "مُكَوِّنات", "mukawwināt", "ingredients, components", "wf", undefined, undefined, "pl."],
  [8, "w", "عَجينة", "3agīna", "dough, paste", "fl", undefined, undefined, "f."],
  [8, "w", "خَمْرة", "xámra", "alcohol, liquor, booze", "wfe", undefined, undefined, "f."],
  [8, "w", "فودْكا", "vódka", "vodka", "wf", undefined, undefined, "f."],
  [8, "w", "كاكاو", "kakāw", "cocoa", "wf", undefined, undefined, "m."],
  [8, "w", "نودِلْز", "nūdilz", "noodles", "fc", undefined, undefined, "f."],
  [8, "w", "سوشي", "sūši", "sushi", "fc", undefined, undefined, "m."],
  [8, "w", "بيكون", "bēkon", "bacon", "wfde", undefined, undefined, "m."],
  [8, "w", "مُجَمَّد", "mugámmad", "frozen", "fd", undefined, undefined, "m."],
  [8, "w", "مُقَرْمِش", "muʔármiš", "crispy, crunchy", "fc", undefined, undefined, "m."],
  [8, "w", "نَيّ", "nayy", "raw, uncooked", "wfdtk", undefined, undefined, "m."],
  [8, "w", "مِعَفِّن", "mi3áffin", "rotten, moldy", "l", undefined, undefined, "m."],
  [8, "w", "عُضْوي", "3úɖwi", "organic", "wfd", undefined, undefined, "m."],
  [8, "w", "نَباتي", "nabāti", "vegetarian, plant-based", "wf", "نَباتِيّين", "nabatiyyīn", "m."],
  [7, "w", "عَتَبة", "3átaba", "doorstep, threshold", "wfdt", undefined, undefined, "f."],
  [7, "w", "مِفْرَش", "máfraš", "tablecloth, bedspread", "fd", "مَفارِش", "mafāriš", "m."],
  [7, "w", "صَنْدوق", "ȿandūʔ", "box, chest, crate", "wfdtk", "صَناديق", "ȿanadīʔ", "m."],
  [7, "w", "بَرْميل", "barmīl", "barrel", "wfd", "بَراميل", "baramīl", "m."],
  [7, "w", "إِبْرة", "ʔíbra", "needle", "fk", "إِبَر", "ʔíbar", "f."],
  [7, "w", "سِلْك", "silk", "wire, cable", "wfdt", "أَسْلاك", "ʔaslāk", "m."],
  [7, "w", "عِدّة", "3ídda", "tools, equipment, kit", "wfdt", "عِدَد", "3ídad", "f."],
  [7, "w", "كَراكيب", "karakīb", "clutter, junk", "c", undefined, undefined, "pl."],
  [7, "w", "كَشّاف", "kaššāf", "flashlight, spotlight; scout", "wf", "كَشّافات", "kaššafāt", "m."],
  [7, "w", "ماسورة", "masūra", "pipe, tube", "fd", "مَواسير", "mawasīr", "f."],
  [7, "w", "غَسيل", "ɣasīl", "laundry, washing", "wfdt", undefined, undefined, "m."],
  [7, "w", "لَعْنة", "lá3na", "curse", "wfdt", "لَعَنات", "la3anāt", "f."],
  [6, "w", "تاج", "tāg", "crown", "wf", "تيجان", "tigān", "m."],
  [6, "w", "جَوْهَرة", "gawhára", "jewel, gem", "wf", "جَواهِر", "gawāhir", "f."],
  [6, "w", "لولي", "lūli", "pearls", "wf", undefined, undefined, "m."],
  [6, "w", "أَنيق", "ʔanīq", "elegant, classy", "fc", undefined, undefined, "m."],
  [6, "w", "قِناع", "qinā3", "mask", "wf", "أَقْنِعة", "ʔaqní3a", "m."],
  [6, "w", "كِمامة", "kimāma", "face mask", "fd", "كِمامات", "kimamāt", "f."],
  [6, "w", "عِمّة", "3ímma", "turban", "wfdk", "عِمَم", "3ímam", "f."],
  [12, "w", "مُحَرِّك", "muɧárrik", "engine, motor", "wfd", "مُحَرِّكات", "muɧarrikāt", "m."],
  [12, "w", "روبوت", "robōt", "robot", "wf", "روبوتات", "robotāt", "m."],
  [12, "w", "رابِط", "rābiʈ", "link", "wf", "رَوابِط", "rawābiʈ", "m."],
  [12, "w", "يوتْيوب", "yutyūb", "YouTube", "wf", undefined, undefined, "m."],
  [12, "w", "إِنِسْتِجْرام", "ʔinistigrām", "Instagram", "wfdt", undefined, undefined, "m."],
  [12, "w", "جوجِل", "gūgil", "Google", "wf", undefined, undefined, "m."],
  [12, "w", "تِليجْرام", "tiligrām", "Telegram", "c", undefined, undefined, "m."],
  [12, "w", "بودْكاسْت", "bodkāst", "podcast", "fc", undefined, undefined, "m."],
  [12, "w", "بْلوتوث", "blutūs", "Bluetooth", "wf", undefined, undefined, "m."],
  [12, "w", "هاكَر", "hākar", "hacker", "fc", "هاكَرْز", "hākarz", "m."],
  [12, "w", "سْكرين شوت", "skrīn šōt", "screenshot", "fc", undefined, undefined, "m."],
  [12, "w", "إِشْعار", "ʔiš3ār", "notification, notice", "wf", "إِشْعارات", "ʔiš3arāt", "m."],
  [12, "w", "تَحْديث", "taɧdīs", "update, upgrade", "wf", "تَحْديثات", "taɧdisāt", "m."],
  [12, "w", "نُسْخة احْتِياطي", "núsxa iɧtiyāʈi", "backup copy", "fc", undefined, undefined, "f."],
  [12, "w", "ميكْروفون", "mikrofōn", "microphone", "wfdt", undefined, undefined, "m."],
  [12, "w", "ميكْروسْكوب", "mikruskōb", "microscope", "wf", undefined, undefined, "m."],
  [12, "w", "تِلِسْكوب", "tiliskōb", "telescope", "wfdt", undefined, undefined, "m."],
  [12, "w", "لِيزَر", "lēzar", "laser", "fc", undefined, undefined, "m."],
  [12, "w", "رادار", "radār", "radar", "wfdt", "رادارات", "radarāt", "m."],
  [12, "w", "رَقَمي", "raqámi", "digital", "wf", undefined, undefined, "m."],
  [12, "w", "إِلِكْتْروني", "ʔiliktróni", "electronic, online", "wf", undefined, undefined, "m."],
  [12, "w", "تِلْقائي", "tilqāʔi", "automatic, spontaneous", "wfdt", undefined, undefined, "m."],
  [12, "w", "تِكْنولوجي", "tiknolōži", "technological", "wf", undefined, undefined, "m."],
  [9, "w", "مُقابْلة", "muʔábla", "interview, meeting, encounter", "wf", "مُقابْلات", "muʔablāt", "f."],
  [9, "w", "سيرة ذاتِيّة", "sīra zatíyya", "résumé, CV; autobiography", "fc", undefined, undefined, "f."],
  [9, "w", "مُساعِد", "musā3id", "assistant, helper", "wfd", "مُساعْدين", "musa3dīn", "m."],
  [9, "w", "مُشْرِف", "múšrif", "supervisor", "wf", "مُشْرِفين", "mušrifīn", "m."],
  [9, "w", "مُسْتَشار", "mustašār", "consultant, advisor; judge", "wf", "مُسْتَشارين", "mustašarīn", "m."],
  [9, "w", "مُدَرِّب", "mudárrib", "coach, trainer", "wf", "مُدَرِّبين", "mudarribīn", "m."],
  [9, "w", "مُتَطَوِّع", "mutaʈáwwi3", "volunteer", "wf", "مُتَطَوِّعين", "mutaʈawwi3īn", "m."],
  [9, "w", "خَبير", "xabīr", "expert, specialist", "wfdt", "خُبَرا", "xúbara", "m."],
  [9, "w", "عالِم", "3ālim", "scientist, scholar", "wfdt", "عُلَما", "3úlama", "m."],
  [9, "w", "باحِث", "bāɧis", "researcher", "wf", "باحْثين", "baɧsīn", "m."],
  [9, "w", "مُصَمِّم", "muȿámmim", "designer", "wf", "مُصَمِّمين", "muȿammimīn", "m."],
  [9, "w", "مُبَرْمِج", "mubármig", "programmer, developer", "wf", "مُبَرْمِجين", "mubarmigīn", "m."],
  [9, "w", "نَحّات", "naɧɧāt", "sculptor", "wf", "نَحّاتين", "naɧɧatīn", "m."],
  [9, "w", "مُتَرْجِم", "mutárgim", "translator, interpreter", "wf", "مُتَرْجِمين", "mutargimīn", "m."],
  [9, "w", "ناشِر", "nāšir", "publisher", "wf", "ناشْرين", "našrīn", "m."],
  [9, "w", "مُؤَرِّخ", "muʔárrix", "historian", "wf", "مُؤَرِّخين", "muʔarrixīn", "m."],
  [9, "w", "مُراسِل", "murāsil", "correspondent, reporter", "wf", "مُراسْلين", "muraslīn", "m."],
  [9, "w", "مُذيع", "muzī3", "TV host, broadcaster, announcer", "wf", "مُذيعين", "muzi3īn", "m."],
  [9, "w", "مُحَلِّل", "muɧállil", "analyst", "wf", "مُحَلِّلين", "muɧallilīn", "m."],
  [9, "w", "مُؤَسِّس", "muʔássis", "founder", "wfdt", "مُؤَسِّسين", "muʔassisīn", "m."],
  [9, "w", "مُخْتَرِع", "muxtári3", "inventor", "wf", "مُخْتَرِعين", "muxtari3īn", "m."],
  [9, "w", "بودي جارْد", "bōdi gārd", "bodyguard", "fc", undefined, undefined, "m."],
  [9, "w", "مُنَظِّم", "munáʐʐim", "organizer", "wfd", "مُنَظِّمين", "munaʐʐimīn", "m."],
  [9, "w", "مُراقِب", "murāqib", "observer, monitor", "wf", "مُراقْبين", "muraqbīn", "m."],
  [9, "w", "مُفَتِّش", "mufáttiš", "inspector", "wfe", "مُفَتِّشين", "mufattišīn", "m."],
  [9, "w", "اِسْتِقالة", "istiqāla", "resignation", "wf", "اِسْتِقالات", "istiqalāt", "f."],
  [9, "w", "نَقابة", "naqāba", "union, syndicate", "wf", "نَقابات", "naqabāt", "f."],
  [9, "w", "إِضْراب", "ʔiɖrāb", "strike (work stoppage)", "wf", "إِضْرابات", "ʔiɖrabāt", "m."],
  [9, "w", "وَرْشة", "wárša", "workshop, garage", "wfd", "وِرَش", "wíraš", "f."],
  [9, "w", "مَهَمّة", "mahámma", "task, mission, assignment", "wfd", "مَهامّ", "mahāmm", "f."],
  [9, "w", "تَقْرير", "taʔrīr", "report", "wfd", "تَقارير", "taʔarīr", "m."],
  [9, "w", "هيْئة", "háyʔa", "agency, authority, commission", "wfd", "هيْئات", "hayʔāt", "f."],
  [28, "w", "صِناعي", "ȿinā3i", "industrial, artificial", "wf", undefined, undefined, "m."],
  [28, "w", "مُنْتِج", "múntig", "producer, productive", "wfd", "مُنْتِجين", "muntigīn", "m."],
  [28, "w", "عَلامة تُجارِيّة", "3alāma tugaríyya", "brand, trademark", "fc", undefined, undefined, "f."],
  [28, "w", "بْرانْد", "brānd", "brand", "fdt", "بْرانْدات", "brandāt", "m."],
  [28, "w", "شِراكة", "širāka", "partnership", "wfd", undefined, undefined, "f."],
  [28, "w", "مُنافِس", "munāfis", "competitor, rival, opponent", "wf", "مُنافْسين", "munafsīn", "m."],
  [28, "w", "مُسْتَهْلِك", "mustáhlik", "consumer", "wf", "مُسْتَهْلِكين", "mustahlikīn", "m."],
  [28, "w", "اِسْتِهْلاك", "istihlāk", "consumption", "wf", undefined, undefined, "m."],
  [28, "w", "مُسْتَثْمِر", "mustásmir", "investor", "wfdt", "مُسْتَثْمِرين", "mustasmirīn", "m."],
  [28, "w", "سَهْم", "sahm", "share, stock; arrow", "wfd", "أَسْهُم", "ʔáshum", "m."],
  [28, "w", "بورْصة", "būrȿa", "stock exchange", "wf", undefined, undefined, "f."],
  [28, "w", "مَزاد", "mazād", "auction", "wf", "مَزادات", "mazadāt", "m."],
  [28, "w", "ضَمان", "ɖamān", "guarantee, warranty", "wfdt", "ضَمانات", "ɖamanāt", "m."],
  [28, "w", "بَنْد", "band", "clause, item", "wf", "بُنود", "bunūd", "m."],
  [28, "w", "شُحْنة", "šúɧna", "shipment, cargo; charge", "wf", "شُحْنات", "šuɧnāt", "f."],
  [28, "w", "دُكّان", "dukkān", "shop, store", "wfdt", "دَكاكين", "dakakīn", "m."],
  [27, "w", "تَمْويل", "tamwīl", "funding, financing", "wf", undefined, undefined, "m."],
  [27, "w", "اِقْتِصاد", "iqtiȿād", "economy, economics", "wf", undefined, undefined, "m."],
  [27, "w", "اِقْتِصادي", "iqtiȿādi", "economic, economical", "wf", undefined, undefined, "m."],
  [27, "w", "تَضَخُّم", "taɖáxxum", "inflation", "wf", undefined, undefined, "m."],
  [27, "w", "رِبْح", "ribɧ", "profit", "wfd", "أَرْباح", "ʔarbāɧ", "m."],
  [27, "w", "تَبَرُّع", "tabárru3", "donation, contribution", "wf", "تَبَرُّعات", "tabarru3āt", "m."],
  [27, "w", "غَرامة", "ɣarāma", "fine, penalty", "wf", "غَرامات", "ɣaramāt", "f."],
  [27, "w", "مِلْيونير", "milyunēr", "millionaire", "wf", undefined, undefined, "m."],
  [27, "w", "ميراث", "mirās", "inheritance", "wf", undefined, undefined, "m."],
  [27, "w", "وَرَثة", "wárasa", "heirs", "wf", undefined, undefined, "pl."],
  [25, "w", "رِياسة", "riyāsa", "presidency, leadership", "wf", undefined, undefined, "f."],
  [25, "w", "مُرَشَّح", "muráššaɧ", "candidate, nominee", "wf", "مُرَشَّحين", "muraššaɧīn", "m."],
  [25, "w", "مُعارْضة", "mu3árɖa", "opposition", "wf", undefined, undefined, "f."],
  [25, "w", "مُعاهْدة", "mu3áhda", "treaty, pact", "wf", "مُعاهْدات", "mu3ahdāt", "f."],
  [25, "w", "عُقوبات", "3uqubāt", "sanctions, penalties", "wfdt", undefined, undefined, "pl."],
  [25, "w", "سِيادة", "siyāda", "sovereignty", "wfd", undefined, undefined, "f."],
  [25, "w", "عُنْصُرِيّة", "3unȿuríyya", "racism", "wfd", undefined, undefined, "f."],
  [25, "w", "عُنْصُري", "3únȿuri", "racist", "wfd", "عُنْصُرِيّين", "3unȿuriyyīn", "m."],
  [25, "w", "مُساوْاة", "musawāh", "equality", "wfd", undefined, undefined, "f."],
  [25, "w", "مُهاجِر", "muhāgir", "immigrant, migrant", "wf", "مُهاجْرين", "muhagrīn", "m."],
  [25, "w", "لاجِئ", "lāgiʔ", "refugee", "wf", "لاجْئين", "lagʔīn", "m."],
  [25, "w", "هِجْرة", "hígra", "immigration, emigration", "wfd", undefined, undefined, "f."],
  [25, "w", "اِحْتِجاج", "iɧtigāg", "protest", "wfk", "اِحْتِجاجات", "iɧtigagāt", "m."],
  [25, "w", "حَمْلة", "ɧámla", "campaign", "wf", "حَمَلات", "ɧamalāt", "f."],
  [25, "w", "عَرْش", "3arš", "throne", "wfdt", undefined, undefined, "m."],
  [25, "w", "زَعيم", "za3īm", "leader", "wf", "زُعَما", "zú3ama", "m."],
  [25, "w", "قايِد", "qāyid", "leader, commander", "wfd", "قادة", "qāda", "m."],
  [25, "w", "سُلْطان", "sulʈān", "sultan", "wfd", "سَلاطين", "salaʈīn", "m."],
  [25, "w", "فَساد", "fasād", "corruption", "wf", undefined, undefined, "m."],
  [25, "w", "مُؤامْرة", "muʔámra", "conspiracy, plot", "wf", "مُؤامْرات", "muʔamrāt", "f."],
  [25, "w", "حُكومي", "ɧukūmi", "governmental", "wf", undefined, undefined, "m."],
  [25, "w", "ثَقافي", "saqāfi", "cultural", "wf", undefined, undefined, "m."],
  [25, "w", "سِلْمي", "sílmi", "peaceful", "wfd", undefined, undefined, "m."],
  [30, "w", "بُنْدُقِيّة", "bunduʔíyya", "rifle, shotgun", "wfdt", "بَنادِق", "banādiʔ", "f."],
  [30, "w", "رُصاصة", "ruȿāȿa", "bullet", "wfdt", "رُصاص", "ruȿāȿ", "f."],
  [30, "w", "غَزْو", "ɣazw", "invasion", "wf", undefined, undefined, "m."],
  [30, "w", "اِنْتِصار", "intiȿār", "victory, triumph", "wfdt", "اِنْتِصارات", "intiȿarāt", "m."],
  [30, "w", "هَزيمة", "hazīma", "defeat", "wfdt", "هَزايِم", "hazāyim", "f."],
  [30, "w", "اِنْسِحاب", "insiɧāb", "withdrawal", "wf", undefined, undefined, "m."],
  [30, "w", "حِصار", "ɧiȿār", "siege, blockade", "wf", undefined, undefined, "m."],
  [30, "w", "هُدْنة", "húdna", "truce, ceasefire", "wfd", undefined, undefined, "f."],
  [30, "w", "سيف", "sēf", "sword", "wfdt", "سُيوف", "suyūf", "m."],
  [30, "w", "خَنْجَر", "xángar", "dagger", "wf", "خَناجِر", "xanāgir", "m."],
  [30, "w", "دِرْع", "dir3", "shield, armor", "wfd", "دُروع", "durū3", "m."],
  [30, "w", "فارِس", "fāris", "knight, horseman", "wf", "فُرْسان", "fursān", "m."],
  [30, "w", "مُحارِب", "muɧārib", "warrior, fighter", "wf", "مُحارْبين", "muɧarbīn", "m."],
  [30, "w", "أُسْطول", "ʔusʈūl", "fleet", "wf", "أَساطيل", "ʔasaʈīl", "m."],
  [30, "w", "بَحَرِيّة", "baɧaríyya", "navy", "wf", undefined, undefined, "f."],
  [30, "w", "غَوّاصة", "ɣawwāȿa", "submarine", "fc", "غَوّاصات", "ɣawwaȿāt", "f."],
  [30, "w", "كَتيبة", "katība", "battalion", "wf", "كَتايِب", "katāyib", "f."],
  [30, "w", "قُوّات", "quwwāt", "forces, troops", "wf", undefined, undefined, "pl."],
  [30, "w", "جَنَرال", "ginirāl", "general (rank)", "wf", "جَنَرالات", "giniralāt", "m."],
  [30, "w", "شَهيد", "šahīd", "martyr", "wfe", "شُهَدا", "šúhada", "m."],
  [30, "w", "أَسير", "ʔasīr", "prisoner of war, captive", "wf", "أَسْرى", "ʔásra", "m."],
  [30, "w", "رَهينة", "rahīna", "hostage", "wf", "رَهايِن", "rahāyin", "f."],
  [26, "w", "جَريمِة قَتْل", "garīmit ʔatl", "murder", "wfd", undefined, undefined, "f."],
  [26, "w", "اِنْتِحار", "intiɧār", "suicide", "wf", undefined, undefined, "m."],
  [26, "w", "خَطْف", "xaʈf", "kidnapping, abduction", "wfe", undefined, undefined, "m."],
  [26, "w", "تَحَرُّش", "taɧárruš", "harassment", "wf", undefined, undefined, "m."],
  [26, "w", "تَعْذيب", "ta3zīb", "torture", "wfe", undefined, undefined, "m."],
  [26, "w", "عَنيف", "3anīf", "violent", "wf", undefined, undefined, "m."],
  [26, "w", "إِرْهاب", "ʔirhāb", "terrorism", "wf", undefined, undefined, "m."],
  [26, "w", "إِرْهابي", "ʔirhābi", "terrorist", "wf", "إِرْهابِيّين", "ʔirhabiyyīn", "m."],
  [26, "w", "عِصابة", "3iȿāba", "gang", "wf", "عِصابات", "3iȿabāt", "f."],
  [26, "w", "مافْيا", "máfya", "mafia", "wf", undefined, undefined, "f."],
  [26, "w", "جاسوس", "gasūs", "spy", "wf", "جَواسيس", "gawasīs", "m."],
  [26, "w", "نَصْب", "naȿb", "fraud, scam", "wf", undefined, undefined, "m."],
  [26, "w", "تَزْوير", "tazwīr", "forgery", "wfdt", undefined, undefined, "m."],
  [26, "w", "رَشْوة", "rášwa", "bribe", "wf", "رَشاوي", "rašāwi", "f."],
  [26, "w", "تَهْديد", "tahdīd", "threat", "wfd", "تَهْديدات", "tahdidāt", "m."],
  [26, "w", "مُحَقِّق", "muɧáqqiq", "investigator, detective", "wf", "مُحَقِّقين", "muɧaqqiqīn", "m."],
  [26, "w", "مُحاكْمة", "muɧákma", "trial", "wfdt", "مُحاكْمات", "muɧakmāt", "f."],
  [26, "w", "قَضِيّة", "ʔaɖíyya", "case, lawsuit, cause", "wfdt", "قَضايا", "ʔaɖāya", "f."],
  [26, "w", "كَفالة", "kafāla", "bail; sponsorship", "fc", undefined, undefined, "f."],
  [26, "w", "مِشْ قانوني", "miš qanūni", "illegal", "fc", undefined, undefined, "m."],
  [26, "w", "جِنائي", "gināʔi", "criminal (law)", "wfdt", undefined, undefined, "m."],
  [26, "w", "بَصْمة", "báȿma", "fingerprint", "wf", "بَصَمات", "baȿamāt", "f."],
  [26, "w", "زِنْزانة", "zinzāna", "prison cell", "wfdt", "زَنازين", "zanazīn", "f."],
  [26, "w", "عِقاب", "3iqāb", "punishment", "wfdt", undefined, undefined, "m."],
  [37, "w", "عَقيدة", "3aqīda", "creed, doctrine", "wf", "عَقايِد", "3aqāyid", "f."],
  [37, "w", "مُؤْمِن", "múʔmin", "believer, faithful", "wfd", "مُؤْمِنين", "muʔminīn", "m."],
  [37, "w", "كافِر", "kāfir", "infidel, unbeliever", "wfd", "كُفّار", "kuffār", "m."],
  [37, "w", "عِبادة", "3ibāda", "worship", "wf", undefined, undefined, "f."],
  [37, "w", "رَحْمة", "ráɧma", "mercy, compassion", "wfd", undefined, undefined, "f."],
  [37, "w", "رَحيم", "raɧīm", "merciful", "wfdk", undefined, undefined, "m."],
  [37, "w", "نِعْمة", "ní3ma", "blessing", "wfd", "نِعَم", "ní3am", "f."],
  [37, "w", "بَرَكة", "báraka", "blessing", "wfdt", "بَرَكات", "barakāt", "f."],
  [37, "w", "مُعْجِزة", "mu3gíza", "miracle", "wfdt", "مُعْجِزات", "mu3gizāt", "f."],
  [37, "w", "قِدّيس", "qiddīs", "saint", "wfdt", "قِدّيسين", "qiddisīn", "m."],
  [37, "w", "مُقَدَّس", "muqáddas", "holy, sacred", "wfdt", undefined, undefined, "m."],
  [37, "w", "روحاني", "roɧāni", "spiritual", "wf", undefined, undefined, "m."],
  [37, "w", "كْريسْماس", "krismās", "Christmas", "wfdt", undefined, undefined, "m."],
  [37, "w", "صَليب", "ȿalīb", "cross", "wfd", "صُلْبان", "ȿulbān", "m."],
  [37, "w", "إِنْجيل", "ʔingīl", "Bible, Gospel", "wf", undefined, undefined, "m."],
  [37, "w", "سِحْري", "síɧri", "magical", "wf", undefined, undefined, "m."],
  [37, "w", "ساحِر", "sāɧir", "magician, wizard, sorcerer", "wfdt", "سَحَرة", "sáɧara", "m."],
  [37, "w", "ساحِرة", "saɧíra", "witch", "wfd", "ساحِرات", "saɧirāt", "f."],
  [37, "w", "شَبَح", "šábaɧ", "ghost", "wfdt", "أَشْباح", "ʔašbāɧ", "m."],
  [37, "w", "مَصّاص دِماء", "maȿȿāȿ dimāʔ", "vampire", "fc", "مَصّاصين دِماء", "maȿȿaȿīn dimāʔ", "m."],
  [37, "w", "زومْبي", "zómbi", "zombie", "fc", undefined, undefined, "m."],
  [37, "w", "حورِيّة", "ɧuríyya", "mermaid, nymph", "wf", "حورِيّات", "ɧuriyyāt", "f."],
  [37, "w", "تِنّين", "tinnīn", "dragon", "wf", undefined, undefined, "m."],
  [37, "w", "عِمْلاق", "3imlāq", "giant", "wfd", "عَمالِقة", "3amálqa", "m."],
  [37, "w", "قَزَم", "qázam", "dwarf", "wf", "أَقْزام", "ʔaqzām", "m."],
  [37, "w", "أُسْطورة", "ʔusʈūra", "legend, myth", "wfdt", "أَساطير", "ʔasaʈīr", "f."],
  [37, "w", "قَدَر", "qádar", "fate, destiny", "wfdt", undefined, undefined, "m."],
  [37, "w", "خَطِيّة", "xaʈíyya", "sin", "wfdt", "خَطايا", "xaʈāya", "f."],
  [10, "w", "مُعَلِّم", "mu3állim", "teacher, instructor", "wfd", "مُعَلِّمين", "mu3allimīn", "m."],
  [10, "w", "مُعادْلة", "mu3ádla", "equation, formula", "wfdt", "مُعادْلات", "mu3adlāt", "f."],
  [10, "w", "نَظَرِيّة", "naʐaríyya", "theory", "wf", "نَظَرِيّات", "naʐariyyāt", "f."],
  [10, "w", "عِلْم", "3ilm", "science, knowledge", "wfdtk", "عُلوم", "3ulūm", "m."],
  [10, "w", "عِلْمي", "3ílmi", "scientific", "wfdt", undefined, undefined, "m."],
  [10, "w", "تَعْليمي", "ta3līmi", "educational", "wf", undefined, undefined, "m."],
  [10, "w", "أَكاديمي", "ʔakadīmi", "academic", "wf", undefined, undefined, "m."],
  [10, "w", "نَظَري", "náʐari", "theoretical", "wf", undefined, undefined, "m."],
  [10, "w", "عَمَلي", "3ámali", "practical", "wfdt", undefined, undefined, "m."],
  [10, "w", "هَنْدَسي", "handási", "engineering, geometric", "wf", undefined, undefined, "m."],
  [10, "w", "حِكْمة", "ɧíkma", "wisdom; proverb", "wfd", "حِكَم", "ɧíkam", "f."],
  [18, "w", "مُجَلَّد", "mugállad", "volume, folder", "wf", "مُجَلَّدات", "mugalladāt", "m."],
  [18, "w", "مُقَدِّمة", "muqaddíma", "introduction", "wfd", "مُقَدِّمات", "muqaddimāt", "f."],
  [18, "w", "نَصّ", "naȿȿ", "text, script", "wfdt", "نُصوص", "nuȿūȿ", "m."],
  [18, "w", "مُذَكِّرات", "muzakkirāt", "diary, memoirs, notes", "wf", undefined, undefined, "pl."],
  [18, "w", "كُتَيِّب", "kutáyyib", "booklet, brochure", "wf", "كُتَيِّبات", "kutayyibāt", "m."],
  [18, "w", "ماكيت", "makēt", "model, mock-up", "c", "ماكيتات", "maketāt", "m."],
  [18, "w", "إِسْتيكَر", "ʔistīkar", "sticker", "c", "إِسْتيكَرات", "ʔistikarāt", "m."],
  [38, "w", "مُصْطَلَح", "muȿʈálaɧ", "term, expression", "wf", "مُصْطَلَحات", "muȿʈalaɧāt", "m."],
  [38, "w", "عِبارة", "3ibāra", "phrase, expression", "wfd", "عِبارات", "3ibarāt", "f."],
  [38, "w", "تَعْريف", "ta3rīf", "definition", "wfd", "تَعْريفات", "ta3rifāt", "m."],
  [38, "w", "تَفْسير", "tafsīr", "interpretation, explanation", "wfdt", "تَفْسيرات", "tafsirāt", "m."],
  [38, "w", "شَرْح", "šarɧ", "explanation", "wfd", undefined, undefined, "m."],
  [38, "w", "تَرْجَمة", "targáma", "translation, subtitles", "wf", "تَرْجَمات", "targamāt", "f."],
  [38, "w", "رَمْز", "ramz", "symbol, code", "wfdt", "رُموز", "rumūz", "m."],
  [38, "w", "لاتيني", "latīni", "Latin", "wfe", undefined, undefined, "m."],
  [38, "w", "تَصْريح", "taȿrīɧ", "statement; permit", "wfdt", "تَصْريحات", "taȿriɧāt", "m."],
  [38, "w", "خِطاب", "xiʈāb", "speech; letter", "wfdt", "خِطابات", "xiʈabāt", "m."],
  [38, "w", "نِقاش", "niqāš", "debate, discussion", "wfd", "نِقاشات", "niqašāt", "m."],
  [38, "w", "تَعْليق", "ta3līʔ", "comment, commentary", "wf", "تَعْليقات", "ta3liʔāt", "m."],
  [38, "w", "نَميمة", "namīma", "gossip", "fl", undefined, undefined, "f."],
  [38, "w", "شِتيمة", "šitīma", "insult, swear word", "wfe", "شَتايِم", "šatāyim", "f."],
  [38, "w", "وَصْف", "waȿf", "description", "wfdt", undefined, undefined, "m."],
  [38, "w", "سَطْر", "saʈr", "line (of text)", "wf", "سُطور", "suʈūr", "m."],
  [38, "w", "تَرْتيب", "tartīb", "order, arrangement, ranking", "wfdt", "تَرْتيبات", "tartibāt", "m."],
  [21, "w", "مَسْرَحِيّة", "masraɧíyya", "play (theater)", "wfdt", "مَسْرَحِيّات", "masraɧiyyāt", "f."],
  [21, "w", "أُراجوز", "ʔaragōz", "puppet, clown", "wdke", undefined, undefined, "m."],
  [21, "w", "اِحْتِفال", "iɧtifāl", "celebration", "wf", "اِحْتِفالات", "iɧtifalāt", "m."],
  [21, "w", "كَرْنَفال", "karnavāl", "carnival", "wf", undefined, undefined, "m."],
  [21, "w", "مَوْكِب", "máwkib", "parade, procession", "wfdt", "مَواكِب", "mawākib", "m."],
  [21, "w", "زاير", "zāyir", "visitor, guest", "wf", "زُوّار", "zuwwār", "m."],
  [21, "w", "مُعْجَب", "mú3gab", "fan, admirer", "wfdt", "مُعْجَبين", "mu3gabīn", "m."],
  [21, "w", "سِيناريو", "sināryo", "script, scenario", "wfdte", "سِيناريوهات", "sinaryohāt", "m."],
  [21, "w", "مُمَثِّلة", "mumassíla", "actress", "wf", "مُمَثِّلات", "mumassilāt", "f."],
  [21, "w", "كوميكْس", "kōmiks", "comics, memes", "wf", undefined, undefined, "m."],
  [21, "w", "مَلاهي", "malāhi", "amusement park", "wf", undefined, undefined, "pl."],
  [21, "w", "مُرْجيحة", "murgēɧa", "swing", "dt", "مَراجيح", "maragīɧ", "f."],
  [21, "w", "صَواريخ", "ȿawarīx", "firecrackers, rockets", "wf", undefined, undefined, "pl."],
  [21, "w", "طَيّارة وَرَق", "ʈayyāra wáraʔ", "kite", "fl", undefined, undefined, "f."],
  [21, "w", "فُقّاعة", "fuʔʔā3a", "bubble", "wfdt", "فَقاقيع", "faʔaʔī3", "f."],
  [21, "w", "مَقْلَب", "máʔlab", "prank", "wfd", "مَقالِب", "maʔālib", "m."],
  [21, "w", "سَهْرة", "sáhra", "evening out, late night", "wfd", "سَهَرات", "saharāt", "f."],
  [21, "w", "تَسْلِية", "taslíyya", "entertainment, fun", "wfdt", undefined, undefined, "f."],
  [21, "w", "مُتْعة", "mút3a", "pleasure, enjoyment", "wfdk", undefined, undefined, "f."],
  [22, "w", "لَحْن", "laɧn", "melody, tune", "wf", "أَلْحان", "ʔalɧān", "m."],
  [22, "w", "إيقاع", "ʔiqā3", "rhythm, beat", "wfd", "إيقاعات", "ʔiqa3āt", "m."],
  [22, "w", "أَلْبوم", "ʔalbūm", "album", "wf", "أَلْبومات", "ʔalbumāt", "m."],
  [22, "w", "كورال", "korāl", "choir, chorus", "wfd", undefined, undefined, "m."],
  [22, "w", "هُدوء", "hudūʔ", "quiet, calm, silence", "wfdt", undefined, undefined, "m."],
  [22, "w", "صَدى", "ȿáda", "echo", "wfdt", undefined, undefined, "m."],
  [23, "w", "بُطولة", "buʈūla", "championship, tournament; heroism", "wfd", "بُطولات", "buʈulāt", "f."],
  [23, "w", "دَوْري", "dáwri", "league; periodic", "wfdt", undefined, undefined, "m."],
  [23, "w", "كَأْس", "kās", "cup, trophy", "wfd", "كُؤوس", "kuʔūs", "m."],
  [23, "w", "مِدالْيا", "midálya", "medal", "lc", "ميدالْيات", "midalyāt", "f."],
  [23, "w", "ماتْش", "matš", "match, game", "wfdtke", "ماتْشات", "matšāt", "m."],
  [23, "w", "هَدّاف", "haddāf", "striker, top scorer", "wf", undefined, undefined, "m."],
  [23, "w", "مُدافِع", "mudāfi3", "defender", "wf", "مُدافْعين", "mudaf3īn", "m."],
  [23, "w", "فاوِل", "fāwil", "foul", "fc", undefined, undefined, "m."],
  [23, "w", "بِلَنْتي", "bilánti", "penalty kick", "c", undefined, undefined, "m."],
  [23, "w", "بوكْس", "boks", "boxing; punch", "wf", undefined, undefined, "m."],
  [23, "w", "مُصارْعة", "muȿár3a", "wrestling", "wfd", undefined, undefined, "f."],
  [23, "w", "رَجْبي", "rágbi", "rugby", "wf", undefined, undefined, "m."],
  [23, "w", "سْكيت", "skēt", "skateboard, skates", "wf", undefined, undefined, "m."],
  [23, "w", "غوْص", "ɣōȿ", "diving", "wf", undefined, undefined, "m."],
  [23, "w", "تَزَلُّج", "tazállug", "skiing, skating", "fc", undefined, undefined, "m."],
  [23, "w", "تَسَلُّق", "tasálluq", "climbing", "wfdt", undefined, undefined, "m."],
  [23, "w", "سِباق", "sibāʔ", "race, racing", "wfdt", "سِباقات", "sibaʔāt", "m."],
  [23, "w", "رِهان", "rihān", "bet, wager", "wfdte", undefined, undefined, "m."],
  [23, "w", "قُمار", "ʔumār", "gambling", "wf", undefined, undefined, "m."],
  [23, "w", "كازينو", "kazīno", "casino", "wf", "كازينوهات", "kazinohāt", "m."],
  [23, "w", "بوكَر", "bōkar", "poker", "wf", undefined, undefined, "m."],
  [23, "w", "بازِل", "bāzil", "puzzle", "wf", undefined, undefined, "m."],
  [13, "w", "عَرَبِيّة نَقْل", "3arabíyyit naʔl", "truck", "wfdt", "عَرَبِيّات نَقْل", "3arabiyyāt naʔl", "f."],
  [13, "w", "هِلِكوبْتَر", "hilikóbtar", "helicopter", "c", undefined, undefined, "f."],
  [13, "w", "يَخْت", "yaxt", "yacht", "wfd", "يُخوت", "yuxūt", "m."],
  [13, "w", "عَبّارة", "3abbāra", "ferry", "wfd", "عَبّارات", "3abbarāt", "f."],
  [13, "w", "مينا", "mīna", "port, harbor", "wfdte", "مَواني", "mawāni", "f."],
  [13, "w", "مَسار", "masār", "path, route, track", "wf", "مَسارات", "masarāt", "m."],
  [13, "w", "سُرْعة", "súr3a", "speed", "wfdt", "سُرُعات", "suru3āt", "f."],
  [13, "w", "بَنْزين", "banzīn", "gasoline, fuel", "wfdt", undefined, undefined, "m."],
  [13, "w", "سولار", "solār", "diesel", "wf", undefined, undefined, "m."],
  [13, "w", "وُقود", "wuqūd", "fuel", "wf", undefined, undefined, "m."],
  [13, "w", "تَحْويلة", "taɧwīla", "detour; phone extension", "wfd", "تَحْويلات", "taɧwilāt", "f."],
  [13, "w", "رُكّاب", "rukkāb", "passengers", "wfdt", undefined, undefined, "pl."],
  [24, "w", "شاطِئ", "šāʈiʔ", "beach, shore", "wfdt", "شَواطِئ", "šawāʈiʔ", "m."],
  [24, "w", "مُنْتَجَع", "muntága3", "resort", "wf", "مُنْتَجَعات", "muntaga3āt", "m."],
  [24, "w", "إِقامة", "ʔiqāma", "stay, residence", "wf", undefined, undefined, "f."],
  [24, "w", "مُغادْرة", "muɣádra", "departure", "wf", undefined, undefined, "f."],
  [24, "w", "وَداع", "wadā3", "farewell, goodbye", "wfdt", undefined, undefined, "m."],
  [24, "w", "مُغامِر", "muɣāmir", "adventurer, adventurous", "wfd", "مُغامْرين", "muɣamrīn", "m."],
  [2, "w", "أَسْلاف", "ʔaslāf", "ancestors", "wf", undefined, undefined, "pl."],
  [2, "w", "قَبيلة", "qabīla", "tribe, clan", "wfdt", "قَبايِل", "qabāyil", "f."],
  [2, "w", "أُخُوّة", "ʔuxúwwa", "brotherhood", "wfde", undefined, undefined, "f."],
  [2, "w", "عانِس", "3ānis", "spinster", "fl", "عَوانِس", "3awānis", "f."],
  [2, "w", "أَعْزَب", "ʔá3zab", "bachelor, single", "fl", "عُزّاب", "3uzzāb", "m."],
  [3, "w", "فالَنْتايْن", "valantāyn", "Valentine's Day", "fc", undefined, undefined, "m."],
  [3, "w", "حَنان", "ɧanān", "tenderness, affection", "wfdt", undefined, undefined, "m."],
  [3, "w", "حَميمي", "ɧamīmi", "intimate", "fc", undefined, undefined, "m."],
  [3, "w", "خايِن", "xāyin", "traitor, cheater, unfaithful", "wf", "خَوَنة", "xáwana", "m."],
  [3, "w", "شَهْوة", "šáhwa", "lust, desire", "wf", "شَهَوات", "šahawāt", "f."],
  [3, "w", "مَثْلي", "mísli", "gay, homosexual", "wf", "مَثْلِيّين", "misliyyīn", "m."],
  [3, "w", "عُذْرِيّة", "3uzríyya", "virginity", "wf", undefined, undefined, "f."],
  [3, "w", "دَعارة", "da3āra", "prostitution", "wfd", undefined, undefined, "f."],
  [3, "w", "اِباحي", "ʔibāɧi", "pornographic", "wf", undefined, undefined, "m."],
  [1, "w", "مَصير", "maȿīr", "fate, destiny", "wfdt", undefined, undefined, "m."],
  [1, "w", "بَقاء", "baqāʔ", "survival, staying", "wfd", undefined, undefined, "m."],
  [1, "w", "وُجود", "wugūd", "existence, presence", "wfdt", undefined, undefined, "m."],
  [1, "w", "غِياب", "ɣiyāb", "absence", "wfdt", undefined, undefined, "m."],
  [1, "w", "خُلود", "xulūd", "immortality, eternity", "wf", undefined, undefined, "m."],
  [1, "w", "أَبَدي", "ʔábadi", "eternal", "wfd", undefined, undefined, "m."],
  [1, "w", "بَشَر", "bášar", "humans, people", "wfdt", undefined, undefined, "pl."],
  [1, "w", "بَشَرِيّة", "bašaríyya", "humanity, mankind", "wf", undefined, undefined, "f."],
  [1, "w", "إِنْسانِيّة", "ʔinsaníyya", "humanity, kindness", "wfd", undefined, undefined, "f."],
  [1, "w", "إِنْساني", "ʔinsāni", "human, humanitarian", "wfdt", undefined, undefined, "m."],
  [1, "w", "جيران", "girān", "neighbors", "wfd", undefined, undefined, "pl."],
  [1, "w", "سُكّان", "sukkān", "residents, population", "wfd", undefined, undefined, "pl."],
  [1, "w", "ساكِن", "sākin", "resident, tenant", "wfd", "سُكّان", "sukkān", "m."],
  [1, "w", "فَضائي", "faɖāʔi", "alien, space (adj.)", "wf", "فَضائِيّين", "faɖaʔiyyīn", "m."],
  [1, "w", "خَليفة", "xalīfa", "successor, caliph", "wf", "خُلَفا", "xúlafa", "m."],
  [31, "w", "هَوِيّة", "hawíyya", "identity", "wfdt", "هَوِيّات", "hawiyyāt", "f."],
  [31, "w", "اِسْتِراتيجِيّة", "istiratižíyya", "strategy", "wf", "اِسْتِراتيجِيّات", "istiratižiyyāt", "f."],
  [31, "w", "أُسْلوب", "ʔuslūb", "style, manner, technique", "wfd", "أَساليب", "ʔasalīb", "m."],
  [31, "w", "عَمَلِيّة", "3amalíyya", "process; operation, surgery", "wfdt", "عَمَلِيّات", "3amaliyyāt", "f."],
  [31, "w", "خُطْوة", "xúʈwa", "step", "wfdt", "خَطَوات", "xaʈawāt", "f."],
  [31, "w", "قُدْرة", "qúdra", "ability, capacity", "wfd", "قُدُرات", "qudurāt", "f."],
  [31, "w", "إِرادة", "ʔirāda", "will, willpower, determination", "wf", undefined, undefined, "f."],
  [31, "w", "وَعْي", "wa3y", "awareness, consciousness", "wfdt", undefined, undefined, "m."],
  [31, "w", "ضَمير", "ɖamīr", "conscience", "wfdt", "ضَماير", "ɖamāyir", "m."],
  [31, "w", "عَقْلي", "3áʔli", "mental, rational", "wfd", undefined, undefined, "m."],
  [31, "w", "خَيالي", "xayāli", "imaginary, fictional, fantastic", "wfd", undefined, undefined, "m."],
  [31, "w", "حَدْس", "ɧads", "intuition", "fc", undefined, undefined, "m."],
  [31, "w", "وَهْم", "wahm", "illusion, delusion", "wfd", "أَوْهام", "ʔawhām", "m."],
  [31, "w", "هَوَس", "háwas", "obsession, craze", "wfdt", undefined, undefined, "m."],
  [31, "w", "فُضول", "fuɖūl", "curiosity", "wfdt", undefined, undefined, "m."],
  [31, "w", "دافِع", "dāfi3", "motive, motivation, incentive", "wf", "دَوافِع", "dawāfi3", "m."],
  [31, "w", "أَصْل", "ʔaȿl", "origin, root, original", "wfdt", "أُصول", "ʔuȿūl", "m."],
  [31, "w", "أَساس", "ʔasās", "basis, foundation", "wfd", "أُسُس", "ʔúsus", "m."],
  [31, "w", "مَبْدَأ", "mábdaʔ", "principle", "wfd", "مَبادِئ", "mabādiʔ", "m."],
  [31, "w", "جوْهَر", "gáwhar", "essence, core", "wf", undefined, undefined, "m."],
  [31, "w", "تَحْليل", "taɧlīl", "analysis; medical test", "wfd", "تَحاليل", "taɧalīl", "m."],
  [31, "w", "مُقارْنة", "muqárna", "comparison", "wf", "مُقارْنات", "muqarnāt", "f."],
  [31, "w", "تَقْييم", "taqyīm", "evaluation, assessment, rating", "wf", "تَقْييمات", "taqyimāt", "m."],
  [31, "w", "اِكْتِشاف", "iktišāf", "discovery", "wfdt", "اِكْتِشافات", "iktišafāt", "m."],
  [31, "w", "اِخْتِراع", "ixtirā3", "invention", "wfdt", "اِخْتِراعات", "ixtira3āt", "m."],
  [31, "w", "اِبْتِكار", "ibtikār", "innovation, creativity", "wf", "اِبْتِكارات", "ibtikarāt", "m."],
  [31, "w", "إِبْداع", "ʔibdā3", "creativity", "wf", undefined, undefined, "m."],
  [31, "w", "إِبْداعي", "ʔibdā3i", "creative", "wf", undefined, undefined, "m."],
  [31, "w", "إِلْهام", "ʔilhām", "inspiration", "wfd", undefined, undefined, "m."],
  [31, "w", "تَوَقُّع", "tawáqqu3", "expectation, prediction, forecast", "wfd", "تَوَقُّعات", "tawaqqu3āt", "m."],
  [31, "w", "اِفْتِراض", "iftirāɖ", "assumption, hypothesis", "wfd", "اِفْتِراضات", "iftiraɖāt", "m."],
  [31, "w", "تَناقُض", "tanāquɖ", "contradiction", "wf", "تَناقُضات", "tanaquɖāt", "m."],
  [31, "w", "تَعْقيد", "ta3qīd", "complexity, complication", "wf", "تَعْقيدات", "ta3qidāt", "m."],
  [31, "w", "عَقَبة", "3áqaba", "obstacle, hurdle", "wfd", "عَقَبات", "3aqabāt", "f."],
  [31, "w", "فَخّ", "faxx", "trap", "wfdt", "فِخاخ", "fixāx", "m."],
  [31, "w", "مَتاهة", "matāha", "maze, labyrinth", "fdt", "مَتاهات", "matahāt", "f."],
  [31, "w", "غُموض", "ɣumūɖ", "mystery, ambiguity", "wf", undefined, undefined, "m."],
  [31, "w", "تَطَوُّر", "taʈáwwur", "development, evolution, progress", "wf", "تَطَوُّرات", "taʈawwurāt", "m."],
  [31, "w", "تَقَدُّم", "taqáddum", "progress, advancement", "wfd", undefined, undefined, "m."],
  [31, "w", "تَحَوُّل", "taɧáwwul", "transformation, shift", "wf", "تَحَوُّلات", "taɧawwulāt", "m."],
  [31, "w", "اِنْتِقال", "intiqāl", "transition, transfer, moving", "wf", undefined, undefined, "m."],
  [31, "w", "إِنْجاز", "ʔingāz", "achievement, accomplishment", "wf", "إِنْجازات", "ʔingazāt", "m."],
  [31, "w", "مُخاطْرة", "muxáʈra", "risk", "wfd", "مَخاطِر", "maxāʈir", "f."],
  [31, "w", "جُهْد", "guhd", "effort", "wfdt", "جُهود", "guhūd", "m."],
  [31, "w", "تَعاوُن", "ta3āwun", "cooperation, collaboration", "wf", undefined, undefined, "m."],
  [31, "w", "تَواصُل", "tawāȿul", "communication, contact", "wf", undefined, undefined, "m."],
  [31, "w", "تَنْظيم", "tanʐīm", "organization, organizing, regulation", "wfd", "تَنْظيمات", "tanʐimāt", "m."],
  [31, "w", "تَنْفيذ", "tanfīz", "implementation, execution", "wfdt", undefined, undefined, "m."],
  [31, "w", "تَوازُن", "tawāzun", "balance, equilibrium", "wfdt", undefined, undefined, "m."],
  [31, "w", "اِسْتِقْرار", "istiqrār", "stability", "wfdt", undefined, undefined, "m."],
  [31, "w", "فَوْضى", "fáwɖa", "chaos, mess", "wf", undefined, undefined, "f."],
  [31, "w", "خُصوصِيّة", "xuȿuȿíyya", "privacy", "wfdt", undefined, undefined, "f."],
  [31, "w", "سِرِّيّة", "sirríyya", "secrecy, confidentiality", "wf", undefined, undefined, "f."],
  [31, "w", "سِرّي", "sírri", "secret, confidential", "wfdt", undefined, undefined, "m."],
  [31, "w", "اِلْتِزام", "iltizām", "commitment, obligation", "wfdt", "اِلْتِزامات", "iltizamāt", "m."],
  [31, "w", "اِمْتِياز", "imtiyāz", "privilege, excellence", "wf", "اِمْتِيازات", "imtiyazāt", "m."],
  [31, "w", "أَوْلَوِيّة", "ʔawlawíyya", "priority", "wf", "أَوْلَوِيّات", "ʔawlawiyyāt", "f."],
  [31, "w", "ضَرورة", "ɖarūra", "necessity", "wfd", "ضَرورات", "ɖarurāt", "f."],
  [31, "w", "ضَعْف", "ɖu3f", "weakness", "wfdt", undefined, undefined, "m."],
  [31, "w", "ضَرَر", "ɖárar", "harm, damage", "wfdt", "أَضْرار", "ʔaɖrār", "m."],
  [31, "w", "تَدْمير", "tadmīr", "destruction", "wf", undefined, undefined, "m."],
  [31, "w", "تَنَوُّع", "tanáwwu3", "diversity, variety", "wf", undefined, undefined, "m."],
  [31, "w", "تَفاصيل", "tafaȿīl", "details", "wfdt", undefined, undefined, "pl."],
  [31, "w", "مِعْيار", "mi3yār", "standard, criterion", "wf", "مَعايير", "ma3ayīr", "m."],
  [31, "w", "مَجال", "magāl", "field, domain, scope", "wfdt", "مَجالات", "magalāt", "m."],
  [31, "w", "جانِب", "gānib", "side, aspect", "wfdt", "جَوانِب", "gawānib", "m."],
  [31, "w", "زاوْية", "záwya", "angle, corner", "wfdt", "زَوايا", "zawāya", "f."],
  [31, "w", "عُنْصُر", "3únȿur", "element, ingredient, component", "wfdt", "عَناصِر", "3anāȿir", "m."],
  [31, "w", "تَجَنُّب", "tagánnub", "avoidance", "wf", undefined, undefined, "m."],
  [31, "w", "تَرْكيبة", "tarkība", "combination, structure", "wfdt", "تَرْكيبات", "tarkibāt", "f."],
  [31, "w", "تَصْنيف", "taȿnīf", "classification, category", "wf", "تَصْنيفات", "taȿnifāt", "m."],
  [31, "w", "فِئة", "fíʔa", "category, class", "wfdte", "فِئات", "fiʔāt", "f."],
  [31, "w", "إِحْصائِيّات", "ʔiɧȿaʔiyyāt", "statistics", "wf", undefined, undefined, "pl."],
  [31, "w", "اِسْتِفْتاء", "istiftāʔ", "referendum, poll, survey", "wf", "اِسْتِفْتاءات", "istiftaʔāt", "m."],
  [31, "w", "رُؤْية", "rúʔya", "vision, view", "wfd", undefined, undefined, "f."],
  [31, "w", "نَظْرة", "náʐra", "look, glance, view", "wfd", "نَظَرات", "naʐarāt", "f."],
  [31, "w", "مَظْهَر", "máʐhar", "appearance, look", "wf", "مَظاهِر", "maʐāhir", "m."],
  [31, "w", "اِنْتِباه", "intibāh", "attention", "wfd", undefined, undefined, "m."],
  [31, "w", "اِعْتِراف", "i3tirāf", "confession, recognition, admission", "wfdt", "اِعْتِرافات", "i3tirafāt", "m."],
  [31, "w", "تَقْدير", "taqdīr", "appreciation, estimate", "wfd", undefined, undefined, "m."],
  [31, "w", "سوء تَفاهُم", "sūʔ tafāhum", "misunderstanding", "fc", undefined, undefined, "m."],
  [31, "w", "تَحْذير", "taɧzīr", "warning, caution", "wfdt", "تَحْذيرات", "taɧzirāt", "m."],
  [31, "w", "أَمْن", "ʔamn", "security", "wf", undefined, undefined, "m."],
  [32, "w", "مَزاج", "mazāg", "mood", "wfdt", undefined, undefined, "m."],
  [32, "w", "أَلَم", "ʔálam", "pain, agony", "wfdt", "آلام", "ʔālām", "m."],
  [32, "w", "مُعاناة", "mu3anāh", "suffering, hardship", "wf", undefined, undefined, "f."],
  [32, "w", "رُعْب", "ru3b", "terror, horror, panic", "wfdt", undefined, undefined, "m."],
  [32, "w", "دَهْشة", "dáhša", "amazement, astonishment", "fdt", undefined, undefined, "f."],
  [32, "w", "حَماس", "ɧamās", "enthusiasm, excitement", "wfd", undefined, undefined, "m."],
  [32, "w", "شَجاعة", "šagā3a", "courage, bravery", "wfdt", undefined, undefined, "f."],
  [32, "w", "كِبْرِياء", "kibriyāʔ", "pride, arrogance", "wfd", undefined, undefined, "m."],
  [32, "w", "عار", "3ār", "shame, disgrace", "wfdt", undefined, undefined, "m."],
  [32, "w", "إِحْراج", "ʔiɧrāg", "embarrassment", "wfd", undefined, undefined, "m."],
  [32, "w", "نَدَم", "nádam", "regret, remorse", "wfdt", undefined, undefined, "m."],
  [32, "w", "كُرْه", "kurh", "hatred, hate", "wfdt", undefined, undefined, "m."],
  [32, "w", "اِحْتِقار", "iɧtiqār", "contempt", "wf", undefined, undefined, "m."],
  [32, "w", "حَسَد", "ɧásad", "envy, evil eye", "wfdt", undefined, undefined, "m."],
  [32, "w", "حِقْد", "ɧiqd", "spite, resentment, grudge", "wf", undefined, undefined, "m."],
  [32, "w", "اِنْتِقام", "intiqām", "revenge, vengeance", "wfdt", undefined, undefined, "m."],
  [32, "w", "إِحْباط", "ʔiɧbāʈ", "frustration", "wfd", undefined, undefined, "m."],
  [32, "w", "يَأْس", "yaʔs", "despair", "wfd", undefined, undefined, "m."],
  [32, "w", "يائِس", "yāʔis", "desperate, hopeless", "fdt", "يائْسين", "yaʔsīn", "m."],
  [32, "w", "حَنين", "ɧanīn", "nostalgia, longing", "wfd", undefined, undefined, "m."],
  [32, "w", "اِمْتِنان", "imtinān", "gratitude", "fc", undefined, undefined, "m."],
  [32, "w", "مُمْتَنّ", "mumtánn", "grateful, thankful", "fc", "مُمْتَنّين", "mumtannīn", "m."],
  [32, "w", "تَعاطُف", "ta3āʈuf", "empathy, sympathy", "wfd", undefined, undefined, "m."],
  [32, "w", "شَفَقة", "šáfaqa", "pity", "wfdt", undefined, undefined, "f."],
  [32, "w", "إِهانة", "ʔihāna", "insult, humiliation", "wfd", "إِهانات", "ʔihanāt", "f."],
  [32, "w", "صَبْر", "ȿabr", "patience", "wfdt", undefined, undefined, "m."],
  [32, "w", "طُموح", "ʈumūɧ", "ambition; ambitious", "wfdt", "طُموحات", "ʈumuɧāt", "m."],
  [32, "w", "عاطِفي", "3aʈífi", "emotional, sentimental", "wfdt", undefined, undefined, "m."],
  [32, "w", "عَصَبِيّة", "3aȿabíyya", "irritability, temper", "wfd", undefined, undefined, "f."],
  [32, "w", "راضي", "rāɖi", "satisfied, content", "wfd", "راضْيين", "raɖyīn", "m."],
  [32, "w", "مُطْمَئِنّ", "muʈmaʔínn", "reassured, at ease", "fc", undefined, undefined, "m."],
  [32, "w", "تَعاسة", "ta3āsa", "misery, unhappiness", "fd", undefined, undefined, "f."],
  [32, "w", "تَعيس", "ta3īs", "miserable, unhappy", "wfdt", "تُعَسا", "tú3asa", "m."],
  [33, "w", "واثِق", "wāsiq", "confident, sure", "wfdt", "واثْقين", "wasqīn", "m."],
  [33, "w", "مُخْلِص", "múxliȿ", "loyal, sincere, faithful", "wfdt", "مُخْلِصين", "muxliȿīn", "m."],
  [33, "w", "وَفِيّ", "wafíyy", "loyal, faithful", "wfd", "أَوْفِياء", "ʔawfiyāʔ", "m."],
  [33, "w", "مُتَسامِح", "mutasāmiɧ", "tolerant, forgiving", "wfd", "مُتَسامْحين", "mutasamɧīn", "m."],
  [33, "w", "مَرِن", "márin", "flexible", "wf", "مَرِنين", "marinīn", "m."],
  [33, "w", "جِدّي", "gíddi", "serious", "wfd", "جِدِّيّين", "giddiyyīn", "m."],
  [33, "w", "حازِم", "ɧāzim", "strict, firm", "wfde", undefined, undefined, "m."],
  [33, "w", "خير", "xēr", "goodness, good, charity", "wfd", undefined, undefined, "m."],
  [33, "w", "مُتَكَبِّر", "mutakábbir", "arrogant", "fl", "مُتَكَبِّرين", "mutakabbirīn", "m."],
  [33, "w", "ساذِج", "sāzig", "naive", "fd", "سُذَّج", "súzzag", "m."],
  [33, "w", "مُغَفَّل", "muɣáffal", "fool, gullible", "wf", "مُغَفَّلين", "muɣaffalīn", "m."],
  [33, "w", "مُبْدِع", "múbdi3", "creative", "wf", "مُبْدِعين", "mubdi3īn", "m."],
  [33, "w", "مَنْحوس", "manɧūs", "unlucky, jinxed", "fc", "مَنْحوسين", "manɧusīn", "m."],
  [33, "w", "مُتَهَوِّر", "mutaháwwir", "reckless", "fd", "مُتَهَوِّرين", "mutahawwirīn", "m."],
  [33, "w", "غامِض", "ɣāmiɖ", "mysterious, vague", "wfdt", "غامْضين", "ɣamɖīn", "m."],
  [33, "w", "مُريب", "murīb", "suspicious, fishy, creepy", "fl", undefined, undefined, "m."],
  [33, "w", "رَهيب", "rahīb", "amazing, awesome; terrible", "wfdt", undefined, undefined, "m."],
  [33, "w", "مُرْعِب", "múr3ib", "scary, terrifying, creepy", "wfdte", undefined, undefined, "m."],
  [33, "w", "جَذّاب", "gazzāb", "attractive, charming", "wfdt", "جَذّابين", "gazzabīn", "m."],
  [33, "w", "سِكْسي", "séksi", "sexy", "fc", undefined, undefined, "inv."],
  [33, "w", "عَريان", "3iryān", "naked, nude", "wfdte", "عَريانين", "3iryanīn", "m."],
  [33, "w", "أَصْلَع", "ʔáȿla3", "bald", "fl", "صُلْع", "ȿul3", "m."],
  [33, "w", "مَوْقِف", "máwqif", "attitude, stance; situation", "wfdt", "مَواقِف", "mawāqif", "m."],
  [33, "w", "أَنانِيّة", "ʔananíyya", "selfishness", "wf", undefined, undefined, "f."],
  [33, "w", "كَرَم", "káram", "generosity", "wf", undefined, undefined, "m."],
  [33, "w", "لُطْف", "luʈf", "kindness", "wfd", undefined, undefined, "m."],
  [33, "w", "غَباء", "ɣabāʔ", "stupidity", "wfdt", undefined, undefined, "m."],
  [33, "w", "بُطولي", "buʈūli", "heroic", "wf", undefined, undefined, "m."],
  [33, "w", "مُتَفائِل", "mutafāʔil", "optimistic, hopeful", "fl", "مُتَفائْلين", "mutafaʔlīn", "m."],
  [33, "w", "مُتَشائِم", "mutašāʔim", "pessimistic", "wf", "مُتَشائْمين", "mutašaʔmīn", "m."],
  [33, "w", "واقِعي", "wāqi3i", "realistic", "wfd", undefined, undefined, "m."],
  [33, "w", "مُقْنِع", "múqni3", "convincing", "wf", undefined, undefined, "m."],
  [33, "w", "مُؤَثِّر", "muʔássir", "influential, moving; influencer", "wf", "مُؤَثِّرين", "muʔassirīn", "m."],
  [57, "w", "ضَخْم", "ɖaxm", "huge, massive, enormous", "wfdt", "ضُخام", "ɖuxām", "m."],
  [57, "w", "عَظيم", "3aʐīm", "great, magnificent", "wfdt", "عُظَما", "3úʐama", "m."],
  [57, "w", "مُذْهِل", "múzhil", "amazing, stunning, astonishing", "wfdt", undefined, undefined, "m."],
  [57, "w", "مُدْهِش", "múdhiš", "amazing, remarkable", "fd", undefined, undefined, "m."],
  [57, "w", "مِثالي", "misāli", "ideal, perfect", "wfdt", undefined, undefined, "m."],
  [57, "w", "فَريد", "farīd", "unique", "wf", undefined, undefined, "m."],
  [57, "w", "تَقْليدي", "taqlīdi", "traditional, conventional", "wf", undefined, undefined, "m."],
  [57, "w", "مُعاصِر", "mu3āȿir", "contemporary, modern", "wf", undefined, undefined, "m."],
  [57, "w", "حَديث", "ɧadīs", "modern, recent", "wf", undefined, undefined, "m."],
  [57, "w", "تاريخي", "tarīxi", "historical, historic", "wf", undefined, undefined, "m."],
  [57, "w", "أَثَري", "ʔásari", "ancient, archaeological, antique", "wf", undefined, undefined, "m."],
  [57, "w", "كْلاسيك", "klasīk", "classic, classical", "wf", undefined, undefined, "inv."],
  [57, "w", "عَتيق", "3atīq", "ancient, vintage", "wf", undefined, undefined, "m."],
  [57, "w", "بِدائي", "bidāʔi", "primitive", "wf", undefined, undefined, "m."],
  [57, "w", "مُتَطَوِّر", "mutaʈáwwir", "advanced, sophisticated", "wf", undefined, undefined, "m."],
  [57, "w", "ثانَوي", "sānawi", "secondary", "wfd", undefined, undefined, "m."],
  [57, "w", "إِجْباري", "ʔigbāri", "mandatory, compulsory", "wf", undefined, undefined, "m."],
  [57, "w", "اِخْتِياري", "ixtiyāri", "optional", "wf", undefined, undefined, "m."],
  [57, "w", "شامِل", "šāmil", "comprehensive, inclusive", "wf", undefined, undefined, "m."],
  [57, "w", "مُطْلَق", "múʈlaq", "absolute", "wfdt", undefined, undefined, "m."],
  [57, "w", "نِهائي", "nihāʔi", "final, ultimate; finals", "wfdt", undefined, undefined, "m."],
  [57, "w", "فَوْري", "fáwri", "immediate, instant", "wf", undefined, undefined, "m."],
  [57, "w", "دايِم", "dāyim", "permanent, lasting", "wfd", undefined, undefined, "m."],
  [57, "w", "مُسْتَمِرّ", "mustamírr", "continuous, ongoing, constant", "wfd", undefined, undefined, "m."],
  [57, "w", "مُنْتَظِم", "muntáʐim", "regular, steady", "wfdt", undefined, undefined, "m."],
  [57, "w", "سَخيف", "saxīf", "silly, ridiculous, absurd", "wfd", "سُخَفا", "súxafa", "m."],
  [57, "w", "فَعّال", "fa33āl", "effective, active, efficient", "wfdt", undefined, undefined, "m."],
  [57, "w", "سامّ", "sāmm", "toxic, poisonous", "wfd", undefined, undefined, "m."],
  [57, "w", "هَشّ", "hašš", "fragile", "fl", undefined, undefined, "m."],
  [57, "w", "شَفّاف", "šaffāf", "transparent", "wfd", undefined, undefined, "m."],
  [57, "w", "لامِع", "lāmi3", "shiny, bright", "fd", undefined, undefined, "m."],
  [57, "w", "سَطْحي", "sáʈɧi", "superficial, shallow", "fd", undefined, undefined, "m."],
  [57, "w", "كَثيف", "kasīf", "dense, thick", "wf", undefined, undefined, "m."],
  [57, "w", "نَقي", "náqi", "pure", "wfd", undefined, undefined, "m."],
  [57, "w", "عَطْلان", "3aʈlān", "out of order, broken", "l", "عَطْلانين", "3aʈlanīn", "m."],
  [57, "w", "مَخْفي", "máxfi", "hidden, invisible", "wf", undefined, undefined, "m."],
  [57, "w", "مَفْقود", "mafqūd", "missing, lost", "wf", "مَفْقودين", "mafqudīn", "m."],
  [57, "w", "مُتَوَفِّر", "mutawáffir", "available", "wf", undefined, undefined, "m."],
  [57, "w", "شَعْبي", "šá3bi", "popular, folk; working-class", "wfdt", undefined, undefined, "m."],
  [57, "w", "شَخْصي", "šáxȿi", "personal", "wfdt", undefined, undefined, "m."],
  [57, "w", "رِيفي", "rīfi", "rural", "wf", undefined, undefined, "m."],
  [57, "w", "مُصْطَنَع", "muȿʈána3", "artificial, fake", "wfd", undefined, undefined, "m."],
  [57, "w", "مُزَيَّف", "muzáyyaf", "fake, counterfeit", "wf", undefined, undefined, "m."],
  [57, "w", "بِديل", "badīl", "alternative, substitute, replacement", "wfdt", "بَدايِل", "badāyil", "m."],
  [57, "w", "مُعادي", "mu3ādi", "hostile", "wf", undefined, undefined, "m."],
  [57, "w", "عُدْواني", "3udwāni", "aggressive, hostile", "wf", "عُدْوانِيّين", "3udwaniyyīn", "m."],
  [57, "w", "مُشْتَرَك", "muštárak", "joint, common, shared", "wfdt", undefined, undefined, "m."],
  [57, "w", "مُتَساوي", "mutasāwi", "equal", "wfd", undefined, undefined, "m."],
  [57, "w", "بَرّي", "bárri", "wild", "wfdt", undefined, undefined, "m."],
  [57, "w", "بَحَري", "báɧari", "marine, naval; northern", "wfd", undefined, undefined, "m."],
  [57, "w", "جَوّي", "gáwwi", "air (adj.), aerial", "wfd", undefined, undefined, "m."],
  [57, "w", "نَوَوي", "náwawi", "nuclear", "wf", undefined, undefined, "m."],
  [57, "w", "كيمْيائي", "kimyāʔi", "chemical; chemist", "wf", undefined, undefined, "m."],
  [57, "w", "شَمْسي", "šámsi", "solar", "wf", undefined, undefined, "m."],
  [57, "w", "عَمودي", "3amūdi", "vertical", "wfdt", undefined, undefined, "m."],
  [57, "w", "أُفُقي", "ʔúfuqi", "horizontal", "fl", undefined, undefined, "m."],
  [57, "w", "خارِجي", "xarígi", "external, outer, foreign", "wf", undefined, undefined, "m."],
  [57, "w", "داخِلي", "daxíli", "internal, inner", "wf", undefined, undefined, "m."],
  [57, "w", "سَنَوي", "sánawi", "annual, yearly", "wf", undefined, undefined, "m."],
  [57, "w", "مُبَكِّر", "mubákkir", "early", "wf", undefined, undefined, "m."],
  [57, "w", "تالي", "tāli", "next, following", "wfd", undefined, undefined, "m."],
  [57, "w", "مُثير", "musīr", "exciting, interesting, provocative", "wfdt", undefined, undefined, "m."],
  [57, "w", "مُسَلّي", "musálli", "entertaining, fun", "fdt", undefined, undefined, "m."],
  [57, "w", "مُضْحِك", "múɖɧik", "funny, hilarious", "wfd", undefined, undefined, "m."],
  [57, "w", "مُرْهِق", "múrhiq", "exhausting, tiring", "wfdtk", undefined, undefined, "m."],
  [57, "w", "مُحْزِن", "múɧzin", "sad, tragic", "fdt", undefined, undefined, "m."],
  [57, "w", "مِدَوَّر", "midáwwar", "round, circular", "wfdte", undefined, undefined, "m."],
  [57, "w", "مُسْتَقيم", "mustaqīm", "straight", "wfdt", undefined, undefined, "m."],
  [57, "w", "مِعْوَجّ", "mi3wígg", "crooked, bent", "c", undefined, undefined, "m."],
  [57, "w", "أَكْبَر", "ʔákbar", "bigger, biggest, older, oldest", "wfdt"],
  [57, "w", "أَصْغَر", "ʔáȿɣar", "smaller, smallest, younger, youngest", "wfdt"],
  [57, "w", "أَسْوَأ", "ʔáswaʔ", "worse, worst", "wfdt"],
  [57, "w", "أَقَلّ", "ʔaʔáll", "less, least, fewer", "wfdt"],
  [57, "w", "أَعْلى", "ʔá3la", "higher, highest, top", "wfdt"],
  [57, "w", "أَوْطى", "ʔáwʈa", "lower, lowest", "d"],
  [57, "w", "أَسْرَع", "ʔásra3", "faster, fastest", "wfdt"],
  [57, "w", "أَسْهَل", "ʔáshal", "easier, easiest", "wfdt"],
  [57, "w", "أَصْعَب", "ʔáȿ3ab", "harder, hardest", "wfdt"],
  [57, "w", "أَقْوى", "ʔáʔwa", "stronger, strongest", "wfdt"],
  [57, "w", "أَحْلى", "ʔáɧla", "sweeter, nicer, prettiest", "wfde"],
  [57, "w", "أَجْمَل", "ʔágmal", "more beautiful, most beautiful", "wfdt"],
  [57, "w", "أَرْخَص", "ʔárxaȿ", "cheaper, cheapest", "wfdt"],
  [57, "w", "أَغْلى", "ʔáɣla", "more expensive, dearest", "wfd"],
  [57, "w", "أَطْوَل", "ʔáʈwal", "longer, longest, taller, tallest", "wfdt"],
  [57, "w", "أَقْصَر", "ʔáʔȿar", "shorter, shortest", "wfd"],
  [57, "w", "أَقْرَب", "ʔáʔrab", "closer, closest, nearest", "wfdt"],
  [57, "w", "أَبْعَد", "ʔáb3ad", "farther, further", "wfdt"],
  [57, "w", "أَهَمّ", "ʔahámm", "more important, most important", "wfdt"],
  [48, "w", "نِسْبة", "nísba", "percentage, ratio, rate", "wfdt", "نِسَب", "nísab", "f."],
  [48, "w", "كوم", "kōm", "pile, heap", "wfdte", "أَكْوام", "ʔakwām", "m."],
  [48, "w", "عِدِّة", "3íddit", "several, numerous", "wfd"],
  [48, "w", "أَيّ", "ʔayy", "any, which", "wfdt"],
  [48, "w", "غيْر", "ɣēr", "other than, except; un-, non-", "wfdt"],
  [48, "w", "ضِعْف", "ɖi3f", "double, twice as much", "wfd", undefined, undefined, "m."],
  [48, "w", "مَرِّتين", "marritēn", "twice", "wfdt"],
  [48, "w", "زِيادة", "ziyāda", "increase, extra, more", "wfdt", "زِيادات", "ziyadāt", "f."],
  [48, "w", "شَريحة", "širīɧa", "slice; SIM card; chip", "fdt", "شَرايِح", "šarāyiɧ", "f."],
  [48, "w", "طَبَقة", "ʈábaʔa", "layer, class", "wfd", "طَبَقات", "ʈabaʔāt", "f."],
  [48, "w", "صَفّ", "ȿaff", "row, line", "wfdt", "صُفوف", "ȿufūf", "m."],
  [48, "w", "سِلْسِلة", "silsíla", "chain, series", "wfdt", "سَلاسِل", "salāsil", "f."],
  [47, "w", "مُكَعَّب", "muká33ab", "cube", "wf", "مُكَعَّبات", "muka33abāt", "m."],
  [47, "w", "اِرْتِفاع", "irtifā3", "height, altitude, rise", "wfdt", "اِرْتِفاعات", "irtifa3āt", "m."],
  [47, "w", "عُمْق", "3umq", "depth", "wfdt", "أَعْماق", "ʔa3māq", "m."],
  [47, "w", "بُعْد", "bu3d", "distance, dimension", "wfdtk", "أَبْعاد", "ʔab3ād", "m."],
  [47, "w", "حافّة", "ɧāffa", "edge, brink", "wf", "حَوافّ", "ɧawāff", "f."],
  [47, "w", "طَرَف", "ʈáraf", "edge, tip, end; party (in a deal)", "wfdt", "أَطْراف", "ʔaʈrāf", "m."],
  [47, "w", "قاع", "qā3", "bottom (of the sea)", "wfdk", undefined, undefined, "m."],
  [47, "w", "مُنْتَصَف", "muntáȿaf", "middle, midpoint", "wfd", undefined, undefined, "m."],
  [47, "w", "مَرْكَز", "márkaz", "center", "wfd", "مَراكِز", "marākiz", "m."],
  [47, "w", "شَقّ", "šaʔʔ", "crack, slit", "wfd", "شُقوق", "šuʔūʔ", "m."],
  [47, "w", "عُقْدة", "3úʔda", "knot; complex", "wf", "عُقَد", "3úʔad", "f."],
  [46, "w", "دَهَبي", "dáhabi", "gold, golden", "wdte", undefined, undefined, "m."],
  [46, "w", "فَضّي", "fáɖɖi", "silver (color)", "wfdtk", undefined, undefined, "m."],
  [50, "w", "حِقْبة", "ɧíqba", "era, period", "wf", undefined, undefined, "f."],
  [50, "w", "مُدّة", "múdda", "period, duration, while", "wfdt", "مُدَد", "múdad", "f."],
  [50, "w", "فَتْرة", "fátra", "period, phase", "wfdt", "فَتَرات", "fatarāt", "f."],
  [50, "w", "الأَيّام دي", "ilʔayyām di", "these days, nowadays", "flc"],
  [50, "w", "نُصّ اللّيل", "nuȿȿ illēl", "midnight", "wfdt"],
  [50, "w", "الفَجْر", "ilfágr", "dawn", "wfdt", undefined, undefined, "m."],
  [50, "w", "مَبْدَئي", "mabdáʔi", "initial, preliminary", "wf", undefined, undefined, "m."],
  [53, "w", "نادِرًا", "nādíran", "rarely, seldom", "wf"],
  [53, "w", "حالًا", "ɧālan", "right away, immediately", "fdt"],
  [53, "w", "بِشْويش", "bišwēš", "slowly, gently, softly", "dt"],
  [53, "w", "بِهُدوء", "bihudūʔ", "quietly, calmly", "fdt"],
  [53, "w", "مُباشَرَةً", "mubašáratan", "directly, straight", "wfdt"],
  [53, "w", "بِشَكْل عامّ", "bišákl 3āmm", "generally, overall", "wfd"],
  [53, "w", "أَصْلًا", "ʔáȿlan", "originally, actually, in the first place", "wfdt"],
  [53, "w", "حَرْفِيًّا", "ɧarfíyyan", "literally", "wfdt"],
  [53, "w", "شَخْصِيًّا", "šaxȿíyyan", "personally", "wfdt"],
  [53, "w", "رَسْمِيًّا", "rasmíyyan", "officially, formally", "wf"],
  [53, "w", "نَظَرِيًّا", "naʐaríyyan", "theoretically", "wf"],
  [53, "w", "تِلْقائِيًّا", "tilqaʔíyyan", "automatically", "fc"],
  [53, "w", "تَدْريجِيًّا", "tadrigíyyan", "gradually", "wf"],
  [53, "w", "حالِيًّا", "ɧalíyyan", "currently, presently", "wf"],
  [53, "w", "مُؤَخَّرًا", "muʔáxxaran", "recently, lately", "wf"],
  [53, "w", "سابِقًا", "sābíqan", "previously, formerly", "wf"],
  [53, "w", "لاحِقًا", "lāɧíqan", "later, subsequently", "wf"],
  [53, "w", "في البِداية", "filbidāya", "initially, at first", "wfd"],
  [53, "w", "لِوَحْد", "liwáɧd", "alone, by oneself", "wfdte"],
  [53, "w", "لِحُسْن الحَظّ", "liɧúsn ilɧáʐʐ", "fortunately, luckily", "wfdt"],
  [53, "w", "بِأَمانة", "biʔamāna", "honestly", "fc"],
  [53, "w", "بِالغَلَط", "bilɣálaʈ", "by mistake, accidentally", "wfdte"],
  [53, "w", "عَن قَصْد", "3an ʔaȿd", "deliberately, intentionally, on purpose", "wfd"],
  [53, "w", "بِالتَّأْكيد", "bittaʔkīd", "certainly, definitely, undoubtedly", "wfdt"],
  [53, "w", "نِسْبِيًّا", "nisbíyyan", "relatively", "wfd"],
  [53, "w", "كُلِّيًّا", "kullíyyan", "entirely, totally, wholly", "wf"],
  [53, "w", "جُزْئِيًّا", "guzʔíyyan", "partly, partially", "wf"],
  [53, "w", "لِوَرا", "liwára", "backward, to the back", "wfdt"],
  [53, "w", "لِقُدّام", "liʔuddām", "forward, ahead", "wdte"],
  [53, "w", "في كُلّ حِتّة", "fikúll ɧítta", "everywhere", "wfdte"],
  [53, "w", "في حِتّة تانْية", "fɧítta tánya", "elsewhere, somewhere else", "wfde"],
  [53, "w", "في حِتّة", "fɧítta", "somewhere", "wfdte"],
  [53, "w", "وَلا حِتّة", "wála ɧítta", "nowhere", "wfde"],
  [53, "w", "بِالنَّهار", "binnahār", "during the day", "wfdt"],
  [53, "w", "في الوَاقِع", "filwāqi3", "in reality, in fact", "wfdt"],
  [53, "w", "في الحَقيقة", "filɧaʔīʔa", "in fact, actually, truly", "wfdt"],
  [53, "w", "بِالتّالي", "bittāli", "therefore, consequently, thus", "wfd"],
  [53, "w", "مِن زَمان", "min zamān", "a long time ago, for a long time", "wfdt"],
  [53, "w", "عَلى الهَوا", "3alháwa", "live, on air", "fc"],
  [54, "w", "بِالرَّغْم مِن", "birráɣm min", "despite, in spite of", "wfdt"],
  [54, "w", "رَغْم", "raɣm", "despite, although", "wfdt"],
  [54, "w", "لِأَنّ", "liʔánn", "because, since", "wfdt"],
  [54, "w", "بِما إِنّ", "bima ʔínn", "since, given that", "wfdt"],
  [54, "w", "إِلّا إِذا", "ʔílla ʔíza", "unless", "fc"],
  [54, "w", "ما عَدا", "ma 3áda", "except, excluding", "wfdt"],
  [54, "w", "سَواء", "sawāʔ", "whether", "wfdt"],
  [54, "w", "طول ما", "ʈūl ma", "as long as", "wfdt"],
  [54, "w", "أَوِّل ما", "ʔáwwil ma", "as soon as, once", "wfdt"],
  [54, "w", "مَطْرَح ما", "máʈraɧ ma", "wherever", "wfd"],
  [54, "w", "مين ما", "mīn ma", "whoever", "fc"],
  [54, "w", "إِنَّما", "ʔinnáma", "but, however", "wfdt"],
  [54, "w", "أَكِنّ", "ʔakínn", "as if, as though", "wf"],
  [54, "w", "بِحَيْث", "biɧēs", "so that, such that", "wfdt"],
  [55, "w", "خِلال", "xilāl", "during, through, within", "wfdt"],
  [55, "w", "بِدون", "bidūn", "without", "wfdt"],
  [55, "w", "بَدَل", "bádal", "instead of, rather than", "wfdte"],
  [55, "w", "بِخُصوص", "bixuȿūȿ", "regarding, concerning, about", "wfdt"],
  [55, "w", "بِالنِّسْبة لِ", "binnísba li", "as for, regarding, according to", "wfd"],
  [55, "w", "تِجاه", "tigāh", "toward", "wfd"],
  [55, "w", "بَعْد", "ba3d", "after, beyond", "wfdtk"],
  [55, "w", "مِن ساعِة ما", "min sā3it ma", "ever since", "wfdt"],
  [51, "w", "نَفْسَك", "náfsak", "yourself", "fdt"],
  [51, "w", "نَفْسُه", "náfsu", "himself, itself", "wfdt"],
  [51, "w", "نَفْسَها", "nafsáha", "herself", "wfdt"],
  [51, "w", "نَفْسِنا", "nafsína", "ourselves", "fdt"],
  [51, "w", "نَفْسُهُم", "nafsúhum", "themselves", "wfdte"],
  [51, "w", "بِتاعي", "bitā3i", "mine, my", "fdt"],
  [51, "w", "بِتاعَك", "bitā3ak", "yours, your", "fdt"],
  [51, "w", "بِتاعُه", "bitā3u", "his, its", "wfdte"],
  [51, "w", "بِتاعْها", "bitá3ha", "hers, her", "wdte"],
  [51, "w", "بِتاعْنا", "bitá3na", "ours, our", "fdt"],
  [51, "w", "بِتاعْهُم", "bitá3hum", "theirs, their", "wdte"],
  [51, "w", "وَلا واحِد", "wála wāɧid", "none, not one", "wfdt"],
  [51, "w", "فُلان", "fulān", "so-and-so", "wf", undefined, undefined, "m."],
  [52, "w", "بِتاع مين", "bitā3 mīn", "whose", "fl"],
  [58, "w", "فيه", "fī", "there is, there are", "wfdte"],
  [58, "w", "إِخْس", "ʔixs", "shame on you, yuck", "c"],
  [58, "w", "هاي", "hāy", "hi", "wfd"],
  [58, "w", "سوري", "sōri", "sorry", "wfdt"],
  [58, "w", "بْليز", "blīz", "please", "wfdt"],
  [58, "w", "كول", "kūl", "cool", "wfdtk", undefined, undefined, "inv."],
  [58, "w", "قَرَف", "ʔáraf", "disgust, crap", "wfdt", undefined, undefined, "m."],
  [58, "w", "خَرا", "xára", "shit, crap (vulgar)", "lc", undefined, undefined, "m."],
  [58, "w", "طيز", "ʈīz", "ass, butt (vulgar)", "fk", undefined, undefined, "f."],
  [58, "w", "شَرْموطة", "šarmūʈa", "whore, slut, bitch (vulgar)", "fdt", "شَراميط", "šaramīʈ", "f."],
  [58, "w", "وِسْخة", "wísxa", "bitch, dirty (insult)", "wfdte", undefined, undefined, "f."],
  [58, "w", "هَبَل", "hábal", "nonsense, stupidity", "fd", undefined, undefined, "m."],
  [58, "w", "كَلام فارِغ", "kalām fāriɣ", "nonsense, bullshit", "fc", undefined, undefined, "m."],
  [58, "w", "لايْك", "lāyk", "like (online)", "fdt", "لايْكات", "laykāt", "m."],
  [58, "w", "شير", "šēr", "share (online)", "wf", undefined, undefined, "m."],
  [58, "w", "فولوَرْز", "fólowarz", "followers", "c", undefined, undefined, "pl."],
  [58, "w", "ميم", "mīm", "meme", "wf", "ميمْز", "mīmz", "m."],
  [39, "w", "بْريطاني", "briʈāni", "British", "wf", "بْريطانِيّين", "briʈaniyyīn", "m."],
  [39, "w", "أُسْتُرالي", "ʔusturāli", "Australian", "wf", "أُسْتُرالِيّين", "ʔusturaliyyīn", "m."],
  [39, "w", "كَنَدي", "kánadi", "Canadian", "wf", "كَنَدِيّين", "kanadiyyīn", "m."],
  [39, "w", "آسْيَوي", "ʔasyáwi", "Asian", "wf", "آسْيَوِيّين", "ʔasyawiyyīn", "m."],
  [39, "w", "أَفْريقي", "ʔafrīqi", "African", "wf", "أَفارْقة", "ʔafárqa", "m."],
  [39, "w", "إِسْرائيلي", "ʔisraʔīli", "Israeli", "wf", "إِسْرائيلِيّين", "ʔisraʔiliyyīn", "m."],
  [39, "w", "إيراني", "ʔirāni", "Iranian", "wfe", "إيرانِيّين", "ʔiraniyyīn", "m."],
  [39, "w", "مَكْسيكي", "maksīki", "Mexican", "wf", "مَكْسيكِيّين", "maksikiyyīn", "m."],
  [39, "w", "أوكْراني", "ʔukrāni", "Ukrainian", "wf", "أوكْرانِيّين", "ʔukraniyyīn", "m."],
  [39, "w", "سْويسْري", "swísri", "Swiss", "wf", "سْويسْرِيّين", "swisriyyīn", "m."],
  [39, "w", "لَنْدَن", "lándan", "London", "wf", undefined, undefined, "f."],
  [39, "w", "باريس", "barīs", "Paris", "wfdt", undefined, undefined, "f."],
  [39, "w", "نْيويورْك", "nyuyórk", "New York", "wfdt", undefined, undefined, "f."],
  [39, "w", "دُبَيّ", "dubáyy", "Dubai", "wfdt", undefined, undefined, "f."],
  [39, "w", "غَزّة", "ɣázza", "Gaza", "wf", undefined, undefined, "f."],
  [39, "w", "القُدْس", "ilʔúds", "Jerusalem", "wf", undefined, undefined, "f."],
  [39, "w", "بَغْداد", "baɣdād", "Baghdad", "wf", undefined, undefined, "f."],
  [39, "w", "بيروت", "bayrūt", "Beirut", "wf", undefined, undefined, "f."],
  [56, "v", "فَسَّر", "fássar", "to explain, interpret", "wfd"],
  [56, "v", "وَضَّح", "wáɖɖaɧ", "to clarify, make clear", "wfd"],
  [56, "v", "أَكِّد", "ʔákkid", "to confirm, assure, emphasize", "wfdt"],
  [56, "v", "حَدِّد", "ɧáddid", "to determine, specify, identify, define", "wfd"],
  [56, "v", "حَلِّل", "ɧállil", "to analyze", "wf"],
  [56, "v", "قَيِّم", "qáyyim", "to evaluate, assess, rate", "wfd"],
  [56, "v", "افْتَرَض", "iftáraɖ", "to assume, suppose", "wfdt"],
  [56, "v", "اِسْتَوْعِب", "istáw3ib", "to grasp, comprehend, absorb", "wfd"],
  [56, "v", "ادَّعى", "iddá3a", "to claim, pretend", "wf"],
  [56, "v", "غَزا", "ɣáza", "to invade", "wfd"],
  [56, "v", "انْتَصَر", "intáȿar", "to triumph, win", "wfd"],
  [56, "v", "هَزَم", "házam", "to defeat, beat", "wfdt"],
  [56, "v", "اسْتَسْلِم", "istáslim", "to surrender, give up", "wfdt"],
  [56, "v", "قاوِم", "qāwim", "to resist", "wfdt"],
  [56, "v", "دَمَّر", "dámmar", "to destroy, devastate", "wfd"],
  [56, "v", "فَجَّر", "fággar", "to blow up, detonate", "wfd"],
  [56, "v", "انْهار", "inhār", "to collapse, break down", "wfdt"],
  [56, "v", "خَنَق", "xánaʔ", "to choke, strangle", "wfd"],
  [56, "v", "نَزَف", "názaf", "to bleed", "wfdt"],
  [56, "v", "لَحَس", "láɧas", "to lick", "wfde"],
  [56, "v", "لَدَغ", "ládaɣ", "to sting, bite (insect)", "fc"],
  [56, "v", "هَمَس", "hámas", "to whisper", "wf"],
  [56, "v", "شَهَق", "šáhaʔ", "to gasp", "d"],
  [56, "v", "شَتَم", "šátam", "to insult, swear at, curse", "wfdte"],
  [56, "v", "أَهان", "ʔahān", "to insult, humiliate", "wfd"],
  [56, "v", "أَلْهَم", "ʔálham", "to inspire", "wfd"],
  [56, "v", "حَفَّز", "ɧáffiz", "to motivate, stimulate", "wf"],
  [56, "v", "أَقْنَع", "ʔáqna3", "to convince, persuade", "wfdt"],
  [56, "v", "أَثَّر", "ʔássar", "to affect, influence, impact", "wfd"],
  [56, "v", "سَيْطَر", "sáyʈar", "to control, dominate", "wfdt"],
  [56, "v", "قاد", "qād", "to lead, command", "wf"],
  [56, "v", "اتْطَوَّر", "itʈáwwar", "to develop, evolve", "wfe"],
  [56, "v", "اخْتَرَع", "ixtára3", "to invent", "wf"],
  [56, "v", "ابْتَكَر", "ibtákar", "to innovate, create", "wf"],
  [56, "v", "خَلَق", "xálaʔ", "to create", "wfd"],
  [56, "v", "أَسَّس", "ʔássis", "to establish, found", "wfdt"],
  [56, "v", "رَكِّب", "rákkib", "to install, assemble, fit", "wfd"],
  [56, "v", "لَحَم", "láɧam", "to weld, solder", "wfdk"],
  [56, "v", "لَزَق", "lázaʔ", "to stick, glue, paste", "wde"],
  [56, "v", "قَسَّم", "ʔássim", "to divide, split, share out", "wfd"],
  [56, "v", "جَمَّع", "gámma3", "to collect, gather, assemble", "wf"],
  [56, "v", "ضاف", "ɖāf", "to add", "wf"],
  [56, "v", "حَذَف", "ɧázaf", "to delete, remove", "wf"],
  [56, "v", "اسْتَبْدِل", "istábdil", "to replace, exchange", "wf"],
  [56, "v", "حَوِّل", "ɧáwwil", "to convert, transfer, transform", "wfd"],
  [56, "v", "اتْحَوِّل", "itɧáwwil", "to turn into, transform", "wfdte"],
  [56, "v", "ضاعِف", "ɖā3if", "to double, multiply", "wf"],
  [56, "v", "صَغَّر", "ȿáɣɣar", "to shrink, make smaller", "wfd"],
  [56, "v", "مَدّ", "madd", "to stretch, extend", "wfd"],
  [56, "v", "وَسَّع", "wássa3", "to widen, expand", "wfdt"],
  [56, "v", "ارْتَفَع", "irtáfa3", "to rise, increase", "wfdt"],
  [56, "v", "انْخَفَض", "inxáfaɖ", "to decrease, drop", "wf"],
  [56, "v", "لَقَف", "láʔaf", "to catch (something thrown)", "l"],
  [56, "v", "جَرّ", "garr", "to drag, tow, pull", "wfd"],
  [56, "v", "ضَغَط", "ɖáɣaʈ", "to press, pressure", "wfdt"],
  [56, "v", "عَصَر", "3áȿar", "to squeeze", "wfd"],
  [56, "v", "هَزّ", "hazz", "to shake, rock", "wfd"],
  [56, "v", "رَفَس", "ráfas", "to kick", "dt"],
  [56, "v", "حَكّ", "ɧakk", "to scratch, rub", "wfdte"],
  [56, "v", "هَرَش", "háraš", "to scratch (an itch)", "dt"],
  [56, "v", "غَطّى", "ɣáʈʈa", "to cover", "wfdt"],
  [56, "v", "كَشَف", "kášaf", "to reveal, uncover, expose; to examine", "wfdt"],
  [56, "v", "تاه", "tāh", "to get lost, lose one's way", "fdt"],
  [56, "v", "جِري وَرا", "gíri wára", "to chase, run after", "fc"],
  [56, "v", "لاحِق", "lāɧiʔ", "to pursue, catch up", "wfd"],
  [56, "v", "حَبَس", "ɧábas", "to imprison, lock up", "wfd"],
  [56, "v", "عَذَّب", "3ázzib", "to torture, torment", "wf"],
  [56, "v", "خَطَف", "xáʈaf", "to kidnap, snatch, hijack", "wfde"],
  [56, "v", "خَدَع", "xáda3", "to deceive, trick, fool", "wfdt"],
  [56, "v", "نَصَب", "náȿab", "to scam, con, swindle", "wf"],
  [56, "v", "نَبَّه", "nábbih", "to alert, warn, remind", "fdt"],
  [56, "v", "نِجي", "nígi", "to survive", "wfe"],
  [56, "v", "حافِظ", "ɧāfiʐ", "to preserve, maintain, keep", "wfd"],
  [56, "v", "رَبّى", "rábba", "to raise, bring up, breed", "wfdt"],
  [56, "v", "نِضِج", "níɖig", "to mature, ripen", "wfdt"],
  [56, "v", "دِبِل", "díbil", "to wither, fade", "wfd"],
  [56, "v", "بِهِت", "bíhit", "to fade", "fdt"],
  [56, "v", "داب", "dāb", "to melt, dissolve", "wfd"],
  [56, "v", "جَمَّد", "gámmid", "to freeze", "wf"],
  [56, "v", "غِلي", "ɣíli", "to get expensive, go up in price", "wfd"],
  [56, "v", "بَرَّد", "bárrad", "to cool down, chill", "wfdte"],
  [56, "v", "حَمَّر", "ɧámmar", "to fry, brown", "wfd"],
  [56, "v", "قَلِّب", "ʔállib", "to stir, flip through", "wfdtk"],
  [56, "v", "طَحَن", "ʈáɧan", "to grind", "wfd"],
  [56, "v", "رَشّ", "rašš", "to spray, sprinkle", "wfdt"],
  [56, "v", "سَرَّب", "sárrab", "to leak", "wfd"],
  [56, "v", "سال", "sāl", "to flow, drip", "wfd"],
  [56, "v", "نَقَّط", "náʔʔaʈ", "to drip", "wfd"],
  [56, "v", "زَحَف", "záɧaf", "to crawl", "wfd"],
  [56, "v", "اتْسَلَّق", "itsállaʔ", "to climb", "wfdt"],
  [56, "v", "اتْزَحْلَق", "itzáɧlaʔ", "to slip, slide, skate", "dt"],
  [56, "v", "دار", "dār", "to revolve, rotate", "wfd"],
  [56, "v", "اسْتَوْرِد", "istáwrid", "to import", "wf"],
  [56, "v", "صَدَّر", "ȿáddar", "to export", "wfd"],
  [56, "v", "اسْتَثْمِر", "istásmir", "to invest", "fl"],
  [56, "v", "خاطِر", "xāʈir", "to risk, take a risk", "wfd"],
  [56, "v", "اتْبَرَّع", "itbárra3", "to donate", "wfe"],
  [56, "v", "اتْطَوَّع", "itʈáwwa3", "to volunteer", "wf"],
  [56, "v", "ساهِم", "sāhim", "to contribute, participate", "wf"],
  [56, "v", "اتْعاوِن", "it3āwin", "to cooperate, collaborate", "wf"],
  [56, "v", "نافِس", "nāfis", "to compete", "wf"],
  [56, "v", "اتْحَدّى", "itɧádda", "to challenge, defy", "wf"],
  [56, "v", "واجِه", "wāgih", "to face, confront", "wfdt"],
  [56, "v", "أَهْمَل", "ʔáhmal", "to neglect", "wfdt"],
  [56, "v", "قِبِل", "ʔíbil", "to accept", "wfdt"],
  [56, "v", "اتْناقِش", "itnāʔiš", "to discuss, debate", "wfdte"],
  [56, "v", "اتْوَصَّل", "itwáȿȿal", "to reach (an agreement)", "wfe"],
  [56, "v", "رَقّى", "ráʔʔa", "to promote (at work)", "wfd"],
  [56, "v", "كافِئ", "kāfiʔ", "to reward", "wfd"],
  [56, "v", "اسْتَحَقّ", "istaɧáʔʔ", "to deserve", "wfdt"],
  [56, "v", "حَقَّق", "ɧáʔʔaʔ", "to achieve, accomplish, fulfill; to investigate", "wfd"],
  [56, "v", "أَنْجَز", "ʔángaz", "to accomplish, complete", "wf"],
  [56, "v", "اسْتَمَرّ", "istamárr", "to continue, last, carry on", "wfdt"],
  [56, "v", "اضْطَرّ", "iɖʈárr", "to be forced to, have to", "wfdt"],
  [56, "v", "طَبَّق", "ʈábbaʔ", "to apply, enforce; to fold", "wfd"],
  [56, "v", "نَفِّذ", "náffiz", "to carry out, implement, execute", "wfd"],
  [56, "v", "اسْتَحْمِل", "istáɧmil", "to bear, tolerate, endure", "wdte"],
  [56, "v", "عانى", "3āna", "to suffer", "wf"],
  [56, "v", "اتْأَلِّم", "itʔállim", "to suffer, be in pain", "fdt"],
  [56, "v", "وَجَع", "wága3", "to hurt, ache", "wfdte"],
  [56, "v", "جَرَح", "gáraɧ", "to wound, hurt, injure", "wfdt"],
  [56, "v", "أَذى", "ʔáza", "to harm, hurt", "wfdt"],
  [56, "v", "اتْعافى", "it3āfa", "to recover", "fc"],
  [56, "v", "حَقَن", "ɧáʔan", "to inject", "wfdt"],
  [56, "v", "أَدْمِن", "ʔádmin", "to become addicted", "fc"],
  [56, "v", "بَهَر", "báhar", "to dazzle, impress", "wfd"],
  [56, "v", "صَدَم", "ȿádam", "to shock, crash into", "wfdt"],
  [56, "v", "رَعَب", "rá3ab", "to terrify, scare", "wfdt"],
  [56, "v", "أَحْرَج", "ʔáɧrag", "to embarrass", "wfdt"],
  [56, "v", "أَزْعَج", "ʔáz3ag", "to disturb, bother", "fdt"],
  [56, "v", "اسْتَفَزّ", "istafázz", "to provoke", "wf"],
  [56, "v", "اتْنَمَّر", "itnámmar", "to bully", "c"],
  [56, "v", "اتْحَرِّش", "itɧárriš", "to harass (sexually)", "fdt"],
  [56, "v", "احْتَقَر", "iɧtáʔar", "to despise", "fd"],
  [56, "v", "حَسَد", "ɧásad", "to envy", "wfd"],
  [56, "v", "انْتَقَم", "intáqam", "to take revenge", "wfdte"],
  [56, "v", "وَدَّع", "wádda3", "to say goodbye", "wfd"],
  [56, "v", "اسْتَضاف", "istaɖāf", "to host", "wf"],
  [56, "v", "قَدِّم", "ʔáddim", "to present, offer, submit, introduce", "wfdt"],
  [56, "v", "عَبَّر", "3ábbar", "to express", "wfd"],
  [56, "v", "ذَكَر", "zákar", "to mention", "wfd"],
  [56, "v", "شاوِر", "šāwir", "to point, gesture, signal", "wfdte"],
  [56, "v", "رَدِّد", "ráddid", "to repeat, recite", "wfd"],
  [56, "v", "نَسَخ", "násax", "to copy", "wfdt"],
  [56, "v", "قَلِّد", "ʔállid", "to imitate, copy, mimic", "wf"],
  [56, "v", "بَثّ", "bass", "to broadcast, stream", "wf"],
  [56, "v", "لَوِّن", "láwwin", "to color, paint", "wfdtk"],
  [56, "v", "زَيِّن", "záyyin", "to decorate", "wfd"],
  [56, "v", "نَحَت", "náɧat", "to sculpt, carve", "wf"],
  [56, "v", "عَزَف", "3ázaf", "to play (an instrument)", "wfdt"],
  [56, "v", "صَفَّر", "ȿáffar", "to whistle", "wfdtk"],
  [56, "v", "حَصَد", "ɧáȿad", "to harvest, reap", "wf"],
  [56, "v", "صاد", "ȿād", "to hunt, fish", "wf"],
  [56, "v", "رَحَل", "ráɧal", "to depart, leave", "wfd"],
  [56, "v", "هاجِر", "hāgir", "to emigrate, migrate", "wf"],
  [56, "v", "سَكَن", "sákan", "to live, reside", "wfdt"],
  [56, "v", "أَجَّر", "ʔággar", "to rent, lease", "wfdtk"],
  [56, "v", "اتْضَمِّن", "itɖámmin", "to include, contain", "wf"],
  [56, "v", "شَمَل", "šámal", "to include, cover", "wfd"],
  [56, "v", "احْتَوى", "iɧtáwa", "to contain", "wf"],
  [56, "v", "اتْجاوِز", "itgāwiz", "to exceed, overcome, get over", "wf"],
  [56, "v", "اتْغَلِّب", "itɣállib", "to overcome", "wfe"],
  [56, "v", "أَدّى", "ʔádda", "to lead to; to perform", "wfd"],
  [56, "v", "انْتَمى", "intáma", "to belong", "wf"],
  [56, "v", "نَشَّف", "náššif", "to dry, wipe dry", "wfdte"],
  [56, "v", "لَمَّع", "lámma3", "to polish, shine", "wfdt"],
  [56, "v", "نَوَّر", "náwwar", "to light up, illuminate", "wfdt"],
  [56, "v", "وِرِث", "wíris", "to inherit", "wfdt"],
  [56, "v", "عَبَد", "3ábad", "to worship", "wfd"],
  [56, "v", "لَعَن", "lá3an", "to curse", "wfdt"],
  [56, "v", "اتْأَمِّل", "itʔámmil", "to meditate, contemplate", "wf"],
  [56, "v", "اتْمَرَّد", "itmárrad", "to rebel", "wfe"],
  [56, "v", "اتْحَمِّل", "itɧámmil", "to endure, bear, take (responsibility)", "wfdt"],
  [56, "v", "جَذَب", "gázab", "to attract", "wfd"],
  [56, "v", "لَفَت", "láfat", "to draw (attention)", "wfd"],
  [56, "v", "اتْكَيِّف", "itkáyyif", "to adapt, adjust", "wf"],
  [56, "v", "اتْواصِل", "itwāȿil", "to communicate, get in touch", "wf"],
  [56, "v", "اتْفاعِل", "itfā3il", "to interact, react", "wf"],
  [53, "w", "بِالأَحْرى", "bilʔáɧra", "rather, more precisely", "wf"],
  [53, "w", "بِوُضوح", "biwuɖūɧ", "clearly", "wfdt"],
  [53, "w", "بِالتَّدْريج", "bittadrīg", "gradually", "wfd"],
  [53, "w", "بِاِنْتِظام", "bintiʐām", "regularly", "wfdt"],
  [53, "w", "بِبُطْء", "bibúʈʔ", "slowly", "wfdt"],
  [53, "w", "مُؤَقَّتًا", "muʔaqqátan", "temporarily", "wfd"],
  [53, "w", "بِشِدّة", "bišídda", "strongly, heavily", "wfdt"],
  [53, "w", "بِجِدِّيّة", "bigiddíyya", "seriously", "wf"],
  [54, "w", "كُلّ ما", "kúlli ma", "whenever, every time", "wfdt"],
  [54, "w", "حَتّى لَوْ", "ɧátta law", "even if", "wfdt"],
  [55, "w", "عَن طَريق", "3an ʈarīʔ", "via, by means of, through", "wfdt"],
  [55, "w", "عَلى عَكْس", "3ala 3aks", "unlike, contrary to", "wfdt"],
  [55, "w", "بِفَضْل", "bifáɖl", "thanks to", "wfdt"],
  [56, "v", "أَدْرِك", "ádrik", "to realize, be aware", "wf"],
  [56, "v", "اسْتَغْرِق", "istáɣraʔ", "to take (time)", "wf"],
  [56, "v", "صَدَر", "ȿádar", "to be released, be published", "wfd"],
  [56, "v", "أَصْدَر", "áȿdar", "to release, issue", "wfd"],
  [56, "v", "ناشِد", "nášid", "to appeal to, call on", "fc"],
  [56, "v", "ضَمَن", "ɖáman", "to ensure, guarantee", "wf"],
  [56, "v", "أَمِّن", "ʔámmin", "to secure; to insure", "wfd"],
  [56, "v", "مِيل", "mīl", "to tend; to lean", "wfdt"],
  [56, "v", "اقْتَبَس", "iqtábas", "to quote", "wf"],
  [56, "v", "عَزِّز", "3ázziz", "to strengthen, boost", "wf"],
  [56, "v", "اسْتَكْشِف", "istákšif", "to explore", "wf"],
  [56, "v", "بَرَّر", "bárrar", "to justify", "wfdt"],
  [56, "v", "حَلّ", "ɧall", "to solve, resolve", "wfdt"],
  [56, "v", "عَوَّض", "3áwwaɖ", "to compensate, make up for", "wfd"],
  [56, "v", "الْتَزَم", "iltázam", "to commit, comply", "wf"],
  [56, "v", "اسْتَهْلِك", "istáhlik", "to consume", "wf"],
  [56, "v", "نَسَّق", "nássaʔ", "to coordinate", "wf"],
  [56, "v", "شَتِّت", "šáttit", "to distract", "wfd"],
  [56, "v", "مَيِّز", "máyyiz", "to distinguish, recognize", "wfd"],
  [56, "v", "شَبِّه", "šábbih", "to compare, liken", "wfd"],
  [56, "v", "بالِغ", "bāliɣ", "to exaggerate", "wfdt"],
  [56, "v", "خَزِّن", "xázzin", "to store", "wf"],
  [56, "v", "حَرَم", "ɧáram", "to deprive", "wfdt"],
  [56, "v", "غامِر", "ɣāmir", "to take a risk, gamble", "fc"],
  [56, "v", "وَرَّط", "wárraʈ", "to get someone into trouble", "wf"],
  [56, "v", "سَيْطَر عَلى", "sáyʈar 3ála", "to control, dominate", "wfd"],
  [57, "w", "فِدِرالي", "fidirāli", "federal", "wf"],
  [57, "w", "مُتَعَدِّد", "muta3áddid", "multiple, various", "wf"],
  [57, "w", "واعي", "wā3i", "aware, conscious", "wfd"],
  [57, "w", "أَدْنى", "ʔádna", "minimum, lowest", "wf"],
  [57, "w", "أَقْصى", "ʔáqȿa", "maximum, utmost", "wfdt"],
  [57, "w", "حاسِم", "ɧāsim", "decisive, crucial, critical", "wf"],
  [57, "w", "بيئي", "bīʔi", "environmental", "wf"],
  [57, "w", "مُحافِظ", "muɧāfiʐ", "conservative", "wf"],
  [57, "w", "جُمْهوري", "gumhūri", "republican", "wf"],
  [57, "w", "اِشْتِراكي", "ištirāki", "socialist", "wf"],
  [57, "w", "شِيوعي", "šiyū3i", "communist", "wf"],
  [57, "w", "مُتَطَرِّف", "mutaʈárrif", "extreme, extremist", "wfe"],
  [57, "w", "مَأْلوف", "maʔlūf", "familiar", "wf"],
  [57, "w", "مُؤَهَّل", "muʔáhhal", "qualified, eligible", "wf"],
  [57, "w", "تَنافُسي", "tanāfusi", "competitive", "fl"],
  [57, "w", "حَصْري", "ɧáȿri", "exclusive", "wf"],
  [57, "w", "مُخَصَّص", "muxáȿȿaȿ", "dedicated, allocated", "wf"],
  [57, "w", "مُكَثَّف", "mukássaf", "intensive", "wf"],
  [57, "w", "مُبْهِر", "múbhir", "impressive, dazzling", "wfd"],
  [57, "w", "أَخْلاقي", "ʔaxlāqi", "moral, ethical", "wfd"],
  [57, "w", "غير عادي", "ɣēr 3ādi", "unusual, extraordinary", "fc"],
  [57, "w", "حَضَري", "ɧáɖari", "urban", "wf"],
  [57, "w", "اِسْتْراتيجي", "istratīji", "strategic", "wf"],
  [57, "w", "مَرْئي", "márʔi", "visible", "wf"],
  [57, "w", "هَيِّن", "háyyin", "slight, easy", "wf"],
  [57, "w", "بارِز", "bāriz", "prominent, notable", "wfd"],
  [57, "w", "جَذْري", "gázri", "radical, thorough", "wf"],
  [57, "w", "افْتِراضي", "iftirāɖi", "virtual; default", "wfdt"],
  [57, "w", "مُتَنَوِّع", "mutanáwwi3", "diverse, varied", "wf"],
  [57, "w", "جَماعي", "gamā3i", "collective, group", "wf"],
  [57, "w", "مُدَرَّب", "mudárrab", "trained", "wf"],
  [57, "w", "مُجَهَّز", "mugáhhaz", "equipped, furnished", "wfd"],
  [57, "w", "تَجْريبي", "tagrībi", "experimental, trial", "wf"],
  [57, "w", "مَقْبول", "maʔbūl", "acceptable, accepted", "wfd"],
  [57, "w", "مُعْتَدِل", "mu3tádil", "moderate, mild", "wf"],
  [57, "w", "مُتَكَرِّر", "mutakárrir", "frequent, repeated", "wf"],
  [57, "w", "مُشَرَّد", "mušárrad", "homeless", "fc"],
  [57, "w", "ثورِي", "sáwri", "revolutionary", "wf"],
  [57, "w", "جِيني", "gīni", "genetic", "wf"],
  [57, "w", "عِرْقي", "3írqi", "ethnic, racial", "wf"],
  [57, "w", "مَغْناطيسي", "maɣnaʈīsi", "magnetic", "wf"],
  [57, "w", "مُدَمِّر", "mudámmir", "destructive, devastating", "wf"],
  [57, "w", "مَدَني", "mádani", "civilian, civil", "wf"],
  [57, "w", "هاوي", "hāwi", "amateur", "wf", "هُواة", "huwāh"],
  [57, "w", "مُرَخَّص", "muráxxaȿ", "licensed", "wf"],
  [57, "w", "مُزْمِن", "múzmin", "chronic", "wf"],
  [57, "w", "مُسْتَدام", "mustadām", "sustainable", "fc"],
  [57, "w", "مُتَتالي", "mutatāli", "consecutive, successive", "wf"],
  [57, "w", "ساحِلي", "sāɧili", "coastal", "wf"],
  [57, "w", "بَرْلَماني", "barlamāni", "parliamentary", "wf"],
  [57, "w", "وَراثي", "wirāsi", "hereditary, genetic", "wf"],
  [57, "w", "جُزْئي", "gúzʔi", "partial, part-time", "wfdt"],
  [57, "w", "اِسْتِعْماري", "isti3māri", "colonial", "wf"],
  [57, "w", "قاتِل", "qātil", "deadly, lethal, fatal", "wfd"],
  [57, "w", "مُلْهِم", "múlhim", "inspiring", "wf"],
  [57, "w", "مُثير لِلاِهْتِمام", "musīr lilihtimām", "interesting, fascinating", "fdt"],
  [57, "w", "دِبْلوماسي", "diblumāsi", "diplomatic; diplomat", "wf"],
  [57, "w", "مُبْتَكَر", "mubtákar", "innovative", "wf"],
  [57, "w", "أَدَبي", "ʔádabi", "literary", "wf"],
  [57, "w", "عَقاري", "3aqāri", "real-estate", "wf"],
  [57, "w", "مُؤْذي", "múʔzi", "harmful, hurtful", "fd"],
  [57, "w", "مُؤَكَّد", "muʔákkad", "certain, confirmed", "wf"],
  [57, "w", "مُضيء", "muɖīʔ", "bright, luminous", "fc"],
  [57, "w", "خَفي", "xáfi", "hidden, invisible", "wf"],
  [57, "w", "مُتَرَدِّد", "mutaráddid", "hesitant, reluctant", "wfd"],
  [57, "w", "عَفَوي", "3áfawi", "spontaneous", "fc"],
  [57, "w", "مَهْووس", "mahwūs", "obsessed; freak", "fd"],
  [57, "w", "مِحْتار", "miɧtār", "confused, undecided", "wfd"],
  [57, "w", "مُفْلِس", "múflis", "bankrupt", "wf"],
  [57, "w", "نادِم", "nādim", "regretful", "fc"],
  [57, "w", "مُرْهَف", "múrhaf", "sensitive", "fc"],
  [57, "w", "وَهْمي", "wáhmi", "fake, imaginary", "wf"],
  [57, "w", "مُرَكَّب", "murákkab", "compound, complex", "wfd"],
  [57, "w", "تَرْفيهي", "tarfīhi", "recreational, entertaining", "wf"],
  [57, "w", "مُمْطِر", "múmʈir", "rainy", "wf"],
  [57, "w", "مُشْمِس", "múšmis", "sunny", "fc"],
  [57, "w", "عَريق", "3arīq", "deep-rooted, ancient", "wf"],
  [25, "w", "سيناتور", "sināʈōr", "senator", "wf", undefined, undefined, "m."],
  [25, "w", "كونْجْرِس", "kóngris", "congress", "wfe", undefined, undefined, "m."],
  [25, "w", "مُحافِظ", "muɧāfiʐ", "governor", "wf", "مُحافِظين", "muɧafʐīn", "m."],
  [25, "w", "عُمْدة", "3úmda", "mayor", "wf", "عُمَد", "3úmad", "m."],
  [25, "w", "تَشْريع", "tašrī3", "legislation", "wf", "تَشْريعات", "tašri3āt", "m."],
  [25, "w", "تَحالُف", "taɧāluf", "alliance, coalition", "wf", "تَحالُفات", "taɧalufāt", "m."],
  [25, "w", "دِعايَة", "di3āya", "propaganda, publicity", "wfd", undefined, undefined, "f."],
  [25, "w", "تَمَرُّد", "tamárrud", "rebellion, mutiny", "wf", undefined, undefined, "m."],
  [25, "w", "مُسْتَعْمَرة", "musta3mára", "colony, settlement", "wf", "مُسْتَعْمَرات", "musta3marāt", "f."],
  [25, "w", "بِنْيَة تَحْتِيّة", "bínya taɧtíyya", "infrastructure", "fl", undefined, undefined, "f."],
  [25, "w", "تَعْداد", "ti3dād", "census, count", "wf", undefined, undefined, "m."],
  [25, "w", "نِسَوِيّة", "nisawíyya", "feminism", "wf", undefined, undefined, "f."],
  [25, "w", "رَأْسْمالِيّة", "raʔsmalíyya", "capitalism", "wf", undefined, undefined, "f."],
  [26, "w", "المُحَلَّفين", "ilmuɧallafīn", "jury", "wfdt", undefined, undefined, "f."],
  [26, "w", "رَقابة", "raqāba", "surveillance, censorship, oversight", "wf", undefined, undefined, "f."],
  [26, "w", "عُبودِيّة", "3ubudíyya", "slavery", "wf", undefined, undefined, "f."],
  [26, "w", "سَطْو", "saʈw", "robbery, break-in", "wf", undefined, undefined, "m."],
  [26, "w", "هُروب", "hurūb", "escape", "wfdt", undefined, undefined, "m."],
  [26, "w", "مُخالْفة", "muxálfa", "violation, ticket, fine", "wf", "مُخالْفات", "muxalfāt", "f."],
  [26, "w", "شاهِد", "šāhid", "witness", "wfdt", "شُهود", "šuhūd", "m."],
  [27, "w", "إِيراد", "ʔirād", "revenue, income", "wfd", "إِيرادات", "ʔiradāt", "m."],
  [27, "w", "عَجْز", "3agz", "deficit, shortage", "wfd", undefined, undefined, "m."],
  [27, "w", "إِفْلاس", "ʔiflās", "bankruptcy", "wf", undefined, undefined, "m."],
  [27, "w", "تَعْويض", "ta3wīɖ", "compensation", "wf", "تَعْويضات", "ta3wiɖāt", "m."],
  [28, "w", "تَوزيع", "tawzī3", "distribution, delivery", "wf", undefined, undefined, "m."],
  [28, "w", "مُشْتَري", "muštári", "buyer", "wfd", "مُشْتَرين", "muštarīn", "m."],
  [28, "w", "مُوَرِّد", "muwárrid", "supplier", "wf", "مُوَرِّدين", "muwarridīn", "m."],
  [28, "w", "صِيانة", "ȿiyāna", "maintenance", "wf", undefined, undefined, "f."],
  [28, "w", "كَفاءة", "kafāʔa", "efficiency, competence", "wf", undefined, undefined, "f."],
  [28, "w", "مُبادْرة", "mubádra", "initiative", "wfdt", "مُبادْرات", "mubadrāt", "f."],
  [28, "w", "مِلْكِيّة", "milkíyya", "ownership, property", "wf", undefined, undefined, "f."],
  [28, "w", "مُمْتَلَكات", "mumtalakāt", "property, belongings", "wf"],
  [28, "w", "عَقار", "3aqār", "real estate, property", "wf", "عَقارات", "3aqarāt", "m."],
  [9, "w", "طاقِم", "ʈāqim", "crew, staff, set", "wf", "أَطْقُم", "ʔáʈqum", "m."],
  [9, "w", "مُوَظَّفين", "muwaʐʐafīn", "staff, employees", "wfdt"],
  [9, "w", "مَنْصِب", "mánȿib", "position, post, office", "wf", "مَناصِب", "manāȿib", "m."],
  [9, "w", "نائِب", "nāʔib", "deputy; member of parliament", "wf", "نُوّاب", "nuwwāb", "m."],
  [9, "w", "مُؤَهِّلات", "muʔahhilāt", "qualifications", "fc"],
  [9, "w", "صَحَفي", "ȿáɧafi", "journalist", "wfdt", "صَحَفِيّين", "ȿaɧafiyyīn", "m."],
  [9, "w", "مُديرية", "mudiríyya", "directorate", "wfd", undefined, undefined, "f."],
  [12, "w", "أَيْقونة", "ʔayqūna", "icon", "wf", "أَيْقونات", "ʔayqunāt", "f."],
  [12, "w", "مُتَصَفِّح", "mutaȿáffiɧ", "browser", "wf", undefined, undefined, "m."],
  [12, "w", "إِعْدادات", "ʔi3dadāt", "settings", "fc"],
  [12, "w", "تَحْميل", "taɧmīl", "download, loading", "wf", undefined, undefined, "m."],
  [12, "w", "تَنْزيل", "tanzīl", "download", "wf", undefined, undefined, "m."],
  [12, "w", "بُرْمَجة", "barmága", "programming", "wf", undefined, undefined, "f."],
  [12, "w", "مَعْلومات", "ma3lumāt", "information, data", "wf"],
  [12, "w", "مَكَنة", "mákana", "machine", "wfk", "مَكَن", "mákan", "f."],
  [42, "w", "إِشْعاع", "ʔiš3ā3", "radiation", "wf", undefined, undefined, "m."],
  [42, "w", "سائِل", "sāʔil", "liquid, fluid", "wf", "سَوائِل", "sawāʔil", "m."],
  [42, "w", "قَنْطَرة", "qanʈára", "arch, small bridge", "wf", undefined, undefined, "f."],
  [42, "w", "تَضاريس", "taɖarīs", "terrain, relief", "wf"],
  [42, "w", "ظاهْرة", "ʐáhra", "phenomenon", "wfdt", "ظَواهِر", "ʐawāhir", "f."],
  [10, "w", "شِعار", "ši3ār", "slogan, logo", "wfd", "شِعارات", "ši3arāt", "m."],
  [10, "w", "اِسْتِنْتاج", "istintāg", "conclusion", "wfd", "اِسْتِنْتاجات", "istintagāt", "m."],
  [10, "w", "مِلَخَّص", "muláxxaȿ", "summary", "wf", "مُلَخَّصات", "mulaxxaȿāt", "m."],
  [10, "w", "سِياق", "siyāq", "context", "wfd", undefined, undefined, "m."],
  [10, "w", "عَيِّنة", "3ayyína", "sample, specimen", "wfdt", "عَيِّنات", "3ayyināt", "f."],
  [10, "w", "دايْرة مَعارِف", "dáyrit ma3ārif", "encyclopedia", "fl", undefined, undefined, "f."],
  [18, "w", "مُسْوَدّة", "muswádda", "draft", "wfdt", "مُسْوَدّات", "muswaddāt", "f."],
  [31, "w", "اِنْطِباع", "inʈibā3", "impression", "wfdt", "اِنْطِباعات", "inʈiba3āt", "m."],
  [31, "w", "بَصيرة", "baȿīra", "insight", "fc", undefined, undefined, "f."],
  [31, "w", "حِيرة", "ɧīra", "confusion, dilemma", "wfd", undefined, undefined, "f."],
  [31, "w", "تَحَيُّز", "taɧáyyuz", "bias", "wf", undefined, undefined, "m."],
  [31, "w", "جَهْل", "gahl", "ignorance", "wfd", undefined, undefined, "m."],
  [32, "w", "حِرْمان", "ɧirmān", "deprivation", "wfd", undefined, undefined, "m."],
  [33, "w", "نَزاهة", "nazāha", "integrity", "wf", undefined, undefined, "f."],
  [33, "w", "خاسِر", "xāsir", "loser", "fc", "خاسْرين", "xasrīn", "m."],
  [33, "w", "فايِز", "fāyiz", "winner", "wf", "فايْزين", "fayzīn", "m."],
  [33, "w", "فَضيلة", "faɖīla", "virtue", "wfdt", "فَضائِل", "faɖāʔil", "f."],
  [23, "w", "حَلَبة", "ɧálaba", "ring, arena, rink", "wf", undefined, undefined, "f."],
  [23, "w", "مُتَسابِق", "mutasābiq", "contestant, racer", "wf", "مُتَسابِقين", "mutasabqīn", "m."],
  [23, "w", "مُشَجِّع", "mušággi3", "fan, supporter", "wf", "مُشَجِّعين", "mušagga3īn", "m."],
  [22, "w", "حَفْلة موسيقِيّة", "ɧáfla musiqíyya", "concert", "fl", undefined, undefined, "f."],
  [22, "w", "مُلَحِّن", "muláɧɧin", "composer", "wf", "مُلَحِّنين", "mulaɧɧinīn", "m."],
  [21, "w", "ديكور", "dikōr", "decor, scenery", "wfd", "ديكورات", "dikorāt", "m."],
  [21, "w", "عَرْض", "3arɖ", "show, display, offer", "wfdt", "عُروض", "3urūɖ", "m."],
  [21, "w", "مُخْرِج", "múxrig", "director (film)", "wfd", "مُخْرِجين", "muxrigīn", "m."],
  [30, "w", "دَوْرِيّة", "dawríyya", "patrol", "wf", "دَوْرِيّات", "dawriyyāt", "f."],
  [30, "w", "عَقيد", "3aqīd", "colonel", "wf", "عُقَدا", "3uqáda", "m."],
  [30, "w", "مُلازِم", "mulāzim", "lieutenant", "wf", undefined, undefined, "m."],
  [30, "w", "رَقيب", "raqīb", "sergeant", "wf", undefined, undefined, "m."],
  [30, "w", "لِوا", "líwa", "general, major general", "wfe", undefined, undefined, "m."],
  [30, "w", "مَذْبَحة", "mazbáɧa", "massacre", "wf", "مَذابِح", "mazābiɧ", "f."],
  [14, "w", "كوخ", "kūx", "hut, cottage, cabin", "wfd", "أَكْواخ", "ʔakwāx", "m."],
  [14, "w", "قاعة", "qā3a", "hall, large room", "wfdt", "قاعات", "qa3āt", "f."],
  [14, "w", "مَلْجَأ", "málgaʔ", "shelter, orphanage, refuge", "wfd", "مَلاجِئ", "malāgiʔ", "m."],
  [14, "w", "دار مُسِنّين", "dār musinnīn", "nursing home", "wfdt", undefined, undefined, "f."],
  [14, "w", "مَنارة", "manāra", "lighthouse", "wf", undefined, undefined, "f."],
  [15, "w", "وِنْش", "winš", "crane, tow truck, winch", "wf", "أَوْناش", "ʔawnāš", "m."],
  [15, "w", "هَيْكَل", "háykal", "structure, frame, skeleton", "wfdt", "هَياكِل", "hayākil", "m."],
  [15, "w", "مَخْرَج", "máxrag", "exit, outlet", "wfd", "مَخارِج", "maxārig", "m."],
  [7, "w", "رُكْن", "rukn", "corner", "wfdt", "أَرْكان", "ʔarkān", "m."],
  [7, "w", "خُرْدة", "xúrda", "scrap, junk", "fc", undefined, undefined, "f."],
  [7, "w", "فِلْتَر", "fíltar", "filter", "fl", "فَلاتِر", "falātir", "m."],
  [7, "w", "جاكوزي", "žakūzi", "hot tub, jacuzzi", "fc", undefined, undefined, "m."],
  [8, "w", "سَرْدين", "sardīn", "sardines", "wfdt", undefined, undefined, "m."],
  [8, "w", "شاوِرْما", "šawírma", "shawarma", "wf", undefined, undefined, "f."],
  [8, "w", "شَهِيّة", "šahíyya", "appetite", "wf", undefined, undefined, "f."],
  [8, "w", "كوكْتيل", "kuktēl", "cocktail", "wf", undefined, undefined, "m."],
  [11, "w", "أَعْراض", "ʔa3rāɖ", "symptoms", "wfdt"],
  [11, "w", "مُتَلازْمة", "mutalázma", "syndrome", "wf", undefined, undefined, "f."],
  [11, "w", "سَكْتة", "sákta", "stroke", "wfd", undefined, undefined, "f."],
  [11, "w", "جَلْطة", "gálʈa", "blood clot, stroke", "wf", "جَلْطات", "galʈāt", "f."],
  [11, "w", "وَرَم", "wáram", "tumor, swelling", "wfd", "أَوْرام", "ʔawrām", "m."],
  [11, "w", "تَوَحُّد", "tawáɧɧud", "autism", "wf", undefined, undefined, "m."],
  [11, "w", "هِرْوين", "hirwīn", "heroin", "c", undefined, undefined, "m."],
  [11, "w", "كوكايين", "kukayīn", "cocaine", "wf", undefined, undefined, "m."],
  [11, "w", "تَخْدير", "taxdīr", "anesthesia", "fc", undefined, undefined, "m."],
  [11, "w", "تَدْليك", "tadlīk", "massage", "fl", undefined, undefined, "m."],
  [11, "w", "مَساج", "masāž", "massage", "wfde", undefined, undefined, "m."],
  [11, "w", "شَلَل", "šálal", "paralysis", "wfdt", undefined, undefined, "m."],
  [11, "w", "تَشْريح", "tašrīɧ", "anatomy, autopsy", "wfdt", undefined, undefined, "m."],
  [11, "w", "مُسَكِّن", "musákkin", "painkiller", "wf", "مُسَكِّنات", "musakkināt", "m."],
  [5, "w", "أَعْضاء", "ʔa3ɖāʔ", "organs, members", "wf"],
  [5, "w", "كُرْش", "kirš", "belly, gut", "wfdte", "كُروش", "kurūš", "m."],
  [3, "w", "اِنْفِصال", "infiȿāl", "separation, breakup", "wfdt", undefined, undefined, "m."],
  [3, "w", "عَذْراء", "3azrāʔ", "virgin", "wfe", "عَذارى", "3azāra", "f."],
  [1, "w", "كائِن", "kāʔin", "creature, being", "wfdt", "كائِنات", "kaʔināt", "m."],
  [1, "w", "نَجاة", "nagāh", "survival, rescue", "wfd", undefined, undefined, "f."],
  [1, "w", "تُراث", "turās", "heritage", "wf", undefined, undefined, "m."],
  [37, "w", "صَدَقة", "ȿádaqa", "charity, alms", "wfd", "صَدَقات", "ȿadaqāt", "f."],
  [37, "w", "فِرْعون", "far3ōn", "pharaoh", "wfdt", "فَراعْنة", "fará3na", "m."],
  [37, "w", "مومْيا", "múmya", "mummy", "wdtke", "مومْياوات", "mumyawāt", "f."],
  [37, "w", "نَشيد", "našīd", "anthem, hymn", "wf", "أَناشيد", "ʔanašīd", "m."],
  [37, "w", "تَعْويذة", "ta3wīza", "spell, incantation", "wfdt", "تَعاويذ", "ta3awīz", "f."],
  [37, "w", "البابا", "ilbāba", "pope", "wf", undefined, undefined, "m."],
  [37, "w", "كاثوليكي", "kasulīki", "Catholic", "wf", "كاثوليك", "kasulīk"],
  [39, "w", "أوروبي", "ʔurúbbi", "European", "wfdt"],
  [39, "w", "سوفْيِتي", "suvyíti", "Soviet", "wf"],
  [39, "w", "إِسْرائيل", "ʔisraʔīl", "Israel", "wf", undefined, undefined, "f."],
  [39, "w", "اليونان", "ilyunān", "Greece", "wf", undefined, undefined, "f."],
  [39, "w", "كوبا", "kūba", "Cuba", "wf", undefined, undefined, "f."],
  [39, "w", "سَنْغافورة", "sinɣafūra", "Singapore", "wf", undefined, undefined, "f."],
  [39, "w", "البُرْتُغال", "ilburtuɣāl", "Portugal", "wf", undefined, undefined, "f."],
  [44, "w", "كائِن فَضائي", "kāʔin faɖāʔi", "alien", "fc", undefined, undefined, "m."],
  [44, "w", "عِجْل", "3igl", "calf", "wfd", "عُجول", "3ugūl", "m."],
  [44, "w", "ضَبْع", "ɖab3", "hyena", "wfk", "ضِباع", "ɖibā3", "m."],
  [43, "w", "بَخار", "buxār", "steam", "wf", undefined, undefined, "m."],
  [47, "w", "سُمْك", "sumk", "thickness", "wfdk", undefined, undefined, "m."],
  [47, "w", "كَثافة", "kasāfa", "density", "wf", undefined, undefined, "f."],
  [47, "w", "قُطْر", "quʈr", "diameter", "wfd", undefined, undefined, "m."],
  [47, "w", "مُنْحَنى", "munɧána", "curve, bend", "wf", "مُنْحَنَيات", "munɧanayāt", "m."],
  [48, "w", "مُعَدَّل", "mu3áddal", "rate, average", "wf", "مُعَدَّلات", "mu3addalāt", "m."],
  [48, "w", "عَشَرات", "3ašarāt", "dozens, tens", "wfd"],
  [48, "w", "تَخْفيض", "taxfīɖ", "reduction, discount", "wf", "تَخْفيضات", "taxfiɖāt", "m."],
  [13, "w", "مَرْكِب شِراع", "márkib širā3", "sailboat", "wfd", undefined, undefined, "m."],
  [13, "w", "شِراع", "širā3", "sail", "wfdt", "أَشْرِعة", "ʔašrí3a", "m."],
  [13, "w", "مِجْداف", "migdāf", "oar, paddle", "fdt", "مَجاديف", "magadīf", "m."],
  [13, "w", "مَدْرَج", "mádrag", "runway; amphitheater", "wf", "مَدارِج", "madārig", "m."],
  [0, "w", "حاجة تانْيَة", "ɧāga tánya", "something else, another thing", "wfdte", undefined, undefined, "f."],
  [0, "w", "إِجْراء", "ʔigrāʔ", "procedure, measure", "wf", "إِجْراءات", "ʔigraʔāt", "m."],
  [0, "w", "اِسْتِثْناء", "istisnāʔ", "exception", "wf", "اِسْتِثْناءات", "istisnaʔāt", "m."],
  [0, "w", "مَأْساة", "maʔsāh", "tragedy", "wfdt", undefined, undefined, "f."],
  [0, "w", "حُضور", "ɧuɖūr", "attendance, presence", "wfd", undefined, undefined, "m."],
  [0, "w", "دَعْم", "da3m", "support, subsidy", "wf", undefined, undefined, "m."],
  [11, "w", "حَيّ", "ɧayy", "alive, living", "wfdt", "أَحْياء", "ʔaɧyāʔ", "m."],
  [33, "w", "ساحِر", "sāɧir", "charming, enchanting", "wfd", undefined, undefined, "m."],
  [36, "w", "نَفْسي", "náfsi", "I wish, I'd love to (followed by a verb): نفسي أسافر I'd love to travel", "wfdt"],
  [7, "w", "مَغْسَلة", "maɣsála", "laundry, dry cleaner's", "fl", "مَغاسِل", "maɣāsil", "f."],
  [37, "w", "راهِب", "rāhib", "monk", "wf", "رُهْبان", "ruhbān", "m."],
  [44, "w", "قِرْش", "ʔirš", "shark", "wfdtk", "قُروش", "ʔurūš", "m."],
  [57, "w", "دَقيق", "daʔīʔ", "accurate, precise", "wfdtk", undefined, undefined, "m."],
  [32, "w", "مُحْرِج", "múɧrig", "embarrassing, awkward (situation)", "wfdt", undefined, undefined, "m."],
  [56, "v", "صَوَّت", "ȿáwwat", "to scream (in distress)", "wfdtk"],
  [10, "w", "عامِل", "3āmil", "factor", "wfd", "عَوامِل", "3awāmil", "m."],
  [0, "w", "رَدّ", "radd", "response, reply, answer", "wfdtk", "رُدود", "rudūd", "m."],
  [18, "w", "مُلاحْظة", "muláɧʐa", "note, remark, observation", "wfdt", "مُلاحْظات", "mulaɧʐāt", "f."],
  [57, "w", "فِعْلي", "fí3li", "actual, real", "wfd", undefined, undefined, "m."],
  [56, "v", "بان", "bān", "to seem, appear, show", "wfdt"],
  [57, "w", "مِش قادِر", "miš ʔādir", "unable, can't", "wfdte", undefined, undefined, "m."],
  [0, "w", "نَشاط", "našāʈ", "activity, energy", "wf", "أَنْشِطة", "ʔanšíʈa", "m."],
  [0, "w", "مَوارِد", "mawārid", "resources", "wf"],
  [0, "w", "كِفاح", "kifāɧ", "struggle", "wf", undefined, undefined, "m."],
  [57, "w", "نَموذَجي", "namūzagi", "typical, model", "wf", undefined, undefined, "m."],
  [0, "w", "حِمْل", "ɧiml", "load, burden", "wfdt", "أَحْمال", "ʔaɧmāl", "m."],
  [0, "w", "مُقاوْمة", "muqáwma", "resistance", "wfdt", undefined, undefined, "f."],
  [0, "w", "تَوَسُّع", "tawássu3", "expansion", "wfd", undefined, undefined, "m."],
  [57, "w", "مَجْهول", "maghūl", "unknown, anonymous", "wf", undefined, undefined, "m."],
  [57, "w", "قَيِّم", "qáyyim", "valuable", "wfd", undefined, undefined, "m."],
  [0, "w", "تَقْليد", "taqlīd", "tradition; imitation", "wfd", "تَقاليد", "taqalīd", "m."],
  [57, "w", "بَصَري", "báȿari", "visual", "wf", undefined, undefined, "m."],
  [0, "w", "تَكْوين", "takwīn", "formation, composition", "wf", undefined, undefined, "m."],
  [38, "w", "نَبْرة", "nábra", "tone (of voice)", "wfdt", undefined, undefined, "f."],
  [0, "w", "عَواقِب", "3awāqib", "consequences", "wfdt"],
  [0, "w", "عاقْبة", "3áqba", "consequence, outcome", "wf", undefined, undefined, "f."],
  [12, "w", "سيرْفَر", "sérvar", "server", "wfe", "سيرْفَرات", "servarāt", "m."],
  [12, "w", "حَمْض", "ɧamɖ", "acid", "wf", "أَحْماض", "ʔaɧmāɖ", "m."],
  [53, "w", "بِنَجاح", "binagāɧ", "successfully", "wf"],
  [53, "w", "بِعُمْق", "bi3úmq", "deeply", "wf"],
  [57, "w", "خَلْفي", "xálfi", "rear, back", "wf", undefined, undefined, "m."],
  [0, "w", "مُشارِك", "mušārik", "participant", "wf", "مُشارِكين", "mušarkīn", "m."],
  [7, "w", "بِنْش", "binš", "bench, counter", "fdk", undefined, undefined, "m."],
  [7, "w", "دِكّة", "díkka", "bench", "wfd", "دِكَك", "díkak", "f."],
  [56, "v", "عَكَس", "3ákas", "to reflect", "wfd"],
  [0, "w", "مَجْد", "magd", "glory", "wfk", undefined, undefined, "m."],
  [31, "w", "مَنْطِق", "mánʈiq", "logic", "wfdt", undefined, undefined, "m."],
  [0, "w", "إِزالة", "ʔizāla", "removal", "wf", undefined, undefined, "f."],
  [18, "w", "قارِئ", "qāriʔ", "reader", "wf", "قُرّاء", "qurrāʔ", "m."],
  [0, "w", "تَوْجيه", "tawgīh", "guidance, direction", "wf", "تَوْجيهات", "tawgihāt", "m."],
  [57, "w", "سَكَني", "sákani", "residential", "wf", undefined, undefined, "m."],
  [42, "w", "بَرِّيّة", "barríyya", "wilderness, wildlife", "wf", undefined, undefined, "f."],
  [57, "w", "بَيولوجي", "biyulūži", "biological", "wf", undefined, undefined, "m."],
  [11, "w", "اِضْطِراب", "iɖʈirāb", "disorder, disturbance", "wfdt", "اِضْطِرابات", "iɖʈirabāt", "m."],
  [25, "w", "عَبْد", "3abd", "slave; servant (of God)", "wfdt", "عَبيد", "3abīd", "m."],
  [13, "w", "مَحَطّة", "maɧáʈʈa", "station, terminal, stop", "wfdtk", "مَحَطّات", "maɧaʈʈāt", "f."],
  [57, "w", "ثُلاثي", "sulāsi", "triple, trio", "wf", undefined, undefined, "m."],
  [56, "v", "مَكِّن", "mákkin", "to enable, empower", "wfd"],
  [26, "w", "عَريضة", "3arīɖa", "petition", "wfd", "عَرايِض", "3arāyiɖ", "f."],
  [57, "w", "جَسَدي", "gásadi", "physical, bodily", "wf", undefined, undefined, "m."],
  [57, "w", "بَدَني", "bádani", "physical (fitness)", "wf", undefined, undefined, "m."],
  [0, "w", "إِطار", "ʔiʈār", "framework, frame; tire", "wf", "إِطارات", "ʔiʈarāt", "m."],
  [57, "w", "يِسْتاهِل", "yistāhil", "worthy, deserves it", "fdt", undefined, undefined, "m."],
  [11, "w", "وِقايَة", "wiqāya", "prevention", "wfd", undefined, undefined, "f."],
  [25, "w", "حَليف", "ɧalīf", "ally", "wf", "حُلَفا", "ɧúlafa", "m."],
  [18, "w", "هامِش", "hāmiš", "margin", "wfd", "هَوامِش", "hawāmiš", "m."],
  [12, "w", "آلِيّة", "ʔalíyya", "mechanism", "wfd", "آلِيّات", "ʔaliyyāt", "f."],
  [57, "w", "مُوازي", "muwāzi", "parallel", "wf", undefined, undefined, "m."],
  [57, "w", "مُتَبادَل", "mutabādal", "mutual", "wf", undefined, undefined, "m."],
  [31, "w", "دِقّة", "díqqa", "accuracy, precision", "wfdt", undefined, undefined, "f."],
  [24, "w", "وِجْهة", "wígha", "destination", "wfd", undefined, undefined, "f."],
  [37, "w", "إِلاهي", "ʔilāhi", "divine", "we", undefined, undefined, "m."],
  [0, "w", "شَعْبِيّة", "ša3bíyya", "popularity", "wfd", undefined, undefined, "f."],
  [0, "w", "وَقْف", "waʔf", "suspension, stopping", "wfd", undefined, undefined, "m."],
  [21, "w", "بورْتِريه", "burtirēh", "portrait", "wfdt", undefined, undefined, "m."],
  [56, "v", "لَوى", "láwa", "to twist, bend", "wfd"],
  [0, "w", "فائِض", "fāʔiɖ", "excess, surplus", "wf", undefined, undefined, "m."],
  [27, "w", "مَصْروف", "maȿrūf", "expense, pocket money", "fdt", "مَصاريف", "maȿarīf", "m."],
  [56, "v", "اتْأَهِّل", "itʔáhhil", "to qualify", "wf"],
  [0, "w", "خَليط", "xalīʈ", "mixture, mix", "wf", undefined, undefined, "m."],
  [57, "w", "مالوش لازْمة", "malūš lázma", "unnecessary, pointless", "wfde", undefined, undefined, "m."],
  [32, "w", "رِضا", "ríɖa", "satisfaction, contentment", "wfd", undefined, undefined, "m."],
  [15, "w", "حاجِز", "ɧāgiz", "barrier", "wfd", "حَواجِز", "ɧawāgiz", "m."],
  [0, "w", "تَفْصيل", "tafȿīl", "detail; tailoring", "wfdt", "تَفاصيل", "tafaȿīl", "m."],
  [56, "v", "اتْنَوَّع", "itnáwwa3", "to vary", "wf"],
  [56, "v", "أَشار", "ʔašār", "to indicate, refer", "wfd"],
  [58, "s", "تَحْيا مَصْر", "taɧya maȿr", "long live Egypt!", "c"],
  [58, "s", "أُمّ الدُّنْيا", "ʔumm iddunya", "Mother of the World (nickname for Egypt)", "c"],
  [58, "s", "أَهْلاً بيك", "ʔahlan bīk", "welcome, hello to you (to a man)", "dtc"],
  [58, "s", "أَهْلاً بيكي", "ʔahlan bīki", "welcome, hello to you (to a woman)", "dc"],
  [58, "s", "أَلْف مَبْروك", "ʔalfe mabrūk", "congratulations! (lit. a thousand congratulations)", "dtc"],
  [58, "s", "أَلْف شُكْر", "ʔalfe šukr", "many thanks", "dtc"],
  [58, "s", "شُكْراً جَزيلاً", "šukran gazīlan", "thank you very much", "c"],
  [58, "s", "اللّه يِسَلِّمَك", "ʔallāh yisallimak", "thank you (reply to good wishes; to a man)", "dtc"],
  [58, "s", "اللّه يِخَلّيك", "ʔallāh yixallīk", "please; thank you (lit. God keep you; to a man)", "dtc"],
  [58, "s", "اللّه يِرْحَمُه", "ʔallāh yirɧamu", "may he rest in peace", "dtc"],
  [58, "s", "اللّه يِرْحَمْها", "ʔallāh yirɧamha", "may she rest in peace", "dtc"],
  [58, "s", "اللّه أَكْبَر", "ʔallāhu ʔakbar", "God is greatest", "dc"],
  [58, "s", "الْبَقاء لِلّه", "ilbaqāʔ lillāh", "my condolences (said when someone has died)", "c"],
  [58, "s", "أَسْتَغْفِر اللّه", "ʔastaɣfir illāh", "God forgive me", "dtc"],
  [58, "s", "أَعوذُ بِاللّه", "ʔa3ūzu billāh", "God forbid! (I seek refuge in God)", "c"],
  [58, "s", "حَسْبِيَ اللّه وَنِعْمَ الْوَكيل", "ɧasbiya -llāhu wa ni3ma -lwakīl", "God is all I need (said when wronged)", "c"],
  [58, "s", "لا إِلَه إِلّا اللّه", "lā ʔilāha ʔilla -llāh", "there is no god but God", "c"],
  [58, "s", "سُبْحان اللّه", "subɧān allāh", "glory be to God! (said in wonder)", "c"],
  [58, "s", "حَرام عَلِيك", "ɧarām 3alēk", "shame on you!; have a heart! (to a man)", "c"],
  [58, "s", "حَرام عَلِيكي", "ɧarām 3alēki", "shame on you!; have a heart! (to a woman)", "dtc"],
  [58, "s", "بِسْم اللّه الرَّحْمَن الرَّحيم", "bismillāh irraɧmān irraɧīm", "in the name of God, the Most Gracious, the Most Merciful", "dc"],
  [58, "s", "وَعَلَيْكُم السَّلام", "wa 3alēkum issalām", "hello (reply to السلام عليكم)", "dtc"],
  [58, "s", "مَساء النّور", "masāʔ innūr", "good evening (reply)", "dtc"],
  [58, "s", "تِصْبَحي عَلى خِير", "tiȿbaɧi 3ala xēr", "good night (to a woman)", "dtc"],
  [58, "s", "كُلّ سَنَة وِإِنْتي طَيِّبَة", "kulle sana winti ʈayyiba", "happy holidays!, happy birthday! (to a woman)", "dtc"],
  [58, "s", "كُلّ سَنَة وِإِنْتو طَيِّبين", "kulle sana wintu ʈayyibīn", "happy holidays!, happy birthday! (to a group)", "c"],
  [58, "s", "عيد ميلاد سَعيد", "3īd milād sa3īd", "happy birthday", "c"],
  [58, "s", "عيد سَعيد", "3īd sa3īd", "happy holiday, happy Eid", "c"],
  [58, "s", "عيد مُبارَك", "3īd mubārak", "blessed Eid", "c"],
  [58, "s", "رَمَضان كَريم", "ramaɖān karīm", "happy Ramadan", "c"],
  [58, "s", "الْحَمْد لِلّه عَلى السَّلامَة", "ilɧamdu lillā 3ala -ssalāma", "welcome back!; glad you're safe", "c"],
  [58, "s", "أَشوفَك بُكْرَة", "ʔašūfak bukra", "see you tomorrow (to a man)", "dtc"],
  [58, "s", "عامْلَة إيه", "3amla ʔē", "how are you? (to a woman)", "dtc"],
  [58, "s", "أَخْبارَك إيه", "ʔaxbārak ʔē", "how are you?, what's new with you? (to a man)", "dtc"],
  [58, "s", "كُلُّه تَمام", "kullu tamām", "everything's fine", "dc"],
  [58, "s", "أَنا كُوَيِّس", "ʔana kuwayyis", "I'm fine, I'm good (a man speaking)", "dtc"],
  [58, "s", "أَنا كُوَيِّسَة", "ʔana kuwayyisa", "I'm fine, I'm good (a woman speaking)", "dtc"],
  [58, "s", "وَحَشْتيني", "waɧaštīni", "I miss you, I missed you (to a woman)", "dtc"],
  [58, "s", "أَنا بَحِبَّك", "ʔana baɧibbak", "I love you (to a man)", "dtc"],
  [58, "s", "أَنا بَحِبِّك", "ʔana baɧibbik", "I love you (to a woman)", "dtc"],
  [58, "s", "وَأَنا كَمان", "wana kamān", "me too", "dtc"],
  [58, "s", "أَنا كَمان", "ʔana kamān", "me too", "dtc"],
  [58, "s", "يَلّا بينا", "yalla bīna", "let's go!", "dtc"],
  [58, "s", "يَلّا نِمْشي", "yalla nimši", "let's go, let's leave", "c"],
  [58, "s", "يا خَبَر أَبْيَض", "ya xabar ʔabyaɖ", "oh my goodness!", "d"],
  [58, "s", "يا نَهار إِسْوِد", "ya nahār ʔiswid", "oh no!, this is terrible!", "dc"],
  [58, "s", "يا عَيْني", "ya 3ēni", "oh, poor thing!; how lovely!", "dtc"],
  [58, "s", "يا جَماعَة", "ya gamā3a", "guys, everyone (addressing a group)", "dtc"],
  [58, "s", "يا واد", "ya wād", "hey boy!", "c"],
  [58, "s", "يا بيه", "ya bēh", "sir", "c"],
  [58, "s", "يا هانِم", "ya hānim", "ma'am", "dc"],
  [58, "s", "يا أُسْطَى", "ya ʔusʈa", "boss, driver, chief (addressing a driver or craftsman)", "c"],
  [58, "s", "يا مُعَلِّم", "ya mi3allim", "boss, chief (friendly)", "dc"],
  [58, "s", "مِش عايِز", "miš 3āyiz", "I don't want (a man speaking)", "dtc"],
  [58, "s", "مِش عايْزَة", "miš 3ayza", "I don't want (a woman speaking)", "dtc"],
  [58, "s", "مِش عارْفَة", "miš 3arfa", "I don't know (a woman speaking)", "dtc"],
  [58, "s", "مَعْرَفْش", "ma3rafš", "I don't know", "dtc"],
  [58, "s", "مِش فاهِم", "miš fāhim", "I don't understand (a man speaking)", "dtc"],
  [58, "s", "مِش فاهْمَة", "miš fahma", "I don't understand (a woman speaking)", "dtc"],
  [58, "s", "فاهِمْني", "fahimni", "do you understand me?, you know what I mean? (to a man)", "dtc"],
  [58, "s", "مِش مُشْكِلَة", "miš muškila", "no problem", "dtc"],
  [58, "s", "مَفيش حاجَة", "mafīš ɧāga", "nothing, it's nothing", "dtc"],
  [58, "s", "مَفيش فايْدَة", "mafīš fayda", "it's no use, it's hopeless", "c"],
  [58, "s", "مِش مَعْقول", "miš ma3ʔūl", "unbelievable!, no way!", "dtc"],
  [58, "s", "مِش بَطّال", "miš baʈʈāl", "not bad", "c"],
  [58, "s", "مِش كِدَه", "miš kida", "isn't it?, right?; not like that", "dtc"],
  [58, "s", "مِش دِلْوَقْتي", "miš dilwaʔti", "not now", "dtc"],
  [58, "s", "لِسَّه بَدْري", "lissa badri", "it's still early", "dtc"],
  [58, "s", "إيه دَه كُلُّه", "ʔē da kullu", "what's all this?", "c"],
  [58, "s", "إيه رَأْيَك", "ʔē raʔyak", "what do you think? (to a man)", "dtc"],
  [58, "s", "إيه الْمُشْكِلَة", "ʔē -lmuškila", "what's the problem?", "dc"],
  [58, "s", "إيه الْحِكايَة", "ʔē -lɧikāya", "what's the story?, what's going on?", "dc"],
  [58, "s", "حَصَل إيه", "ɧaȿal ʔē", "what happened?", "c"],
  [58, "s", "إيه اللي حَصَل", "ʔē -lli ɧaȿal", "what happened?", "dtc"],
  [58, "s", "اِسْمي", "ʔismi", "my name is ...", "dtc"],
  [58, "s", "إِنْتَ مِنين", "ʔinta minēn", "where are you from? (to a man)", "c"],
  [58, "s", "أَنا مِن", "ʔana min", "I'm from ...", "dtc"],
  [58, "s", "إِنْتَ فين", "ʔinta fēn", "where are you? (to a man)", "dtc"],
  [58, "s", "إِنْتَ رايِح فين", "ʔinta rāyiɧ fēn", "where are you going? (to a man)", "c"],
  [58, "s", "عَنْدَك كام سَنَة", "3andak kām sana", "how old are you? (to a man)", "dtc"],
  [58, "s", "بِتِعْمِل إيه", "biti3mil ʔē", "what are you doing? (to a man)", "dtc"],
  [58, "s", "عايِز إيه", "3āyiz ʔē", "what do you want? (to a man)", "dtc"],
  [58, "s", "لِيه كِدَه", "lē kida", "why like that?, why would you do that?", "dtc"],
  [58, "s", "مين دَه", "mīn da", "who's that? (about a man)", "dtc"],
  [58, "s", "مين مَعايا", "mīn ma3āya", "who's this? (on the phone)", "c"],
  [58, "s", "غالي أَوي", "ɣāli ʔawi", "very expensive, too expensive", "dtc"],
  [58, "s", "فين الْحَمّام", "fēn ilɧammām", "where's the bathroom?", "c"],
  [58, "s", "بِتِتْكَلِّم إِنْجِليزي", "bititkallim ʔingilīzi", "do you speak English? (to a man)", "c"],
  [58, "s", "يَعْني إيه", "ya3ni ʔē", "what does it mean?", "dtc"],
  [58, "s", "بِراحْتَك", "bi-raɧtak", "as you like, take your time (to a man)", "dtc"],
  [58, "s", "خُد بالَك", "xud bālak", "watch out!, be careful! (to a man)", "dtc"],
  [58, "s", "خُدي بالِك", "xudi bālik", "watch out!, be careful! (to a woman)", "dtc"],
  [58, "s", "خَلّيك فاكِر", "xallīk fākir", "remember this, keep it in mind (to a man)", "c"],
  [58, "s", "اِسْتَنّى شُوَيَّة", "ʔistanna šuwayya", "wait a bit (to a man)", "c"],
  [58, "s", "ثانْيَة واحْدَة", "sanya waɧda", "one second, just a second", "dtc"],
  [58, "s", "دِقيقَة واحْدَة", "diʔīʔa waɧda", "one minute, just a minute", "dtc"],
  [58, "s", "لَحْظَة واحْدَة", "laɧʐa waɧda", "one moment", "c"],
  [58, "s", "تَعالى هِنا", "ta3āla hina", "come here! (to a man)", "dtc"],
  [58, "s", "تَعالي هِنا", "ta3āli hina", "come here! (to a woman)", "dtc"],
  [58, "s", "اِمْشي مِن هِنا", "ʔimši min hina", "get out of here!", "c"],
  [58, "s", "سِيبْني في حالي", "sibni fi ɧāli", "leave me alone (to a man)", "c"],
  [58, "s", "اِسْكُت", "ʔuskut", "be quiet!, shut up! (to a man)", "dtc"],
  [58, "s", "كِفايَة كِدَه", "kifāya kida", "that's enough", "dtc"],
  [58, "s", "خَلاص كِدَه", "xalāȿ kida", "that's it, all done", "c"],
  [58, "s", "بَسّ كِدَه", "basse kida", "that's all, that's it", "dtc"],
  [58, "s", "كِدَه وَلّا كِدَه", "kida walla kida", "either way", "dtc"],
  [58, "s", "زَيّ كِدَه", "zayye kida", "like this, something like that", "dtc"],
  [58, "s", "مَرَّة تانْيَة", "marra tanya", "again, another time", "dtc"],
  [58, "s", "مَرَّة واحْدَة", "marra waɧda", "once; all at once", "dtc"],
  [58, "s", "بَعْد شُوَيَّة", "ba3de šuwayya", "in a little while", "dtc"],
  [58, "s", "مَعاك حَقّ", "ma3āk ɧaʔʔ", "you're right (to a man)", "c"],
  [58, "s", "مِن عِينَيّا", "min 3enayya", "gladly!, with pleasure (lit. from my eyes)", "c"],
  [58, "s", "عَلى عيني وراسي", "3ala 3ēni w rāsi", "with all my respect, gladly", "c"],
  [58, "s", "عَلى إيه", "3ala ʔē", "don't mention it", "dc"],
  [58, "s", "شَرَّفْتِنا", "šarraftina", "it was an honor having you", "c"],
  [58, "s", "مَصْر نَوَّرِت", "maȿre nawwarit", "welcome to Egypt! (lit. Egypt lit up)", "c"],
  [58, "s", "رَبِّنا يِسَهِّل", "rabbina yisahhil", "God willing, let's hope it works out", "c"],
  [58, "s", "سَلامْتَك", "salamtak", "get well soon (to a man)", "dtc"],
  [58, "s", "شُدّ حيلَك", "šidde ɧēlak", "hang in there!, work hard! (to a man)", "dtc"],
  [58, "s", "بِالسَّلامَة", "bi-ssalāma", "have a safe trip, safely", "dtc"],
  [58, "s", "بِالشِّفا", "bi-ššifa", "get well soon; enjoy your meal", "c"],
  [58, "s", "بْراڤو عَلِيك", "bravu 3alēk", "well done! (to a man)", "dtc"],
  [58, "s", "جامِد جِدّاً", "gāmid giddan", "really awesome", "c"],
  [58, "s", "دَمَّك خَفيف", "dammak xafīf", "you're funny (to a man)", "c"],
  [58, "s", "وَلا كِلْمَة", "wala kilma", "not a word!", "dtc"],
  [58, "s", "إِنْتَ مَجْنون", "ʔinta magnūn", "you're crazy! (to a man)", "c"],
  [58, "s", "بِتْهَزَّر", "bithazzar", "you're kidding (to a man)", "dtc"],
  [58, "s", "وَاللّه الْعَظيم", "wallāhi -l3aʐīm", "I swear to God", "dtc"],
  [58, "s", "إِن شاء اللّه خير", "ʔinša -llāh xēr", "hopefully it's good news, hope all is well", "c"],
  [58, "s", "بِإِذْن اللّه", "bi-ʔizn illāh", "God willing", "c"],
  [58, "s", "تَوَكَّلْنا عَلى اللّه", "tawakkalna 3ala -llāh", "here we go, in God we trust", "dtc"],
  [58, "s", "لا سَمَح اللّه", "lā samaɧ allāh", "God forbid", "c"],
  [58, "s", "بَعْد الشَّرّ", "ba3d iššarr", "God forbid! (may harm stay away)", "dtc"],
  [58, "s", "أَنا جَعان", "ʔana ga3ān", "I'm hungry (a man speaking)", "dtc"],
  [58, "s", "أَنا جَعانَة", "ʔana ga3āna", "I'm hungry (a woman speaking)", "c"],
  [58, "s", "أَنا تَعْبان", "ʔana ta3bān", "I'm tired; I'm sick (a man speaking)", "dtc"],
  [58, "s", "أَنا تَعْبانَة", "ʔana ta3bāna", "I'm tired; I'm sick (a woman speaking)", "dtc"],
  [58, "s", "أَنا آسِف", "ʔana ʔāsif", "I'm sorry (a man speaking)", "dtc"],
  [58, "s", "أَنا آسْفَة", "ʔana ʔasfa", "I'm sorry (a woman speaking)", "dtc"],
  [58, "s", "أَنا جاي", "ʔana gayy", "I'm coming (a man speaking)", "dc"],
  [58, "s", "أَنا ماشي", "ʔana māši", "I'm leaving (a man speaking)", "dc"],
  [58, "s", "أَنا مَصْري", "ʔana maȿri", "I'm Egyptian (a man speaking)", "c"],
  [58, "s", "أَنا مَصْرِيَّة", "ʔana maȿriyya", "I'm Egyptian (a woman speaking)", "c"],
  [58, "s", "مُمْكِن سُؤال", "mumkin suʔāl", "can I ask a question?", "c"],
  [58, "s", "مُمْكِن تِساعِدْني", "mumkin tisa3idni", "can you help me? (to a man)", "dtc"],
  [58, "s", "اِلْحَقوني", "ʔilɧaʔūni", "help! (to a group)", "c"],
  [58, "s", "بِالْهَنا", "bi-lhana", "enjoy your meal", "dtc"],
  [58, "s", "حاجَة حِلْوَة", "ɧāga ɧilwa", "something nice; something sweet", "dtc"],
  [58, "s", "فيما بَعْد", "fīma ba3d", "later on, afterwards", "c"],
  [58, "s", "مَفيش داعي", "mafīš dā3i", "there's no need", "c"],
  [58, "s", "أُمّ كُلْثوم", "ʔumme kulsūm", "Umm Kulthum (legendary Egyptian singer)", "dtc"],
  [58, "s", "عيد الْأُمّ", "3īd ilʔumm", "Mother's Day", "c"],
  [58, "s", "ابْن الْبَلَد", "ʔibn ilbalad", "a true, down-to-earth Egyptian", "c"],
  [58, "s", "خِفَّة دَمّ", "xiffit damm", "sense of humor, wit", "c"],
  [14, "w", "طَريق", "ʈarīʔ", "road, way", "wfdtk", "طُرُق", "ʈúruʔ"],
  [50, "w", "صَباح", "ȿabāɧ", "morning", "wfdt"],
  [8, "w", "قَصَب", "ʔáȿab", "sugarcane, sugar cane; reeds", "wfd"],
  [8, "w", "عَصير قَصَب", "3aȿīr ʔáȿab", "sugarcane juice", "fc"],
  [8, "w", "عُود قَصَب", "3ūd ʔáȿab", "a stalk of sugarcane", "fc"],
  [8, "w", "كابُتْشينو", "kabutšīnu", "cappuccino", "fc"],
  [8, "w", "لاتيه", "latē", "latte", "fc"],
  [8, "w", "حِلْبَة", "ɧílba", "fenugreek", "wf"],
  [8, "w", "سَحْلَب", "sáɧlab", "sahlab (hot creamy milk drink)", "c"],
  [8, "w", "سوبْيا", "sóbya", "sobia (sweet coconut drink)", "c"],
  [8, "w", "قَمَر الدّين", "ʔámar iddīn", "apricot leather, apricot drink", "fc"],
  [8, "w", "بابونِج", "babūnig", "chamomile", "wf"],
  [8, "w", "زَنْجَبيل", "zangabīl", "ginger", "fc"],
  [8, "w", "حَبَّهان", "ɧabbahān", "cardamom", "wdte"],
  [8, "w", "كُرْكُم", "kúrkum", "turmeric", "fc"],
  [8, "w", "بابْريكا", "báprika", "paprika", "c"],
  [8, "w", "زَعْفَران", "za3farān", "saffron", "wf"],
  [8, "w", "كُزْبَرَة", "kuzbára", "coriander, cilantro", "c"],
  [8, "w", "شَطَّة", "šáʈʈa", "chili powder, hot sauce, chili", "fdt"],
  [8, "w", "وَرَق لَوْرَى", "wáraʔ láwra", "bay leaf", "fc"],
  [8, "w", "سِمْسِم", "símsim", "sesame", "wf"],
  [8, "w", "طِحينَة", "ʈiɧīna", "tahini, sesame paste", "c"],
  [8, "w", "فُسْتُق", "fúzduʔ", "pistachio, pistachios", "fc"],
  [8, "w", "كاجو", "káju", "cashew, cashews", "fc"],
  [8, "w", "زِبيب", "zibīb", "raisins, raisin", "wf"],
  [8, "w", "أَبو فَرْوَة", "ʔabu fárwa", "chestnut, chestnuts", "fc"],
  [8, "w", "كَراميل", "karamíl", "caramel", "fc"],
  [8, "w", "دُونَتْس", "dúnats", "donut, doughnut, donuts", "w"],
  [8, "w", "وافِل", "wáfil", "waffle", "c"],
  [8, "w", "بان كيك", "bān kēk", "pancake, pancakes", "fc"],
  [8, "w", "كُرَواسون", "kruwasõ", "croissant", "fc"],
  [8, "w", "كْريب", "krēb", "crepe", "fc"],
  [8, "w", "تِشيز كيك", "tšīz kēk", "cheesecake", "fc"],
  [8, "w", "كابْ كيك", "kab kēk", "cupcake", "fc"],
  [8, "w", "بْراونيز", "brawníz", "brownie, brownies", "c"],
  [8, "w", "مُوس", "mūs", "mousse", "wfd"],
  [8, "w", "جيلي", "žēli", "jelly, jello, gelatin", "wfdt"],
  [8, "w", "مَصّاصَة", "maȿȿāȿa", "lollipop; drinking straw", "wf", "مَصّاصات", "maȿȿaȿāt"],
  [8, "w", "مارْشِمِلّو", "maršimíllu", "marshmallow, marshmallows", "c"],
  [8, "w", "فِطير", "fiʈīr", "flaky pastry, pie", "wf"],
  [8, "w", "مِشَلْتِت", "mišáltit", "feteer (layered flaky pastry)", "w"],
  [8, "w", "زَلابْيا", "zalábya", "fried dough balls", "c"],
  [8, "w", "بِتي فور", "biti fūr", "petit fours, butter cookies", "fc"],
  [8, "w", "حَلاوَة طِحينِيَّة", "ɧalāwa ʈiɧiniyya", "halva", "c"],
  [8, "w", "مَلْبَن", "málban", "Turkish delight", "w"],
  [8, "w", "بَلَح الشّام", "bálaɧ iššām", "balah el sham (fried pastry like churros)", "fc"],
  [8, "w", "مِهَلَّبِيَّة", "mihallabiyya", "milk pudding", "w"],
  [8, "w", "كْرِيم شانْتيه", "krēm šantī", "whipped cream", "c"],
  [8, "w", "رايِب", "rāyib", "curdled milk, buttermilk", "fk"],
  [8, "w", "لَبَن بودْرَة", "lában búdra", "powdered milk, milk powder", "wfdt"],
  [8, "w", "سَمْنَة", "sámna", "ghee", "wfd"],
  [8, "w", "مارْجَرين", "margarīn", "margarine", "c"],
  [8, "w", "جِبْنَة قَديمَة", "gíbna ʔadīma", "aged salty cheese", "fc"],
  [8, "w", "مِش", "mišš", "mish (fermented salty cheese)", "wfde"],
  [8, "w", "شيدَر", "šīdar", "cheddar", "fc"],
  [8, "w", "موتْزاريلّا", "muzarílla", "mozzarella", "c"],
  [8, "w", "بارْميزان", "barmizān", "parmesan", "c"],
  [8, "w", "سَلامي", "salāmi", "salami", "fc"],
  [8, "w", "لانْشون", "lanšōn", "luncheon meat, lunch meat", "c"],
  [8, "w", "كُفْتَة", "kúfta", "kofta, meatballs, grilled minced meat", "wfdt"],
  [8, "w", "كَباب", "kabāb", "kebab", "wf"],
  [8, "w", "شيش طاووق", "šīš ʈawūʔ", "grilled chicken skewers", "c"],
  [8, "w", "حَواوْشي", "ɧawáwši", "hawawshi (meat-stuffed bread)", "d"],
  [8, "w", "كِبْدَة", "kíbda", "liver", "fdt"],
  [8, "w", "كَوارِع", "kawāri3", "cow's trotters (dish)", "c"],
  [8, "w", "مُمْبار", "mumbār", "stuffed sausage casings (dish)", "wde"],
  [8, "w", "فَتَّة", "fátta", "fatta (rice, bread and meat dish)", "fd"],
  [8, "w", "مَحْشي", "máɧši", "stuffed vegetables", "wfd"],
  [8, "w", "وَرَق عِنَب", "wáraʔ 3ínab", "stuffed grape leaves, vine leaves", "fc"],
  [8, "w", "بابا غَنّوج", "bāba ɣannūg", "baba ghanoush (eggplant dip)", "c"],
  [8, "w", "بِصارَة", "biȿāra", "fava bean dip", "c"],
  [8, "w", "مَسَقَّعَة", "misaʔʔá3a", "moussaka (eggplant dish)", "dt"],
  [8, "w", "فِسيخ", "fisīx", "fermented salted fish", "wfe"],
  [8, "w", "رِنْجَة", "rínga", "smoked herring, herring", "fc"],
  [8, "w", "مَكَرونَة بَشاميل", "makarōna bašamél", "baked pasta with béchamel", "c"],
  [8, "w", "سْباجيتي", "isbagítti", "spaghetti", "c"],
  [8, "w", "لازانْيا", "lazánya", "lasagna", "c"],
  [8, "w", "تْشيز بُرْجَر", "tšīz búrgar", "cheeseburger", "fdt"],
  [8, "w", "بَطاطِس مُحَمَّرَة", "baʈāʈis miɧammára", "french fries, fries", "fc"],
  [8, "w", "بَطاطِس مَهْروسَة", "baʈāʈis mahrūsa", "mashed potatoes", "fc"],
  [8, "w", "ناجِتْس", "nágits", "chicken nuggets, nuggets", "c"],
  [8, "w", "تاكو", "táku", "taco", "fc"],
  [8, "w", "تونَة", "tūna", "tuna", "wfdt"],
  [8, "w", "كاليماري", "kalamári", "calamari", "c"],
  [8, "w", "بُلْطي", "búlʈi", "tilapia", "we"],
  [8, "w", "قَرْموط", "ʔarmūʈ", "catfish", "c", "قَراميط", "ʔaramīʈ"],
  [8, "w", "أَنْشوجَة", "anšūga", "anchovies, anchovy", "c"],
  [8, "w", "كَفْيار", "kavyār", "caviar", "c"],
  [8, "w", "شوفان", "šufān", "oats, oatmeal", "wf"],
  [8, "w", "كورْن فْليكْس", "kurn fliks", "cornflakes, cereal", "fc"],
  [8, "w", "بُرْغُل", "búrɣul", "bulgur", "wf"],
  [8, "w", "فِريك", "firīk", "green cracked wheat", "wf"],
  [8, "w", "سِميد", "simīd", "semolina", "fc"],
  [8, "w", "نِشا", "níša", "starch, cornstarch", "wf"],
  [8, "w", "بيكِنْج باودَر", "bēking báwdar", "baking powder", "c"],
  [8, "w", "بيكَرْبونات", "bikarbunāt", "baking soda, bicarbonate", "fc"],
  [8, "w", "عَسَل إِسْوِد", "3ásal ʔíswid", "molasses, black honey", "fc"],
  [8, "w", "شَرْبات", "šarbāt", "syrup, sweet drink served at celebrations", "wfe"],
  [8, "w", "دُقَّة", "dúʔʔa", "dukkah (nut and spice mix); garlic vinegar sauce", "wfd"],
  [8, "w", "شُرْبِة عَدْس", "šúrbit 3ads", "lentil soup", "fc"],
  [8, "w", "مَرَقَة", "máraʔa", "broth, stock", "fc"],
  [8, "w", "بُقْسُماط", "buʔsumāʈ", "breadsticks, breadcrumbs", "c"],
  [8, "w", "فُتات", "futāt", "crumbs, crumb", "fdt"],
  [8, "w", "عَصير لَمون", "3aȿīr lamūn", "lemonade, lemon juice", "c"],
  [8, "w", "مَيَّة غازِيَّة", "máyya ɣaziyya", "sparkling water, soda water", "fc"],
  [8, "w", "بيبْسي", "bíbsi", "Pepsi, cola", "wf"],
  [8, "w", "وِيسْكي", "wíski", "whiskey, whisky", "wf"],
  [8, "w", "تِكيلا", "tikíla", "tequila", "c"],
  [8, "w", "مارْتيني", "martíni", "martini", "fc"],
  [8, "w", "مَزَّة", "mázza", "appetizers, snacks served with drinks", "fc"],
  [8, "w", "تَسالي", "tasāli", "snacks, nibbles", "fd"],
  [8, "w", "لُقْمَة", "lúʔma", "a bite, mouthful", "wfd", "لُقَم", "lúʔam"],
  [45, "w", "جَوافَة", "gawāfa", "guava", "fc"],
  [45, "w", "كاكا", "kāka", "persimmon", "fc"],
  [45, "w", "بْلوبيري", "blubéri", "blueberry, blueberries", "c"],
  [45, "w", "كيوي", "kīwi", "kiwi", "wfk"],
  [45, "w", "أَفوكادو", "avukádu", "avocado", "fc"],
  [45, "w", "يوسِفي", "yusáfi", "tangerine, mandarin", "wf"],
  [45, "w", "شَمّام", "šammām", "sweet melon, melon", "fd"],
  [45, "w", "كَنْتالوب", "kantalúb", "cantaloupe, melon", "c"],
  [45, "w", "بابايا", "babāya", "papaya", "fd"],
  [45, "w", "تين شوكي", "tīn šōki", "prickly pear", "fc"],
  [45, "w", "نَبْق", "nabʔ", "jujube fruit", "wfd"],
  [45, "w", "حَرَنْكَش", "ɧaránkaš", "physalis, golden berry", "c"],
  [45, "w", "قَراصْيا", "ʔaráȿya", "prunes, prune", "c"],
  [45, "w", "تِرْمِس", "tírmis", "lupini beans", "fc"],
  [45, "w", "ذُرَة", "dúra", "corn, maize", "wfd"],
  [45, "w", "كوز دُرَة", "kūz dúra", "ear of corn, corn on the cob", "fc", "كيزان دُرَة", "kizān dúra"],
  [45, "w", "شِعير", "ši3īr", "barley", "wf"],
  [45, "w", "صويا", "ȿúya", "soy, soybean", "fdt"],
  [45, "w", "لوبْيا", "lúbya", "black-eyed peas", "c"],
  [45, "w", "خَرْشوف", "xaršūf", "artichoke", "fc"],
  [45, "w", "قَرْع", "ʔar3", "pumpkin", "wfd"],
  [45, "w", "قَرْع عَسَلي", "ʔar3e 3ásali", "pumpkin, squash", "fc"],
  [45, "w", "قُلْقاس", "ʔulʔās", "taro", "c"],
  [45, "w", "جَرْجير", "gargīr", "arugula, rocket", "wf"],
  [45, "w", "خَسّ", "xass", "lettuce", "wf"],
  [45, "w", "كُرات", "kurrāt", "leek, leeks", "wf"],
  [45, "w", "ياسْمين", "yasmīn", "jasmine", "wfdte"],
  [45, "w", "لوتَس", "lōtas", "lotus", "wfdt"],
  [45, "w", "زَنْبَق", "zánbaʔ", "lily, lilies", "wf"],
  [45, "w", "أوركيد", "ʔurkīd", "orchid", "fc"],
  [45, "w", "لافَنْدَر", "lavándar", "lavender", "fc"],
  [45, "w", "حِنَّة", "ɧínna", "henna", "wf"],
  [45, "w", "بَرْسيم", "barsīm", "clover, alfalfa", "wf"],
  [45, "w", "قَشّ", "ʔašš", "straw, hay", "fdt"],
  [45, "w", "شَتْلَة", "šátla", "seedling, sapling", "fc", "شَتْلات", "šatlāt"],
  [45, "w", "قِشْر", "ʔišr", "peel, shell, rind; dandruff", "wfdtk"],
  [45, "w", "كافور", "kafūr", "eucalyptus, camphor", "fc"],
  [45, "w", "خيزَران", "xizarān", "bamboo, rattan", "fc"],
  [45, "w", "جِريد", "girīd", "palm branches", "wf"],
  [45, "w", "لُقاح", "luqāɧ", "pollen", "wf"],
  [45, "w", "رَحيق", "raɧīq", "nectar", "wf"],
  [45, "w", "خَشَب زان", "xášab zān", "beech wood", "fc"],
  [45, "w", "لِيف", "līf", "fiber, loofah", "wf"],
  [8, "w", "مافِن", "máfin", "muffin, muffins", "c"],
  [8, "w", "بيجِل", "bēgil", "bagel", "w"],
  [8, "w", "بولَة آيْس كْريم", "bōlit ʔays krēm", "scoop of ice cream", "fc"],
  [8, "w", "بَسْكوت آيْس كْريم", "baskōt ʔays krēm", "ice cream cone", "fc"],
  [8, "w", "رَغيف", "riɣīf", "loaf, loaf of bread", "wf", "أَرْغِفَة", "ʔarɣífa"],
  [8, "w", "كيكِة شوكولاتَة", "kēkit šukulāta", "chocolate cake", "fc"],
  [8, "w", "لَبَن بِالشوكولاتَة", "lában bi-ššukulāta", "chocolate milk", "fc"],
  [8, "w", "ميلْك شيك", "milk šēk", "milkshake, milk shake", "fc"],
  [8, "w", "سْموذي", "smūzi", "smoothie", "c"],
  [8, "w", "هوت شوكليت", "hut šúklit", "hot chocolate", "c"],
  [8, "w", "آيْس كوفي", "ʔays kúfi", "iced coffee", "fc"],
  [8, "w", "شاي بِلَبَن", "šāy bi-lában", "tea with milk", "fc"],
  [8, "w", "شاي أَخْضَر", "šāy ʔáxɖar", "green tea", "fc"],
  [8, "w", "كيس شاي", "kīs šāy", "tea bag, teabag", "fc"],
  [8, "w", "عَصير تُفّاح", "3aȿīr tuffāɧ", "apple juice", "fc"],
  [8, "w", "عَصير مانْجَة", "3aȿīr mánga", "mango juice", "c"],
  [8, "w", "عَصير عِنَب", "3aȿīr 3ínab", "grape juice", "fc"],
  [8, "w", "سَلَطِة فَواكِه", "sálaʈit fawākih", "fruit salad", "fc"],
  [8, "w", "زيت زَتون", "zēt zatūn", "olive oil", "c"],
  [8, "w", "زيت دُرَة", "zēt dúra", "corn oil", "fc"],
  [8, "w", "زيت عَبّاد الشَّمْس", "zēt 3abbād iššams", "sunflower oil", "fc"],
  [8, "w", "فَراخ مَشْوِيَّة", "firāx mašwiyya", "grilled chicken", "fc"],
  [8, "w", "فَراخ بانيه", "firāx banē", "breaded chicken cutlet, fried chicken breast", "c"],
  [8, "w", "صُدور فَراخ", "ȿudūr firāx", "chicken breast, chicken breasts", "fc"],
  [8, "w", "وَرْك فَرْخَة", "wirke fárxa", "chicken thigh, chicken leg", "fc"],
  [8, "w", "لَحْمَة ضاني", "láɧma ɖāni", "lamb meat, mutton", "c"],
  [8, "w", "لَحْمَة بَقَري", "láɧma báʔari", "beef", "fc"],
  [8, "w", "رُوزْبيف", "ruzbīf", "roast beef", "c"],
  [8, "w", "رِيَش", "ríyaš", "ribs, lamb chops", "wf"],
  [8, "w", "بيض عُيون", "bēɖ 3uyūn", "fried eggs, sunny-side-up eggs", "fc"],
  [8, "w", "جُمْبَري مَقْلي", "gambári máʔli", "fried shrimp", "fc"],
  [8, "w", "عَجْوَة", "3ágwa", "date paste, pressed dates", "fc"],
  [8, "w", "كيس شيبْسي", "kīs šíbsi", "bag of chips", "c"],
  [8, "w", "كَبْسَة", "kábsa", "kabsa (spiced rice with meat)", "fc"],
  [8, "w", "بَقايا أَكْل", "baʔāya ʔakl", "leftovers", "fc"],
  [8, "w", "شَمْبانْيا", "šambánya", "champagne", "fc"],
  [8, "w", "حَبّ العَزيز", "ɧabbe l3azīz", "tiger nuts", "fc"],
  [7, "w", "طَبَق فِنْجان", "ʈábaʔ fingān", "saucer", "fc"],
  [7, "w", "طَبَق طايِر", "ʈábaʔ ʈāyir", "flying saucer, UFO", "fc"],
  [7, "w", "طَبَق غَويط", "ʈábaʔ ɣawīʈ", "deep plate, soup bowl", "c"],
  [7, "w", "سَاطور", "saʈūr", "cleaver, butcher knife", "fc", "سَواطير", "sawaʈīr"],
  [7, "w", "عَصّارَة", "3aȿȿāra", "juicer", "wfd", "عَصّارات", "3aȿȿarāt"],
  [7, "w", "وَرَق زِبْدَة", "wáraʔ zíbda", "parchment paper, wax paper", "fc"],
  [7, "w", "أَكْياس وَرَق", "ʔakyās wáraʔ", "paper bags, paper bag", "fc"],
  [7, "w", "تَرابيزِة مَطْبَخ", "ʈarabēzit máʈbax", "kitchen table", "c"],
  [7, "w", "تَرابيزِة صالون", "ʈarabēzit ȿalōn", "coffee table", "c"],
  [7, "w", "حوض مَطْبَخ", "ɧōɖ máʈbax", "kitchen sink", "fc"],
  [7, "w", "فوطِة وِشّ", "fūʈit wišš", "face towel, hand towel", "fc"],
  [7, "w", "بَشْكير", "baškīr", "bath towel, large towel", "c", "بَشاكير", "bašakīr"],
  [7, "w", "قُفَّة", "ʔúffa", "large palm basket", "c", "قُفَف", "ʔúfaf"],
  [7, "w", "طَلَمْبَة", "ʈulúmba", "pump, plunger", "c", "طَلَمْبات", "ʈulumbāt"],
  [7, "w", "قُمْع", "ʔum3", "funnel; cone", "wf", "أَقْماع", "ʔiʔmā3"],
  [7, "w", "خِزانَة", "xizāna", "cabinet", "wf"],
  [7, "w", "عَتَبَة شِبّاك", "3átabit šibbāk", "windowsill", "fc"],
  [7, "w", "أَزاز الشِّبّاك", "ʔizāz iššibbāk", "window glass, window pane", "c"],
  [7, "w", "مَقْبَض", "máʔbaɖ", "handle, knob", "fc", "مَقابِض", "maʔābiɖ"],
  [7, "w", "بينْتْهاوس", "bint háws", "penthouse", "c"],
  [7, "w", "سْتوديو", "studyu", "studio, studio apartment", "wf"],
  [6, "w", "أَفَرول", "ʔafarōl", "overalls, coverall", "fc"],
  [6, "w", "عِقال", "3uʔāl", "headband (for the Arab headdress)", "fc"],
  [6, "w", "كيمونو", "kimōnu", "kimono", "fc"],
  [6, "w", "كورْسيه", "kursē", "corset, girdle", "w"],
  [6, "w", "ليجِن", "lēgin", "leggings", "c"],
  [6, "w", "بَدْلِة رَقْص", "bádlit raʔȿ", "belly dance costume", "fc"],
  [6, "w", "تْرينْج", "triníng", "tracksuit, sweatsuit, jogging suit", "c"],
  [6, "w", "بالْطو فَرْو", "bálʈu farw", "fur coat", "c"],
  [6, "w", "بونْشو", "búnšu", "poncho", "c"],
  [6, "w", "جيب خَلْفي", "gēb xálfi", "back pocket", "fc"],
  [6, "w", "بُقْجَة", "búʔga", "bundle of clothes", "c"],
  [6, "w", "تَنْيَة", "tánya", "hem, crease, fold", "dk", "تَنْيات", "tanyāt"],
  [6, "w", "كَرْمَشَة", "karmáša", "wrinkle, crease", "d"],
  [6, "w", "سَبايْكِي", "spáyki", "spiky hair", "c"],
  [6, "w", "شَعْر مُسْتَعار", "ša3re mustá3ār", "wig, hairpiece", "fc"],
  [6, "w", "سْبْراي شَعْر", "sbrāy ša3r", "hairspray, hair spray", "c"],
  [6, "w", "ليب جْلوس", "lib glus", "lip gloss", "fc"],
  [6, "w", "مُرَطِّب شَفايِف", "muráʈʈib šafāyif", "lip balm, chapstick", "fc"],
  [6, "w", "قَلَم حَواجِب", "ʔálam ɧawāgib", "eyebrow pencil", "fc"],
  [6, "w", "فازْلين", "vazilīn", "Vaseline, petroleum jelly", "fc"],
  [6, "w", "كولونْيا", "kulúnya", "cologne, aftershave", "wfdt"],
  [5, "w", "شامَة", "šāma", "mole, beauty mark", "fd", "شامات", "šamāt"],
  [5, "w", "مُؤَخِّرَة", "muʔaxxíra", "buttocks, bottom", "wf"],
  [5, "w", "صابونِة الرُّكْبَة", "ȿabūnit irrúkba", "kneecap", "fc"],
  [5, "w", "لوح الكِتْف", "lōɧ ikkítf", "shoulder blade", "fc"],
  [5, "w", "تَرْقُوَة", "tarqúwa", "collarbone", "fc"],
  [5, "w", "سِلْسِلِة الضَّهْر", "silsílit iɖɖáhr", "spine, backbone", "fc"],
  [5, "w", "شَرَج", "šárag", "anus", "wf"],
  [5, "w", "سَائِل مَنَوي", "sāʔil mánawi", "semen", "fc"],
  [5, "w", "فَشَّة", "fášša", "lung (of an animal); a lot of anger", "c"],
  [44, "w", "قُطَّة صُغَيَّرَة", "ʔúʈʈa ȿuɣayyára", "kitten", "fc"],
  [44, "w", "كَلْب بوليسي", "kalbe bulīsi", "police dog, German shepherd", "fc"],
  [44, "w", "كَلْب بَلَدي", "kalbe báladi", "street dog, mutt, stray dog", "wfd"],
  [44, "w", "بُولْدوج", "buldug", "bulldog", "w"],
  [44, "w", "كَنيش", "kanīš", "poodle", "c"],
  [44, "w", "خِنْزير بَرّي", "xanzīr bárri", "wild boar, boar", "fc"],
  [44, "w", "وَعْل", "wa3l", "ibex, elk", "wfd"],
  [44, "w", "مِنْك", "mink", "mink", "wfd"],
  [44, "w", "ثَديِيّات", "sadyiyyāt", "mammals, mammal", "wf"],
  [44, "w", "قَوارِض", "qawāriɖ", "rodents, rodent", "fc"],
  [44, "w", "أَبو جَلَمْبو", "ʔabu galámbu", "crab", "c"],
  [44, "w", "أُمّ الخَلول", "ʔumm ilxulūl", "small clams, clams", "c"],
  [44, "w", "جَنْدوفْلي", "gandúfli", "clams, clam", "c"],
  [44, "w", "قاروص", "qarūȿ", "sea bass", "c"],
  [44, "w", "لِبْدَة", "líbda", "mane", "fc"],
  [44, "w", "بَطَّة صُغَيَّرَة", "báʈʈa ȿuɣayyára", "duckling", "fc"],
  [44, "w", "أَبو فَصادَة", "ʔabu faȿāda", "wagtail (bird)", "c"],
  [44, "w", "أَكْل كِلاب", "ʔakle kilāb", "dog food", "fc"],
  [44, "w", "بيت الكَلْب", "bēt ikkálb", "doghouse", "fc"],
  [45, "w", "لِبْلاب", "liblāb", "ivy", "wfdt"],
  [45, "w", "عِشْب", "3išb", "grass, herb", "wfd", "أَعْشاب", "ʔa3šāb"],
  [45, "w", "كَرْم", "karm", "vineyard", "wf"],
  [45, "w", "شَجَرِة تُفّاح", "šágarit tuffāɧ", "apple tree", "fc"],
  [45, "w", "نِشارِة خَشَب", "nišārit xášab", "sawdust", "fc"],
  [42, "w", "جَبَل جَليد", "gábal galīd", "iceberg", "fc"],
  [42, "w", "دَوّامَة", "dawwāma", "whirlpool", "wfd", "دَوّامات", "dawwamāt"],
  [42, "w", "شَطّ البَحْر", "šaʈʈ ilbáɧr", "seashore, seaside", "fc"],
  [42, "w", "سيلِيكون", "silikōn", "silicone, silicon", "wf"],
  [42, "w", "تيتانيوم", "titanyūm", "titanium", "fc"],
  [42, "w", "كْروم", "krōm", "chrome", "wf"],
  [42, "w", "أَسْبِسْتوس", "ʔasbístus", "asbestos", "c"],
  [42, "w", "ميثان", "misān", "methane", "fc"],
  [42, "w", "مَيِّة أُكْسُجين", "máyyit ʔuksižīn", "hydrogen peroxide", "fc"],
  [42, "w", "حُطام", "ɧuʈām", "wreckage, rubble, debris", "fc"],
  [42, "w", "رَدْم", "radm", "rubble, debris", "wf"],
  [42, "w", "كُتْلَة", "kútla", "lump, block", "wfd", "كُتَل", "kútal"],
  [42, "w", "حَفْرِيَّة", "ɧafriyya", "fossil", "wf", "حَفْرِيّات", "ɧafriyyāt"],
  [42, "w", "هِباب", "hibāb", "soot", "c"],
  [42, "w", "مَرْصَد", "márȿad", "observatory", "wf"],
  [42, "w", "ضيّ القَمَر", "ɖayy ilʔámar", "moonlight", "fc"],
  [42, "w", "مَدّ وَجَزْر", "madde w gazr", "tide, tides", "fc"],
  [43, "w", "عاصِفَة رَمْلِيَّة", "3áȿifa ramliyya", "sandstorm", "fc"],
  [43, "w", "عاصِفَة تَلْجِيَّة", "3áȿifa talgiyya", "snowstorm, blizzard", "c"],
  [43, "w", "رَجُل الثَّلْج", "rágul issálg", "snowman", "fc"],
  [43, "w", "تِرْمُوسْتات", "tirmustāt", "thermostat", "c"],
  [13, "w", "أوتوبيس مَدْرَسَة", "ʔutubīs madrása", "school bus", "c"],
  [13, "w", "ميني باص", "míni bāȿ", "minibus, minivan", "fc"],
  [13, "w", "عَرَبِيَّة نُصّ عُمْر", "3arabiyya nuȿȿe 3umr", "used car", "fc"],
  [13, "w", "عَرَبِيِّة زِبالَة", "3arabiyyit zibāla", "garbage truck", "fc"],
  [13, "w", "عَرَبِيِّة سِبَاق", "3arabiyyit sibāʔ", "race car, racing car", "fc"],
  [13, "w", "عَرَبِيِّة شُرْطَة", "3arabiyyit šúrʈa", "police car, patrol car", "fc"],
  [13, "w", "قَطْر بِضاعَة", "ʔaʈre biɖā3a", "freight train", "fc"],
  [13, "w", "سِفينَة حَرْبِيَّة", "safīna ɧarbiyya", "warship, battleship", "fc"],
  [13, "w", "حامِلِة طائِرات", "ɧāmilit ʈaʔirāt", "aircraft carrier", "fc"],
  [13, "w", "سَفينِة شَحْن", "safīnit šaɧn", "cargo ship", "fc"],
  [13, "w", "قارِب نَجاة", "qārib nagāh", "lifeboat", "fc"],
  [13, "w", "دَفَّة", "dáffa", "rudder, helm", "fdt"],
  [13, "w", "بُسْتَم", "bístim", "piston", "c"],
  [13, "w", "سِلِنْدَر", "silíndar", "cylinder (engine)", "c", "سِيلِنْدَرات", "silindarāt"],
  [13, "w", "دَواسِة بَنْزين", "dawwāsit banzīn", "accelerator, gas pedal", "fc"],
  [13, "w", "تْلِفْرِيك", "tilifrīk", "cable car", "fc"],
  [13, "w", "كار سيت", "kār sīt", "car seat", "fc"],
  [13, "w", "رادياتير", "radyatēr", "radiator (car)", "c"],
  [13, "w", "باب طَوارِئ", "bāb ʈawāriʔ", "emergency exit", "fc"],
  [13, "w", "طَريق مُخْتَصَر", "ʈarīʔ muxtáȿar", "shortcut", "fc"],
  [13, "w", "وَنْش عَرَبِيّات", "winše 3arabiyyāt", "tow truck", "fc"],
  [14, "w", "جاليري", "gálari", "gallery, art gallery", "wfe"],
  [14, "w", "مَحَلّ هُدوم", "maɧálle hudūm", "clothing store, clothes shop", "c"],
  [14, "w", "مَحَلّ جِزَم", "maɧálle gízam", "shoe store", "fc"],
  [14, "w", "مَحَلّ حَلَوِيّات", "maɧálle ɧalawiyyāt", "candy store, sweet shop", "fc"],
  [14, "w", "مَحَلّ هَدايا", "maɧálle hadāya", "gift shop", "fc"],
  [14, "w", "مَحَلّ حَيَوانات", "maɧálle ɧayawanāt", "pet shop", "fc"],
  [14, "w", "مَكْتَب صِحَّة", "máktab ȿíɧɧa", "public health office", "fc"],
  [14, "w", "دار أَيْتام", "dār ʔaytām", "orphanage", "fc"],
  [14, "w", "مُسْتَشْفَى مَجانين", "mustášfa maganīn", "mental hospital, asylum", "fc"],
  [14, "w", "مِفْتَرَق طُرُق", "muftáraq ʈúruq", "crossroads", "fc"],
  [14, "w", "لوحِة إِعْلانات", "lōɧit ʔi3lanāt", "bulletin board, billboard", "fc"],
  [14, "w", "مَحَطِّة كَهْرَبا", "maɧáʈʈit kahrába", "power plant, power station", "fc"],
  [14, "w", "مَعْمَل تَكْرير", "má3mal takrīr", "refinery, oil refinery", "fc"],
  [14, "w", "بير بِتْرول", "bīr bitrōl", "oil well", "fc"],
  [14, "w", "قِطار المُوت", "qiʈār ilmōt", "roller coaster", "fc"],
  [14, "w", "العَجَلَة الدَّوّارَة", "il3ágala iddawwāra", "Ferris wheel", "fc"],
  [15, "w", "خُرْطوشَة", "xarʈūša", "cartridge, shell", "fc"],
  [15, "w", "عَتَلَة", "3átala", "crowbar", "c"],
  [15, "w", "كومْبِرِيسُور", "kumbirísar", "compressor", "c"],
  [15, "w", "عَزْل", "3azl", "insulation, isolation", "wf"],
  [15, "w", "سيخ حَديد", "sīx ɧadīd", "iron rod, rebar", "fc"],
  [15, "w", "شُنْطِة عِدَّة", "šánʈit 3ídda", "toolbox", "fc"],
  [15, "w", "جَرّافَة", "garrāfa", "bulldozer, digger, rake", "fc"],
  [15, "w", "بُوّابِة حَديد", "bawwābit ɧadīd", "iron gate", "fc"],
  [9, "w", "سَوّاق نَقْل", "sawwāʔ naʔl", "truck driver, trucker", "fc"],
  [9, "w", "لَعّيب كورَة", "la33īb kōra", "football player, soccer player", "c"],
  [9, "w", "راعي", "rā3i", "shepherd; sponsor", "wf", "رُعاة", "ru3āh"],
  [9, "w", "كاوْبوي", "kawbōy", "cowboy", "fc"],
  [9, "w", "حَرَس شَخْصي", "ɧáras šáxȿi", "bodyguards", "fc"],
  [9, "w", "أَخِصّائي اِجْتِماعي", "ʔaxiȿȿāʔi igtimā3i", "social worker", "fc"],
  [9, "w", "عامِل مَنْجَم", "3āmil mángam", "miner", "fc"],
  [9, "w", "لَبّان", "labbān", "milkman, dairy shop", "wf"],
  [9, "w", "مُصَمِّم أَزْياء", "muȿámmim ʔazyāʔ", "fashion designer", "fc"],
  [9, "w", "كاتِب سيناريو", "kātib sinaryu", "screenwriter", "fc"],
  [9, "w", "دوبْلير", "dublēr", "stuntman, stunt double", "w"],
  [9, "w", "كومْبارْس", "kumbārs", "extras, extra (in a film)", "wf"],
  [9, "w", "حانوتي", "ɧanūti", "undertaker, mortician", "we"],
  [9, "w", "عارِض", "3āriɖ", "male model; symptom", "wf", "أَعْراض", "ʔa3rāɖ"],
  [9, "w", "قَنّاص", "qannāȿ", "sniper", "wf"],
  [9, "w", "مُرْتَزَقَة", "murtázaqa", "mercenaries, mercenary", "wf"],
  [11, "w", "قَشْرَة", "ʔíšra", "scab, crust; dandruff", "wfd"],
  [11, "w", "قَسْطَرَة", "ʔasʈára", "catheter", "fc"],
  [11, "w", "مُنَظِّم ضَرَبات القَلْب", "munáʐʐim ɖarabāt ilʔálb", "pacemaker", "fc"],
  [11, "w", "أَنْسولين", "ʔansulīn", "insulin", "wf"],
  [11, "w", "مورْفين", "murfīn", "morphine", "wfe"],
  [11, "w", "سيانيد", "siyanīd", "cyanide", "fc"],
  [11, "w", "جُذام", "guzām", "leprosy", "fc"],
  [11, "w", "جَمْرَة خَبيثَة", "gámra xabīsa", "anthrax", "fc"],
  [11, "w", "ضَرْبِة شَمْس", "ɖárbit šams", "sunstroke, heatstroke", "wfdt"],
  [11, "w", "عَمَلِيَّة قَلْب مَفْتوح", "3amaliyyit ʔalbe maftūɧ", "open-heart surgery", "fc"],
  [11, "w", "أوضِة عَمَلِيّات", "ʔōɖit 3amaliyyāt", "operating room", "c"],
  [11, "w", "جِهاز تَنَفُّس", "gihāz tanáffus", "respirator, ventilator", "fc"],
  [11, "w", "زَرْع", "zar3", "implant, transplant; crops", "wfd"],
  [11, "w", "لينْسِز", "línsiz", "contact lenses", "c"],
  [11, "w", "تامْبونْز", "tambúnz", "tampons, tampon", "c"],
  [11, "w", "عِلْبِة إِسْعافات", "3ílbit ʔis3afāt", "first-aid kit", "fc"],
  [12, "w", "ماوْس باد", "maws bad", "mouse pad", "fc"],
  [12, "w", "زِنّانَة", "zannāna", "buzzer; drone (slang)", "c"],
  [12, "w", "درون", "dron", "drone", "fc"],
  [12, "w", "مُسَجِّل", "musággil", "recorder, tape recorder", "wf"],
  [12, "w", "ووكْمان", "wúkman", "Walkman", "c"],
  [12, "w", "تِلِغْراف", "tiliɣrāf", "telegraph, telegram", "wfdt"],
  [12, "w", "إنْتَرْكَم", "ʔíntarkam", "intercom", "c"],
  [12, "w", "جِهاز كَشْف مَعادِن", "gihāz kašfe ma3ādin", "metal detector", "fc"],
  [12, "w", "كاميرا فيديو", "kámira vídyu", "video camera, camcorder", "fc"],
  [12, "w", "لوحِة مَفاتيح", "lōɧit mafatīɧ", "keyboard, keypad", "fc"],
  [12, "w", "صِمام", "ȿimām", "valve", "wf"],
  [12, "w", "بَلْف", "balf", "valve", "wfde", "بُلوف", "bulūf"],
  [23, "w", "مُسَدَّس مَيَّة", "musáddas máyya", "water pistol, water gun, squirt gun", "fc"],
  [23, "w", "كورَة شَرَاب", "kōra šarāb", "homemade sock ball", "fc"],
  [23, "w", "سْكيتِنْج", "iskēting", "skating", "c"],
  [23, "w", "رِيشَة", "rīša", "feather; badminton", "wfdt"],
  [23, "w", "كُرَة بينْج بُونْج", "kōrit bing bung", "ping-pong ball", "fc"],
  [23, "w", "كيس مُلاكْمَة", "kīs mulákma", "punching bag", "fc"],
  [23, "w", "صالِة أَلْعاب", "ȿālit ʔal3āb", "arcade, gym", "fc"],
  [22, "w", "تْشيلو", "tšillu", "cello", "fc"],
  [22, "w", "كلارِينِيت", "klarinētt", "clarinet", "c"],
  [22, "w", "كونْترباص", "kuntrabāȿ", "double bass", "d"],
  [22, "w", "بانْجو (آلَة)", "bánžu", "banjo", "fc"],
  [22, "w", "رِبابَة", "rabāba", "rababa (folk fiddle)", "wf"],
  [22, "w", "عازِف بيانو", "3āzif biyānu", "pianist, piano player", "fc"],
  [22, "w", "عازِف جيتار", "3āzif gitār", "guitarist", "fc"],
  [22, "w", "مُوسيقَى تَصْويرِيَّة", "musīqa taȿwiriyya", "soundtrack, film score", "fc"],
  [30, "w", "بازوكا", "bazūka", "bazooka", "c"],
  [30, "w", "حِزام ناسِف", "ɧizām nāsif", "suicide belt", "fc"],
  [30, "w", "عَرَبِيَّة مُفَخَّخَة", "3arabiyya mufaxxáxa", "car bomb", "fc"],
  [30, "w", "حَقْل أَلْغام", "ɧáql ʔalɣām", "minefield", "fc"],
  [30, "w", "فِرْقِة إِعْدام", "fírʔit ʔi3dām", "firing squad", "fc"],
  [30, "w", "كُرْسي كَهْرَبائي", "kúrsi kahrabāʔi", "electric chair", "fc"],
  [30, "w", "ميدان مَعْرَكَة", "midān ma3ráka", "battlefield", "fc"],
  [30, "w", "قِناع غاز", "qinā3 ɣāz", "gas mask", "fc"],
  [30, "w", "سِنْجَة", "sínga", "bayonet, machete-like blade", "dt", "سِنَج", "sínag"],
  [30, "w", "سَاتِر", "sātir", "barricade, screen, cover", "fd"],
  [30, "w", "كَمين", "kamīn", "checkpoint, ambush, roadblock", "wf", "كَمايِن", "kamāyin"],
  [30, "w", "مُناوَرَة", "munáwra", "maneuver, military exercise", "wfdt"],
  [30, "w", "بَدْلِة مَيْري", "bádla mīri", "military uniform", "fc"],
  [26, "w", "مُشْتَبَه فيه", "muštábah fīh", "suspect", "fc"],
  [26, "w", "إِطْلاق نار", "ʔiʈlāq nār", "gunfire, shooting", "fc"],
  [26, "w", "قَوّاد", "qawwād", "pimp", "wfdte", "قَوّادين", "qawwadīn"],
  [26, "w", "مومِس", "mūmis", "prostitute", "fc"],
  [26, "w", "غَنيمَة", "ɣanīma", "loot, spoils", "wf", "غَنايِم", "ɣanāyim"],
  [27, "w", "صَنْدوق تَبَرُّعات", "ȿandūʔ tabarru3āt", "donation box, collection box", "fc"],
  [27, "w", "كارْت شَخْصي", "karte šáxȿi", "business card", "fc"],
  [27, "w", "شيك عَلَى بَياض", "šīk 3ala bayāɖ", "blank check", "fc"],
  [2, "w", "كارْت مُعَايْدَة", "karte mu3áyda", "greeting card, birthday card", "fc"],
  [2, "w", "حَماة", "ɧama", "mother-in-law", "wfdt", "حَمَوات", "ɧamawāt"],
  [2, "w", "بيت عيلَة", "bēt 3ēla", "family home", "fc"],
  [2, "w", "هَدِيِّة عيد ميلاد", "hidiyyit 3īd milād", "birthday gift, birthday present", "fc"],
  [24, "w", "شَنْطَة هاند باج", "šánʈa hand bāg", "carry-on", "fc"],
  [24, "w", "حَمّام شَمْس", "ɧammām šams", "sunbathing, tan", "fc"],
  [18, "w", "بوكيه", "bukē", "bouquet", "fc"],
  [18, "w", "كِتاب تَلْوين", "kitāb talwīn", "coloring book", "fc"],
  [18, "w", "مُفَكِّرَة", "mufakkíra", "notebook, memo pad, planner", "wfd"],
  [18, "w", "أَسْتيك", "ʔastik", "rubber band, elastic, elastic band", "c"],
  [18, "w", "سِلوفان", "silufān", "cellophane", "c"],
  [46, "w", "أوف وايْت", "ʔuff wāyt", "off-white", "fc"],
  [46, "w", "سيمون", "simōn", "salmon pink", "wf"],
  [46, "w", "سَماوي", "samāwi", "sky blue", "wf"],
  [32, "w", "مَجْروح", "magrūɧ", "wounded, hurt", "wf", "مَجْروحين", "magruɧīn"],
  [33, "w", "مُطيع", "muʈī3", "obedient", "fc"],
  [33, "w", "مُنافِق", "munāfiq", "hypocrite", "wf", "مُنافْقين", "munafqīn"],
  [33, "w", "مَشْكوك فيه", "maškūk fīh", "doubtful, suspicious", "fc"],
  [33, "w", "سافِل", "sāfil", "scum, vile person", "fc", "سَفَلَة", "sáfala"],
  [33, "w", "حَقير", "ɧaqīr", "despicable, lowlife", "fc"],
  [57, "w", "اِحْتِياطي", "iɧtiyāʈi", "spare, reserve, backup", "wfdt"],
  [57, "w", "جِنْسي", "gínsi", "sexual", "wf"],
  [57, "w", "طِبّي", "ʈíbbi", "medical", "wfdt"],
  [57, "w", "تَحْت المَيَّة", "taɧt ilmáyya", "underwater", "wfd"],
  [57, "w", "مِلْتِوي", "miltíwi", "twisted, bent", "fc"],
  [57, "w", "مِخَرَّم", "mixárram", "full of holes, perforated", "c"],
  [57, "w", "مِبَطَّن", "mibáʈʈan", "padded, lined", "fc"],
  [57, "w", "مُحَنَّط", "muɧánnaʈ", "stuffed (animal), embalmed", "c"],
  [57, "w", "مِعَضَّم", "mi3áɖɖam", "bony, skinny", "fd"],
  [53, "w", "بِالعَكْس", "bi-l3áks", "on the contrary, the opposite", "wfdte"],
  [56, "v", "تَفّ في", "taffe fi", "to spit on", "wfd"],
  [56, "v", "خَلَّل", "xállil", "to pickle", "wf"],
  [56, "v", "نَوَّم", "náwwim", "to put to sleep, hypnotize", "wfdtk"],
  [56, "v", "كَمِّم", "kámmim", "to gag, muzzle", "c"],
  [56, "v", "غَمَّى", "ɣámma", "to blindfold", "fd"],
  [56, "v", "نَكَش", "nákaš", "to poke, tease, ruffle", "c"],
  [56, "v", "نَغَز", "náɣaz", "to poke, prick", "c"],
  [56, "v", "كَرْكِر", "kárkar", "to giggle, laugh hard", "fc"],
  [56, "v", "قَهْقَه", "ʔáhʔah", "to laugh loudly", "c"],
  [56, "v", "زَرْجِن", "zárgin", "to act stubborn, stall", "d"],
  [56, "v", "وَطَّى", "wáʈʈa", "to bend down, lower", "wfdt"],
  [56, "v", "قَرْفَص", "ʔárfaȿ", "to squat, crouch", "dt"],
  [56, "v", "شَطَّب", "šáʈʈab", "to finish, close up; to do finishing work", "wf"],
  [56, "v", "اِتْعَفْرَت", "it3áfrat", "to go wild, be furious", "c"],
  [56, "v", "اِتْبَوِّل", "itbáwwil", "to urinate", "fdt"],
  [56, "v", "عَمَل بيبي", "3ámal bībi", "to pee", "fc"],
  [56, "v", "أَبْهَر", "ʔábhar", "to amaze, dazzle", "wfd"],
  [56, "v", "سَلَّى", "sálla", "to entertain, amuse", "fd"],
  [56, "v", "اِتْوَرَّط", "itwárraʈ", "to get involved, get in trouble", "wfe"],
  [56, "v", "تَخَلَّص مِن", "itxállaȿ min", "to get rid of", "fc"],
  [56, "v", "خَدَم", "xádam", "to serve", "wfd"],
  [56, "v", "أَشْرَف عَلَى", "ʔášraf 3ála", "to supervise", "fc"],
  [56, "v", "سَابِق", "sābiʔ", "to race", "wfd"],
  [56, "v", "فَتِّش", "fáttiš", "to search, inspect", "wfd"],
  [58, "w", "خُدْعَة", "xúd3a", "trick", "wf", "خُدَع", "xúda3"],
  [58, "w", "مِسْكَة", "máska", "grip, handle", "wfd"],
  [58, "w", "تُمْن", "tumn", "eighth", "wfde"],
  [58, "w", "ذَرَّة", "zárra", "atom", "wfd", "ذَرّات", "zarrāt"],
  [58, "w", "ميكْس", "miks", "mix", "wf"],
  [58, "w", "خَلْطَة", "xálʈa", "mixture, blend", "wf", "خَلْطات", "xalʈāt"],
  [58, "w", "سِلْسِلِة مَفاتيح", "silsílit mafatīɧ", "keychain, key ring", "fc"],
  [58, "w", "لُعْبِة أَطْفال", "lí3bit ʔaʈfāl", "children's toy", "fc"],
  [58, "w", "صورَة شَخْصِيَّة", "ȿūra šaxȿiyya", "portrait, headshot, ID photo", "fc"],
  [58, "w", "لوك", "lūk", "look, style", "wfd"],
  [58, "w", "لَمَّة", "lámma", "gathering, get-together", "wfdt"],
  [58, "w", "تَفاهَة", "tafāha", "triviality, nonsense", "fc"],
  [44, "w", "هُدْهُد", "húdhud", "hoopoe", "fc"],
  [44, "w", "حِدّايَة", "ɧiddāya", "kite (bird)", "c"],
  [44, "w", "أَبو قِرْدان", "ʔabu ʔirdān", "egret", "k"],
  [44, "w", "فْلامِنْجو", "flamíngu", "flamingo", "c"],
  [44, "w", "سِمّان", "simmān", "quail", "wf"],
  [44, "w", "خُفّاش", "xuffāš", "bat (animal)", "fk", "خَفافيش", "xafafīš"],
  [44, "w", "عِرْسَة", "3írsa", "weasel", "dt", "عِرَس", "3íras"],
  [44, "w", "هامِسْتَر", "hámstar", "hamster", "fc"],
  [44, "w", "راكون", "rakūn", "raccoon", "fc"],
  [44, "w", "باندا", "bánda", "panda", "fc"],
  [44, "w", "غوريلّا", "ɣurílla", "gorilla", "fc"],
  [44, "w", "شِمْبانْزي", "šimbánzi", "chimpanzee, chimp", "wf"],
  [44, "w", "نِسْناس", "nisnās", "monkey, small monkey", "c", "نَسانيس", "nasanīs"],
  [44, "w", "حِمار وَحْشي", "ɧumār wáɧši", "zebra", "fc"],
  [44, "w", "فَرَس النَّهر", "fáras innáhr", "hippopotamus", "fc"],
  [44, "w", "شِبْل", "šibl", "cub, lion cub", "fc", "أَشْبال", "ʔašbāl"],
  [44, "w", "جَرْو", "garw", "puppy", "wfe", "جِراء", "girāʔ"],
  [44, "w", "جَحْش", "gaɧš", "donkey foal; jackass (insult)", "wfe", "جُحوش", "guɧūš"],
  [44, "w", "مُهْر", "muhr", "foal, pony", "wf"],
  [44, "w", "فَرَسَة", "fárasa", "mare", "fc"],
  [44, "w", "جَدْي", "gady", "young goat; Capricorn", "wfd"],
  [44, "w", "كَبْش", "kabš", "ram", "wfdt", "كِباش", "kibāš"],
  [44, "w", "قَطيع", "qaʈī3", "herd, flock", "wfdt"],
  [44, "w", "مَواشي", "mawāši", "livestock, cattle", "wf"],
  [44, "w", "أَبو دِقيق", "ʔabu diʔīʔ", "butterfly, moth", "fk"],
  [44, "w", "دودِة القَزّ", "dūdit ilʔázz", "silkworm", "fc"],
  [44, "w", "بَقّ", "baʔʔ", "bedbugs, bedbug", "wfde"],
  [44, "w", "قُراد", "ʔurād", "ticks, tick", "fc"],
  [44, "w", "نَمْل أَبْيَض", "namle ʔábyaɖ", "termites, termite", "fc"],
  [44, "w", "سوسَة", "sūsa", "weevil; troublemaker", "fc", "سوس", "sūs"],
  [44, "w", "يَرَقَة", "yáraqa", "larva", "fc", "يَرَقات", "yaraqāt"],
  [44, "w", "قَوْقَعَة", "qawqá3a", "seashell, snail, shell", "fk", "قَواقِع", "qawāqi3"],
  [44, "w", "عَلْقَة", "3álʔa", "beating, thrashing; leech", "fc"],
  [44, "w", "دودَة شَريطِيَّة", "dūda šariʈiyya", "tapeworm", "fc"],
  [44, "w", "حِرْبايَة", "ɧirbāya", "chameleon; two-faced person", "c"],
  [44, "w", "زُحْلِفَة", "zuɧlífa", "turtle, tortoise", "we", "زَحالِف", "zaɧālif"],
  [44, "w", "ضُفْدَع", "ɖúfda3", "frog, toad", "fc", "ضَفادِع", "ɖafādi3"],
  [44, "w", "نَجْمِة البَحْر", "nígmit ilbáɧr", "starfish", "fc"],
  [44, "w", "حُصان البَحْر", "ɧuȿān ilbáɧr", "seahorse", "fc"],
  [44, "w", "سَمَك زينَة", "sámak zīna", "ornamental fish, goldfish", "fc"],
  [44, "w", "تُعْبان البَحْر", "ti3bān ilbáɧr", "eel", "fc"],
  [44, "w", "شِعاب مَرْجانِيَّة", "ši3āb murganiyya", "coral reefs, coral reef, coral", "fc"],
  [44, "w", "مُرْجان", "murgān", "coral", "wf"],
  [44, "w", "أَسْفِنْج", "safíng", "sponge", "fc"],
  [44, "w", "حافِر", "ɧāfir", "hoof", "fc", "حَوافِر", "ɧawāfir"],
  [44, "w", "عِشَّة", "3íšša", "shack, hut, coop", "wfd", "عِشَش", "3íšaš"],
  [44, "w", "جُحْر", "guɧr", "burrow, den, hole", "fdt", "جُحور", "guɧūr"],
  [44, "w", "لِجام", "ligām", "bridle, reins", "fc"],
  [44, "w", "سَرْج", "sarg", "saddle", "wf", "سُروج", "surūg"],
  [44, "w", "حَدْوِة حُصان", "ɧídwit ɧuȿān", "horseshoe", "fc"],
  [44, "w", "فَصيلَة", "faȿīla", "species; blood type", "wfd", "فَصائِل", "faȿāʔil"],
  [44, "v", "هَوْهَو", "háwhaw", "to bark", "c"],
  [44, "v", "نَوْنَو", "náwnaw", "to meow", "wfd"],
  [44, "v", "باض", "bāɖ", "to lay eggs", "c"],
  [5, "w", "رَحِم", "ráɧim", "uterus, womb", "wfd"],
  [5, "w", "مَهْبِل", "máhbil", "vagina", "wf"],
  [5, "w", "قَضيب", "qaɖīb", "penis; rail, rod", "wf"],
  [5, "w", "خِصْيَة", "xíȿya", "testicle", "wf", "خِصْي", "xiȿy"],
  [5, "w", "حيوان مَنَوي", "ɧayawān mánawi", "sperm", "fc", "حيوانات مَنَوِيَّة", "ɧayawanāt manawiyya"],
  [5, "w", "بُوَيْضَة", "buwēɖa", "egg cell, ovum", "wf", "بُوَيْضات", "buweɖāt"],
  [5, "w", "مِبيض", "mibīɖ", "ovary", "wf"],
  [5, "w", "جَنين", "ganīn", "fetus, embryo", "wfde", "أَجِنَّة", "ʔagínna"],
  [5, "w", "حَبْل سُرّي", "ɧable súrri", "umbilical cord", "fc"],
  [5, "w", "طُحال", "ʈuɧāl", "spleen", "fc"],
  [5, "w", "بَنْكِرْياس", "bankiryās", "pancreas", "wf"],
  [5, "w", "أَوْرِدَة", "ʔawrída", "veins", "wf"],
  [5, "w", "نُخاع", "nuxā3", "marrow, spinal cord", "wfd"],
  [5, "w", "قَفَص صَدْري", "ʔáfaȿ ȿádri", "rib cage", "fc"],
  [5, "w", "غُضْروف", "ɣuɖrūf", "cartilage, slipped disc", "fdt", "غَضاريف", "ɣaɖarīf"],
  [5, "w", "رُباط صَليبي", "rubāʈ ȿalībi", "cruciate ligament, ACL", "fc"],
  [5, "w", "وَتَر", "wátar", "tendon, string", "wf", "أَوْتار", "ʔawtār"],
  [5, "w", "مَفْصِل", "máfȿil", "joint, hinge", "wfdt", "مَفاصِل", "mafāȿil"],
  [5, "w", "كِرْشَة", "kírša", "tripe", "d"],
  [5, "w", "بِزّ", "bizz", "breast (vulgar)", "wfe", "بِزاز", "bizāz"],
  [5, "w", "سِنّ", "sinn", "tooth; age", "wfdte", "سِنان", "sinān"],
  [5, "w", "ضِرْس العَقْل", "ɖirs il3áʔl", "wisdom tooth", "fc"],
  [5, "w", "ناب", "nāb", "fang, canine tooth", "wf", "أَنْياب", "ʔanyāb"],
  [5, "w", "بَلْعوم", "bal3ūm", "pharynx", "wf"],
  [5, "w", "قَصَبَة هَوائِيَّة", "qáȿaba hawaʔiyya", "windpipe, trachea", "fc"],
  [5, "w", "مَريء", "marīʔ", "esophagus", "fc"],
  [5, "w", "زايْدَة دودِيَّة", "záyda dudiyya", "appendix, appendicitis", "fc"],
  [5, "w", "قولون", "qulōn", "colon, irritable bowel", "wf"],
  [5, "w", "بُول", "bōl", "urine", "wf"],
  [5, "w", "بِراز", "burāz", "feces, stool", "wf"],
  [5, "w", "بَلْغَم", "bálɣam", "phlegm, mucus", "wf"],
  [5, "w", "مُخاط", "muxāʈ", "mucus, snot", "fdk"],
  [5, "w", "رِيالَة", "riyāla", "drool", "fc"],
  [5, "w", "شَبَكِيَّة", "šabakiyya", "retina", "wf"],
  [5, "w", "قَرَنِيَّة", "qaraniyya", "cornea", "fc"],
  [5, "w", "نِنّي العين", "ninni l3ēn", "pupil (of the eye)", "c"],
  [5, "w", "حَسَنَة", "ɧásana", "mole, beauty mark; good deed; charity", "wf", "حَسَنات", "ɧasanāt"],
  [5, "w", "غَمّازَة", "ɣammāza", "dimple", "c", "غَمّازات", "ɣammazāt"],
  [5, "w", "ديل حُصان", "dēl ɧuȿān", "ponytail", "fc"],
  [5, "w", "كيرْلي", "kérli", "curly", "fc"],
  [5, "w", "شَعْر مِجَعَّد", "ša3re migá33ad", "curly hair", "fc"],
  [5, "w", "شَقْرا", "šáʔra", "blonde (woman)", "fc"],
  [5, "w", "أَسْمَر", "ʔásmar", "dark-skinned, tan", "wfdt"],
  [5, "w", "أَقْرَع", "ʔáʔra3", "bald", "fc"],
  [5, "w", "جِينات", "žināt", "genes, gene", "wfdt"],
  [5, "v", "زَغَّط", "záɣɣaʈ", "to have hiccups, hiccup", "c"],
  [5, "v", "نَهَج", "náhag", "to pant, be out of breath", "wfdt"],
  [5, "v", "اِرْتَعَش", "irtá3aš", "to shiver, tremble", "fdt"],
  [7, "w", "مَكْنَسَة", "muknísa", "broom", "fc", "مَكانِس", "makānis"],
  [7, "w", "مَكْنَسَة كَهْرَبا", "muknísa kahrába", "vacuum cleaner, vacuum", "fc"],
  [7, "w", "شَرْشوبَة", "šaršūba", "mop", "c"],
  [7, "w", "لَمَّامَة", "lammāma", "dustpan", "d"],
  [7, "w", "باسْكِت", "báskit", "trash can, wastebasket, garbage can", "d"],
  [7, "w", "كيس زِبالَة", "kīs zibāla", "garbage bag", "fc"],
  [7, "w", "مَنَاديل وَرَق", "manadīl wáraʔ", "tissues, paper towels, tissue", "fc"],
  [7, "w", "وَرَق تْواليت", "wáraʔ tiwalítt", "toilet paper", "fc"],
  [7, "w", "مَجّ", "magg", "mug", "fdt", "مَجّات", "maggāt"],
  [7, "w", "شَفْشَق", "šáfšaʔ", "pitcher, jug", "k", "شَفاشِق", "šafāšiʔ"],
  [7, "w", "دَوْرَق", "dáwraʔ", "pitcher, carafe", "c", "دَوارِق", "dawāriʔ"],
  [7, "w", "قُلَّة", "ʔúlla", "clay water jug", "wfd", "قُلَل", "ʔúlal"],
  [7, "w", "زير", "zīr", "large clay water jar", "wfdk", "أَزْيار", "ʔazyār"],
  [7, "w", "تُرْمُس", "túrmus", "thermos, flask", "fc", "تَرامِس", "tarāmis"],
  [7, "w", "زَمْزَمِيَّة", "zamzamiyya", "water bottle, canteen", "c"],
  [7, "w", "شَفّاط", "šaffāʈ", "extractor fan, range hood", "c", "شَفّاطات", "šaffaʈāt"],
  [7, "w", "حَلَّة ضَغْط", "ɧállit ɖaɣʈ", "pressure cooker", "fc"],
  [7, "w", "كَنَكَة", "kánaka", "small coffee pot (for Turkish coffee)", "c", "كَنَك", "kának"],
  [7, "w", "كَبْشَة", "kábša", "ladle", "c", "كَبْشات", "kabšāt"],
  [7, "w", "مَغْرَفَة", "maɣráfa", "ladle", "k", "مَغارِف", "maɣārif"],
  [7, "w", "مَعْلَقَة خَشَب", "ma3láʔa xášab", "wooden spoon", "fc"],
  [7, "w", "مَصْفاة", "maȿfa", "strainer, colander, sieve", "fc", "مَصافي", "maȿāfi"],
  [7, "w", "مُنْخُل", "múnxul", "sieve, sifter", "c", "مَناخِل", "manāxil"],
  [7, "w", "مَبْشَرَة", "mabšára", "grater", "wf", "مَباشِر", "mabāšir"],
  [7, "w", "قَشّارَة", "ʔaššāra", "peeler", "c"],
  [7, "w", "فَتّاحَة", "fattāɧa", "bottle opener, can opener, opener", "c", "فَتّاحات", "fattaɧāt"],
  [7, "w", "لَوْح تَقْطيع", "lōɧ taʔʈī3", "cutting board", "fc"],
  [7, "w", "نَشّابَة", "naššāba", "rolling pin", "c", "نَشّابات", "naššabāt"],
  [7, "w", "هون", "hōn", "mortar and pestle, mortar", "wf"],
  [7, "w", "كِبَّة", "kíbba", "food processor; kibbeh", "wf"],
  [7, "w", "مَفْرَمَة", "mafráma", "meat grinder; paper shredder", "c", "مَفارِم", "mafārim"],
  [7, "w", "مِضْرَب بيض", "máɖrab bēɖ", "whisk", "fc"],
  [7, "w", "سْباتيولا", "sbatyúla", "spatula", "c"],
  [7, "w", "وَرَق فويل", "wáraʔ fōyil", "aluminum foil, tin foil, foil", "fc"],
  [7, "w", "سِدّادَة", "siddāda", "cork, stopper, plug", "fc"],
  [7, "w", "أُنْبوبَة", "ʔambūba", "gas cylinder; tube", "fc", "أَنابيب", "ʔanabīb"],
  [7, "w", "غَسّالِة أَطْباق", "ɣassālit ʔaʈbāʔ", "dishwasher", "fc"],
  [7, "w", "ديب فْريزَر", "dīb frízar", "freezer", "fc"],
  [7, "w", "مَشْبَك", "mášbak", "clothespin, clip, clasp", "fc", "مَشابِك", "mašābik"],
  [7, "w", "مَنْشَر", "mánšar", "clothes rack, drying rack", "c", "مَناشِر", "manāšir"],
  [7, "w", "مَسْحوق غَسيل", "masɧūʔ ɣasīl", "laundry detergent, washing powder, detergent", "fc"],
  [7, "w", "كُلور", "klūr", "bleach, chlorine", "fc"],
  [7, "w", "مُنَظِّف", "munáʐʐif", "cleaner, detergent", "fc", "مُنَظِّفات", "munaʐʐifāt"],
  [7, "w", "سِلْك مَواعين", "silke mawa3īn", "steel wool", "c"],
  [7, "w", "تَسْريحَة", "tasrīɧa", "dressing table, vanity; hairstyle", "fdt", "تَسْريحات", "tasriɧāt"],
  [7, "w", "نيش", "nīš", "china cabinet", "c"],
  [7, "w", "بوفيه", "bufē", "buffet, sideboard", "wfdte"],
  [7, "w", "جَزّامَة", "gazzāma", "shoe rack", "c"],
  [7, "w", "كَنَبَة سْرير", "kánaba sirīr", "sofa bed", "fc"],
  [7, "w", "كُرْسي هَزّاز", "kúrsi hazzāz", "rocking chair", "fc"],
  [7, "w", "بوف", "būf", "pouf, ottoman", "fc"],
  [7, "w", "شَلْتَة", "šálta", "floor cushion", "k", "شِلَت", "šílat"],
  [7, "w", "خَدّادِيَّة", "xudadiyya", "throw pillow, cushion", "c", "خَدّادِيّات", "xudadiyyāt"],
  [7, "w", "كوفِرْتَة", "kuvírta", "light blanket, bedspread", "c", "كوفِرْتات", "kuvirtāt"],
  [7, "w", "ناموسِيَّة", "namusiyya", "mosquito net", "c"],
  [7, "w", "سِرير دورين", "sirīr dorēn", "bunk bed, bunk", "fc"],
  [7, "w", "سِرير أَطْفال", "sirīr ʔaʈfāl", "crib, cot", "fc"],
  [7, "w", "حَصيرَة", "ɧaȿīra", "straw mat", "wfdt", "حُصْر", "ɧuȿr"],
  [7, "w", "مُوكيت", "mukít", "wall-to-wall carpet", "fc"],
  [7, "w", "وَرَق حيطَة", "wáraʔ ɧēʈa", "wallpaper", "fc"],
  [7, "w", "شَمْعَدان", "šam3adān", "candlestick, candelabra", "fc"],
  [7, "w", "نَجَفَة", "nágafa", "chandelier", "w", "نَجَف", "nágaf"],
  [7, "w", "فانوس", "fanūs", "lantern", "wfd", "فَوانيس", "fawanīs"],
  [7, "w", "لَمْبِة جاز", "lámbit gāz", "oil lamp", "fc"],
  [7, "w", "كوبْس", "kubs", "light switch", "fc"],
  [7, "w", "سِلْك شِبّاك", "silke šibbāk", "window screen", "fc"],
  [7, "w", "سيفون", "sifōn", "toilet flush, flush", "fc"],
  [7, "w", "قاعْدِة حَمّام", "ʔá3dit ɧammām", "toilet seat, toilet bowl", "fc"],
  [7, "w", "شَطّاف", "šaʈʈāf", "bidet, bidet spray", "c"],
  [7, "w", "بالوعَة", "ballā3a", "drain, sewer hole", "fc", "بَلاعات", "balla3āt"],
  [7, "w", "خِلِّة سِنان", "xíllit sinān", "toothpick", "c"],
  [7, "w", "مِدْفأَة", "midfáʔa", "fireplace", "fc"],
  [7, "w", "جَرَس الباب", "gáras ilbāb", "doorbell", "fc"],
  [7, "w", "أُكْرِة الباب", "ʔúkrit ilbāb", "doorknob", "fc"],
  [7, "w", "قِفْل", "ʔifl", "padlock, lock", "wfde", "أَقْفال", "ʔaʔfāl"],
  [7, "w", "كالون", "kalōn", "door lock", "c", "كَوالين", "kawalīn"],
  [7, "w", "تِرْباس", "tirbās", "bolt, latch", "c", "تَرابيس", "tarabīs"],
  [7, "w", "مَدْخَل", "mádxal", "entrance, entry", "wfdt", "مَداخِل", "madāxil"],
  [7, "w", "مَنْوَر", "mánwar", "light shaft (in a building)", "wfdt", "مَناوِر", "manāwir"],
  [7, "w", "سَنْدَرَة", "sandára", "attic, loft, storage space", "c"],
  [7, "w", "تَرّاس", "tirás", "terrace, patio", "wfdt"],
  [7, "w", "دَرابْزين", "darabzīn", "railing, banister, handrail", "d"],
  [7, "w", "مَدْخَنَة", "madxána", "chimney", "fc", "مَداخِن", "madāxin"],
  [7, "w", "أُوكازْيون", "ʔukazyōn", "sale, clearance sale", "c"],
  [7, "w", "تيل", "tīl", "linen", "fc"],
  [7, "w", "مِصْيَدَة", "maȿyáda", "trap, mousetrap", "wfe", "مَصايِد", "maȿāyid"],
  [7, "w", "مُبيد حَشَرات", "mubīd ɧašarāt", "insecticide, bug spray, insect repellent", "fc"],
  [7, "w", "مُعَطِّر جَوّ", "mu3áʈʈir gaww", "air freshener", "fc"],
  [7, "w", "طَفّايَة", "ʈaffāya", "ashtray", "fc", "طَفّايات", "ʈaffayāt"],
  [7, "w", "طَفّايِة حَريق", "ʈaffāyit ɧarīʔ", "fire extinguisher, extinguisher", "fc"],
  [7, "w", "سِلِّم", "síllim", "stairs, staircase, ladder", "wfdtk", "سَلالِم", "salālim"],
  [7, "v", "فَرَم", "fáram", "to chop finely, mince, shred", "fc"],
  [7, "v", "بَشَر", "bášar", "to grate", "wfd"],
  [7, "v", "عَجَن", "3ágan", "to knead", "c"],
  [7, "v", "نَقَع", "náʔa3", "to soak", "fdt"],
  [6, "w", "هودي", "hūdi", "hoodie", "fd"],
  [6, "w", "كارْديجان", "kardigān", "cardigan", "c"],
  [6, "w", "جاكِت", "žákit", "jacket", "dt", "جَواكِت", "žawākit"],
  [6, "w", "جاكِت جِلْد", "žákit gild", "leather jacket", "c"],
  [6, "w", "صِديري", "ȿidēri", "vest, waistcoat", "c"],
  [6, "w", "عَبايَة", "3abāya", "abaya, cloak", "wf", "عَبايات", "3abayāt"],
  [6, "w", "طَرْحَة", "ʈárɧa", "headscarf, veil", "wf", "طُرَح", "ʈúraɧ"],
  [6, "w", "كوفِيَّة", "kufiyya", "scarf, winter scarf", "fdt", "كوفِيّات", "kufiyyāt"],
  [6, "w", "طَرْبوش", "ʈarbūš", "fez", "w", "طَرابيش", "ʈarabīš"],
  [6, "w", "حَمّالات", "ɧammalāt", "suspenders, straps", "fc"],
  [6, "w", "بوكْسَر", "búksar", "boxers, boxer shorts; boxer", "wf"],
  [6, "w", "لانْجيري", "lanžirī", "lingerie", "c"],
  [6, "w", "روب", "rōb", "robe, bathrobe", "wfd", "أَرْواب", "ʔarwāb"],
  [6, "w", "كَعْب عالي", "ka3be 3āli", "high heels, heels", "fc"],
  [6, "w", "نَعْل", "na3l", "sole (of a shoe)", "fd", "نِعال", "ni3āl"],
  [6, "w", "فُسْتان فَرَح", "fustān fáraɧ", "wedding dress, wedding gown", "fc"],
  [6, "w", "فُسْتان سَوارِيه", "fustān swarēh", "evening dress, evening gown", "c"],
  [6, "w", "سالوبيت", "salubítt", "overalls, jumpsuit", "c"],
  [6, "w", "قَطيفَة", "ʔaʈīfa", "velvet", "fc"],
  [6, "w", "دانْتيل", "dantél", "lace", "fc"],
  [6, "w", "ساتان", "satān", "satin", "c"],
  [6, "w", "كَشْمير", "kašmīr", "cashmere", "wf"],
  [6, "w", "شَمْواه", "šamwā", "suede", "c"],
  [6, "w", "كاروهات", "karuhāt", "checkered, plaid", "d"],
  [6, "w", "مِخَطَّط", "mixáʈʈaʈ", "striped", "wf"],
  [6, "w", "مِنَقَّط", "mináʔʔaʈ", "polka-dotted, spotted", "wf"],
  [6, "w", "تَطْريز", "taʈrīz", "embroidery", "wf"],
  [6, "w", "مازورَة", "mazūra", "tape measure, measuring tape", "c"],
  [6, "w", "خِياطَة", "xiyāʈa", "sewing, stitches", "wf"],
  [6, "w", "تْريكو", "trīku", "knitting", "dt"],
  [6, "w", "كْروشيه", "krušē", "crochet", "c"],
  [6, "w", "عَدَسَة", "3ádasa", "lens; contact lens", "wf", "عَدَسات", "3adasāt"],
  [6, "w", "شَنْطِة ضَهْر", "šánʈit ɖahr", "backpack, knapsack", "fc"],
  [6, "w", "إِنْسْيال", "ʔinsiyāl", "bracelet", "d"],
  [6, "w", "خُلْخال", "xulxāl", "anklet, ankle bracelet", "wfdt", "خَلاخيل", "xalaxīl"],
  [6, "w", "دَلَّايَة", "dallāya", "pendant", "c"],
  [6, "w", "خَرَز", "xáraz", "beads, bead", "fc"],
  [6, "w", "عاج", "3āg", "ivory", "wf"],
  [6, "w", "بِلاتين", "bilatīn", "platinum", "fc"],
  [6, "w", "مِشْط", "mišʈ", "comb", "fd", "أَمْشاط", "ʔamšāʈ"],
  [6, "w", "فُرْشِة شَعْر", "fúršit ša3r", "hairbrush", "fc"],
  [6, "w", "مَكْوِة شَعْر", "mákwit ša3r", "hair straightener, curling iron", "c"],
  [6, "w", "صَبْغِة شَعْر", "ȿábɣit ša3r", "hair dye", "fc"],
  [6, "w", "جِلّ", "žill", "gel, hair gel", "wfdt"],
  [6, "w", "بَلْسَم", "bálsam", "conditioner, balm", "fc"],
  [6, "w", "شاوَر جِلّ", "šāwar žill", "shower gel", "fc"],
  [6, "w", "لوشَن", "lōšan", "lotion, body lotion", "fc"],
  [6, "w", "كْريم", "krēm", "cream (cosmetic)", "wfdt"],
  [6, "w", "صَنّ بْلوك", "san blōk", "sunscreen, sunblock", "wfdt"],
  [6, "w", "مُزيل عَرَق", "muzīl 3áraʔ", "deodorant", "fc"],
  [6, "w", "بَرْفان", "barfān", "perfume, cologne", "dt", "بَرْفانات", "barfanāt"],
  [6, "w", "آيْلايْنَر", "ʔaylāynar", "eyeliner", "c"],
  [6, "w", "ماسْكارا", "maskára", "mascara", "c"],
  [6, "w", "آيْشادو", "ʔay šádu", "eyeshadow", "c"],
  [6, "w", "فاونْديشَن", "fawndēšan", "foundation (makeup)", "c"],
  [6, "w", "بودْرَة", "búdra", "powder, talcum powder", "wfdt"],
  [6, "w", "بْلاشَر", "blāšar", "blush", "c"],
  [6, "w", "مانيكير", "manikīr", "nail polish, manicure", "c"],
  [6, "w", "بادِيكير", "badikīr", "pedicure", "c"],
  [6, "w", "أَسيتون", "ʔasitōn", "nail polish remover, acetone", "fc"],
  [6, "w", "مَبْرَد", "mábrad", "nail file, file", "fc", "مَبارِد", "mabārid"],
  [6, "w", "قَصّافَة", "ʔaȿȿāfa", "nail clippers, clippers", "dt"],
  [6, "w", "مُلْقاط", "mulʔāʈ", "tweezers", "c", "مَلاقيط", "malaʔīʈ"],
  [6, "w", "رُموش صِناعي", "rumūš ȿinā3i", "false eyelashes", "fc"],
  [6, "v", "سَرَّح", "sárraɧ", "to comb, style (hair); to dismiss", "wfd"],
  [15, "w", "بِرْيمَة", "barrīma", "corkscrew, drill bit", "w"],
  [15, "w", "شَنْيور", "šanyūr", "drill, power drill", "c", "شَنايير", "šanayīr"],
  [15, "w", "كَمّاشَة", "kammāša", "pliers, pincers", "fc", "كَمّاشات", "kammašāt"],
  [15, "w", "زَرّادِيَّة", "zarradiyya", "pliers", "c"],
  [15, "w", "صامولَة", "ȿamūla", "nut (for a bolt)", "c", "صَواميل", "ȿawamīl"],
  [15, "w", "بَلْطَة", "bálʈa", "axe, hatchet", "dt", "بُلَط", "búlaʈ"],
  [15, "w", "مِعْوَل", "mí3wal", "pickaxe", "fc"],
  [15, "w", "كوريك", "kurēk", "car jack; shovel, spade", "c", "كَوريكات", "kurekāt"],
  [15, "w", "إِزْميل", "ʔizmīl", "chisel", "c", "أَزاميل", "ʔazamīl"],
  [15, "w", "صَنْفَرَة", "ȿanfára", "sandpaper", "dt"],
  [15, "w", "غِرا", "ɣíra", "glue", "fc"],
  [15, "w", "شَريط لَزْق", "širīʈ lazʔ", "tape, scotch tape, adhesive tape", "c"],
  [15, "w", "سولُوتيب", "sulutēb", "scotch tape", "c"],
  [15, "w", "شَكَرْتون", "šikartōn", "electrical tape, duct tape", "c"],
  [15, "w", "أَسْلاك شَائِكَة", "ʔaslāk šáʔika", "barbed wire", "fc"],
  [15, "w", "دِهان", "dihān", "paint, coating", "fc"],
  [15, "w", "رولَة", "rūla", "paint roller, roller", "c"],
  [15, "w", "مونَة", "mūna", "mortar", "wfd"],
  [15, "w", "سيراميك", "siramīk", "ceramic tiles, ceramics", "wf"],
  [15, "w", "جْرانيت", "granīt", "granite", "wfdt"],
  [15, "w", "جِبْس", "gibs", "plaster, plaster cast", "wfdt"],
  [15, "w", "أَسْفَلْت", "ʔasfált", "asphalt", "wfdt"],
  [15, "w", "باركيه", "barkē", "parquet, wooden floor", "c"],
  [15, "w", "أَبْلَكاش", "ʔablakāš", "plywood", "k"],
  [15, "w", "لوح", "lōɧ", "board, plank, panel", "wfdtk", "أَلْواح", "ʔalwāɧ"],
  [15, "w", "عَمود نور", "3amūd nūr", "lamppost, street light, streetlight", "fc", "عِمْدان نور", "3imdān nūr"],
  [15, "w", "لودَر", "lōdar", "bulldozer, loader", "fc"],
  [15, "w", "بُلْدوزَر", "buldúzar", "bulldozer", "c"],
  [15, "w", "خَزّان", "xazzān", "tank, water tank, reservoir", "wf", "خَزّانات", "xazzanāt"],
  [15, "w", "قُبَّة", "ʔúbba", "dome", "wfdt", "قُبَب", "ʔúbab"],
  [15, "w", "كَرَفان", "karavān", "caravan, trailer, camper", "c"],
  [15, "w", "سَدّ", "sadd", "dam", "wf", "سُدود", "sudūd"],
  [15, "w", "طاحونَة", "ʈaɧūna", "mill, windmill", "wf", "طَواحين", "ʈawaɧīn"],
  [15, "w", "مَنْجَم", "mángam", "mine (for coal, gold)", "wf", "مَناجِم", "manāgim"],
  [15, "w", "مَحْجَر", "máɧgar", "quarry", "fc", "مَحاجِر", "maɧāgir"],
  [15, "w", "صوبَة", "ȿōba", "greenhouse", "fc", "صُوَب", "ȿúwab"],
  [15, "w", "شونَة", "šūna", "grain silo, storehouse", "fc"],
  [14, "w", "فَكَهاني", "fakahāni", "fruit seller", "c", "فَكَهانِيَّة", "fakahaniyya"],
  [14, "w", "خُضَري", "xúɖari", "greengrocer", "fc", "خُضَرِيَّة", "xuɖariyya"],
  [14, "w", "سَمّاك", "sammāk", "fishmonger", "wf"],
  [14, "w", "حَلَواني", "ɧalawāni", "pastry shop, confectioner", "wf", "حَلَوانِيَّة", "ɧalawaniyya"],
  [14, "w", "عَطّار", "3aʈʈār", "spice seller", "wf", "عَطّارين", "3aʈʈarīn"],
  [14, "w", "مَكْوَجي", "makwági", "ironing man, laundry shop", "c", "مَكْوَجِيَّة", "makwagiyya"],
  [14, "w", "دْراي كْلين", "dray klīn", "dry cleaner's, dry cleaning", "fc"],
  [14, "w", "جَواهِرْجي", "gawahírgi", "jeweler", "c", "جَواهِرْجِيَّة", "gawahirgiyya"],
  [14, "w", "صايغ", "ȿāyiɣ", "goldsmith, jeweler", "wf", "صُيّاغ", "ȿuyyāɣ"],
  [14, "w", "ساعاتي", "sa3āti", "watchmaker", "fc", "ساعاتِيَّة", "sa3atiyya"],
  [14, "w", "مَحَلّ وَرْد", "maɧálle ward", "flower shop, florist", "fc"],
  [14, "w", "مَحَلّ لِعَب", "maɧálle lí3ab", "toy store", "fc"],
  [14, "w", "حَديقِة حَيَوان", "ɧadīqit ɧayawān", "zoo", "fc"],
  [14, "w", "حَديقَة", "ɧadīqa", "park, garden", "wf", "حَدايِق", "ɧadāyiq"],
  [14, "w", "زُحْليقَة", "zuɧlēʔa", "slide", "c", "زَحاليق", "zaɧalīʔ"],
  [14, "w", "أُوبَرا", "ʔúbira", "opera, opera house", "wfdt"],
  [14, "w", "كَباريه", "kabarē", "nightclub, cabaret", "wke", "كَبارِيهات", "kabarehāt"],
  [14, "w", "دِيسْكو", "dísku", "disco, nightclub", "fc"],
  [14, "w", "بار", "bār", "bar, pub", "wf", "بارات", "barāt"],
  [14, "w", "خَمّارَة", "xammāra", "tavern, bar", "w"],
  [14, "w", "كافيه", "kafē", "cafe", "wfd", "كافيهات", "kafehāt"],
  [14, "w", "لوكانْدَة", "lukánda", "inn, cheap hotel", "we"],
  [14, "w", "مَطافي", "maʈāfi", "fire department, firefighters, fire station", "wf"],
  [14, "w", "مَعْبَد يَهودي", "má3bad yahūdi", "synagogue", "fc"],
  [14, "w", "مَدْنَة", "mádna", "minaret", "w", "مَدَن", "mádan"],
  [14, "w", "مَزْلَقان", "mazlaʔān", "railroad crossing", "w", "مَزْلَقانات", "mazlaʔanāt"],
  [14, "w", "مَطَبّ", "maʈább", "speed bump; tricky situation", "wf", "مَطَبّات", "maʈabbāt"],
  [14, "w", "يافْطَة", "yáfʈa", "sign, billboard", "c", "يُفَط", "yúfaʈ"],
  [14, "w", "عَشْوائِيّات", "3ašwaʔiyyāt", "slums, informal housing", "wf"],
  [14, "w", "كومْباوْنْد", "kumbáwnd", "gated community, compound", "c"],
  [14, "w", "شَحّات", "šaɧɧāt", "beggar", "wfd", "شَحّاتين", "šaɧɧatīn"],
  [13, "w", "سْكوتَر", "skūtar", "scooter", "fc"],
  [13, "w", "فِيسْبا", "vísba", "Vespa, scooter", "c"],
  [13, "w", "عَرَبِيَّة كارّو", "3arabiyya kárru", "donkey cart, cart", "fc"],
  [13, "w", "كارِيتَّة", "karítta", "cart, wagon", "c"],
  [13, "w", "تْرولي", "trúlli", "shopping cart, trolley, luggage cart", "c"],
  [13, "w", "نُصّ نَقْل", "nuȿȿe naʔl", "pickup truck", "fc"],
  [13, "w", "تْرِيلّا", "trílla", "semi-truck, trailer truck", "c"],
  [13, "w", "جيب", "žīb", "jeep, SUV", "wfd"],
  [13, "w", "ليموزين", "limuzīn", "limousine, limo", "wf"],
  [13, "w", "عَرَبِيِّة إِسْعاف", "3arabiyyit ʔis3āf", "ambulance", "fc"],
  [13, "w", "عَرَبِيِّة مَطافي", "3arabiyyit maʈāfi", "fire truck, fire engine", "fc"],
  [13, "w", "مَكّوك فَضاء", "makkūk faɖāʔ", "space shuttle, spaceship", "fc"],
  [13, "w", "سَفينِة فَضاء", "safīnit faɖāʔ", "spaceship, spacecraft", "fc"],
  [13, "w", "لَنْش", "lanš", "motorboat, speedboat", "wf", "لَنْشات", "lanšāt"],
  [13, "w", "قارِب", "qārib", "boat, rowboat", "wf", "قَوارِب", "qawārib"],
  [13, "w", "كاياك", "kayāk", "kayak, canoe", "c"],
  [13, "w", "مِعَدِّيَّة", "mi3addiyya", "ferry", "wfd", "مِعَدِّيّات", "mi3addiyyāt"],
  [13, "w", "باخْرَة", "báxra", "steamship, cruise ship", "wfde", "بَواخِر", "bawāxir"],
  [13, "w", "مَرْسَى", "mársa", "dock, marina, anchorage", "wfd", "مَراسي", "marāsi"],
  [13, "w", "هِلْب", "hilb", "anchor", "d"],
  [13, "w", "سُتْرِة نَجاة", "sútrit nagāh", "life jacket, life vest", "fc"],
  [13, "w", "عَوّامَة", "3awwāma", "swim ring, float; houseboat", "fdt", "عَوّامات", "3awwamāt"],
  [13, "w", "باراشوت", "barašūt", "parachute", "c"],
  [13, "w", "مُنْطاد", "munʈād", "hot-air balloon, balloon, airship", "wf"],
  [13, "w", "تْرام", "trām", "tram, streetcar", "wfdt"],
  [13, "w", "مونُورِيل", "munurēl", "monorail", "c"],
  [13, "w", "قَضيب", "ʔaɖīb", "railroad track", "wf", "قُضْبان", "ʔuɖbān"],
  [13, "w", "رَكْنَة", "rákna", "parking space, parking spot", "d"],
  [13, "w", "سايِس", "sāyis", "parking attendant, groom", "wf", "سُيّاس", "suyyās"],
  [13, "w", "دِبْرِياج", "dibriyāž", "clutch", "c"],
  [13, "w", "فِتيس", "vitēs", "gearshift, gear, transmission", "c"],
  [13, "w", "إِسْتِبْن", "ʔistíbn", "spare tire; second choice (slang)", "c"],
  [13, "w", "جَنْط", "ganʈ", "rim, wheel rim", "c", "جُنوط", "gunūʈ"],
  [13, "w", "مَسّاحَة", "massāɧa", "windshield wiper, wiper", "wfd", "مَسّاحات", "massaɧāt"],
  [13, "w", "مِرايِة عَرَبِيَّة", "mirāyit 3arabiyya", "rearview mirror", "c"],
  [13, "w", "فانوس عَرَبِيَّة", "fanūs 3arabiyya", "headlight, taillight", "fc"],
  [13, "w", "عَدّاد", "3addād", "meter, speedometer, counter", "wf", "عَدّادات", "3addadāt"],
  [13, "w", "حِزام أَمان", "ɧizām ʔamān", "seat belt, seatbelt", "fc"],
  [13, "w", "إيرْباج", "ʔer bāg", "airbag, air bag", "c"],
  [13, "w", "بَطَّارِيِّة عَرَبِيَّة", "baʈʈariyyit 3arabiyya", "car battery", "fc"],
  [13, "w", "تانْك بَنْزين", "tank banzīn", "gas tank", "fc"],
  [13, "w", "جاز", "gāz", "diesel, kerosene", "wfdt"],
  [13, "w", "زيت مَوْتور", "zēt mutūr", "engine oil, motor oil", "fc"],
  [13, "w", "جادون", "gadōn", "handlebars", "fc"],
  [13, "w", "عَرَبِيِّة أَطْفال", "3arabiyyit ʔaʈfāl", "stroller, baby carriage", "fc"],
  [13, "w", "عُكّاز", "3ukkāz", "crutch, cane, walking stick", "wf", "عَكاكيز", "3akakīz"],
  [13, "v", "زَمَّر", "zámmar", "to honk", "wf"],
  [13, "v", "رَسَى", "rása", "to dock", "wfd"],
  [9, "w", "فَرّاش", "farrāš", "janitor, office cleaner", "wf", "فَرّاشين", "farrašīn"],
  [9, "w", "مُرَبِّيَّة", "murabbiyya", "nanny, governess", "wf", "مُرَبِّيّات", "murabbiyyāt"],
  [9, "w", "بيبي سيتَر", "bēbi sītar", "babysitter", "fc"],
  [9, "w", "غَفير", "ɣafīr", "watchman, guard", "wf", "غُفَرا", "ɣúfara"],
  [9, "w", "بارْمان", "bārman", "bartender", "c"],
  [9, "w", "سِكِرْتيرَة", "sikirtēra", "secretary", "wf", "سِكِرْتيرات", "sikirterāt"],
  [9, "w", "رِيسِبْشَن", "risíbšan", "reception desk, reception, front desk", "c"],
  [9, "w", "مُوَظَّف اِسْتِقْبال", "muwáʐʐaf istiqbāl", "receptionist, desk clerk", "fc"],
  [9, "w", "حَدّاد", "ɧaddād", "blacksmith", "wfd", "حَدّادين", "ɧaddadīn"],
  [9, "w", "لَحّام", "laɧɧām", "welder", "fc", "لَحّامين", "laɧɧamīn"],
  [9, "w", "نَقّاش", "naʔʔāš", "house painter, painter", "wfdt", "نَقّاشين", "naʔʔašīn"],
  [9, "w", "مِبَيَّض مَحارَة", "mibáyyaɖ maɧāra", "plasterer", "fc"],
  [9, "w", "بَنّا", "bánna", "builder, bricklayer", "wfe", "بَنّايين", "bannayīn"],
  [9, "w", "مُقاوِل", "muqāwil", "contractor", "wf", "مُقاوِلين", "muqawilīn"],
  [9, "w", "سَمَكْري", "samkári", "auto body repairman", "c", "سَمَكْرِيَّة", "samkariyya"],
  [9, "w", "خَيّاطَة", "xayyāʈa", "seamstress, dressmaker", "wf", "خَيّاطات", "xayyaʈāt"],
  [9, "w", "جَزْمَجي", "gazmági", "shoemaker, cobbler", "c", "جَزْمَجِيَّة", "gazmagiyya"],
  [9, "w", "مِنَجِّد", "minággid", "upholsterer", "fc", "مِنَجِّدين", "minaggidīn"],
  [9, "w", "مَراكْبي", "marákbi", "boatman", "wd", "مَراكْبِيَّة", "marakbiyya"],
  [9, "w", "قُبْطان", "qubʈān", "ship captain, skipper", "wf", "قَباطْنَة", "qabáʈna"],
  [9, "w", "مُضيفِة طَيَران", "muɖīfit ʈayarān", "flight attendant, stewardess", "fc", "مُضيفات طَيَران", "muɖifāt ʈayarān"],
  [9, "w", "رائِد فَضاء", "rāʔid faɖāʔ", "astronaut, spaceman", "fc", "رُوّاد فَضاء", "ruwwād faɖāʔ"],
  [9, "w", "كُمْساري", "kumsāri", "ticket collector, conductor", "c", "كُمْسارِيَّة", "kumsariyya"],
  [9, "w", "ضابِط", "ɖābiʈ", "officer, police officer", "wfdt", "ضُبّاط", "ɖubbāʈ"],
  [9, "w", "مُخْبِر", "múxbir", "plainclothes detective, informant", "wf", "مُخْبِرين", "muxbirīn"],
  [9, "w", "عالِم آثار", "3ālim ʔasār", "archaeologist", "fc"],
  [9, "w", "عالِم رِياضِيّات", "3ālim riyaɖiyyāt", "mathematician", "fc"],
  [9, "w", "جُيولوجي", "giyulūži", "geologist", "wf"],
  [9, "w", "أَمين مَكْتَبَة", "ʔamīn maktába", "librarian", "fc"],
  [9, "w", "مُدير مَدْرَسَة", "mudīr madrása", "school principal, headmaster", "fc"],
  [9, "w", "عارْضِة أَزْياء", "3árɖit ʔazyāʔ", "fashion model, supermodel, model", "fc"],
  [9, "w", "رَقّاصَة", "raʔʔāȿa", "dancer, belly dancer", "we", "رَقّاصات", "raʔʔaȿāt"],
  [9, "w", "عازِف", "3āzif", "musician, player (of an instrument)", "wf", "عازْفين", "3azfīn"],
  [9, "w", "طَبّال", "ʈabbāl", "drummer", "fc", "طَبّالين", "ʈabbalīn"],
  [9, "w", "مُتَدَرِّب", "mutadárrib", "trainee, intern", "wf", "مُتَدَرِّبين", "mutadarribīn"],
  [9, "w", "أُوفَرتايْم", "ʔuvartáym", "overtime", "c"],
  [9, "w", "قَبْض", "ʔabɖ", "paycheck, payday", "wfd"],
  [9, "w", "سي في", "sī vī", "resume, CV", "fc"],
  [11, "w", "زُكام", "zukām", "cold, runny nose", "fdt"],
  [11, "w", "إِنْفِلْوَنْزا", "ʔinfilwánza", "flu, influenza", "wfd"],
  [11, "w", "حُمَّى", "ɧúmma", "fever", "wfdt"],
  [11, "w", "إِسْهال", "ʔishāl", "diarrhea", "wfd"],
  [11, "w", "إِمْساك", "ʔimsāk", "constipation; start of the fast", "wf"],
  [11, "w", "تَرْجيع", "targī3", "vomiting, vomit", "wde"],
  [11, "w", "مَغَص", "máɣaȿ", "stomach cramps, colic", "fc"],
  [11, "w", "حُموضَة", "ɧumūɖa", "heartburn, acidity", "fdt"],
  [11, "w", "حَساسِيَّة", "ɧasasiyya", "allergy, sensitivity", "wfdt"],
  [11, "w", "عَنْدُه حَساسِيَّة", "3ándu ɧasasiyya", "to be allergic, allergic", "fc"],
  [11, "w", "جَرَب", "gárab", "scabies", "wfd"],
  [11, "w", "طَفْح جِلْدي", "ʈafɧe gíldi", "rash, skin rash", "fc"],
  [11, "w", "إِكْزيما", "ʔikzíma", "eczema", "fdt"],
  [11, "w", "دِمِّل", "dímmil", "boil, abscess", "c", "دَمامِل", "damāmil"],
  [11, "w", "خُرّاج", "xurrāg", "abscess", "wf", "خَراريج", "xararīg"],
  [11, "w", "قُرْحَة", "qúrɧa", "ulcer, sore", "wfd", "قُرَح", "qúraɧ"],
  [11, "w", "هِرْبِس", "hírbis", "herpes, cold sore", "fc"],
  [11, "w", "جُدَري", "gúdari", "smallpox", "wf"],
  [11, "w", "جُدَري مائي", "gúdari māʔi", "chicken pox, chickenpox", "fc"],
  [11, "w", "حَصْبَة", "ɧáȿba", "measles", "fc"],
  [11, "w", "سُلّ", "sull", "tuberculosis", "wfd"],
  [11, "w", "تيتانوس", "titanūs", "tetanus", "c"],
  [11, "w", "مَلارْيا", "malárya", "malaria", "wf"],
  [11, "w", "كوليرا", "kulíra", "cholera", "wf"],
  [11, "w", "أَنيميا", "ʔanímya", "anemia", "wf"],
  [11, "w", "رَبْو", "rabw", "asthma", "wfdt"],
  [11, "w", "ذَبْحَة", "zábɧa", "heart attack, angina", "wf"],
  [11, "w", "أَزْمِة قَلْبِيَّة", "ʔázma ʔalbiyya", "heart attack", "wfdt"],
  [11, "w", "سَرَطان الثَّدْي", "saraʈān issády", "breast cancer", "fc"],
  [11, "w", "كيماوي", "kimāwi", "chemotherapy, chemical", "wfdte"],
  [11, "w", "زَهايْمَر", "zaháymar", "Alzheimer's", "wf"],
  [11, "w", "مَشْلول", "mašlūl", "paralyzed", "fc"],
  [11, "w", "صَرَع", "ȿára3", "epilepsy", "wf"],
  [11, "w", "إِغْماء", "ʔiɣmāʔ", "fainting", "fc"],
  [11, "w", "دَوّار بَحْر", "duwār baɧr", "seasickness", "fc"],
  [11, "w", "فَقَدان ذاكْرَة", "fuqdān zákra", "amnesia, memory loss", "fc"],
  [11, "w", "كَدْمَة", "kádma", "bruise", "fdt", "كَدَمات", "kadamāt"],
  [11, "w", "خَدْش", "xadš", "scratch", "wfd", "خُدوش", "xudūš"],
  [11, "w", "كَسْر", "kasr", "fracture, broken bone; fraction", "wfd", "كُسور", "kusūr"],
  [11, "w", "اِلْتِواء", "iltiwāʔ", "sprain", "wf"],
  [11, "w", "شَدّ عَضَلي", "šadde 3áɖali", "muscle cramp, muscle strain", "fc"],
  [11, "w", "نَزيف", "nazīf", "bleeding, hemorrhage", "wfdt"],
  [11, "w", "كالّو", "kállu", "callus, corn (on the foot)", "wf"],
  [11, "w", "تَسَمُّم", "tasámmum", "poisoning, food poisoning", "wfdt"],
  [11, "w", "فِطْرِيّات", "fiʈriyyāt", "fungus, fungal infection", "wf"],
  [11, "w", "طُفَيْلِيّات", "ʈufayliyyāt", "parasites, parasite", "wf"],
  [11, "w", "ديدان", "didān", "worms", "wf"],
  [11, "w", "مُضادّ حَيَوي", "muɖādde ɧáyawi", "antibiotic", "fc", "مُضادّات حَيَوِيَّة", "muɖaddāt ɧayawiyya"],
  [11, "w", "بِنْسِلين", "binsilīn", "penicillin", "wf"],
  [11, "w", "مُنَوِّم", "munáwwim", "sleeping pill", "fdt"],
  [11, "w", "مُهَدِّئ", "muháddiʔ", "sedative, tranquilizer", "wfdt", "مُهَدِّئات", "muhaddiʔāt"],
  [11, "w", "مُطَهِّر", "muʈáhhir", "antiseptic, disinfectant", "fc", "مُطَهِّرات", "muʈahhirāt"],
  [11, "w", "بيتادين", "bitadīn", "iodine, Betadine", "c"],
  [11, "w", "كَبْسولَة", "kabsūla", "capsule", "fc", "كَبْسولات", "kabsulāt"],
  [11, "w", "دَوا كُحَّة", "dáwa kúɧɧa", "cough syrup, cough medicine", "fc"],
  [11, "w", "قَطْرَة", "ʔáʈra", "eye drops, drop", "wf", "قَطَرات", "ʔaʈarāt"],
  [11, "w", "بَخّاخَة", "baxxāxa", "inhaler, spray, nasal spray", "fc", "بَخّاخات", "baxxaxāt"],
  [11, "w", "حُقْنَة شَرَجِيَّة", "ɧúʔna šaragiyya", "enema", "fc"],
  [11, "w", "لَبوس", "labūs", "suppository", "c"],
  [11, "w", "سِرِنْجَة", "siringa", "syringe", "we", "سِرِنْجات", "siringāt"],
  [11, "w", "مَحْلول", "maɧlūl", "IV drip, solution, saline", "wf", "مَحاليل", "maɧalīl"],
  [11, "w", "رُباط ضاغِط", "rubāʈ ɖāɣiʈ", "elastic bandage", "fc"],
  [11, "w", "تِرْمومِتْر", "tirmumítr", "thermometer", "c"],
  [11, "w", "نَقّالَة", "naʔʔāla", "stretcher", "wf", "نَقّالات", "naʔʔalāt"],
  [11, "w", "أَشِعَّة", "ʔaší33a", "X-ray, scan; rays", "wfd"],
  [11, "w", "سونار", "sunār", "ultrasound, sonar", "fc"],
  [11, "w", "تَحْليل دَمّ", "taɧlīl damm", "blood test", "fc"],
  [11, "w", "فَصيلِة دَمّ", "faȿīlit damm", "blood type", "fc"],
  [11, "w", "تَبَرُّع بِالدَّم", "tabárru3 bi-ddámm", "blood donation", "fc"],
  [11, "w", "مَشْرَط", "mášraʈ", "scalpel", "fdt", "مَشارِط", "mašāriʈ"],
  [11, "w", "مُسْتَوْصَف", "mustáwȿaf", "clinic, infirmary", "fc"],
  [11, "w", "عِناية مُرَكَّزَة", "3ināya murakkáza", "intensive care", "fc"],
  [11, "w", "تَمْريض", "tamrīɖ", "nursing", "wf"],
  [11, "w", "مُسْعِف", "mús3if", "paramedic, medic", "fc", "مُسْعِفين", "mus3ifīn"],
  [11, "w", "دُكْتور أَطْفال", "duktōr ʔaʈfāl", "pediatrician", "fc"],
  [11, "w", "دايَة", "dāya", "midwife", "wfd", "دايات", "dayāt"],
  [11, "w", "تَقْويم أَسْنان", "taʔwīm ʔasnān", "braces (on teeth), braces", "fc"],
  [11, "w", "طَقْم أَسْنان", "ʈaʔme ʔasnān", "dentures, false teeth", "fc"],
  [11, "w", "حَشْو", "ɧašw", "filling, stuffing", "fc"],
  [11, "w", "تَسَوُّس", "tasáwwus", "tooth decay, cavity", "wf"],
  [11, "w", "عَمَلِيِّة تَجْميل", "3amaliyyit tagmīl", "plastic surgery, cosmetic surgery", "fc"],
  [11, "w", "وِلادَة قَيْصَرِيَّة", "wilāda qayȿariyya", "C-section", "fc"],
  [11, "w", "إِجْهاض", "ʔighāɖ", "abortion, miscarriage", "wf"],
  [11, "w", "طُهور", "ʈuhūr", "circumcision", "wf"],
  [11, "w", "دورَة", "dōra", "period (menstruation); course; cycle", "wfd", "دورات", "dorāt"],
  [11, "w", "أولْوِيز", "ʔulwēz", "sanitary pads, pad", "c"],
  [11, "w", "مَنْع حَمْل", "man3e ɧaml", "birth control", "fc"],
  [11, "w", "تيسْت حَمْل", "tíst ɧaml", "pregnancy test", "c"],
  [11, "w", "بامْبِرْز", "bámbirz", "diaper, diapers", "c"],
  [11, "w", "تيتينَة", "titīna", "pacifier", "c", "تيتينات", "titināt"],
  [11, "w", "عُزْلَة", "3úzla", "isolation", "wf"],
  [11, "w", "حَجْر صِحّي", "ɧagre ȿíɧɧi", "quarantine", "fc"],
  [11, "w", "مُعَدّات طِبِّيَّة", "mu3iddāt ʈibbiyya", "medical equipment", "fc"],
  [11, "v", "دَاخ", "dāx", "to feel dizzy", "c"],
  [11, "v", "اِتْعَدَى", "it3áda", "to catch an infection", "wf"],
  [11, "v", "وِرِم", "wírim", "to swell", "wfd"],
  [23, "w", "كورِة سَلَّة", "kōrit sálla", "basketball", "fc"],
  [23, "w", "كورَة طايْرَة", "kōra ʈáyra", "volleyball", "fc"],
  [23, "w", "كورِة يَد", "kōrit yadd", "handball", "fc"],
  [23, "w", "بينْج بُونْج", "bing bung", "ping-pong, table tennis", "fc"],
  [23, "w", "سْكواش", "skwāš", "squash (sport)", "c"],
  [23, "w", "مُلاكِم", "mulākim", "boxer", "wfdt", "مُلاكْمين", "mulakmīn"],
  [23, "w", "مُصارِع", "muȿāri3", "wrestler", "wfd", "مُصارْعين", "muȿar3īn"],
  [23, "w", "كاراتيه", "karatē", "karate", "fc"],
  [23, "w", "جودو", "žūdu", "judo", "wf"],
  [23, "w", "يوجا", "yōga", "yoga", "wf"],
  [23, "w", "رَفْع أَثْقال", "raf3 ʔasqāl", "weightlifting", "fc"],
  [23, "w", "ماراثون", "marasōn", "marathon", "fc"],
  [23, "w", "خِيَّال", "xayyāl", "horse rider, horseman, jockey", "wfd", "خَيّالَة", "xayyāla"],
  [23, "w", "رُكوب خيل", "rukūb xēl", "horseback riding, horse riding", "fc"],
  [23, "w", "باتيناج", "batināž", "roller skates, skating, ice skating", "c"],
  [23, "w", "سْكيت بورْد", "iskēt bórd", "skateboard", "fc"],
  [23, "w", "رُكوب الأَمْواج", "rukūb ilʔamwāg", "surfing", "fc"],
  [23, "w", "غَطْس", "ɣaʈs", "diving, scuba diving", "wfd"],
  [23, "w", "غَطّاس", "ɣaʈʈās", "diver", "wfdt", "غَطّاسين", "ɣaʈʈasīn"],
  [23, "w", "سْنورْكِل", "snúrkil", "snorkeling", "c"],
  [23, "w", "زَعانِف", "za3ānif", "flippers, fins, fin", "wfdt"],
  [23, "w", "سَبّاح", "sabbāɧ", "swimmer", "wf", "سَبّاحين", "sabbaɧīn"],
  [23, "w", "مُنْقِذ", "múnqiz", "lifeguard", "wf", "مُنْقِذين", "munqizīn"],
  [23, "w", "تَسَلُّق جِبال", "tasálluq gibāl", "mountain climbing, climbing", "fc"],
  [23, "w", "صَنّارَة", "ȿinnāra", "fishing rod, fishing hook", "fdt", "صَنانير", "ȿananīr"],
  [23, "w", "مَضْرَب", "máɖrab", "racket, bat", "wfdt", "مَضارِب", "maɖārib"],
  [23, "w", "صُفّارَة", "ȿuffāra", "whistle, siren", "fc", "صَفافير", "ȿafafīr"],
  [23, "w", "حارِس مَرْمَى", "ɧāris márma", "goalkeeper, goalie", "fc"],
  [23, "w", "كارْت أَصْفَر", "kart ʔáȿfar", "yellow card", "fc"],
  [23, "w", "مُدَرَّجات", "mudarragāt", "stands, bleachers", "wf"],
  [23, "w", "دومينو", "dūminu", "dominoes", "wf"],
  [23, "w", "شايِب", "šāyib", "king (in cards); gray-haired", "wf"],
  [23, "w", "جوكَر", "žūkar", "joker", "fc"],
  [23, "w", "سيجَة", "sīga", "sega (traditional board game)", "c"],
  [23, "w", "كَلِمات مُتَقاطْعَة", "kalimāt mutaqáʈ3a", "crossword puzzle, crossword", "fc"],
  [23, "w", "بولينج", "búling", "bowling", "wf"],
  [23, "w", "بْلاي سْتيشَن", "blāy istēšan", "PlayStation", "wfdt"],
  [23, "w", "فيديو جيمْز", "vidyu gēmz", "video games, video game", "fc"],
  [23, "w", "مُكَعَّبات", "muka33abāt", "blocks, cubes, Lego", "fc"],
  [23, "w", "بِلي", "bíli", "marbles", "wf"],
  [23, "w", "اِسْتِغُمّايَة", "istiɣummāya", "hide and seek", "dt"],
  [23, "w", "كَراسي مُوسيقِيَّة", "karāsi musiqiyya", "musical chairs", "fc"],
  [23, "w", "تْرامبولين", "trambulīn", "trampoline", "c"],
  [23, "w", "فَزّورَة", "fazzūra", "riddle", "c", "فَوازير", "fawazīr"],
  [23, "w", "لوتَري", "lútari", "lottery", "c"],
  [22, "w", "دَرامْز", "dramz", "drums", "we"],
  [22, "w", "رِقّ", "riʔʔ", "tambourine", "wfd"],
  [22, "w", "دُفّ", "duff", "frame drum, tambourine", "wfd"],
  [22, "w", "مِزْمار", "mizmār", "mizmar (folk oboe)", "fc"],
  [22, "w", "ساكْسِفون", "saksifōn", "saxophone", "fc"],
  [22, "w", "تْرُومْبيت", "trumbēt", "trumpet", "w"],
  [22, "w", "أورْج", "ʔurg", "keyboard (music), organ", "c"],
  [22, "w", "أَكُورْدِيون", "ʔakurdiyōn", "accordion", "c"],
  [22, "w", "هارْمونيكا", "harmunīka", "harmonica", "w"],
  [22, "w", "هارْب", "harb", "harp", "wf"],
  [22, "w", "سِمْسِمِيَّة", "simsimiyya", "simsimiyya (Suez lyre)", "c"],
  [22, "w", "صاجات", "ȿagāt", "finger cymbals", "dt"],
  [22, "w", "أوتار", "ʔawtār", "strings", "wf"],
  [22, "w", "نوتَة", "nōta", "notebook, notepad; sheet music", "wfdt", "نُوَت", "núwat"],
  [22, "w", "دي جي", "dī žēy", "DJ", "fc"],
  [22, "w", "راب", "rāb", "rap", "wfd"],
  [22, "w", "رابَر", "rābar", "rapper", "fc"],
  [22, "w", "مُوّال", "mawwāl", "folk vocal song; long story", "wf", "مَواويل", "mawawīl"],
  [22, "w", "شَريط", "širīʈ", "tape, ribbon, strip", "wfd", "شَرايِط", "šarāyiʈ"],
  [22, "w", "تَسْجيل", "tasgīl", "recording, tape recorder, registration", "wf", "تَسْجيلات", "tasgilāt"],
  [22, "w", "باليه", "balē", "ballet", "wfdt"],
  [22, "w", "تَحْطيب", "taɧʈīb", "stick dance, stick fighting", "w"],
  [22, "w", "زَغْروطَة", "zaɣrūʈa", "ululation (joyful trill)", "c", "زَغاريط", "zaɣarīʈ"],
  [22, "v", "زَغْرَط", "záɣraʈ", "to ululate", "c"],
  [22, "v", "دَنْدِن", "dándin", "to hum", "fdt"],
  [12, "w", "بْرينْتَر", "brintar", "printer", "c"],
  [12, "w", "طابْعَة", "ʈāb3a", "printer", "wf"],
  [12, "w", "تابْلِت", "táblit", "tablet", "fc"],
  [12, "w", "هارْد", "hārd", "hard disk, hard drive", "wfde"],
  [12, "w", "فْلاشَة", "flāša", "flash drive, USB stick, memory stick", "c"],
  [12, "w", "مايك", "māyk", "microphone, mic", "wfd"],
  [12, "w", "إيرْبُودْز", "ʔer búdz", "wireless earbuds, AirPods", "c"],
  [12, "w", "واي فاي", "wāy fāy", "Wi-Fi", "fc"],
  [12, "w", "إيمُوجي", "ʔimúži", "emoji", "c"],
  [12, "w", "بْلوك", "blok", "block (on social media)", "wfdt"],
  [12, "w", "مَسِدْج", "másidž", "text message, message", "c", "مَسِدْجات", "masidžāt"],
  [12, "w", "هاشْتاج", "haštāg", "hashtag", "fc"],
  [12, "w", "فِلاش", "flāš", "flash", "wf"],
  [12, "w", "ترايبود", "trāybod", "tripod", "c"],
  [12, "w", "بْروجِكْتور", "bružiktōr", "projector", "c"],
  [12, "w", "داتا شو", "dāta šo", "projector, slide projector", "fc"],
  [12, "w", "داتا", "dāta", "data", "wfe"],
  [12, "w", "كارْت شَحْن", "karte šaɧn", "top-up card", "fc"],
  [12, "w", "سيم كارْد", "sīm kard", "SIM card", "fc"],
  [12, "w", "أَنْسِر ماشين", "ʔánsar mašīn", "answering machine", "c"],
  [12, "w", "دَليل تِليفونات", "dalīl tilifunāt", "phone book, telephone book", "fc"],
  [12, "w", "سَنْتِرال", "sintrāl", "telephone exchange, switchboard", "wf"],
  [12, "w", "لاسِلْكي", "lāsílki", "walkie-talkie, wireless", "wf"],
  [12, "w", "جي بي إس", "žī bī ʔís", "GPS", "fc"],
  [12, "w", "طُرُمْبَة", "ʈurúmba", "pump", "c", "طُرُمْبات", "ʈurumbāt"],
  [12, "w", "مَغْناطيس", "maɣnaʈīs", "magnet", "wf"],
  [12, "w", "مُنْظار", "munʐār", "binoculars, telescope; medical scope", "fc"],
  [12, "w", "عَدَسَة مُكَبِّرَة", "3ádasa mukabbíra", "magnifying glass", "fc"],
  [12, "w", "إِنْذار", "ʔinzār", "alarm, warning", "wfd", "إِنْذارات", "ʔinzarāt"],
  [12, "w", "كَاميرات مُراقْبَة", "kamirāt muráʔba", "security cameras, surveillance", "fc"],
  [12, "w", "بارْكود", "barkōd", "barcode, bar code", "fc"],
  [12, "w", "زِرّ", "zirr", "button (on a device)", "wf", "أَزْرار", "ʔazrār"],
  [12, "v", "هَنِّج", "hánnig", "to freeze (of a device)", "c"],
  [12, "v", "بَرْمِج", "bármig", "to program", "wf"],
  [18, "w", "بَرّايَة", "barrāya", "pencil sharpener, sharpener", "fc", "بَرّايات", "barrayāt"],
  [18, "w", "مَقْلَمَة", "maʔláma", "pencil case", "d", "مَقالِم", "maʔālim"],
  [18, "w", "خَرّامَة", "xarrāma", "hole punch", "c"],
  [18, "w", "مِشْبَك وَرَق", "mášbak wáraʔ", "paper clip", "fc"],
  [18, "w", "كِلِبْس", "kilíbs", "paper clip, clip, binder clip", "c"],
  [18, "w", "صَمْغ", "ȿamɣ", "glue", "wf"],
  [18, "w", "أَلْوان", "ʔalwān", "colors, colored pencils, crayons", "wfdt"],
  [18, "w", "هايْلايتَر", "haylāytar", "highlighter, marker", "c"],
  [18, "w", "قَلَم حِبْر", "ʔálam ɧibr", "fountain pen", "wfdt"],
  [18, "w", "أَجِنْدَة", "ʔažínda", "planner, diary, agenda", "wf", "أَجِنْدات", "ʔažindāt"],
  [18, "w", "دوسيه", "dusē", "folder, binder, file", "c", "دوسيهات", "dusehāt"],
  [18, "w", "مَوْسوعَة", "mawsū3a", "encyclopedia", "wf", "مَوْسوعات", "mawsu3āt"],
  [18, "w", "بْروشور", "brušūr", "brochure, pamphlet", "c", "بْروشورات", "brušurāt"],
  [18, "w", "كَتَالوج", "katalōg", "catalog, manual", "fc", "كَتالوجات", "katalogāt"],
  [18, "w", "مَخْطوطَة", "maxʈūʈa", "manuscript", "wf", "مَخْطوطات", "maxʈuʈāt"],
  [18, "w", "بَرْدي", "bárdi", "papyrus", "wfdt"],
  [18, "w", "أَطْلَس", "ʔáʈlas", "atlas", "wf"],
  [18, "w", "اِسْتِمارَة", "istimāra", "form, application form", "fc", "اِسْتِمارات", "istimarāt"],
  [18, "w", "خِتْم", "xitm", "stamp, seal", "wfd", "أَخْتام", "ʔaxtām"],
  [18, "w", "وَرَق هَدايا", "wáraʔ hadāya", "wrapping paper, gift wrap", "fc"],
  [18, "w", "كارْت", "kart", "card, business card", "wfdt", "كُروت", "kurūt"],
  [18, "w", "كَتَر", "kátar", "box cutter, utility knife", "wfde"],
  [18, "w", "أُورِيجامي", "ʔurigámi", "origami", "c"],
  [10, "w", "مَدْرَسَة داخْلي", "madrása dáxli", "boarding school", "fc"],
  [10, "w", "مَدْرَسَة حُكومي", "madrása ɧukūmi", "public school", "fc"],
  [10, "w", "مَدْرَسَة خاصَّة", "madrása xáȿȿa", "private school", "fc"],
  [10, "w", "سَكَن جامْعي", "sákan gám3i", "dormitory, dorm", "fc"],
  [10, "w", "كانْتين", "kantīn", "cafeteria, school snack shop", "c"],
  [10, "w", "تَخْتَة", "táxta", "school desk", "c", "تُخَت", "túxat"],
  [10, "w", "ناظِر", "nāʐir", "headmaster, principal", "wf", "نُظّار", "nuʐʐār"],
  [10, "w", "دَرْس خُصوصي", "darse xuȿūȿi", "private lesson, tutoring", "fc"],
  [10, "w", "بِرِيزِنْتيشَن", "brizintēšan", "presentation", "c"],
  [10, "w", "شَهادِة تَخَرُّج", "šahādit taxárrug", "diploma, degree", "fc"],
  [10, "w", "حَفْلِة تَخَرُّج", "ɧáflit taxárrug", "graduation party, graduation ceremony", "fc"],
  [10, "w", "غِشّ", "ɣišš", "cheating, fraud", "wf"],
  [10, "w", "ضَرْب", "ɖarb", "multiplication; hitting, beating", "wfdt"],
  [10, "w", "طَرْح", "ʈarɧ", "subtraction", "wf"],
  [10, "w", "قِسْمَة", "ʔísma", "division; fate", "wf"],
  [10, "w", "جَدْوَل الضَّرْب", "gádwal iɖɖárb", "multiplication table", "fc"],
  [10, "w", "رَسْم بَياني", "rasme bayāni", "graph, chart", "fc"],
  [10, "w", "هَرَم", "háram", "pyramid", "wfdt", "أَهْرامات", "ʔahramāt"],
  [10, "w", "بُرْجَل", "bárgal", "compass (for drawing circles)", "wfd", "بَراجِل", "barāgil"],
  [10, "w", "مَنْقَلَة", "manʔála", "protractor", "c", "مَناقِل", "manāʔil"],
  [10, "v", "شَطَب", "šáʈab", "to cross out", "wf"],
  [30, "w", "مَدْفَع", "mádfa3", "cannon, artillery", "wf", "مَدافِع", "madāfi3"],
  [30, "w", "رَشّاش", "raššāš", "machine gun; sprinkler", "wfd", "رَشّاشات", "raššašāt"],
  [30, "w", "طَبَنْجَة", "ʈabánga", "pistol, handgun, revolver", "k", "طَبَنْجات", "ʈabangāt"],
  [30, "w", "ذَخيرَة", "zaxīra", "ammunition", "wf"],
  [30, "w", "بارود", "barūd", "gunpowder", "wf"],
  [30, "w", "دينامِيت", "dinamīt", "dynamite", "wfdt"],
  [30, "w", "غاز مُسيل لِلدُّموع", "ɣāz musīl li-ddumū3", "tear gas", "fc"],
  [30, "w", "مَطْوَة", "máʈwa", "pocket knife, switchblade", "dt", "مَطاوي", "maʈāwi"],
  [30, "w", "رُمْح", "rumɧ", "spear, lance", "wfdt", "رِماح", "rimāɧ"],
  [30, "w", "نِبْلَة", "níbla", "slingshot", "c", "نِبَل", "níbal"],
  [30, "w", "كُرْباج", "kurbāg", "whip", "wdte", "كَرابيج", "karabīg"],
  [30, "w", "شومَة", "šūma", "club, heavy stick", "dt", "شُوَم", "šúwam"],
  [30, "w", "عَصايَة", "3aȿāya", "stick, cane", "wdte", "عِصْيان", "3iȿyān"],
  [30, "w", "كَلَبْشات", "kalabšāt", "handcuffs", "dt"],
  [30, "w", "سَتْرَة واقْيَة", "sútra wáqya", "bulletproof vest, body armor", "fc"],
  [30, "w", "مُجَنَّد", "mugánnad", "conscript, recruit", "wf", "مُجَنَّدين", "mugannadīn"],
  [30, "w", "تَجْنيد", "tagnīd", "conscription, draft, military service", "wf"],
  [30, "w", "مُعَسْكَر", "mu3áskar", "camp, military camp", "wf", "مُعَسْكَرات", "mu3askarāt"],
  [30, "w", "خَنْدَق", "xándaq", "trench, moat", "wf", "خَنادِق", "xanādiq"],
  [30, "w", "تَفْجير", "tafgīr", "bombing, explosion", "wf", "تَفْجيرات", "tafgirāt"],
  [30, "w", "غارَة", "ɣāra", "raid, air raid", "wfdt", "غارات", "ɣarāt"],
  [30, "w", "سارِي", "sāri", "flagpole, mast", "wf"],
  [26, "w", "مُهَرِّب", "muhárrib", "smuggler", "fd", "مُهَرِّبين", "muharribīn"],
  [26, "w", "تاجِر مُخَدَّرات", "tāgir muxaddarāt", "drug dealer", "fc", "تُجّار مُخَدَّرات", "tuggār muxaddarāt"],
  [26, "w", "سَفّاح", "saffāɧ", "serial killer, butcher", "wf"],
  [26, "w", "مُغْتَصِب", "muɣtáȿib", "rapist", "wf", "مُغْتَصِبين", "muɣtaȿibīn"],
  [26, "w", "قُرْصان", "qurȿān", "pirate", "fc", "قَراصْنَة", "qaráȿna"],
  [26, "w", "سَجّان", "saggān", "jailer, prison guard", "fc"],
  [26, "w", "مُتَّهَم", "muttáham", "defendant, accused, suspect", "wfdt", "مُتَّهَمين", "muttahamīn"],
  [26, "w", "مَشْرَحَة", "mašráɧa", "morgue", "fd"],
  [26, "w", "فِدْيَة", "fídya", "ransom", "wf"],
  [26, "w", "اِبْتِزاز", "ibtizāz", "blackmail, extortion", "wfdt"],
  [26, "w", "مَشْنَقَة", "mašnáʔa", "gallows, noose", "fdt", "مَشانِق", "mašāniʔ"],
  [26, "w", "بَراءَة", "barāʔa", "innocence, acquittal", "wfd"],
  [26, "w", "إِذْن تَفْتيش", "ʔizne taftīš", "search warrant", "fc"],
  [26, "w", "أَمْر ضَبْط", "ʔamre ɖabʈ", "arrest warrant", "fc"],
  [26, "w", "بَلاغ", "balāɣ", "police report, complaint", "wf", "بَلاغات", "balaɣāt"],
  [26, "w", "إِصْلاحِيَّة", "ʔiȿlaɧiyya", "juvenile detention, reform school", "wf"],
  [26, "w", "بانْجو", "bángu", "marijuana, weed", "fk"],
  [26, "v", "رَشَى", "ráša", "to bribe", "wfd"],
  [26, "v", "زَوَّر", "záwwar", "to forge", "wfd"],
  [26, "v", "شَنَق", "šánaʔ", "to hang (execute)", "wfdt"],
  [26, "v", "طَعَن", "ʈá3an", "to stab", "wf"],
  [26, "v", "غَزّ", "ɣazz", "to stab, prick", "wfd"],
  [42, "w", "عين مَيَّة", "3ēn máyya", "spring (water)", "fc"],
  [42, "w", "بير", "bīr", "well", "wfdtk", "آبار", "ʔabār"],
  [42, "w", "تَيّار", "tayyār", "current, trend", "wfdt", "تَيّارات", "tayyarāt"],
  [42, "w", "مَغارَة", "maɣāra", "cave, grotto", "wf", "مَغارات", "maɣarāt"],
  [42, "w", "تِسونامي", "tsunāmi", "tsunami", "wf"],
  [42, "w", "سيل", "sēl", "flash flood, torrent", "wf", "سُيول", "suyūl"],
  [42, "w", "غاز", "ɣāz", "gas", "wfd", "غازات", "ɣazāt"],
  [42, "w", "أَلومِنْيوم", "ʔaluminyūm", "aluminum", "wf"],
  [42, "w", "صَفيح", "ȿafīɧ", "tin", "fd"],
  [42, "w", "صَدا", "ȿáda", "rust", "wfd"],
  [42, "w", "زِنْك", "zink", "zinc", "wf"],
  [42, "w", "زِئْبَق", "zíʔbaʔ", "mercury", "wf"],
  [42, "w", "كَرْبون", "karbōn", "carbon", "wf"],
  [42, "w", "أَمونْيا", "ʔammúnya", "ammonia", "fc"],
  [42, "w", "بْلاسْتيك", "bilástik", "plastic", "wfk"],
  [42, "w", "شَمْع", "šam3", "wax, candles", "wf"],
  [42, "w", "فُخّار", "fuxxār", "pottery", "wf"],
  [42, "w", "أُوزون", "ʔuzōn", "ozone", "fc"],
  [42, "w", "كويكِب", "kuwēkib", "asteroid", "fdt"],
  [42, "w", "المِرّيخ", "ilmarrīx", "Mars", "wfdt"],
  [42, "w", "الزُّهْرَة", "izzúhara", "Venus", "wfdt"],
  [42, "w", "المُشْتَرَى", "ilmuštára", "Jupiter", "wfdt"],
  [42, "w", "زُحَل", "zúɧal", "Saturn", "wf"],
  [42, "w", "عُطارِد", "3uʈārid", "Mercury (planet)", "wf"],
  [42, "w", "كُسوف", "kusūf", "solar eclipse, eclipse", "wfd"],
  [42, "w", "خُسوف", "xusūf", "lunar eclipse", "wf"],
  [42, "w", "هِلال", "hilāl", "crescent moon, crescent", "wf"],
  [42, "w", "بَدْر", "badr", "full moon", "wfd"],
  [42, "w", "كُرَة أَرْضِيَّة", "kúra ʔarɖiyya", "globe", "fc"],
  [43, "w", "خَماسين", "xamasīn", "khamasin (hot sandstorm winds)", "c"],
  [43, "w", "مُكَعَّب تَلْج", "muká33ab talg", "ice cube", "fc", "مُكَعَّبات تَلْج", "muka33abāt talg"],
  [43, "w", "جَليد", "galīd", "ice, frost", "wfd"],
  [43, "w", "سَقْعَة", "sáʔ3a", "cold weather, chill", "c"],
  [29, "w", "مِحْرات", "miɧrāt", "plow", "c", "مَحاريت", "maɧarīt"],
  [29, "w", "ساقْيَة", "sáʔya", "waterwheel", "wf", "سَواقي", "sawāʔi"],
  [29, "w", "شادوف", "šadūf", "shadoof (water lifting pole)", "wk"],
  [29, "w", "سِباخ", "sibāx", "manure", "c"],
  [29, "w", "رَوْث", "raws", "dung, manure", "wf"],
  [29, "w", "مِنْجَل", "mángal", "sickle", "wfd", "مَناجِل", "manāgil"],
  [29, "w", "رَيّ", "rayy", "irrigation", "wf"],
  [29, "w", "فَدّان", "faddān", "feddan (about an acre), acre", "wf", "فَدادين", "fadadīn"],
  [29, "w", "أَصيص", "ʔaȿīȿ", "flowerpot, planter", "c"],
  [29, "w", "فَزّاعَة", "fazzā3a", "scarecrow", "fc"],
  [29, "w", "حَطَب", "ɧáʈab", "firewood", "wfd"],
  [37, "w", "جَهَنَّم", "gahánnam", "hell", "wfdt"],
  [37, "w", "أَبونا", "ʔabūna", "Father (priest)", "wfdt"],
  [37, "w", "حاخام", "ɧaxām", "rabbi", "wf", "حاخامات", "ɧaxamāt"],
  [37, "w", "شيخ", "šēx", "sheikh", "wfdt", "شُيوخ", "šuyūx"],
  [37, "w", "مُؤَذِّن", "muʔázzin", "muezzin", "wf"],
  [37, "w", "سِبْحَة", "síbɧa", "prayer beads, rosary", "fc", "سِبَح", "síbaɧ"],
  [37, "w", "سَجّادِة صَلا", "siggādit ȿála", "prayer rug", "fc"],
  [37, "w", "زَكاة", "zakāh", "zakat (alms)", "wf"],
  [37, "w", "صَنَم", "ȿánam", "idol", "wf", "أَصْنام", "ʔaȿnām"],
  [37, "w", "مَوْلِد", "mūlid", "moulid (saint's festival)", "wf", "مَوالِد", "mawālid"],
  [37, "w", "شَجَرِة كْريسْماس", "šágarit kirismās", "Christmas tree", "fc"],
  [37, "w", "بابا نويل", "bāba nuwēl", "Santa Claus", "fc"],
  [37, "w", "كَفَن", "káfan", "shroud", "wfd", "أَكْفان", "ʔakfān"],
  [37, "w", "نَعْش", "na3š", "coffin", "wfdt", "نُعوش", "nu3ūš"],
  [37, "w", "عَزا", "3áza", "condolences, wake, funeral gathering", "wfdte"],
  [37, "w", "بُخور", "buxūr", "incense", "wfdt"],
  [37, "w", "خَرَزَة زَرْقا", "xáraza zárʔa", "blue bead (against the evil eye)", "fc"],
  [37, "w", "عَرّافَة", "3arrāfa", "fortune teller", "fc"],
  [37, "w", "تارُوت", "tarōt", "tarot", "fdt"],
  [37, "w", "أَبْراج", "ʔabrāg", "zodiac signs, horoscope, towers", "wfdt"],
  [37, "w", "حَظَّك اليوم", "ɧáʐʐak ilyōm", "horoscope", "wfdte"],
  [40, "w", "مَسَلَّة", "misálla", "obelisk", "wf", "مَسَلّات", "misallāt"],
  [40, "w", "هيروغْليفي", "hiruɣlīfi", "hieroglyphic, hieroglyphs", "wdte"],
  [40, "w", "جُعْران", "gu3rān", "scarab", "dt", "جَعارين", "ga3arīn"],
  [40, "w", "آثار", "ʔasār", "antiquities, monuments, ruins, artifacts", "wfd"],
  [40, "w", "مُرْشِد سِياحي", "múršid siyāɧi", "tour guide", "fc"],
  [40, "w", "مَعَسِّل", "mi3ássil", "flavored hookah tobacco", "c"],
  [40, "w", "صَعيدي", "ȿi3īdi", "Upper Egyptian, from Upper Egypt", "wfe", "صَعايْدَة", "ȿa3áyda"],
  [40, "w", "نوبي", "nūbi", "Nubian", "wf"],
  [40, "w", "بَدَوي", "bádawi", "Bedouin", "wf", "بَدو", "badw"],
  [40, "w", "خَواجَة", "xawāga", "foreigner, Westerner", "wfe", "خَواجات", "xawagāt"],
  [2, "w", "سِتّ بيت", "sitte bēt", "housewife", "fc", "سِتّات بيوت", "sittāt biyūt"],
  [2, "w", "رَبّ أُسْرَة", "rabb ʔúsra", "head of the family", "fc"],
  [2, "w", "وَصِيفَة", "waȿīfa", "bridesmaid", "wf"],
  [2, "w", "وَصي", "wáȿi", "guardian", "wfd"],
  [2, "w", "عَزّابي", "3azzābi", "bachelor, single man", "c", "عُزّاب", "3uzzāb"],
  [2, "w", "بوكيه وَرْد", "bukē ward", "bouquet", "fc", "بوكيهات وَرْد", "bukehāt ward"],
  [2, "w", "تورْتَة", "túrta", "cake, birthday cake, wedding cake", "dt", "تُوَرْت", "túrat"],
  [2, "w", "دَعْوَة", "dá3wa", "invitation; lawsuit; prayer", "wfd", "دَعَوات", "da3awāt"],
  [2, "w", "زينَة", "zīna", "decorations, ornament", "wfd"],
  [2, "w", "كونْفيتّي", "kunfítti", "confetti", "c"],
  [2, "w", "ألعاب نارِيَّة", "ʔal3āb nariyya", "fireworks", "fc"],
  [2, "w", "بُمْب", "bumb", "firecrackers", "wde"],
  [3, "w", "بويْ فْرينْد", "bōy frend", "boyfriend", "fc"],
  [3, "w", "جيرْل فْرينْد", "gírl frend", "girlfriend", "fc"],
  [3, "w", "رومانْسي", "rumánsi", "romantic", "wf"],
  [24, "w", "شَنْطِة سَفَر", "šánʈit sáfar", "suitcase, travel bag, luggage", "fc", "شُنَط سَفَر", "šúnaʈ sáfar"],
  [24, "w", "تَأْشيرَة", "taʔšīra", "visa", "wf", "تَأْشيرات", "taʔširāt"],
  [24, "w", "صالِة وُصول", "ȿālit wuȿūl", "arrivals hall", "fc"],
  [24, "w", "صالِة سَفَر", "ȿālit sáfar", "departures hall, airport terminal", "fc"],
  [24, "w", "شِبّاك تَذاكِر", "šibbāk tazākir", "ticket office, box office", "fc"],
  [24, "w", "كُروز", "krūz", "cruise", "wf"],
  [24, "w", "شاليه", "šalē", "chalet, beach house", "fc", "شاليهات", "šalehāt"],
  [24, "w", "هوسْتيل", "hústil", "hostel, guesthouse", "c"],
  [24, "w", "مُوتيل", "mutēl", "motel", "fc"],
  [24, "w", "رِيزورْت", "rizórt", "resort", "c"],
  [24, "w", "قَرْيَة سِياحِيَّة", "qárya siyaɧiyya", "resort, tourist village", "fc"],
  [24, "w", "تَخْييم", "taxyīm", "camping", "fc"],
  [24, "w", "كيس نوم", "kīs nōm", "sleeping bag", "c"],
  [24, "w", "هاند باج", "hand bāg", "carry-on bag, hand luggage", "fc"],
  [24, "w", "سوفِنير", "suvinīr", "souvenir", "c"],
  [24, "w", "تَذْكار", "tizkār", "souvenir, memento", "wf", "تَذْكارات", "tizkarāt"],
  [24, "w", "دَليل سِياحي", "dalīl siyāɧi", "guidebook", "fc"],
  [24, "w", "سَفاري", "safāri", "safari", "fdt"],
  [24, "w", "قُمْرَة", "qúmra", "ship cabin, cabin", "wf"],
  [24, "w", "شيزْلونْج", "šizlúng", "beach chair, sun lounger, lounge chair", "c"],
  [24, "w", "شَمْسِيِّة بَحْر", "šamsiyyit baɧr", "beach umbrella", "fc"],
  [27, "w", "بَنْكْنوت", "banknōt", "banknotes, paper money", "c"],
  [27, "w", "دَفْتَر شيكات", "dáftar šikāt", "checkbook", "fk"],
  [27, "w", "كِرِيدِت كارْد", "krídit kard", "credit card", "c"],
  [27, "w", "ماكينِة سَحْب", "makánit saɧb", "ATM, cash machine", "fc"],
  [27, "w", "إي تي إم", "ʔēy tī ʔém", "ATM, cash machine", "fk"],
  [27, "w", "حَصّالَة", "ɧaȿȿāla", "piggy bank, coin bank", "c", "حَصّالات", "ɧaȿȿalāt"],
  [27, "w", "وَصْل", "waȿl", "receipt", "wfd", "وُصولات", "wuȿulāt"],
  [27, "w", "إِيصال", "ʔiȿāl", "receipt", "fd", "إيصالات", "ʔiȿalāt"],
  [27, "w", "سُلْفَة", "súlfa", "loan, advance", "wfe", "سُلَف", "súlaf"],
  [27, "w", "سَنْت", "sint", "cent", "wfdt"],
  [27, "w", "سَبيكَة", "sabīka", "gold bar, ingot", "wf", "سَبايِك", "sabāyik"],
  [19, "w", "أُوفَر", "ʔuffar", "special offer, deal", "wfd"],
  [19, "w", "بْروفَة", "brōva", "fitting room; rehearsal", "fdt", "بْروفات", "brovāt"],
  [19, "w", "أوضِة قِياس", "ʔōɖit ʔiyās", "fitting room, dressing room", "c"],
  [19, "w", "قايْمِة أَسْعار", "ʔáymit ʔas3ār", "price list", "fc"],
  [19, "w", "مانيكان", "manikān", "mannequin", "c"],
  [19, "w", "سُوق السَّمَك", "sūʔ issámak", "fish market", "fc"],
  [19, "w", "خان", "xān", "bazaar, inn", "wf"],
  [19, "w", "بازار", "bazār", "bazaar, souvenir shop", "fdt", "بازارات", "bazarāt"],
  [19, "w", "أونْلايْن", "ʔonláyn", "online", "wfe"],
  [20, "w", "تيك أَوَاي", "tēk ʔawāy", "takeaway, takeout, to go", "fc"],
  [20, "w", "فاتِح شَهِيَّة", "fātiɧ šahiyya", "appetizer, appetizers", "fc"],
  [20, "w", "طَبَق رَئيسي", "ʈábaʔ raʔīsi", "main course", "fc"],
  [20, "w", "كُنْتاكي", "kintāki", "fried chicken, KFC", "wf"],
  [20, "w", "مَشاوي", "mašāwi", "grilled meat, grill", "c"],
  [20, "w", "مَشْوِيَّات", "mašwiyyāt", "grilled meats", "fc"],
  [20, "w", "شَوّايَة", "šawwāya", "grill, barbecue", "fc", "شَوّايات", "šawwayāt"],
  [20, "w", "باربِكيو", "bārbikyu", "barbecue", "c"],
  [21, "w", "فيب", "vēb", "vape", "fc"],
  [21, "w", "سيجارَة إِلِكْتِرونِيَّة", "sigāra iliktruniyya", "e-cigarette", "fc"],
  [21, "w", "سْبا", "sba", "spa", "wfd"],
  [21, "w", "ساونا", "sáwna", "sauna", "fc"],
  [21, "w", "كوميدْيا", "kumídya", "comedy", "wf"],
  [21, "w", "وَثائِقي", "wasāʔiqi", "documentary", "wf"],
  [21, "w", "تْريلَر", "trēlar", "trailer (movie)", "c"],
  [21, "w", "نِجْم سِينِما", "nigme sínima", "movie star, film star", "fc", "نُجوم سينِما", "nugūm sínima"],
  [21, "w", "كَواليس", "kawalīs", "backstage, behind the scenes", "wfd"],
  [21, "w", "مَسْرَح عَرايِس", "másraɧ 3arāyis", "puppet show, puppet theater", "fc"],
  [21, "w", "تَلْوين", "talwīn", "coloring", "fc"],
  [25, "w", "دوق", "dūq", "duke", "wfk"],
  [25, "w", "قُنْصُل", "qúnȿul", "consul", "wf", "قَناصِل", "qanāȿil"],
  [25, "w", "قُنْصُلِيَّة", "qunȿuliyya", "consulate", "wf", "قُنْصُلِيّات", "qunȿuliyyāt"],
  [25, "w", "مَجْلِس الشُّيوخ", "máglis iššuyūx", "senate", "fc"],
  [25, "w", "صَنْدوق اِنْتِخابات", "ȿandūʔ intixabāt", "ballot box", "fc"],
  [25, "w", "شَغَب", "šáɣab", "riot", "wf"],
  [25, "w", "بِطاقَة شَخْصِيَّة", "biʈāʔa šaxȿiyya", "ID card, identity card, ID", "fc"],
  [25, "w", "شِهادِة ميلاد", "šihādit milād", "birth certificate", "fc"],
  [25, "w", "شِهادِة وَفاة", "šihādit wafāh", "death certificate", "fc"],
  [32, "w", "كَسوف", "kusūf", "shyness, embarrassment", "wfd"],
  [32, "w", "مَرْعوب", "mar3ūb", "terrified", "wfdte", "مَرْعوبين", "mar3ubīn"],
  [32, "w", "مَخْضوض", "maxɖūɖ", "startled, frightened", "d", "مَخْضوضين", "maxɖuɖīn"],
  [32, "w", "مَقْهور", "maʔhūr", "heartbroken, oppressed", "wfe"],
  [33, "w", "غَريب الأَطْوار", "ɣarīb ilʔaʈwār", "weirdo, eccentric", "fc"],
  [33, "w", "لِئيم", "laʔīm", "sly, mean, cunning", "fc", "لُؤَما", "lúʔama"],
  [33, "w", "خَبيث", "xabīs", "malicious, wicked", "wf"],
  [33, "w", "أَهْبَل", "ʔáhbal", "silly, fool, foolish", "fc", "هُبْل", "hubl"],
  [33, "w", "أَحْمَق", "ʔáɧmaq", "fool, idiot", "wf"],
  [33, "w", "خِرِع", "xíri3", "wimp, weakling", "c"],
  [33, "w", "ناضِج", "nāɖig", "mature, ripe", "wf"],
  [33, "w", "حِشَري", "ɧášari", "nosy, meddlesome", "fc", "حِشَرِيّين", "ɧašariyyīn"],
  [33, "w", "شَهْم", "šahm", "gallant, chivalrous", "wfd"],
  [33, "w", "أَليف", "ʔalīf", "tame, friendly (of animals)", "wf"],
  [33, "w", "مُتَوَحِّش", "mutawáɧɧiš", "savage, brutal, wild", "wf"],
  [57, "w", "لَزِق", "lázzaʔ", "sticky", "d"],
  [57, "w", "مَليان طين", "malyān ʈīn", "muddy", "fc"],
  [57, "w", "حافي", "ɧāfi", "barefoot", "wfdt", "حافْيين", "ɧafyīn"],
  [57, "w", "حامِض", "ɧāmiɖ", "sour, acidic", "wf"],
  [57, "w", "لاسِع", "lāsi3", "burning hot, scorching; crazy (slang)", "c"],
  [57, "w", "عَفَن", "3áfan", "mold, rot", "fdt"],
  [57, "w", "مِصَدِّي", "miȿáddi", "rusty", "dt"],
  [57, "w", "مَشْروخ", "mašrūx", "cracked", "c"],
  [57, "w", "مَقْطوع", "maʔʈū3", "cut off, torn, out of stock", "wfd"],
  [57, "w", "مُصَغَّر", "muȿáɣɣar", "miniature", "wfd"],
  [57, "w", "مِقَلِّم", "miʔállim", "striped", "d"],
  [57, "w", "خارِق", "xāriq", "supernatural, extraordinary", "wfd"],
  [57, "w", "بِلاسْتيكي", "bilastīki", "plastic (adjective)", "fc"],
  [57, "w", "خَشَبي", "xášabi", "wooden", "wf"],
  [57, "w", "مَلَكي", "málaki", "royal, regal", "wf"],
  [57, "w", "تَحْت الأَرْض", "taɧt ilʔárɖ", "underground", "wfdt"],
  [57, "w", "غَرْقان", "ɣarʔān", "drowning, soaked", "wde", "غَرْقانين", "ɣarʔanīn"],
  [57, "w", "فاقِد الوَعْي", "fāqid ilwá3y", "unconscious", "fc"],
  [56, "v", "شَحَت", "šáɧat", "to beg", "c"],
  [56, "v", "رَكَع", "ráka3", "to kneel, bow", "wfdt"],
  [56, "v", "حَبَى", "ɧába", "to crawl (of a baby)", "wfde"],
  [56, "v", "اِتْسَلِّل", "itsállil", "to sneak", "wfe"],
  [56, "v", "اِتْسَحَّب", "itsáɧɧab", "to sneak, tiptoe", "wde"],
  [56, "v", "اِتْكَعْبِل", "itká3bil", "to trip, stumble", "d"],
  [56, "v", "دَحْرَج", "dáɧrag", "to roll", "fk"],
  [56, "v", "رَجّ", "ragg", "to shake (a bottle)", "wfdt"],
  [56, "v", "حَدَف", "ɧádaf", "to throw, toss", "c"],
  [56, "v", "قَرَص", "ʔáraȿ", "to pinch, sting, bite (of an insect)", "wfdk"],
  [56, "v", "زَغْزَغ", "záɣzaɣ", "to tickle", "c"],
  [56, "v", "دَعَك", "dá3ak", "to rub, scrub", "fdt"],
  [56, "v", "كَبَس", "kábas", "to press, push down", "fc"],
  [56, "v", "سَحَق", "sáɧaʔ", "to crush", "wf"],
  [56, "v", "هَرَس", "háras", "to mash, crush", "c"],
  [56, "v", "دَاس", "dās", "to step on, press; run over", "wfdt"],
  [56, "v", "حَطَّم", "ɧáʈʈam", "to smash, destroy", "wfd"],
  [56, "v", "شَرَخ", "šárax", "to crack", "fd"],
  [56, "v", "شَقّ", "šaʔʔ", "to split, tear", "wfd"],
  [56, "v", "لَطَم", "láʈam", "to slap one's face (in grief)", "fc"],
  [56, "v", "ضَرَب بِالقَلَم", "ɖárab bi-lʔálam", "to slap", "fc"],
  [56, "v", "زَرّ", "zarr", "to squint", "wf"],
  [56, "v", "نَفَخ", "náfax", "to blow, inflate", "fdt"],
  [56, "v", "مَصّ", "maȿȿ", "to suck", "wfdte"],
  [56, "v", "نَهَش", "náhaš", "to maul", "fd"],
  [56, "v", "تَلِّج", "tállig", "to freeze, chill", "wfde"],
  [56, "v", "غَلَى", "ɣála", "to boil", "wfd"],
  [56, "v", "بَرَّق", "bárraʔ", "to stare wide-eyed", "wfd"],
  [56, "v", "مَلا", "mála", "to fill", "wfdt"],
  [56, "v", "دَهَن", "dáhan", "to paint, apply (cream)", "wfd"],
  [56, "v", "شَطَف", "šáʈaf", "to rinse", "d"],
  [56, "v", "بَلّ", "ball", "to wet", "wfdt"],
  [56, "v", "وَسَّخ", "wássax", "to make dirty", "wfdte"],
  [56, "v", "اِتْنَهِّد", "itnáhhid", "to sigh", "dt"],
  [56, "v", "زَمْجَر", "zámgar", "to growl, roar", "c"],
  [56, "v", "شَخَط", "šáxaʈ", "to snap at, yell at", "c"],
  [56, "v", "نَمّ", "namm", "to gossip", "wfdt"],
  [56, "v", "غاظ", "ɣāʐ", "to tease, annoy", "c"],
  [56, "v", "خَضّ", "xaɖɖ", "to startle, frighten", "fd"],
  [56, "v", "طَبْطَب", "ʈábʈab", "to pat", "d"],
  [56, "v", "قاطِع", "ʔāʈi3", "to interrupt, boycott", "wfdt"],
  [56, "v", "اِدَّخَّل", "iddáxxal", "to interfere", "wfd"],
  [56, "v", "حَرَس", "ɧáras", "to guard", "wfd"],
  [56, "v", "بَلَّغ", "bállaɣ", "to report, inform", "wfdtk"],
  [56, "v", "اِتْفَشْخَر", "itfášxar", "to show off", "c"],
  [56, "v", "اِتْباهَى", "itbāha", "to boast, show off", "fc"],
  [56, "v", "اِتْنَكَّر", "itnákkar", "to disguise oneself", "wf"],
  [56, "v", "نَدَه", "nádah", "to call (someone over)", "wdte"],
  [56, "v", "نِعِس", "ní3is", "to feel sleepy", "c"],
  [56, "v", "هَزّ راسُه", "hazze rāsu", "to nod", "wfd"],
  [56, "v", "نَجَّد", "nággid", "to upholster", "wf"],
  [56, "v", "قَطَف", "ʔáʈaf", "to pick (fruit, flowers)", "fdt"],
  [56, "v", "كَوِّم", "káwwim", "to pile up", "wfdte"],
  [56, "v", "رَصّ", "raȿȿ", "to stack, line up", "fd"],
  [56, "v", "حَشَر", "ɧášar", "to cram, squeeze in", "wf"],
  [56, "v", "دَلَّك", "dállik", "to massage", "wfd"],
  [56, "v", "تَوِّه", "táwwih", "to mislead, distract", "fd"],
  [58, "w", "رُبْطَة", "rábʈa", "bundle, bunch", "wfd", "رُبَط", "rúbaʈ"],
  [58, "w", "بُقْعَة", "búʔ3a", "stain, spot", "fd", "بُقَع", "búʔa3"],
  [58, "w", "شَرْخ", "šarx", "crack", "fdt", "شُروخ", "šurūx"],
  [58, "w", "بَلَل", "bálal", "wetness", "fc"],
  [58, "w", "رَغْوَة", "ráɣwa", "foam, lather", "fd"],
  [58, "w", "شَرارَة", "šarāra", "spark", "wf", "شَرارات", "šararāt"],
  [58, "w", "لَهَب", "láhab", "flame", "wf"],
  [58, "w", "مَفْروشات", "mafrušāt", "furnishings, bedding", "fc"],
  [58, "w", "حَريقَة", "ɧarīʔa", "fire, blaze", "wfe", "حَرايِق", "ɧarāyiʔ"],
  [58, "w", "غول", "ɣūl", "ogre, ghoul", "wfdt"],
  [58, "w", "بَهْدَلَة", "bahdála", "humiliation, mess", "we"],
  [58, "w", "شَبَه", "šábah", "resemblance", "wfdt"],
  [58, "w", "فَرْدَة", "fárda", "one of a pair (shoe, sock)", "fc", "فِرَد", "fírad"],
  [58, "w", "مِلّي", "mílli", "millimeter", "wf"],
  [9, "w", "زِميل شُغْل", "zimīl šuɣl", "coworker, colleague", "fc"],
  [57, "w", "كَسْر زيرو", "kasre zīru", "like new, nearly new", "fc"],
  [7, "w", "وابور جاز", "wabūr gāz", "kerosene stove", "c"],
  [58, "w", "شَخْبَطَة", "šaxbáʈa", "scribble, scribbles", "c"],
  [56, "v", "شَخْبَط", "šáxbaʈ", "to scribble, doodle", "c"],
  [56, "v", "غَفِّل", "ɣáffil", "to doze off, nod off", "wfdt"],
  [24, "w", "رَكْوِة نار", "rákyit nār", "campfire", "c"],
  [32, "w", "مِتْنَرْفِز", "mitnárfiz", "irritated, annoyed", "c", "مِتْنَرْفِزين", "mitnarfizīn"],
  [7, "w", "ماس كَهْرَبائي", "mās kahrabāʔi", "short circuit", "fc"],
  [13, "w", "سْتِيرِنْج", "stíring", "steering wheel", "k"],
  [46, "w", "نِبيتي", "nibīti", "burgundy, maroon", "c"],
  [46, "w", "زِيتي", "zēti", "olive green", "wf"],
  [46, "w", "جَمَلي", "gámali", "camel, tan (color)", "c"],
  [46, "w", "كاكي", "kāki", "khaki", "fc"],
  [46, "w", "فوسْفوري", "fusfūri", "neon, fluorescent", "d"],
  [0, "w", "ال", "il-", "the", "c"],
  [0, "w", "مِيَّة (رقم)", "miyya", "hundred, one hundred", "c"],
  [0, "w", "عَبْر", "3abr", "across, via, through", "c"],
  [1, "w", "مُفَضَّل", "mufáɖɖal", "favorite, preferred", "c"],
  [58, "w", "تَأْمين", "taʔmīn", "insurance, security", "c"],
  [57, "w", "قَوْمي", "qáwmi", "national", "c"],
  [57, "w", "وَطَني", "wáʈani", "national, patriotic", "c"],
  [0, "w", "عَمَلِيّاً", "3amaliyyan", "practically, technically", "c"],
  [58, "w", "اِعْتِراض", "i3tirāɖ", "objection", "c"],
  [58, "w", "زِناد", "zinād", "trigger", "c"],
  [58, "w", "مَدى", "máda", "range, extent", "c"],
  [58, "w", "إِعْلام", "ʔi3lām", "media", "c"],
  [58, "w", "خَلْفِيَّة", "xalfiyya", "background", "c"],
  [58, "w", "مُشَغِّل", "mušáɣɣil", "operator, player", "c"],
  [10, "w", "رِياضَة (مادة)", "riyāɖa", "math, mathematics", "c"],
  [57, "w", "أَعْظَم", "ʔá3ʐam", "greater, greatest", "c"],
  [58, "w", "كْريسْتال", "kristāl", "crystal", "c"],
  [25, "w", "شارَة", "šāra", "badge, insignia", "c"],
  [57, "w", "نَبيل", "nabīl", "noble", "c"],
  [58, "w", "نَمَط", "námaʈ", "pattern, style", "c"],
  [26, "v", "شِهِد", "šíhid", "to testify, witness", "c"],
  [58, "w", "مُنْشَأَة", "munšáʔa", "facility, establishment", "c", "مُنْشَآت", "munšaʔāt"],
  [30, "w", "قِتال", "qitāl", "combat, fighting", "c"],
  [9, "w", "تِيسْت", "tist", "test, audition", "c"],
  [58, "w", "حُطام سَفينَة", "ɧuʈām safīna", "shipwreck, wreck", "c"],
  [57, "w", "مُحاصَر", "muɧāȿar", "surrounded, besieged", "c"],
  [26, "w", "اِسْتِئْناف", "istiʔnāf", "appeal (in court)", "c"],
  [58, "w", "شَفْرَة", "šáfra", "blade, code", "c"],
  [58, "w", "مِزايْدَة", "mizáyda", "auction, bid", "c"],
  [9, "w", "مُفَوَّض", "mufáwwaɖ", "commissioner", "c"],
  [10, "w", "خِرّيج", "xirrīg", "graduate", "c", "خِرّيجين", "xirrigīn"],
  [56, "v", "اِتْخَرَّج", "itxárrag", "to graduate", "c"],
  [9, "w", "عَمالَة", "3amāla", "labor, workforce", "c"],
  [57, "w", "عُلْوي", "3úlwi", "upper", "c"],
  [57, "w", "تَحْتاني", "taɧtāni", "lower, bottom", "c"],
  [57, "w", "فوقاني", "fuʔāni", "upper, top", "c"],
  [58, "w", "نِيابَة عَن", "niyāba 3an", "on behalf of", "c"],
  [58, "w", "عَشيقَة", "3ašīqa", "mistress, lover", "c"],
  [9, "w", "نَقْل", "naʔl", "transport, moving", "c"],
  [57, "w", "أَعْرَج", "ʔá3rag", "lame, limping", "c"],
  [33, "w", "شَكّاك", "šakkāk", "paranoid, suspicious (person)", "c"],
  [9, "w", "تَنْفيذي", "tanfīzi", "executive", "c"],
  [58, "w", "وَرَق رَسْمي", "wáraʔ rásmi", "paperwork, official papers", "c"],
  [9, "w", "راوي", "rāwi", "narrator, storyteller", "c"],
  [0, "w", "بِالتَّحْديد", "bi-ttaɧdīd", "specifically, exactly", "c"],
  [58, "w", "مُجامْلَة", "mugámla", "compliment, courtesy", "c"],
  [56, "v", "جامِل", "gāmil", "to compliment, flatter, be courteous", "c"],
  [58, "w", "إِساءَة", "ʔisāʔa", "abuse, insult, offense", "c"],
  [9, "w", "شِرِكات", "šarikāt", "companies, corporate", "c"],
  [58, "w", "مُسْتَنَد", "mustánad", "document", "c", "مُسْتَنَدات", "mustanadāt"],
  [37, "w", "قَسَم", "qásam", "oath", "c"],
  [0, "w", "ضَوْء النَّهار", "ɖawʔ innahār", "daylight", "c"],
  [57, "w", "رَقيق", "raʔīʔ", "delicate, gentle, thin", "c"],
  [57, "w", "مُثْلِيَّة", "muslíyya", "lesbian (respectful)", "c"],
  [43, "w", "كَهْرَمان", "kahramān", "amber", "c"],
  [0, "w", "جَسَدِيّاً", "gasadiyyan", "physically", "c"],
  [0, "w", "جِنْسِيّاً", "ginsiyyan", "sexually", "c"],
  [0, "w", "عاطِفِيّاً", "3aʈifiyyan", "emotionally", "c"],
  [0, "w", "قانونِيّاً", "qanuniyyan", "legally", "c"],
  [33, "w", "اِنْضِباط", "inɖibāʈ", "discipline", "c"],
  [37, "w", "طُقوس", "ʈuqūs", "ritual, rituals", "c"],
  [56, "v", "أَطاع", "ʔaʈā3", "to obey", "c"],
  [58, "w", "عَكْس", "3aks", "opposite, contrary", "c"],
  [58, "w", "لَمِّة عيلَة", "lámmit 3ēla", "family reunion", "c"],
  [58, "w", "صِراع", "ȿirā3", "conflict, struggle", "c"],
  [57, "w", "مِش مُؤْذي", "miš múʔzi", "harmless", "c"],
  [57, "w", "شِرِس", "šíris", "vicious, fierce", "c"],
  [0, "w", "رَفيق", "rafīq", "comrade, companion", "c", "رِفاق", "rifāq"],
  [9, "w", "صَيّاد سَمَك", "ȿayyād sámak", "fisherman, fisher", "c"],
  [56, "v", "خَيَّب", "xáyyib", "to disappoint, let down", "c"],
  [4, "w", "حِلاقَة", "ɧilāʔa", "haircut, shave", "c"],
  [5, "w", "هَيَجان", "hayagān", "horniness, agitation", "c"],
  [26, "w", "لَقَطات", "laʔaʈāt", "footage, shots", "c"],
  [11, "w", "مُصاب", "muȿāb", "infected, injured, casualty", "c"],
  [32, "w", "اِنْسِجام", "insigām", "harmony", "c"],
  [58, "w", "وِجْهِة نَظَر", "wíghit náʐar", "perspective, point of view", "c"],
  [58, "w", "أُوتوجْراف", "ʔutugrāf", "autograph", "c"],
  [57, "w", "شاحِب", "šāɧib", "pale", "c"],
  [56, "v", "غَمِّس", "ɣámmis", "to dip (bread)", "c"],
  [37, "w", "مَغْفِرَة", "maɣfíra", "forgiveness", "c"],
  [58, "w", "تَسامُح", "tasāmuɧ", "tolerance, forgiveness", "c"],
  [2, "w", "خالْتو", "xáltu", "auntie (mother's sister)", "c"],
  [2, "w", "عَمِّتو", "3ammítu", "auntie (father's sister)", "c"],
  [26, "w", "نِيابَة", "niyāba", "prosecution, public prosecutor", "c"],
  [57, "w", "مُراعي", "murā3i", "thoughtful, considerate", "c"],
  [58, "w", "تَنَكُّر", "tanákkur", "disguise, costume", "c"],
  [56, "v", "اِتْفادَى", "itfāda", "to avoid, dodge", "c"],
  [58, "w", "غَريزَة", "ɣarīza", "instinct", "c"],
  [58, "w", "مَعْروضات", "ma3ruɖāt", "exhibits, exhibit", "c"],
  [12, "w", "بْروتوكول", "brutukōl", "protocol", "c"],
  [33, "w", "غُرور", "ɣurūr", "ego, vanity, arrogance", "c"],
  [26, "w", "قِسْم الشُّرْطَة", "qism iššúrʈa", "police station, precinct", "c"],
  [6, "w", "كاجْوال", "kážwal", "casual", "c"],
  [58, "w", "مُخَطَّط", "muxáʈʈaʈ", "scheme, plan", "c"],
  [30, "v", "أَدَّى التَّحِيَّة", "ʔádda -ttaɧiyya", "to salute", "c"],
  [56, "v", "بَلَّغ عَن", "bállaɣ 3an", "to report, notify about", "c"],
  [58, "w", "نُصْب تِذْكاري", "nuȿbe tizkāri", "memorial, monument", "c"],
  [58, "w", "قِطاع", "qiʈā3", "sector", "c"],
  [57, "w", "أَكْبَر سِنّاً", "ʔákbar sínnan", "elder, older", "c"],
  [58, "w", "مُطارْدَة", "muʈárda", "chase, pursuit", "c"],
  [58, "w", "حَلّ وَسَط", "ɧalle wásaʈ", "compromise", "c"],
  [57, "w", "لَزِج", "lázig", "slimy, slick, sticky", "c"],
  [56, "v", "تَوَسَّل", "tawással", "to plead, beg", "c"],
  [12, "w", "هارْدْوير", "hardwēr", "hardware", "c"],
  [4, "w", "وَقْفَة", "wáʔfa", "pose, stance; protest vigil", "c"],
  [57, "w", "سِرّي جِدّاً", "sírri gíddan", "classified, top secret", "c"],
  [58, "w", "دايْرَة كَهْرَبائِيَّة", "dáyra kahrabaʔiyya", "electrical circuit", "c"],
  [58, "w", "وَليمَة", "walīma", "feast, banquet", "c", "وَلايِم", "walāyim"],
  [57, "w", "مُثْبَت", "músbat", "proven", "c"],
  [57, "w", "مالوش آخِر", "malūš ʔāxir", "endless", "c"],
  [2, "w", "غَجَر", "ɣágar", "gypsies, gypsy", "c"],
  [58, "w", "مُذَكِّرَة", "muzakkíra", "memo, note", "c", "مُذَكِّرات", "muzakkirāt"],
  [58, "w", "تَرَدُّد", "tarúddud", "frequency; hesitation", "c"],
  [23, "w", "هايْكِنْج", "háyking", "hiking, hike", "c"],
  [11, "w", "إِعادِة تَأْهيل", "ʔi3ādit taʔhīl", "rehab, rehabilitation", "c"],
  [58, "w", "نُمُوّ", "numúww", "growth", "c"],
  [58, "w", "سَعْي", "sa3y", "pursuit, quest", "c"],
  [58, "w", "مَكان وُجود", "makān wugūd", "whereabouts, location", "c"],
  [56, "v", "كَلَك", "kálak", "to click", "c"],
  [11, "w", "مُضْطَرِب", "muɖʈárib", "disturbed, unstable", "c"],
  [30, "w", "طوربيد", "ʈurbīd", "torpedo", "c"],
  [9, "w", "تِكْنولوجي", "tiknulúži", "tech, technology", "c"],
  [57, "w", "مُشْعِر", "míš3ir", "hairy", "c"],
  [42, "w", "آثار أَقْدام", "ʔasār ʔaqdām", "footprints, footsteps", "c"],
  [37, "w", "نُبوءَة", "nubūʔa", "prophecy", "c"],
  [7, "w", "تايْمَر", "táymar", "timer", "c"],
  [57, "w", "مُتَخَلِّف", "mutaxállif", "backward, retarded (offensive)", "c"],
  [58, "w", "تَغْطِيَة", "taɣʈiya", "coverage", "c"],
  [33, "w", "عَيِّل رِخِم", "3áyyil ríxim", "brat, annoying kid", "c"],
  [56, "v", "خَرَق", "xáraʔ", "to breach, violate", "c"],
  [11, "w", "مُدْمِن كُحول", "múdmin kuɧūl", "alcoholic", "c"],
  [7, "w", "ميعاد النّوم", "mi3ād innōm", "bedtime", "c"],
  [11, "w", "مُتَحَضِّر", "mutaɧáɖɖir", "civilized", "c"],
  [56, "v", "مات مِن الجوع", "māt min ilgū3", "to starve, be starving", "c"],
  [57, "w", "ساخِر", "sāxir", "ironic, sarcastic", "c"],
  [58, "w", "خَلْق", "xalʔ", "creation", "c"],
  [18, "w", "خَيال عِلْمي", "xayāl 3ílmi", "science fiction, fiction", "c"],
  [57, "w", "مَعْزول", "ma3zūl", "isolated, insulated", "c"],
  [57, "w", "وِقائي", "wiqāʔi", "protective, preventive", "c"],
  [57, "w", "شَغوف", "šaɣūf", "passionate", "c"],
  [0, "w", "حَسَب", "ɧásab", "depending on, according to", "c"],
  [26, "w", "إِدانَة", "ʔidāna", "conviction", "c"],
  [9, "w", "تَفْتيش", "taftīš", "inspection, search", "c"],
  [12, "w", "شَريط فيديو", "širīʈ vídyu", "videotape", "c"],
  [22, "w", "فالْس", "vals", "waltz", "c"],
  [2, "w", "دوقَة", "dūqa", "duchess", "c"],
  [30, "w", "قاذِفِة قَنابِل", "qāzifit qanābil", "bomber (plane)", "c"],
  [14, "w", "صَنْدوق زِبالَة", "ȿandūʔ zibāla", "dumpster, garbage can", "c"],
  [26, "w", "قاطِع طَريق", "qāʈi3 ʈarīʔ", "bandit, highwayman", "c"],
  [20, "w", "بْرانْش", "branš", "brunch", "c"],
  [9, "w", "مُعِدّات", "mu3iddāt", "equipment, machinery", "c"],
  [42, "w", "ريف", "rīf", "countryside", "c"],
  [23, "w", "بولو", "bōlu", "polo", "c"],
  [23, "w", "صارِع", "ȿāri3", "to wrestle", "c"],
  [45, "w", "سَرْخَس", "sárxas", "fern", "c"],
  [30, "w", "ساموراي", "samurāy", "samurai", "c"],
  [58, "w", "سَلام بِالإيد", "salām bi-lʔīd", "handshake", "c"],
  [7, "w", "مَهْد", "mahd", "cradle", "c"],
  [8, "w", "مُنْتَجات أَلْبان", "muntagāt ʔalbān", "dairy, dairy products", "c"],
  [7, "w", "فُرْن عالي", "furn 3āli", "furnace", "c"],
  [8, "w", "توفو", "tūfu", "tofu", "c"],
  [23, "w", "طوق", "ʈōʔ", "hoop, collar; hairband", "c"],
  [8, "w", "بيبروني", "bibirōni", "pepperoni", "c"],
  [42, "w", "فُوَّهَة", "fuwwáha", "crater, muzzle", "c"],
  [11, "w", "مُنَشِّطات", "munaššiʈāt", "steroids, stimulants", "c"],
  [44, "w", "حَيَّة", "ɧáyya", "viper, snake", "c"],
  [58, "w", "فَتيل", "fatīl", "wick, fuse", "c"],
  [45, "w", "شَجَر أَرْز", "šágar ʔarz", "cedar", "c"],
  [9, "w", "مَكان الشُّغْل", "makān iššúɣl", "workplace", "c"],
  [4, "w", "مَسَحَة", "másɧa", "swab; wipe", "c"],
  [22, "w", "باليرينا", "balirīna", "ballerina", "c"],
  [42, "w", "مَرْج", "marg", "meadow", "c"],
  [30, "w", "جِراب", "girāb", "holster, case, phone case", "c"],
  [7, "w", "فِضِّيَّات", "faɖɖiyyāt", "silverware", "c"],
  [6, "w", "سْترينْج", "string", "thong", "c"],
  [23, "w", "تَزَلُّج عَلَى الجَليد", "tazállug 3ála -lgalīd", "ice skating, skiing", "c"],
  [26, "w", "مُسَلَّح", "musállaɧ", "armed, gunman; reinforced", "c", "مُسَلَّحين", "musallaɧīn"],
  [9, "w", "مُخْرِج أَفْلام", "múxrig ʔaflām", "filmmaker, film director", "c"],
  [13, "w", "عَجَلَة حَرْبِيَّة", "3ágala ɧarbiyya", "chariot", "c"],
  [21, "w", "جْرافيتي", "grafīti", "graffiti", "c"],
  [41, "w", "إِنْسان الكَهْف", "ʔinsān ilkáhf", "caveman", "c"],
  [13, "w", "ناقِلِة بِتْرول", "nāqilit bitrōl", "oil tanker, tanker", "c"],
  [30, "w", "بْلوتونْيوم", "blutúnyum", "plutonium", "c"],
  [8, "w", "مُعَجَّنات", "mu3aggināt", "pastry, pastries, baked goods", "c"],
  [4, "w", "مُسْتَحْضَرات تَجْميل", "mustaɧɖarāt tagmīl", "cosmetics", "c"],
  [10, "w", "تِلْميذَة", "tilmīza", "schoolgirl, pupil", "c", "تِلْميذات", "tilmizāt"],
  [21, "w", "سْكْرابِل", "skrábil", "scrabble", "c"],
  [7, "w", "عين البوتاجاز", "3ēn ilbutagāz", "stove burner, burner", "c"],
  [13, "w", "سيدان", "sidān", "sedan", "c"],
  [18, "w", "مَنْشورات", "manšurāt", "publications, leaflets", "c"],
  [7, "w", "أوضِة خَزين", "ʔōɖit xazīn", "pantry, storeroom", "c"],
  [44, "w", "بابون", "babūn", "baboon", "c"],
  [44, "w", "خَياشيم", "xayašīm", "gills", "c"],
  [58, "w", "كيس صُغَيَّر", "kīs ȿuɣáyyar", "pouch", "c"],
  [8, "w", "شَحْم", "šaɧm", "fat, lard; grease", "c"],
  [8, "w", "بوريتو", "burítu", "burrito", "c"],
  [7, "w", "سُطوح", "suʈūɧ", "rooftop, roof", "c"],
  [42, "w", "لاجون", "lagūn", "lagoon", "c"],
  [44, "w", "اِبْن آوَى", "ibne ʔāwa", "jackal", "c"],
  [7, "w", "بورْسِلين", "bursilīn", "porcelain", "c"],
  [44, "w", "ثُعْبان", "su3bān", "snake, python", "c"],
  [5, "w", "فَقَرات", "faqarāt", "vertebrae; segments", "c"],
  [21, "w", "عَمَل فَنّي", "3ámal fánni", "artwork, work of art", "c"],
  [12, "w", "جْرافيكْس", "gráfiks", "graphics", "c"],
  [30, "w", "سِلاح ناري", "silāɧ nāri", "firearm", "c"],
  [58, "w", "كُرَة نار", "kōrit nār", "fireball", "c"],
  [42, "w", "رِمال مُتَحَرِّكَة", "rimāl mutaɧarríka", "quicksand", "c"],
  [58, "w", "شَظِيَّة", "šaʐiyya", "splinter, shrapnel", "c", "شَظايا", "šaʐāya"],
  [44, "w", "كَسْلان (حيوان)", "kaslān", "sloth", "c"],
  [58, "w", "لاتِكْس", "látiks", "latex", "c"],
  [12, "w", "كاميرا فورِيَّة", "kámira fawriyya", "instant camera, polaroid", "c"],
  [44, "w", "لاما", "lāma", "llama", "c"],
  [11, "w", "جَرّاح مُخّ وَأَعْصاب", "garrāɧ muxx wi ʔa3ȿāb", "neurosurgeon", "c"],
  [6, "w", "تِرْتِر", "tírtir", "sequins", "c"],
  [44, "w", "كَلْب البَحْر", "kalb ilbáɧr", "sea lion, seal", "c"],
  [8, "w", "ناتْشوز", "nátšuz", "nachos, nacho", "c"],
  [7, "w", "سِتارِة حَمّام", "sitārit ɧammām", "shower curtain", "c"],
  [45, "w", "فَلْقَة", "fálqa", "foot beating (punishment)", "c"],
  [12, "w", "رَسْم تَوْضيحي", "rasme tawɖīɧi", "diagram", "c"],
  [15, "w", "مَسْقَط أُفُقي", "másqaʈ ʔúfuqi", "floor plan, blueprint", "c"],
  [23, "w", "مُتَسَلِّق جِبال", "mutasálliq gibāl", "mountain climber", "c"],
  [6, "w", "بْليزَر", "blēzar", "blazer", "c"],
  [14, "w", "سَلَخانَة", "salaxāna", "slaughterhouse", "c"],
  [11, "w", "فَيْروس", "vayrūs", "virus", "c", "فَيْروسات", "vayrusāt"],
  [8, "w", "جواكامولي", "gwakamōli", "guacamole", "c"],
  [22, "w", "فونوغْراف", "funuɣrāf", "phonograph", "c"],
  [15, "w", "مُنْشار كَهْرَبائي", "munšār kahrabāʔi", "chainsaw", "c"],
  [5, "w", "بَظْر", "baʐr", "clitoris", "c"],
  [9, "w", "سِمْسار بورْصَة", "simsār búrȿa", "stockbroker", "c"],
  [7, "w", "سِكّينَة كِبيرَة", "sikkīna kibīra", "machete, large knife", "c"],
  [18, "w", "سِكْرين", "skrīn", "screenshot", "c"],
  [42, "w", "جِدارِيَّة", "gidariyya", "mural", "c", "جِدارِيّات", "gidariyyāt"],
  [24, "w", "ميني بار", "míni bār", "minibar", "c"],
  [8, "w", "دَواجِن", "dawāgin", "poultry", "c"],
  [9, "w", "مُحامي تَحْت التَّمْرين", "muɧāmi taɧt ittamrīn", "trainee lawyer, paralegal", "c"],
  [44, "w", "نَقّار الخَشَب", "naqqār ilxášab", "woodpecker", "c"],
  [5, "w", "سَاعِد", "sā3id", "forearm", "c"],
  [11, "w", "أَحْدَب", "ʔáɧdab", "hunchback", "c"],
  [7, "w", "ساعَة رَمْلِيَّة", "sā3a ramliyya", "hourglass", "c"],
  [13, "w", "كْلارْك", "klark", "forklift", "c"],
  [8, "w", "فيليه", "filē", "fillet, filet", "c"],
  [42, "w", "كَوْكَبَة", "kawkába", "constellation", "c"],
  [12, "w", "مُكَبِّر صوت", "mukábbir ȿōt", "loudspeaker, megaphone", "c"],
  [8, "w", "فونْدو", "fondū", "fondue", "c"],
  [8, "w", "بْريسْكِت", "brískit", "brisket", "c"],
  [14, "w", "بيسْترو", "bístru", "bistro", "c"],
  [12, "w", "تُرْبينَة", "turbīna", "turbine", "c", "تُرْبينات", "turbināt"],
  [12, "w", "سْبيكَر", "sbīkar", "speaker, speakerphone", "c"],
  [18, "w", "نَشْرَة", "nášra", "newsletter, bulletin, news broadcast", "c"],
  [30, "w", "قَذيفَة", "qazīfa", "projectile, shell", "c", "قَذايِف", "qazāyif"],
  [8, "w", "عَصيدَة", "3aȿīda", "porridge", "c"],
  [6, "w", "هاي كول", "hāy kul", "turtleneck, high neck", "c"],
  [11, "w", "مِتْطاهِر", "miʈʈāhir", "circumcised", "c"],
  [58, "w", "مَنْشور", "manšūr", "leaflet, flyer; post (on social media)", "c"],
  [14, "w", "مَكْتَبِة كُتُب", "maktábit kútub", "bookshop", "c"],
  [13, "w", "قاطِرَة", "qāʈira", "locomotive", "c"],
  [11, "w", "نَزيف أَنْف", "nazīf ʔanf", "nosebleed", "c"],
  [9, "w", "قاعِة اِجْتِماعات", "qā3it igtima3āt", "boardroom, meeting room", "c"],
  [18, "w", "لِيسْتَة", "lísta", "list, checklist", "c"],
  [7, "w", "مَبْوَلَة", "mabwála", "urinal", "c"],
  [8, "w", "جُبْنَة كْريمي", "gíbna krīmi", "cream cheese", "c"],
  [8, "w", "عَصير فَواكِه", "3aȿīr fawākih", "fruit juice", "c"],
  [7, "w", "فوطِة مَطْبَخ", "fūʈit máʈbax", "dish towel", "c"],
  [7, "w", "صينِيِّة فُرْن", "ȿiniyyit furn", "baking tray, baking sheet", "c"],
  [21, "w", "سِجّادَة حَمْرا", "siggāda ɧámra", "red carpet", "c"],
  [4, "w", "كَمّادات", "kammadāt", "compress, ice pack", "c"],
  [7, "w", "مِلْح طَعام", "malɧe ʈa3ām", "table salt", "c"],
  [7, "w", "مايَة سُخْنَة", "máyya súxna", "hot water", "c"],
  [7, "w", "حوض سَمَك", "ɧōɖ sámak", "fish tank, aquarium", "c"],
  [23, "w", "إِسْتاد كورَة", "ʔistād kōra", "football stadium", "c"],
  [13, "w", "مُفْتاح العَرَبِيَّة", "muftāɧ il3arabiyya", "car key, ignition key", "c"],
  [7, "w", "دولاب المَطْبَخ", "dulāb ilmáʈbax", "kitchen cabinet", "c"],
  [8, "w", "زيت نَباتي", "zēt nabāti", "vegetable oil, cooking oil", "c"],
  [15, "w", "عَمود كَهْرَبا", "3amūd kahrába", "telephone pole, electric pole", "c"],
  [8, "w", "فَاصولْيا خَضْرا", "faȿúlya xáɖra", "green beans", "c"],
  [8, "w", "فَواكِه مُجَفَّفَة", "fawākih mugaffáfa", "dried fruit", "c"],
  [23, "w", "تَرابيزِة بِلْيارْدو", "ʈarabēzit bilyárdu", "pool table", "c"],
  [13, "w", "عَرَبِيَّة سْبور", "3arabiyya sbor", "sports car", "c"],
  [24, "w", "تَذْكَرِة طَيَران", "tazkárit ʈayarān", "plane ticket", "c"],
  [30, "w", "مُدَرَّعَة", "mudarrá3a", "armored vehicle, armored car", "c", "مُدَرَّعات", "mudarra3āt"],
  [12, "w", "خَطّ تِليفون", "xaʈʈe tilifōn", "telephone line, phone line", "c"],
  [9, "w", "عَسْكَري مُرور", "3askári murūr", "traffic cop", "c"],
  [12, "w", "فَاتورِة التِّليفون", "fatūrit ittilifōn", "phone bill", "c"],
  [12, "w", "شاشِة كُمْبْيوتَر", "šāšit kumbyūtar", "computer screen", "c"],
  [27, "w", "كارْت بَنْك", "karte bank", "bank card", "c"],
  [5, "w", "لُغْد", "luɣd", "double chin", "c"],
  [7, "w", "بَاب جانِبي", "bāb gānibi", "side door, side entrance", "c"],
  [11, "w", "وِعاء دَمَوي", "wi3āʔ dámawi", "blood vessel", "c"],
  [8, "w", "مَيَّة حَنَفِيَّة", "máyyit ɧanafiyya", "tap water", "c"],
  [7, "w", "فِلْتَر مَيَّة", "fíltar máyya", "water filter", "c"],
  [8, "w", "مَيَّة شُرْب", "máyyit šurb", "drinking water", "c"],
  [14, "w", "مُسْتَشْفَى وِلادَة", "mustášfa wilāda", "maternity hospital", "c"],
  [20, "w", "دور أَوَّل", "dōr ʔáwwil", "first floor", "c"],
  [14, "w", "مَكْتَبَة عامَّة", "maktába 3āmma", "public library", "c"],
  [12, "w", "إِنْذار حَريق", "ʔinzār ɧarīʔ", "fire alarm", "c"],
  [7, "w", "سِلِّم طَوارِئ", "síllim ʈawāriʔ", "fire escape", "c"],
  [11, "w", "سَرَطان الجِلْد", "saraʈān ilgíld", "skin cancer", "c"],
  [25, "w", "السَّيِّدَة الأولَى", "issayyída -lʔūla", "first lady", "c"],
  [30, "w", "مُفاعِل نَوَوي", "mufā3il náwawi", "nuclear reactor", "c"],
  [7, "w", "أوضِة نوم رَئيسِيَّة", "ʔōɖit nōm raʔisiyya", "master bedroom", "c"],
  [12, "w", "لُعْبِة كُمْبْيوتَر", "lí3bit kumbyūtar", "computer game", "c"],
  [14, "w", "سوق الجُمْعَة", "sūʔ iggúm3a", "Friday market, flea market", "c"],
  [8, "w", "أَكْل مُجَمَّد", "ʔakle mugámmad", "frozen food", "c"],
  [5, "w", "خَلايا جِذْعِيَّة", "xalāya giz3iyya", "stem cells", "c"],
  [5, "w", "كُرات الدَّمّ", "kurāt iddámm", "blood cells", "c"],
  [30, "w", "اِنْتِحاري", "intiɧāri", "suicide bomber", "c"],
  [9, "w", "مُدَرِّب كورَة", "mudárrib kōra", "football coach", "c"],
  [15, "w", "سَلَك شائِك", "silke šāʔik", "razor wire", "c"],
  [5, "w", "شَعْر العانَة", "ša3r il3āna", "pubic hair", "c"],
];

export const MASRY_CORE_ENTRIES: RawEntry[] = ROWS.map(
  ([t, k, a, r, e, , pl, plr, g], idx) => ({
    i: 11001 + idx,
    a,
    p: stripDiacritics(a),
    e,
    t,
    k,
    r,
    f: formatRawRomanization(r, 'franco'),
    m: formatRawRomanization(r, 'simple'),
    ...(pl ? { pl } : {}),
    ...(plr ? { plr } : {}),
    ...(g ? { g: [g] } : {}),
    au: 0,
  })
);

/** Further common English meanings for existing entries, keyed by entry ID. */
export const EXTRA_MEANINGS: Record<number, string[]> = {
  79: ["letter", "thesis"], // a message
  122: ["polite", "well-mannered"], // well-behaved
  158: ["lifetime"], // age, life span
  180: ["sadness", "grief", "sorrow"], // mourning
  269: ["owner"], // boyfriend
  504: ["grab"], // to hold, grip
  825: ["cut off", "to cut up", "to tear up", "to shred"], // to cut
  989: ["flavor"], // taste
  1162: ["pears"], // pear
  1320: ["expertise"], // experience
  1328: ["to turn on", "operate"], // to employ
  1344: ["not busy"], // off work, not working
  1506: ["outing", "trip", "picnic"], // break, recess
  1634: ["issue"], // problem
  1635: ["ache"], // pain
  1691: ["therapy"], // treatment
  1745: ["location", "website", "site", "position"], // web site
  1767: ["mobile phone"], // cell phone
  1783: ["call"], // to ring
  1844: ["stand up", "halt", "suspend"], // to stop
  1856: ["to put aside"], // to park
  1870: ["to install", "assemble"], // to pick up
  2013: ["benefit", "use", "point", "advantage"], // interest
  2035: ["title"], // address
  2066: ["spread", "post", "to hang out laundry", "to saw"], // to publish
  2087: ["copy", "version", "edition", "clone"], // a photocopy
  2106: ["don't", "never mind", "free of charge"], // free
  2112: ["announcement", "trailer (film)"], // advertisement, ad
  2129: ["client"], // customer
  2150: ["favor"], // service
  2154: ["to take a walk", "stroll"], // to go for a walk
  2175: ["software", "app", "program", "show"], // TV show, TV program
  2188: ["TV series", "soap opera"], // series
  2190: ["ring", "circle", "link"], // episode
  2201: ["voice", "sound", "vote"], // volume
  2219: ["to present", "offer", "to apply"], // to forward, skip to the next track
  2304: ["fans", "public"], // audience, crowd
  2396: ["movement", "motion"], // move
  2450: ["beat"], // to hit
  2453: ["earn", "gain"], // to win (a game)
  2478: ["organ"], // member
  2488: ["to increase", "go up"], // to gain weight
  2519: ["group", "collection"], // a set
  2524: ["shove"], // to push
  2623: ["to be late", "delay"], // to be delayed
  2734: ["community"], // society
  2803: ["to undo", "loosen", "to untie", "dismantle"], // to break a bill, make change
  2837: ["management", "department"], // administration
  2842: ["date", "set time"], // appointment
  2848: ["suggestion"], // proposal
  2854: ["to make"], // to manufacture
  2924: ["to think", "suppose"], // to remember
  2931: ["remembrance", "anniversary"], // memory
  2939: ["fantasy", "shadow"], // imagination
  2947: ["smart"], // intelligent, clever
  2952: ["sensation", "hunch", "sense"], // feeling, emotion
  2983: ["character"], // personality
  2984: ["humble"], // modest
  2989: ["good-hearted"], // kind
  2997: ["good-humored"], // funny, jovial, likable
  3001: ["weird", "stranger", "bizarre"], // strange
  3028: ["approval", "consent"], // agreement
  3035: ["wish"], // desire
  3046: ["I wish", "if only", "hopefully"], // to wish
  3076: ["wicked", "villain"], // evil (adjective)
  3166: ["accent"], // dialect
  3167: ["colloquial Arabic"], // colloquial language
  3180: ["standard"], // level
  3183: ["high", "loud"], // advanced
  3194: ["line", "phone line", "font", "stripe"], // handwriting, penmanship
  3203: ["to talk"], // to speak
  3783: ["look", "appearance", "form"], // shape
  3798: ["to try on"], // to measure
  3822: ["each"], // every; all
  3832: ["much", "many"], // a lot of
  3850: ["individual"], // odd
  3914: ["to gather", "collect"], // to add, add up
  4159: ["thing", "stuff"], // something
  4200: ["gently", "take it easy", "carefully", "slow down"], // slowly
  4204: ["approximately", "roughly", "practically"], // almost, nearly, around, about
  4207: ["still"], // also, too, as well
  4213: ["place"], // somewhere
  4234: ["in general", "anyway", "generally"], // usually
  4237: ["probably", "mostly", "most likely", "usually"], // often
  4336: ["to agree", "approve"], // to accept
  4340: ["confess", "acknowledge"], // to admit
  4342: ["influence"], // to affect
  4343: ["permit"], // to allow
  4347: ["show up", "emerge"], // to appear
  4367: ["remove"], // to carry, lift, pick up
  4380: ["complete", "resume", "to go on"], // to continue
  4381: ["to refuse", "reject"], // to decline
  4387: ["to insist", "be determined"], // to design
  4400: ["repair", "correct"], // to fix
  4410: ["to knock", "bump", "to bang"], // to hit
  4417: ["let go"], // to leave; quit
  4418: ["tell lies"], // to lie
  4428: ["cross", "stop by"], // to pass, go past
  4429: ["get ready"], // to prepare
  4430: ["to prevent", "forbid", "ban"], // to prohibit
  4432: ["place"], // to put, set (down)
  4435: ["to drown"], // to sink
  4437: ["to sit"], // to stay
  4438: ["pass"], // to succeed
  4446: ["test"], // to try, try out
  4459: ["urgent", "essential", "vital"], // necessary
  4489: ["helpful", "beneficial"], // useful
  4497: ["locked", "shut"], // closed
  4502: ["coarse"], // rough
  4503: ["soft"], // smooth
  10166: ["to act", "behave", "handle things"], // figure it out, manage (imp. m.)
  259: ["my dear", "my love", "beloved", "sweetheart"], // darling
  1822: ["bike", "wheel", "tire"],
  2775: ["jail", "penitentiary"],
  1750: ["email"],
  2237: ["needle"],
  611: ["luggage"],
  4149: ["somebody"],
  4151: ["anybody", "whoever"],
  4153: ["nobody"],
  4314: ["on top", "top"],
  4316: ["below", "bottom", "underneath"],
  11609: ["across from", "facing"],
  3032: ["fine", "alright", "perfect", "great"],
  80: ["might", "perhaps"],
  49: ["slightly", "a bit", "some"],
  4243: ["at all", "completely"],
  3939: ["other", "another"],
  4075: ["before", "earlier", "previously"],
  11153: ["eventually", "ultimately"],
  11466: ["fancy", "luxury"],
  11436: ["gun", "arms"],
  677: ["right", "correct", "exact"],
  1034: ["box", "pack", "packet", "container"],
  1289: ["box", "cardboard box"],
  2323: ["match", "sulfur"],
  2552: ["umbrella", "parasol"],
  867: ["sheet"],
  664: ["sock", "stockings"],
  789: ["power outage", "power cut", "blackout"],
  3817: ["kilo"],
  11328: ["fancy", "stylish", "check", "cheque"],
  3967: ["morning"],
  3968: ["noon"],
  3969: ["afternoon"],
  4161: ["whatever"],
  4147: ["everybody"],
  4227: ["whenever"],
  10133: ["perfect", "spot on"],
  11051: ["disappointed", "down"],
  11127: ["convenient", "proper"],
  11161: ["according to"],
  11678: ["I have (on me)"],
  1981: ["zodiac sign"], // tower
  1993: ["cement"], // concrete
  1994: ["bricks"], // brick
  76: ["bit", "place", "area"], // a piece
  11296: ["zone", "district"], // area, region, neighborhood
  1954: ["street corner"], // corner
  1848: ["dock", "pavement", "pier", "curb", "platform"], // sidewalk (UK: pavement)
  3514: ["woods"], // forest, jungle
  3506: ["surroundings"], // ocean
  771: ["dirt", "soil"], // dust
  2915: ["rocket", "firecracker"], // missile
  1999: ["steel"], // iron
  1997: ["mineral"], // metal
  2334: ["charcoal"], // coal
  2591: ["borders", "limits"], // border
  11708: ["mist"], // fog
  2793: ["piaster"], // piastre (100 piastres = 1 pound)
  3719: ["hotel suite"], // wing
  3717: ["hem"], // tail
  2259: ["fishing"], // hunting
  57: ["timber"], // wood
  2856: ["farming"], // agriculture
  540: ["backbone", "spinal column"], // spine
  498: ["palm of the hand", "slap"], // palm
  541: ["side"], // rib
  169: ["dead body"], // corpse, body
  11308: ["lap"], // hug, embrace
  2959: ["laugh"], // laughter
  1693: ["infectious"], // contagious
  1614: ["disabled"], // to be handicapped
  1608: ["sound", "intact"], // healthy, in good health
  1266: ["grease"], // fat
  746: ["flooring"], // floor
  791: ["fireplace", "radiator"], // heater
  864: ["rank"], // mattress
  1290: ["sack"], // bag
  11757: ["cap"], // lid, cover; blanket
  2238: ["string", "yarn"], // thread
  956: ["axe", "hoe"], // ax
  946: ["dustpan"], // shovel
  949: ["instrument"], // tool
  853: ["trash"], // garbage (UK: rubbish)
  11283: ["flashlight"], // battery
  948: ["elephant's trunk", "trunk", "snout"], // (garden) hose
  753: ["window shutters", "blinds"], // shutters
  689: ["textile"], // cloth, fabric
  11530: ["scent"], // perfume, cologne
  605: ["costume", "outfit"], // uniform
  1727: ["display", "monitor"], // screen
  11810: ["machine", "apparatus", "gadget"], // device, appliance; bride's trousseau
  11282: ["net", "grid", "web"], // network, reception; engagement jewelry
  1731: ["folder"], // file
  11516: ["details"], // data
  11113: ["regime"], // system, order
  10018: ["receiver", "stethoscope", "headphones", "hearing aid"], // earphone, headphone, speaker
  1900: ["automatically"], // automatic
  1902: ["handmade", "by hand"], // manual, stickshift
  1303: ["position"], // work, job
  1376: ["profession", "occupation"], // career
  1332: ["classmate"], // colleague, coworker
  2461: ["crew"], // team
  11120: ["expert"], // professional, pro
  3181: ["beginner", "novice"], // beginner’s
  2256: ["cameraman"], // photographer
  1417: ["artist", "illustrator"], // painter (of art)
  11815: ["keeper", "watchman", "caretaker"], // guard; goalkeeper
  2845: ["convention"], // conference
  11442: ["output"], // production
  1554: ["section", "division", "police station"], // department, faculty
  11437: ["foundation", "establishment", "corporation"], // institution, organization
  2834: ["board", "commission", "panel"], // committee
  2855: ["manufacturing"], // industry
  11520: ["stock"], // goods, merchandise
  11269: ["label"], // brand
  11260: ["rivalry", "contest"], // competition
  1352: ["agent"], // client
  1434: ["salesman", "seller", "vendor"], // shop assistant
  1796: ["shipping", "charging"], // freight
  11272: ["waste"], // loss
  2814: ["fortune"], // wealth
  2788: ["coin"], // currency
  11416: ["reward"], // prize, award
  77: ["free of charge"], // for free
  1428: ["broker", "realtor"], // real estate agent
  2726: ["policy"], // politics
  2709: ["political party"], // (political) party
  2935: ["resolution"], // decision
  2763: ["fairness"], // justice
  11468: ["domestic"], // local
  2905: ["fight"], // battle
  2906: ["offensive", "assault"], // attack
  11114: ["foundation"], // rule, base
  1436: ["policeman", "cop"], // soldier
  11288: ["casualty"], // victim
  2748: ["killing"], // murder
  2750: ["killer", "assassin"], // murderer
  11190: ["bully"], // thug
  11667: ["inquiry"], // investigation
  2770: ["verdict", "ruling", "rule"], // judgment, sentence
  2781: ["execution", "death penalty"], // death sentence, capital punishment
  2768: ["lawful", "legitimate"], // legal
  11290: ["incident", "crash"], // accident
  3067: ["prophet"], // messenger
  3077: ["myth"], // superstition
  1473: ["method"], // curriculum
  1573: ["degree", "testimony", "diploma"], // certificate
  1548: ["grant"], // scholarship
  1463: ["institute"], // academy
  2515: ["drill"], // exercise
  2469: ["training", "internship"], // exercise
  2399: ["part", "item"], // (chess) piece
  1481: ["chapter"], // classroom
  11465: ["adhesive", "sticker"], // sticky, stuck
  758: ["board", "plaque", "panel"], // painting, picture
  2250: ["sketch"], // a drawing
  309: ["surname"], // title; nickname
  11104: ["menu"], // list
  1440: ["artistic", "technical"], // technician (UK: engineer)
  1502: ["stage"], // auditorium, theater
  2303: ["viewer"], // spectator
  721: ["role"], // story, floor
  2293: ["celebrity"], // (movie) star
  4483: ["celebrity"], // famous
  2185: ["animation", "cardboard", "cartoons"], // cartoon
  11395: ["scene", "sight"], // view, scenery; appearance
  2365: ["tabla"], // drum
  2460: ["athlete"], // player
  1499: ["field", "court", "stadium"], // playground, schoolyard
  11106: ["fortune"], // luck
  1384: ["athletic", "sporty"], // athlete
  1810: ["cab"], // taxi
  1858: ["parking"], // parking garage
  1797: ["lorry"], // truck (UK: lorry)
  1839: ["crowded", "traffic", "crowd"], // traffic jam
  1905: ["brakes"], // brake
  11298: ["trend"], // direction
  1835: ["rider"], // passenger
  2544: ["guide"], // tour guide
  17: ["journey", "voyage"], // trip
  2667: ["booking", "detention", "holding cell"], // reservation
  114: ["baby"], // infant (who is still being breastfed)
  205: ["twins"], // twin
  227: ["grandchild"], // grandson
  192: ["daddy"], // dad
  193: ["mommy"], // mom (UK: mum)
  225: ["granny", "grandmother"], // grandma
  11306: ["connection"], // relationship
  11309: ["treason"], // betrayal, cheating
  11043: ["envy"], // jealousy
  2928: ["strategy"], // plan
  84: ["method", "approach"], // A way
  2921: ["reason"], // mind; intelligence
  11439: ["origin"], // source
  3558: ["atmosphere", "vibe"], // weather
  11654: ["concept"], // understood, clear
  2943: ["speculation"], // guess
  2033: ["circumstance"], // envelope
  11096: ["condition"], // situation, status
  11400: ["impact"], // effect, influence
  11401: ["alteration"], // change
  11109: ["hazard"], // danger, risk
  11111: ["force"], // strength, power
  1525: ["duty", "obligation"], // homework
  11094: ["significance"], // importance
  11435: ["defect", "shame"], // flaw, fault, disadvantage
  11098: ["instance"], // example
  1581: ["material", "substance", "school subject"], // subject
  11819: ["object", "goal", "thing"], // purpose, aim
  11797: ["argument"], // excuse, pretext
  10047: ["stunned"], // shocked
  11047: ["eager", "thrilled"], // excited, enthusiastic
  11116: ["pride"], // dignity, self-respect
  3073: ["guilt", "fault"], // sin
  11042: ["unit"], // loneliness; unity
  11064: ["explicit"], // frank, honest, direct
  11072: ["persistent"], // stubborn
  2988: ["severe"], // cruel, harsh
  10062: ["serious"], // awesome; dangerous
  2949: ["idiot", "dumb"], // stupid
  2863: ["idiot"], // donkey
  11192: ["brilliant"], // genius
  11107: ["fortunate"], // lucky
  4494: ["negligent", "reckless"], // careless
  3564: ["hideous", "horrible", "ugly"], // miserable, bad
  11407: ["conduct"], // behavior
  11133: ["tremendous"], // great, terrific
  11131: ["fantastic"], // wonderful, splendid
  11479: ["outstanding"], // special, distinctive
  11463: ["uncommon"], // rare
  10060: ["basic", "minor"], // simple, easygoing
  11470: ["main", "fundamental"], // basic, essential
  11469: ["major", "primary", "central"], // main, principal
  4511: ["extra"], // additional
  3247: ["specific", "particular"], // definite
  4468: ["evident"], // clear, obvious
  11124: ["entire"], // complete, full
  11139: ["provisional"], // temporary
  11817: ["haphazard"], // random; unplanned, informal (housing)
  2970: ["sudden", "unexpected"], // surprising
  4517: ["possible", "potential"], // probable, likely
  4515: ["maybe", "can"], // possible
  11596: ["reasonable"], // logical, sensible
  10059: ["plausible"], // reasonable; really?!
  1007: ["harmful", "damaging"], // unhealthy
  11462: ["steady", "consistent"], // fixed, stable, constant
  4509: ["acute"], // sharp
  4486: ["hollow"], // empty; available, free (person)
  4488: ["chubby"], // full
  4505: ["spacious", "broad", "vast"], // wide; loose
  4462: ["profound"], // deep
  565: ["slim"], // thin
  4455: ["tender"], // soft
  4498: ["soaked"], // wet
  4471: ["filthy"], // dirty
  11475: ["prohibited", "banned"], // forbidden, not allowed
  11477: ["in demand"], // required, wanted
  3235: ["neutral"], // neuter
  4514: ["various"], // different
  4460: ["powerful"], // strong
  1400: ["electric", "electrical"], // electrician (repairman)
  1414: ["mechanical"], // mechanic
  3555: ["oriental"], // eastern
  11806: ["everyday"], // daily
  63: ["overdue"], // late
  11053: ["dull"], // boring
  11136: ["worn out"], // exhausted
  11134: ["nasty"], // disgusting, gross
  3825: ["majority of"], // most
  11320: ["most", "majority of"], // most of
  11102: ["portion", "share"], // part
  3182: ["average", "medium"], // intermediate
  1518: ["total", "sum", "score"], // grade (mark, score)
  3257: ["point", "dot", "drop"], // period (UK: full stop)
  729: ["surface"], // roof
  3801: ["space"], // distance
  3800: ["area", "space"], // surface area
  2728: ["top", "peak"], // summit
  11671: ["void", "emptiness", "gap", "blank"], // empty space; free time
  3782: ["colored"], // colorful, multi-colored
  3780: ["dark (color)"], // dark __
  3582: ["dark"], // darkness
  4067: ["afternoon"], // period, era, age
  11301: ["instant"], // moment, second
  10076: ["present", "yes sir"], // okay, right away (polite agreement)
  291: ["wedding anniversary"], // (wedding) anniversary
  11482: ["exactly", "absolutely"], // completely, totally
  10092: ["naturally"], // of course
  10093: ["certainly", "surely"], // definitely, for sure
  4232: ["normally"], // usually
  11144: ["precisely"], // exactly
  10091: ["really"], // actually, truly, indeed
  11481: ["instantly", "at once"], // immediately, right away
  11155: ["nearby"], // near, close; soon
  60: ["rapidly"], // quickly
  11647: ["hardly"], // by force; barely, with difficulty
  4202: ["particularly"], // especially
  11753: ["primarily", "essentially"], // basically; in the first place
  1821: ["straight ahead", "right away"], // straight
  11146: ["sadly"], // unfortunately
  11150: ["to be honest"], // honestly, frankly
  4242: ["extremely"], // very
  19: ["sufficient"], // enough
  4077: ["yet", "not yet"], // just, just now
  4272: ["up"], // upstairs
  21: ["within"], // inside
  22: ["out"], // outside
  4209: ["over there"], // there
  4283: ["therefore", "that's why"], // so
  3827: ["each other", "one another"], // some
  4205: ["another", "other", "second"], // again
  4079: ["long ago"], // a long time ago, in the past
  4224: ["occasionally"], // sometimes
  11164: ["though"], // although, even though
  66: ["but"], // except
  92: ["till"], // until
  4277: ["however", "only", "just", "enough"], // but
  11488: ["either … or"], // either, or else
  11166: ["versus"], // against
  4318: ["among"], // between
  11168: ["amid"], // middle, among
  11755: ["in front of", "before"], // in front (of); ahead
  97: ["near"], // beside
  33: ["as", "similar to"], // Like / comme
  4328: ["in the direction of"], // toward
  11430: ["soul"], // same; self
  4168: ["whom"], // who
  4171: ["which"], // which __
  11535: ["from where"], // from where?
  10086: ["that is", "kind of"], // I mean; like; sort of; so-so
  10089: ["finished", "okay"], // enough, done, okay then, forget it
  10075: ["all right", "walking"], // okay, alright, deal
  10070: ["there isn't", "none", "nothing"], // there is no / there are no
  10069: ["isn't"], // not (negates nouns, adjectives, future)
  11735: ["should"], // must, have to; necessary
  11613: ["I wonder"], // I wonder…
  11323: ["so then"], // then, so (in questions); of course
  11587: ["already (particle)"], // so, then (adds emphasis)
  11185: ["really"], // I swear, honestly; really?
  11179: ["oh my God", "wow"], // oh my goodness!
  11337: ["oh no", "oh my God"], // oh no! (mostly said by women)
  3033: ["OK"], // okay
  3625: ["bastard (insult)"], // dog
  10156: ["idiot", "fool", "naive"], // goofy, silly, foolish
  11705: ["nonsense"], // silliness, foolishness
  10153: ["endless pointless talk"], // nonsense, rambling, making stuff up
  3163: ["Arabian"], // Arabic
  11564: ["verify", "confirm"], // to prove
  11491: ["regard"], // to consider
  2455: ["to beat", "defeat"], // to win (a game)
  11504: ["retreat", "quit"], // to withdraw
  1982: ["tear down"], // to demolish
  2755: ["to sabotage", "ruin"], // to vandalize
  2912: ["burst"], // to explode
  11311: ["embrace"], // to hug
  357: ["weep"], // to cry
  11383: ["to decline"], // to apologize
  11238: ["excuse"], // to forgive
  4373: ["support"], // to cheer, encourage
  2682: ["to rule", "to judge"], // to govern, rule over
  3631: ["coach"], // to train
  2471: ["to practice"], // to exercise, work out
  11489: ["upgrade"], // to develop, improve
  4350: ["regulate"], // to arrange, organize
  4443: ["link", "connect", "attach"], // to tie
  1740: ["to wipe", "scan"], // to delete
  2136: ["to swap", "replace", "to switch"], // to exchange
  4393: ["to adjust", "modify", "amend"], // to edit, correct
  11226: ["add more", "boost"], // to increase
  11227: ["decrease", "lessen"], // to reduce
  11228: ["expand"], // to enlarge, make bigger
  1749: ["to raise", "elevate"], // to upload
  855: ["toss"], // to throw away
  2525: ["drag", "tighten"], // to pull
  2449: ["shoot (a ball)"], // to kick (a ball)
  947: ["drill", "carve"], // to dig
  11233: ["conceal"], // to hide (something)
  4389: ["vanish"], // to disappear
  11211: ["to get lost"], // to be lost
  11231: ["flee"], // to escape, run away
  4371: ["haunt"], // to chase, pursue
  11390: ["monitor"], // to follow, keep up with
  11501: ["spy on"], // to watch, monitor
  10162: ["nab"], // to catch; get annoyed / defensive
  2759: ["detain"], // to arrest
  198: ["to have children", "give birth"], // to have (a child)
  129: ["grow old"], // to grow up, get older
  992: ["go moldy"], // to rot
  3495: ["to freeze up", "be frozen"], // to freeze
  822: ["to heat", "warm up"], // to heat up
  11781: ["blend"], // to mix
  11392: ["vacate"], // to empty; to free up
  2561: ["float"], // to swim
  4414: ["leap", "skip"], // to jump
  11377: ["to spin", "wander"], // to wrap; to turn, go around
  2629: ["descend", "to drop"], // to land
  1794: ["to ride", "board"], // to get on, get in, take (a bus, taxi, etc.)
  11499: ["to deliver", "drop off"], // to connect
  11285: ["to ship"], // to charge (a phone), top up
  4361: ["wager"], // to bet
  10148: ["to ignore", "blow off"], // ignore it, brush it off (imp. m.)
  2710: ["recommend", "to filter"], // to nominate
  2713: ["vote"], // to elect
  1327: ["to appoint", "hire"], // to employ
  1367: ["quit"], // to resign
  2844: ["delay"], // to postpone
  11239: ["compel"], // to force
  4383: ["to ask for"], // to demand
  11240: ["require"], // to need
  1690: ["cure"], // to treat
  2967: ["bother", "upset"], // to annoy
  11241: ["to mark"], // to teach
  11254: ["sign up", "score"], // to record, register
  2086: ["to photograph", "film", "shoot", "to take a picture"], // to photocopy
  2305: ["to clap"], // to applaud
  2887: ["farm"], // to plant
  2258: ["fish", "catch"], // to hunt
  2919: ["to free"], // to liberate
  1969: ["construct"], // to build
  2298: ["to represent"], // to act
  2731: ["to pretend"], // to demonstrate, protest
  685: ["burn"], // to iron
  11376: ["ignite", "turn on"], // to light, set on fire
  11374: ["extinguish"], // to turn off, put out
  3521: ["to revolt", "rebel"], // to erupt
  11213: ["respond"], // to answer, reply
  4220: ["directly", "immediately"], // always
  11088: ["oppose"], // to object
  11222: ["to maintain", "keep"], // to preserve, take care of
  4406: ["to occur"], // to happen
  11246: ["advocate"], // to defend
  11030: ["observe"], // to notice
  11219: ["take part"], // to share, participate
  31: ["significant"], // Important
  11473: ["prior"], // former, previous, ex-
  4461: ["vulnerable"], // weak
  11474: ["accessible"], // available
  11073: ["gentle"], // nice, kind, pleasant
  29: ["anxious"], // worried
  2659: ["relaxing"], // comfortable
  1958: ["municipality", "town hall"], // city hall
  2751: ["attack"], // assault
  1454: ["custody", "nursery", "nursery school", "kindergarten", "daycare"], // preschool
  11599: ["treasury", "cash register"], // safe, vault
  1542: ["subscription"], // enrollment
  2826: ["dealer", "trader"], // merchant
  2690: ["boss", "head"], // president
  3505: ["marsh"], // swamp
  2052: ["reference"], // reference book
  1411: ["worker"], // laborer
  11438: ["savings club"], // association, charity; money-saving circle
  11011: ["concept", "notion"], // idea, thought
  11034: ["rage", "fury"], // anger
  2463: ["hero", "main character"], // champion
  2427: ["match", "game"], // soccer game (UK: football match)
  1381: ["representative"], // actor
  724: ["rental"], // rent
  899: ["coat rack", "coat hanger", "scapegoat"], // hanger
  1277: ["molokhia (jute-leaf stew)"], // Jew’s mallow (slimy green soup)
  11655: ["human"], // human being, person
  3128: ["priest (ancient)", "pharaonic priest"], // minister, pastor
  11421: ["charm", "witchcraft"], // magic
  3155: ["Indian"], // Hindi
  3674: ["pelican"], // swan
  3603: ["tornado"], // hurricane, typhoon, cyclone
  3726: ["torso", "tree trunk"], // trunk
  11428: ["edge"], // someone, anyone; limit
  11303: ["event"], // occasion
  2115: ["voucher"], // coupon
  11095: ["category"], // type, kind, sort
  11020: ["tip"], // advice, piece of advice
  3061: ["spirit"], // soul
  4416: ["to remain", "stay", "keep on"], // to keep, continue (doing)
  11234: ["seek", "search for"], // to look for, search
  4244: ["very well", "perfectly"], // very good
  11126: ["existing", "found"], // present, available, there
  4374: ["pick", "select"], // to choose
  3268: ["universal", "international"], // worldwide
  90: ["architecture", "apartment building"], // building
  1046: ["plain", "solid", "black (of coffee)"], // without sugar (coffee)
  11013: ["narrative"], // story, tale; matter
  11294: ["landscape"], // nature
  2913: ["blast"], // explosion
  2296: ["passage", "corridor"], // aisle
  11404: ["transaction"], // treatment, dealings
  3530: ["sunshine"], // sun
  11097: ["theme"], // subject, topic, matter
  11015: ["consequence", "calendar"], // result, outcome
  2134: ["give back", "restore"], // to return (a purchased item)
  258: ["I love you"],
  1947: ["city center"],
  3472: ["pyramids"],
  3986: ["daily"],
  3988: ["all day long"],
  4035: ["New Year's Eve"],
  4117: ["what time is it", "what's the time"],
  4154: ["nobody"],
  4163: ["nothing at all", "it's nothing"],
  4256: ["so far", "until now", "up to now"],
  10077: ["it's okay", "don't worry"],
  10080: ["you're welcome"],
  10090: ["for real"],
  10105: ["how are you"],
  10106: ["how are you"],
  10107: ["how are you"],
  11003: ["darling", "my love", "sweetheart"],
  11004: ["darling", "my love"],
  11084: ["you're right", "you are right"],
  11170: ["nice to meet you"],
  11180: ["best of luck"],
  11181: ["happy new year", "happy Eid", "many happy returns"],
  11182: ["no worries", "there's no problem"],
  11184: ["hopefully"],
  11338: ["oh my God", "oh my gosh"],
  11340: ["what is that", "what's this"],
  11341: ["what's wrong", "what's the matter"],
  11342: ["what's wrong", "what's the matter"],
  11343: ["what's going on", "what's the matter", "what's wrong", "what's happening"],
  11344: ["never mind"],
  11345: ["I don't know"],
  11349: ["help yourself", "after you"],
  11350: ["God protect you", "may God keep you"],
  11352: ["glad you are safe"],
  11353: ["bye"],
  11354: ["pleased to meet you"],
  11355: ["pleased to meet you"],
  11677: ["God bless you"],
  11682: ["I miss you", "I missed you"],
  11688: ["after you"],
  11736: ["no need"],
  12586: ["long ago"],
  12636: ["rubbish"],
  13103: ["anything else"],
  13189: ["Viva Egypt", "Egypt forever", "long live Egypt"],
  13190: ["mother of the world", "Mother of the World"],
  13191: ["nice to meet you", "welcome", "hello to you"],
  13192: ["welcome", "hello to you"],
  13193: ["many congratulations", "congratulations"],
  13194: ["a thousand thanks", "thank you very much", "many thanks"],
  13195: ["many thanks", "thanks a lot", "thank you very much"],
  13196: ["God keep you safe", "thank you"],
  13197: ["God keep you", "please", "thank you"],
  13198: ["God rest his soul", "rest in peace", "may he rest in peace"],
  13199: ["God rest her soul", "may she rest in peace"],
  13200: ["God is greatest"],
  13201: ["sorry for your loss", "condolences", "my condolences"],
  13202: ["may God forgive me", "God forgive me"],
  13203: ["God forbid"],
  13204: ["God is sufficient for us", "God is all I need"],
  13205: ["there is no god but God"],
  13206: ["glory be to God"],
  13207: ["have mercy", "that's not fair", "shame on you", "have a heart"],
  13208: ["shame on you", "have a heart"],
  13209: ["in the name of God", "the Most Gracious", "the Most Merciful"],
  13210: ["and peace be upon you", "hello"],
  13211: ["good evening"],
  13212: ["good night"],
  13213: ["happy new year", "happy birthday", "happy holidays"],
  13214: ["happy new year", "happy eid", "happy holidays", "happy birthday"],
  13215: ["happy birthday"],
  13216: ["happy Eid", "eid mubarak", "happy holiday"],
  13217: ["happy Eid", "eid mubarak", "blessed Eid"],
  13218: ["Ramadan Kareem", "happy Ramadan"],
  13219: ["glad you are safe", "welcome back", "glad you're safe"],
  13220: ["see you tomorrow"],
  13221: ["how are you doing", "how are you?"],
  13222: ["how are you doing", "how are you?", "what's new with you?"],
  13223: ["all good", "everything is fine", "everything is okay", "everything's fine"],
  13224: ["I am fine", "I'm okay", "I'm fine", "I'm good"],
  13225: ["I am fine", "I'm okay", "I'm fine", "I'm good"],
  13226: ["I miss you", "I missed you"],
  13227: ["I love you"],
  13228: ["I love you"],
  13229: ["so do I", "same here", "me too"],
  13230: ["same here", "me too"],
  13231: ["come on let's go", "let's go"],
  13232: ["let's leave", "let's go"],
  13233: ["oh my goodness"],
  13234: ["what a disaster", "oh no", "this is terrible"],
  13235: ["poor thing", "oh", "how lovely"],
  13236: ["you guys", "everybody", "guys", "everyone"],
  13237: ["hey kid", "hey boy"],
  13238: ["mister", "sir"],
  13239: ["madam", "ma'am"],
  13240: ["driver", "boss", "chief"],
  13241: ["boss", "chief"],
  13242: ["don't want", "I don't want"],
  13243: ["don't want", "I don't want"],
  13244: ["I don't know"],
  13245: ["I don't know"],
  13246: ["I don't understand", "don't get it"],
  13247: ["I don't understand"],
  13248: ["you know what I mean", "do you understand me?", "you know what I mean?"],
  13249: ["no worries", "it's fine", "not a problem", "no problem"],
  13250: ["there's nothing", "nothing", "it's nothing"],
  13251: ["there's no point", "useless", "it's no use", "it's hopeless"],
  13252: ["no way", "incredible", "unbelievable"],
  13253: ["not bad"],
  13254: ["right?", "isn't that so", "isn't it?", "not like that"],
  13255: ["not right now", "not now"],
  13256: ["still early", "it's still early"],
  13257: ["wow", "what's all this?"],
  13258: ["what do you think", "how about it", "what do you think?"],
  13259: ["what's wrong", "what's the problem?"],
  13260: ["what's going on", "what's the matter", "what's the story?", "what's going on?"],
  13261: ["what happened", "what happened?"],
  13262: ["what happened", "what happened?"],
  13263: ["my name is", "my name"],
  13264: ["where are you from", "where are you from?"],
  13265: ["I am from"],
  13266: ["where are you", "where are you?"],
  13267: ["where are you going", "where are you going?"],
  13268: ["how old are you", "how old are you?"],
  13269: ["what are you doing", "what are you doing?"],
  13270: ["what do you want", "what do you want?"],
  13271: ["why is that", "why like that?", "why would you do that?"],
  13272: ["who is this", "who is that", "who's this", "who's that?"],
  13273: ["who's calling", "who is this", "who's this?"],
  13274: ["too expensive", "very expensive"],
  13275: ["where is the bathroom", "where is the toilet", "where's the bathroom?"],
  13276: ["do you speak English", "speak English", "do you speak English?"],
  13277: ["what does that mean", "what does it mean", "what does it mean?"],
  13278: ["take your time", "as you like"],
  13279: ["be careful", "watch out", "take care"],
  13280: ["be careful", "watch out", "take care"],
  13281: ["keep in mind", "remember this", "keep it in mind"],
  13282: ["wait a minute", "hold on", "wait a bit"],
  13283: ["just a second", "one moment", "hold on", "one second"],
  13284: ["just a minute", "one moment", "one minute"],
  13285: ["just a moment", "hold on", "one moment"],
  13286: ["come here"],
  13287: ["come here"],
  13288: ["go away", "get out", "get lost", "get out of here"],
  13289: ["leave me alone"],
  13290: ["shut up", "be quiet"],
  13291: ["that's enough", "enough already"],
  13292: ["that's it", "we're done", "all done"],
  13293: ["that's all", "is that all", "that's it"],
  13294: ["anyway", "either way"],
  13295: ["like that", "like this", "something like that"],
  13296: ["once more", "again", "one more time", "another time"],
  13297: ["one time", "once", "all at once"],
  13298: ["soon", "after a while", "in a little while"],
  13299: ["you're right", "you are right"],
  13300: ["with pleasure", "my pleasure", "gladly"],
  13301: ["with all my respect", "gladly"],
  13302: ["you're welcome", "don't mention it"],
  13303: ["you honored us", "it was an honor having you"],
  13304: ["welcome to Egypt"],
  13305: ["let's hope so", "hopefully", "God willing", "let's hope it works out"],
  13306: ["get well soon", "feel better"],
  13307: ["hang in there", "stay strong", "work hard"],
  13308: ["safe travels", "have a safe trip", "safely"],
  13309: ["get well soon", "bon appetit", "enjoy your meal"],
  13310: ["well done", "good job"],
  13311: ["really cool", "very cool", "really awesome"],
  13312: ["you're funny"],
  13313: ["not a word"],
  13314: ["are you crazy", "you're crazy"],
  13315: ["are you kidding", "are you joking", "you're joking", "you're kidding"],
  13316: ["I swear", "I swear to God"],
  13317: ["hopefully it's good news", "hope all is well"],
  13318: ["God willing"],
  13319: ["let's begin", "here we go", "in God we trust"],
  13320: ["God forbid"],
  13321: ["God forbid"],
  13322: ["I'm hungry", "I am hungry"],
  13323: ["I'm hungry", "I am hungry"],
  13324: ["I'm tired", "I am tired", "I'm sick"],
  13325: ["I'm tired", "I am tired", "I'm sick"],
  13326: ["I'm sorry", "I am sorry"],
  13327: ["I'm sorry", "I am sorry"],
  13328: ["I'm coming"],
  13329: ["I'm leaving", "I'm going"],
  13330: ["I'm Egyptian", "I am Egyptian"],
  13331: ["I'm Egyptian", "I am Egyptian"],
  13332: ["can I ask you something", "can I ask a question?"],
  13333: ["can you help me", "help me", "can you help me?"],
  13334: ["help me", "help"],
  13335: ["bon appetit", "enjoy your meal"],
  13336: ["something sweet", "something nice"],
  13337: ["later on", "afterwards"],
  13338: ["no need", "there's no need"],
  13339: ["Umm Kulthum", "Oum Kalthoum", "Om Kolthoum"],
  13340: ["mother's day", "Mother's Day"],
  13341: ["salt of the earth", "a true", "down-to-earth Egyptian"],
  13342: ["sense of humor", "wit"],
  10014: ["Nescafé"], // instant coffee
  1180: ["anise", "anise tea"], // aniseed
  11567: ["tamarind drink"], // tamarind (drink)
  11591: ["licorice drink"], // licorice (drink)
  3739: ["cloves"], // carnation
  1197: ["oregano"], // thyme
  1172: ["peanuts"], // peanut
  1170: ["almonds"], // almond
  1169: ["hazelnuts"], // nut, hazelnut
  1175: ["walnuts"], // walnut
  11526: ["sunflower seeds", "pumpkin seeds (snack)"], // edible seeds (sunflower, melon)
  1176: ["nuts"], // mixed nuts
  1087: ["gum", "bubble gum"], // chewing gum
  1091: ["chips", "crisps"], // potato chips (UK: crisps)
  1100: ["basbousa (semolina cake)"], // basboosa (syrupy semolina cake)
  1103: ["kunafa (shredded pastry dessert)"], // kunafeh (syrupy fried cheese pastry)
  1104: ["fried dough balls"], // luqmat al-qadi (syrupy deep-fried dough balls)
  1102: ["Eid cookies"], // kahk (shortbread stuffed with dates and nuts)
  1073: ["clotted cream", "cool! (slang)", "custard apple"], // cream
  1083: ["Rumi cheese (hard Egyptian cheese)"], // Romy cheese (a sharp, pungent, hard cheese)
  1077: ["cottage cheese"], // Areesh cheese (similar to cottage cheese or Ricotta)
  1080: ["white cheese", "feta cheese"], // Domiati cheese (soft, white, salty cheese)
  1247: ["sausage"], // hot dog
  1246: ["spicy sausage"], // sausage
  1239: ["cured beef"], // pastrami
  1293: ["Egyptian falafel"], // falafel
  1119: ["chickpeas", "hummus"], // chickpea
  11945: ["instant noodles"], // noodles
  1264: ["prawns"], // shrimp
  1262: ["oysters", "shellfish"], // oyster
  1223: ["marmalade"], // jam
  1299: ["pickles", "pickle"], // pickled vegetables
  1300: ["pickles"], // pickled vegetables
  1218: ["Egyptian flatbread"], // pita bread (whole wheat)
  1216: ["soft white bread roll"], // baguette, sandwich roll
  1222: ["sliced bread"], // toast
  1165: ["pomegranates"], // pomegranate
  1149: ["apricots"], // apricot
  1164: ["plums"], // plum
  1153: ["cherries"], // cherry
  1151: ["mulberries", "berries", "mulberry"], // berry
  1168: ["mandarin"], // tangerine
  1155: ["figs"], // fig
  1130: ["peas"], // pea
  1138: ["nepotism (slang)"], // zucchini (UK: courgette)
  1134: ["yam"], // sweet potato
  1111: ["beets", "beetroot"], // beet(root)
  1132: ["radishes"], // radish
  1192: ["mint"], // peppermint, spearmint
  1125: ["mushrooms"], // mushroom
  1126: ["mushrooms"], // mushroom
  3746: ["aloe vera"], // cactus
  10131: ["Arabian jasmine"], // great, spotless, awesome
  2881: ["chopped straw"], // hay
  11891: ["weed", "marijuana"], // grass; hashish, cannabis
  3747: ["algae", "seaweed"], // moss
  3725: ["branch office"], // branch
  11894: ["thorn"], // thorns
  3749: ["pit"], // seed
  2886: ["garden"], // orchard
  3730: ["oak", "acorns"], // oak tree
  3732: ["pine", "pine nuts"], // pine tree
  3735: ["willow"], // willow tree
  3734: ["sycamore fig"], // sycamore tree
  1095: ["cookies"], // cookie
  1240: ["ground beef", "ground meat"], // minced meat
  1232: ["omelette"], // omelet
  1230: ["boiled eggs", "hard-boiled egg"], // boiled egg
  1227: ["egg yolk"], // yolk
  1154: ["dates"], // date
  1209: ["macaroni"], // pasta
  1204: ["tomato sauce", "sauce"], // salsa, tomato puree
  1199: ["dressing"], // sauce
  1055: ["ale"], // beer
  810: ["soup bowl"], // bowl
  852: ["coffee machine"], // coffee maker
  11956: ["trunk"], // box, chest, crate
  11607: ["knob"], // doorknob, handle
  718: ["flat", "condo"], // apartment (UK: flat)
  614: ["gown"], // dress
  940: ["shaving foam"], // shaving cream
  547: ["genitals"], // sexual organs, private parts
  12534: ["limb"], // edge, tip, end; party (in a deal)
  2866: ["hog", "swine"], // pig
  2878: ["stallion", "steed"], // horse
  3675: ["reptile"], // reptiles
  3662: ["turtledove"], // dove
  808: ["thorn", "fishbone"], // fork
  1177: ["herbs"], // fresh herbs
  10028: ["minibus"], // microbus (shared van)
  13040: ["retirement home"], // nursing home
  13023: ["racetrack"], // ring, arena, rink
  1438: ["cabbie", "cab driver"], // taxi driver
  2088: ["photocopier", "copier"], // photocopy machine
  2428: ["football field", "football pitch"], // soccer field (UK: football pitch)
  12048: ["earnings"], // profit
  11532: ["ledger"], // notebook, register
  11937: ["psychiatric"], // psychological
  11040: ["nervousness"], // tension, stress
  2963: ["glad"], // happy
  10058: ["ordinary", "usual"], // normal, fine, no big deal
  12412: ["tremendous"], // amazing, awesome; terrible
  11130: ["horrible", "dreadful"], // terrible, awful; terrific
  12430: ["marvelous", "glorious"], // great, magnificent
  2813: ["wealthy"], // rich
  12333: ["undercover"], // secret, confidential
  4499: ["stiff"], // dry
  2245: ["to mend"], // to patch, darn
  370: ["to sniff"], // to smell
  3014: ["to complain"], // to complain about
  2843: ["to eliminate"], // to cancel
  11672: ["to take an oath"], // to swear (an oath)
  11235: ["to pledge"], // to promise
  11326: ["fun and noise"], // commotion, noisy fun
  10160: ["quarrel"], // fight, big argument
  11885: ["porcupine"], // hedgehog
  3650: ["rhino"], // rhinoceros
  3642: ["hippo"], // hippopotamus
  3637: ["panther", "leopard", "jaguar"], // cheetah
  13089: ["veal"], // calf
  3636: ["water buffalo"], // buffalo
  2867: ["lamb"], // sheep
  3703: ["clothes moth"], // moth
  11880: ["caterpillar", "maggot"], // worm (single)
  3708: ["hornet"], // wasp
  3693: ["roach"], // cockroach
  3699: ["lice"], // louse (lice)
  11618: ["wall lizard"], // gecko
  3677: ["alligator"], // crocodile
  3712: ["feather"], // feathers
  3627: ["crate", "rib cage"], // cage
  3690: ["hive"], // beehive
  536: ["thyroid"], // gland
  843: ["pelvis", "basin", "flower bed"], // sink
  3251: ["vertebra"], // paragraph
  13068: ["paunch", "pot belly"], // belly, gut
  359: ["nostrils"], // nose
  419: ["throat"], // larynx
  410: ["drool"], // saliva
  454: ["moustache"], // mustache
  451: ["fringe"], // bangs (UK: fringe)
  439: ["smooth hair"], // straight hair
  11577: ["pail"], // bucket
  854: ["trash can"], // garbage can (UK: dustbin)
  812: ["handkerchief", "tissue"], // napkin
  56: ["coffee cup", "teacup"], // cup
  834: ["cooking pot", "saucepan"], // pot
  835: ["frying pan", "skillet"], // pan
  11545: ["kettle"], // teapot
  840: ["mixer", "faucet mixer"], // blender
  818: ["cooker"], // stove (UK: cooker)
  681: ["washer"], // washing machine
  814: ["closet"], // cupboard, cabinet
  866: ["comforter"], // duvet, quilt
  748: ["rug"], // carpet
  2507: ["runner rug", "baby walker"], // running machine, treadmill
  1903: ["doormat", "mat"], // pedal
  11568: ["frame"], // picture frame
  11723: ["table lamp", "lampshade"], // lamp (bedside, table)
  775: ["light bulb", "bulb"], // lamp
  11962: ["torch", "headlight"], // flashlight, spotlight; scout
  785: ["power strip", "subscriber"], // extension cord, adapter
  752: ["drape"], // curtain, blinds
  844: ["tap"], // faucet (UK: tap)
  907: ["tub"], // bathtub
  909: ["satellite dish"], // shower
  926: ["boiler"], // (gas) water heater
  12528: ["necklace"], // chain, series
  795: ["salon", "formal living room"], // formal sitting room (for entertaining guests)
  1988: ["cellar"], // basement
  11836: ["storage room"], // warehouse, storeroom, storage
  731: ["wall"], // fence
  737: ["luggage"], // furniture
  11800: ["remote"], // remote control
  2534: ["scales", "Libra"], // scale
  770: ["to shake off"], // to dust
  12741: ["to flip"], // to stir, flip through
  596: ["trousers"], // (pair of) pants (UK: trousers)
  593: ["tee shirt"], // t-shirt
  628: ["pullover"], // sweater
  627: ["overcoat", "lab coat"], // coat
  602: ["tuxedo"], // suit
  617: ["face veil"], // niqab
  633: ["gloves", "glove"], // a pair of gloves
  621: ["brimmed hat"], // hat
  623: ["cap", "skullcap"], // skull cap, (knit) beanie
  622: ["baseball cap"], // (baseball) cap
  11966: ["tiara"], // crown
  620: ["buckle"], // barrette, hair clip
  607: ["tie"], // necktie
  647: ["spring"], // zipper
  583: ["underpants", "briefs"], // panties
  581: ["tank top", "jersey"], // undershirt (also: T-shirt, soccer jersey; UK: vest)
  584: ["stockings"], // pantyhose, tights
  638: ["swimming trunks"], // swimsuit, bathing suit
  656: ["flip-flops", "flip flops"], // (pair of) slippers
  654: ["sandal"], // (pair of) sandals
  11585: ["tennis shoes"], // sneakers, running shoes
  653: ["boot"], // (pair of) boots
  657: ["shoelace"], // shoelaces
  598: ["denim"], // jeans
  11958: ["injection"], // needle
  2082: ["safety pin"], // pin, pushpin; paperclip; staple
  696: ["eyeglasses", "goggles"], // glasses
  697: ["lenses"], // contact lenses
  706: ["earrings"], // earring
  708: ["bead necklace"], // necklace
  704: ["bangle"], // bracelet
  11968: ["pearl"], // pearls
  710: ["diamond"], // diamonds
  713: ["emerald"], // emeralds
  711: ["sapphire"], // ruby
  1408: ["hair salon"], // hairdresser
  918: ["hair dryer", "blow dryer"], // hairdryer
  11528: ["eyeliner"], // kohl (eyeliner)
  938: ["razor blade"], // razor (blade)
  939: ["clippers", "razor"], // electric razor
  2532: ["cord"], // a jump rope
  1827: ["heavy chain"], // chain
  11960: ["tool kit"], // tools, equipment, kit
  11826: ["paintbrush"], // brush
  11581: ["asphalt"], // tar; awful, rubbish (slang)
  11837: ["scaffold"], // scaffolding
  11852: ["sewer", "sewage system"], // sewage, sewers
  10031: ["kiosk", "booth", "newsstand"], // street kiosk, corner shop
  12121: ["cell", "dungeon"], // prison cell
  13039: ["bunker"], // shelter, orphanage, refuge
  2853: ["mill"], // factory
  1501: ["lab"], // laboratory
  12024: ["repair shop"], // workshop, garage
  2857: ["ranch", "plantation"], // farm
  11901: ["animal pen"], // barn, stable, pen (for animals)
  2269: ["movie theater"], // cinema
  2122: ["shopping center"], // (shopping) mall
  10033: ["grocery store"], // supermarket
  1435: ["grocer", "grocery store"], // shopkeeper
  1960: ["groceries"], // grocery store
  819: ["bakery"], // oven
  1924: ["petrol station"], // gas station (UK: petrol station)
  12196: ["theme park"], // amusement park
  52: ["coffeehouse", "cafe"], // coffee
  2762: ["courthouse", "courtroom"], // court
  11777: ["paramedics"], // ambulance; first aid
  11856: ["grave"], // soil, earth; tomb
  3126: ["chapel"], // church
  11846: ["convent"], // monastery
  1948: ["plaza", "roundabout"], // square
  1860: ["alleyway"], // lane
  11522: ["pothole", "ditch"], // hole, pit
  1851: ["traffic signal"], // traffic light
  1829: ["motorbike"], // motorcycle
  12220: ["police truck"], // boxing; punch
  12234: ["chopper"], // helicopter
  10: ["kite"], // plane
  11: ["ship"], // boat
  2156: ["sailboat"], // felucca (river sailboat)
  2638: ["railway station"], // train station
  1857: ["bus stop", "bus station"], // parking lot (UK: car park)
  11730: ["horn"], // car horn
  1895: ["rubber"], // tire (UK: tyre)
  1874: ["condom"], // hood (UK: bonnet)
  11714: ["muffler", "tailpipe"], // exhaust pipe
  1892: ["painting"], // dashboard
  1830: ["hard hat"], // helmet
  12971: ["traffic ticket"], // violation, ticket, fine
  735: ["janitor"], // doorman
  1406: ["garbage man"], // garbage collector (UK: dustman)
  12017: ["bouncer"], // bodyguard
  1392: ["cash register"], // cashier
  1431: ["sales representative"], // salesperson
  1380: ["bookkeeper"], // accountant
  12013: ["newscaster"], // TV host, broadcaster, announcer
  12991: ["reporter"], // journalist
  2058: ["songwriter"], // writer, author
  1383: ["performer"], // artist
  1402: ["peasant"], // farmer
  1430: ["seaman"], // sailor
  1420: ["aviator"], // pilot
  1834: ["chauffeur"], // driver
  2045: ["mailman", "postman"], // mail carrier (UK: postman)
  10035: ["delivery guy"], // delivery
  11574: ["jester"], // clown
  11998: ["aide"], // assistant, helper
  11265: ["interview"], // job interview
  11999: ["foreman"], // supervisor
  3575: ["cold"], // coolness, coldness
  1682: ["pimple", "zit"], // pill
  1196: ["diabetes"], // sugar
  11039: ["blood pressure"], // pressure, stress
  1684: ["syringe"], // injection, shot
  1670: ["plaster"], // bandage, Band-Aid
  11971: ["surgical mask"], // face mask
  11580: ["anesthesia"], // anesthetic
  1624: ["doctor's office"], // doctor’s office, clinic
  11593: ["emergency room"], // emergency
  11314: ["psychologist"], // psychiatrist, therapist
  1442: ["vet"], // veterinarian
  11916: ["physical therapy"], // physiotherapy
  1642: ["pass out"], // to faint
  2421: ["football"], // ball
  2563: ["pool"], // swimming pool
  2268: ["decoy"], // bait
  2424: ["goal net"], // goal
  12213: ["wine glass"], // cup, trophy
  11610: ["card game", "deck of cards"], // playing cards
  2407: ["luck"], // dice
  12232: ["jigsaw puzzle"], // puzzle
  2386: ["bride"], // doll, puppet
  2387: ["stuffed animal"], // teddy bear
  11878: ["spinning top"], // bee (single)
  2367: ["stick", "build", "figure"], // oud, lute
  2368: ["reed flute", "flute"], // ney (reed flute)
  2767: ["qanun (zither)"], // law
  2344: ["troupe", "team"], // band, group
  11646: ["mahraganat song"], // festival; Egyptian street-music style
  2216: ["disc", "CD", "cylinder"], // (vinyl) record
  2383: ["belly dance"], // belly dancing
  10017: ["link", "adapter", "connection"], // cable, adapter cord
  10020: ["router"], // Wi-Fi router
  10025: ["application"], // app (spoken)
  10021: ["package", "bouquet"], // data plan, mobile bundle
  1781: ["phone call"], // (phone) call
  11783: ["battery cell"], // stone, rock
  13000: ["motorbike (slang)"], // machine
  2073: ["rubber"], // eraser (UK: rubber)
  2083: ["staple gun"], // stapler
  1491: ["whiteboard"], // blackboard
  2071: ["pen"], // ballpoint pen
  1486: ["exercise book"], // notebook
  11632: ["story", "fairy tale"], // bedtime story, tale
  12195: ["comic strip"], // comics, memes
  2040: ["expulsion"], // package, parcel
  2036: ["postage stamp"], // stamp
  10034: ["morning assembly"], // line, queue
  11701: ["school smock"], // apron, bib
  11570: ["Miss"], // female teacher; older sister (address)
  3232: ["addition"], // plural
  11812: ["gun", "revolver"], // pistol, handgun
  2911: ["hand grenade"], // grenade
  2914: ["land mine"], // mine
  3263: ["bow", "arch"], // parenthesis, bracket
  12093: ["brigade"], // battalion
  2744: ["burglar", "robber"], // thief
  11191: ["scammer"], // con man, swindler
  12107: ["mob"], // gang
  12108: ["mob"], // mafia
  2778: ["prisoner", "inmate"], // in prison, imprisoned
  11287: ["clue"], // evidence, proof; guide
  2742: ["robbery"], // theft
  12969: ["burglary"], // robbery, break-in
  12101: ["snatching"], // kidnapping, abduction
  12111: ["counterfeiting"], // forgery
  12112: ["bribery"], // bribe
  12102: ["sexual harassment"], // harassment
  3500: ["irrigation canal"], // canal
  2547: ["shore"], // beach
  3621: ["dryness"], // drought
  38: ["plain"], // easy
  1998: ["solid"], // steel
  3535: ["shooting star", "meteor"], // meteorite, falling star
  11874: ["dampness"], // humidity, moisture
  3578: ["heat wave"], // heatwave
  11899: ["fodder"], // animal feed
  3755: ["flowerpot"], // plant pot
  3752: ["to irrigate"], // to water (a plant)
  11419: ["naughty child"], // ghost, demon; little devil (naughty child)
  11418: ["genies"], // jinn, spirits
  12141: ["phantom"], // ghost
  12136: ["crucifix"], // cross
  1424: ["preacher"], // priest
  174: ["sarcophagus"], // coffin
  334: ["evil eye"], // eye
  12140: ["sorceress"], // witch
  3109: ["to perform ablution"], // to perform ritual ablutions
  13075: ["tyrant"], // pharaoh
  176: ["tomb", "graveyard", "tombs"], // cemetery
  2329: ["water pipe"], // shisha, hookah, water-pipe
  224: ["grandfather", "granddad"], // grandpa
  12198: ["fireworks"], // firecrackers, rockets
  12490: ["sexy", "sensational"], // exciting, interesting, provocative
  1405: ["host", "steward"], // flight attendant
  2570: ["refugee camp", "campsite"], // camp
  2802: ["coins", "small change"], // change (coins)
  2581: ["debit card"], // visa
  2099: ["invoice"], // receipt
  2006: ["pawn"], // mortgage, home loan
  12038: ["stock market"], // stock exchange
  11067: ["miser"], // stingy, cheap (person)
  13098: ["sale"], // reduction, discount
  2123: ["souk"], // market, shopping area
  11575: ["spit"], // skewer
  11539: ["tobacco"], // smoke
  12193: ["screenplay"], // script, scenario
  13028: ["set", "decoration"], // decor, scenery
  12187: ["traditional puppet"], // puppet, clown
  12956: ["village chief"], // mayor
  2685: ["vizier"], // minister, secretary
  2712: ["election"], // elections
  12367: ["surprise"], // amazement, astonishment
  12406: ["sucker"], // fool, gullible
  10150: ["obnoxious"], // annoying, pushy, unpleasant
  10151: ["tease"], // annoying, jerky, nosy
  11080: ["loser"], // failure, unsuccessful
  12458: ["clear"], // transparent
  1001: ["hot"], // spicy
  11951: ["stingy (slang)"], // rotten, moldy
  12471: ["phony"], // fake, counterfeit
  13133: ["fake"], // tradition; imitation
  11478: ["hung-up", "tricky"], // complicated, complex
  12947: ["fictional"], // fake, imaginary
  12747: ["to creep"], // to crawl
  12717: ["to scrape"], // to scratch, rub
  528: ["to knock", "to hammer", "to pound"], // to beat, palpitate
  1274: ["to suck", "to siphon"], // to sip
  12825: ["to glow"], // to light up, illuminate
  12824: ["to sparkle", "to glitter"], // to polish, shine
  11691: ["to mumble"], // to mutter, grumble
  11683: ["to kid"], // to joke, kid around
  4408: ["to assist"], // to help
  12800: ["to wave"], // to point, gesture, signal
  1488: ["to move", "to transfer"], // to copy
  13091: ["vapor"], // steam
  13046: ["scrap metal"], // scrap, junk
  11717: ["old junk (collected by street buyers)"], // junk, second-hand scrap
  12201: ["practical joke", "landfill"], // prank
  12144: ["fairy"], // mermaid, nymph
  10144: ["group of friends", "clique"], // friend group, crew, squad
  10142: ["dependable guy", "decent person"], // stand-up, decent, generous, reliable
  2966: ["to get on someone's nerves"], // to annoy
  3769: ["baby blue"], // light blue
  11626: ["mauve"], // purple
  3765: ["hot pink"], // fuchsia
  3894: ["thousand"], // one thousand
  4369: ["to switch"], // to change
  18: ["able", "capable"], // can, able to
  2646: ["access"], // arrival
  11471: ["officially"], // official, formal
  4485: ["engaged", "occupied"], // busy
  11046: ["ashamed"], // embarrassed, awkward
  11680: ["ashamed"], // shy, embarrassed
  4412: ["to intend", "to plan"], // to intend to
  4422: ["to intend"], // to mean
  2737: ["liberty"], // freedom
  12099: ["homicide"], // murder
  12983: ["possession"], // ownership, property
  12134: ["psychic"], // spiritual
  1346: ["bureau", "desk"], // office
  1561: ["campus"], // university campus
  10057: ["sober", "awake"], // alert, sharp, wide awake
  11533: ["ape"], // monkey
  11537: ["porch"], // balcony
  12942: ["maniac"], // obsessed; freak
  13183: ["worthless", "useless"], // unnecessary, pointless
  1692: ["contagion"], // infection
  11008: ["native"], // original, genuine, authentic
  3484: ["canyon"], // valley
  12665: ["to presume"], // to assume, suppose
  12397: ["devoted"], // loyal, sincere, faithful
  12959: ["advertising"], // propaganda, publicity
  11799: ["bounty"], // reward, bonus
  128: ["teenage"], // adolescent, teenager
  11859: ["attraction", "charisma"], // gravity; attractiveness, charm
  4388: ["to disagree"], // to differ
  1479: ["correctly"], // right, correct
  11686: ["sloppy"], // messy, scruffy
  1865: ["freeway"], // highway, expressway (UK: motorway)
  3649: ["hare"], // rabbit
  432: ["redhead"], // red hair
  1439: ["schoolteacher"], // teacher
  178: ["tombstone"], // gravestone, headstone
  544: ["aorta"], // artery
  3516: ["dune"], // sand dunes
  3638: ["antelope"], // deer, gazelle
  12200: ["blister"], // bubble
  2261: ["hound"], // hunting dog
  3706: ["tarantula"], // spider
  324: ["cranium"], // skull
  1050: ["ground coffee"], // coffee beans
  2181: ["football game"], // soccer match
  2324: ["cigarette lighter"], // lighter
  925: ["ice water"], // cold water
  1086: ["burger"], // hamburger
  1158: ["lemons", "limes", "lemonade"], // lemon
  801: ["dinner table"], // dining table
  3720: ["plants", "vegetation"], // plant
  3671: ["sparrow"], // small bird (sparrow, finch, etc.)
  512: ["sole of the foot"], // sole
  497: ["toenail", "nail"], // fingernail
  449: ["braid"], // braids
  849: ["electric kettle"], // kettle
  902: ["nightstand"], // bedside table
  618: ["headscarf"], // (women’s) scarf
  958: ["adjustable wrench"], // wrench (UK: spanner)
  749: ["tile"], // tiles
  12197: ["swings", "playground swings"], // swing
  175: ["graveyard"], // cemetery
  3435: ["corniche", "waterfront promenade"], // The Nile Corniche
  1831: ["auto rickshaw"], // tuk-tuk, auto-rickshaw
  1837: ["driver's license", "license"], // driver’s license
  1394: ["street sweeper"], // cleaner
  11264: ["freelancer"], // freelance
  463: ["pimples"], // acne
  2499: ["dumbbells", "weights"], // a dumbbell
  12214: ["keychain"], // medal
  11423: ["riddles", "puzzles"], // riddle, puzzle, mystery
  2363: ["fiddle"], // violin
  2205: ["aerial"], // antenna
  11286: ["to put down"], // to download
  2064: ["essay"], // article
  3060: ["supplication"], // prayer
  11716: ["display window"], // shop window
  1403: ["fireman"], // firefighter
};
