import { formatRawRomanization, stripDiacritics } from '../lib/arabic';
import type { EntryKind, RawEntry } from '../lib/types';

/**
 * Core vocabulary supplement: common words missing from the base deck.
 *
 * Every row was checked for real usage before being added: `corpus` is how often
 * it (or an inflected form) occurs in a 1.4M-word Egyptian Arabic Wikipedia corpus
 * (github.com/motazsaad/egy-arb-dialect-id, CC BY-SA 4.0), `zipf` is its general
 * Arabic frequency (wordfreq). Rows need corpus >= 3 or zipf >= 2.5. This shows the
 * spelling is in use; glosses and Cairene pronunciations are editorial and have not
 * been reviewed by a native speaker.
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
  corpus: number,
  zipf: number,
  plural?: string,
  pluralRomanization?: string,
  grammar?: string,
];

const ROWS: CoreRow[] = [
  [3, "w", "حَبيبي", "ɧabībi", "my dear, my love; buddy (to a man)", 135, 4.6, "حَبايْبي", "ɧabáybi", "m."],
  [3, "w", "حَبيبْتي", "ɧabíbti", "my dear, my love (to a woman)", 17, 4.52, "حَبايْبي", "ɧabáybi", "f."],
  [58, "w", "يا حَبيبي", "ya ɧabībi", "my dear, buddy (addressing a man)", 135, 4.6],
  [58, "w", "يا حَبيبْتي", "ya ɧabíbti", "my dear, sweetheart (addressing a woman)", 17, 4.52],
  [33, "w", "مُحْتَرَم", "muɧtáram", "respectable, decent, respectful", 29, 4.15, "مُحْتَرَمين", "muɧtaramīn", "m."],
  [57, "w", "جامِد", "gāmid", "hard, solid; strong, intense", 328, 3.49, "جامْدين", "gamdīn", "m."],
  [57, "w", "حَقيقي", "ɧaʔīʔi", "real, true, genuine", 315, 5.02, "حَقيقِيّين", "ɧaʔiʔiyyīn", "m."],
  [57, "w", "أَصْلي", "ʔáȿli", "original, genuine, authentic", 139, 4.79, undefined, undefined, "m."],
  [53, "w", "بِصَحيح", "biȿaɧīɧ", "for real, truly", 2, 2.97],
  [31, "w", "حَقيقة", "ɧaʔīʔa", "truth, reality, fact", 129, 5.26, "حَقايِق", "ɧaʔāyiʔ", "f."],
  [31, "w", "فِكْرة", "fíkra", "idea, thought", 330, 5.3, "أَفْكار", "ʔafkār", "f."],
  [31, "w", "سِرّ", "sirr", "secret", 126, 4.68, "أَسْرار", "ʔasrār", "m."],
  [31, "w", "حِكاية", "ɧikāya", "story, tale; matter", 169, 4.42, "حِكايات", "ɧikayāt", "f."],
  [31, "w", "سَبَب", "sábab", "reason, cause", 443, 5.29, "أَسْباب", "ʔasbāb", "m."],
  [31, "w", "نَتيجة", "natīga", "result, outcome", 295, 5.3, "نَتايِج", "natāyig", "f."],
  [31, "w", "فَرْق", "farʔ", "difference", 458, 4.93, "فُروق", "furūʔ", "m."],
  [31, "w", "حَلّ", "ɧall", "solution", 187, 5.13, "حُلول", "ɧulūl", "m."],
  [31, "w", "غَلْطة", "ɣálʈa", "mistake, error", 51, 3.99, "غَلَطات", "ɣalaʈāt", "f."],
  [31, "w", "فُرْصة", "fúrȿa", "chance, opportunity", 157, 5.28, "فُرَص", "fúraȿ", "f."],
  [31, "w", "نَصيحة", "naȿīɧa", "advice, piece of advice", 17, 4.37, "نَصايِح", "naȿāyiɧ", "f."],
  [31, "w", "تَجْرُبة", "tagrúba", "experience; experiment, trial", 97, 4.92, "تَجارِب", "tagārib", "f."],
  [31, "w", "مَعْلومة", "ma3lūma", "piece of information, fact", 106, 5.17, "مَعْلومات", "ma3lumāt", "f."],
  [31, "w", "هَدَف", "hádaf", "goal, aim, target", 246, 5.07, "أَهْداف", "ʔahdāf", "m."],
  [31, "w", "تَفْكير", "tafkīr", "thinking", 149, 4.98, undefined, undefined, "m."],
  [31, "w", "تَرْكيز", "tarkīz", "focus, concentration", 51, 4.74, undefined, undefined, "m."],
  [31, "w", "مَعْنى", "má3na", "meaning, sense", 129, 5.03, "مَعاني", "ma3āni", "m."],
  [31, "w", "تَفْصيلة", "tafȿīla", "detail", 0, 2.61, "تَفاصيل", "tafaȿīl", "f."],
  [31, "v", "رَكِّز", "rákkiz", "to focus, concentrate", 68, 4.42],
  [31, "v", "اكْتَشَف", "iktášaf", "to discover, find out", 248, 4.59],
  [31, "v", "لاحِظ", "lāɧiʐ", "to notice", 47, 4.36],
  [31, "v", "شَكّ", "šakk", "to doubt, suspect", 67, 4.83],
  [32, "w", "مَشاعِر", "mašā3ir", "feelings, emotions", 42, 4.68, undefined, undefined, "pl."],
  [32, "w", "فَرْحة", "fárɧa", "joy, happiness", 63, 4.02, undefined, undefined, "f."],
  [32, "w", "غَضَب", "ɣáɖab", "anger", 87, 4.61, undefined, undefined, "m."],
  [32, "w", "زَعَل", "zá3al", "upset, hurt feelings", 16, 3.13, undefined, undefined, "m."],
  [32, "w", "أَمَل", "ʔámal", "hope", 128, 4.86, "آمال", "ʔāmāl", "m."],
  [32, "w", "ثِقة", "síqa", "trust, confidence", 49, 4.67, undefined, undefined, "f."],
  [32, "w", "راحة", "rāɧa", "comfort, rest", 31, 4.58, undefined, undefined, "f."],
  [32, "w", "ضَغْط", "ɖaɣʈ", "pressure, stress", 114, 4.97, "ضُغوط", "ɖuɣūʈ", "m."],
  [32, "w", "تَوَتُّر", "tawáttur", "tension, stress", 42, 4.49, undefined, undefined, "m."],
  [32, "w", "مِتْوَتَّر", "mitwáttar", "tense, stressed, nervous", 2, 3.46, "مِتْوَتَّرين", "mitwattarīn", "m."],
  [32, "w", "وِحْدة", "wíɧda", "loneliness; unity", 387, 5.0, undefined, undefined, "f."],
  [32, "w", "غيرة", "ɣīra", "jealousy", 113, 4.75, undefined, undefined, "f."],
  [32, "w", "غَيْران", "ɣayrān", "jealous", 0, 2.74, "غَيْرانين", "ɣayranīn", "m."],
  [32, "w", "فَخور", "faxūr", "proud", 7, 4.04, "فَخورين", "faxurīn", "m."],
  [32, "w", "مُحْرَج", "múɧrag", "embarrassed, awkward", 3, 3.53, "مُحْرَجين", "muɧragīn", "m."],
  [32, "w", "مِتْحَمِّس", "mitɧámmis", "excited, enthusiastic", 12, 3.86, "مِتْحَمِّسين", "mitɧammisīn", "m."],
  [32, "w", "مِسْتَغْرَب", "mistáɣrab", "surprised, puzzled", 5, 3.32, "مِسْتَغْرَبين", "mistaɣrabīn", "m."],
  [32, "w", "مُفاجْأة", "mufágʔa", "surprise", 10, 4.31, "مُفاجَآت", "mufagaʔāt", "f."],
  [32, "w", "نَدْمان", "nadmān", "regretful, sorry", 4, 2.24, "نَدْمانين", "nadmanīn", "m."],
  [32, "w", "مُحْبَط", "múɧbaʈ", "frustrated, discouraged", 2, 3.66, "مُحْبَطين", "muɧbaʈīn", "m."],
  [32, "w", "مُكْتَئِب", "muktáʔib", "depressed", 5, 2.96, "مُكْتَئِبين", "muktaʔibīn", "m."],
  [32, "w", "مُمِلّ", "mumíll", "boring", 2, 3.84, undefined, undefined, "m."],
  [32, "w", "مَلَل", "málal", "boredom", 14, 3.9, undefined, undefined, "m."],
  [32, "v", "وَحَش", "wáɧaš", "to be missed by (someone)", 146, 4.02],
  [32, "v", "زِعِل", "zí3il", "to get upset, be hurt", 26, 3.13],
  [32, "v", "فِرِح", "fíriɧ", "to be happy, rejoice", 144, 4.37],
  [32, "v", "اتْضايِق", "itɖāyiʔ", "to get annoyed, upset", 4, 2.77],
  [32, "v", "اتْعَصَّب", "it3áȿȿab", "to lose one's temper, get angry", 1, 2.52],
  [32, "v", "هِدي", "hídi", "to calm down", 122, 4.55],
  [32, "v", "طَمِّن", "ʈámmin", "to reassure", 6, 2.12],
  [32, "v", "نِدِم", "nídim", "to regret", 11, 3.76],
  [32, "v", "اسْتَغْرَب", "istáɣrab", "to be surprised, find strange", 26, 3.39],
  [33, "w", "صَريح", "ȿarīɧ", "frank, honest, direct", 22, 4.16, "صُرَحا", "ȿúraɧa", "m."],
  [33, "w", "كَدّاب", "kaddāb", "liar", 10, 2.13, "كَدّابين", "kaddabīn", "m."],
  [33, "w", "أَمين", "ʔamīn", "honest, trustworthy", 315, 4.74, "أُمَنا", "ʔúmana", "m."],
  [33, "w", "بَخيل", "baxīl", "stingy, cheap (person)", 11, 3.3, "بُخَلا", "búxala", "m."],
  [33, "w", "أَناني", "ʔanāni", "selfish", 2, 3.43, "أَنانيّين", "ʔananiyyīn", "m."],
  [33, "w", "مَغْرور", "maɣrūr", "arrogant, conceited", 3, 3.36, "مَغْرورين", "maɣrurīn", "m."],
  [33, "w", "شُجاع", "šugā3", "brave", 51, 4.23, "شُجْعان", "šug3ān", "m."],
  [33, "w", "جَبان", "gabān", "cowardly, coward", 27, 3.57, "جُبَنا", "gúbana", "m."],
  [33, "w", "عَنيد", "3anīd", "stubborn", 1, 3.55, undefined, undefined, "m."],
  [33, "w", "لَطيف", "laʈīf", "nice, kind, pleasant", 53, 4.43, "لُطاف", "luʈāf", "m."],
  [33, "w", "قَليل الأَدَب", "ʔalīl ilʔádab", "rude, ill-mannered", 204, 4.77],
  [33, "w", "فُضولي", "fuɖūli", "curious, nosy", 0, 3.31, "فُضوليّين", "fuɖuliyyīn", "m."],
  [33, "w", "مَوْهوب", "mawhūb", "talented, gifted", 18, 3.59, "مَوْهوبين", "mawhubīn", "m."],
  [33, "w", "مَوْهِبة", "mawhíba", "talent, gift", 34, 4.01, "مَواهِب", "mawāhib", "f."],
  [33, "w", "شاطِر", "šāʈir", "clever, good at something", 28, 3.43, "شُطّار", "šuʈʈār", "m."],
  [33, "w", "ناجِح", "nāgiɧ", "successful", 76, 4.33, "ناجْحين", "nagɧīn", "m."],
  [33, "w", "فاشِل", "fāšil", "failure, unsuccessful", 24, 4.01, "فاشْلين", "fašlīn", "m."],
  [33, "w", "مَسْؤول", "masʔūl", "responsible; official", 42, 4.67, "مَسْؤولين", "masʔulīn", "m."],
  [33, "w", "مَسْؤولِيّة", "masʔulíyya", "responsibility", 11, 4.57, "مَسْؤولِيّات", "masʔuliyyāt", "f."],
  [35, "w", "اخْتيار", "ixtiyār", "choice", 104, 4.95, "اخْتيارات", "ixtiyarāt", "m."],
  [35, "w", "عِنْدَك حَقّ", "3ándak ɧaʔʔ", "you're right (m.)", 10, 4.82],
  [35, "w", "مِتَّفِق", "mittífiʔ", "in agreement, agreed", 52, 4.12, "مِتَّفْقين", "mittifʔīn", "m."],
  [35, "w", "اِتِّفاق", "ittifāʔ", "agreement, deal", 110, 4.68, "اِتِّفاقات", "ittifaʔāt", "m."],
  [35, "w", "مُناقْشة", "munáqša", "discussion", 53, 4.52, "مُناقْشات", "munaqšāt", "f."],
  [35, "v", "اعْتَرَض", "i3táraɖ", "to object", 39, 3.78],
  [35, "v", "اِتَّفَق", "ittáfaʔ", "to agree, make a deal", 118, 4.15],
  [36, "w", "مُحاوْلة", "muɧáwla", "attempt, try", 162, 5.12, "مُحاوْلات", "muɧawlāt", "f."],
  [0, "w", "مُساعْدة", "musá3da", "help, assistance", 158, 5.07, "مُساعْدات", "musa3dāt", "f."],
  [0, "w", "حَقّ", "ɧaʔʔ", "right, entitlement; price", 408, 5.42, "حُقوق", "ɧuʔūʔ", "m."],
  [0, "w", "قيمة", "qīma", "value, worth", 165, 4.99, "قِيَم", "qíyam", "f."],
  [0, "w", "أَهَمِّيّة", "ʔahammíyya", "importance", 133, 5.11, undefined, undefined, "f."],
  [0, "w", "نوْع", "nō3", "type, kind, sort", 494, 5.38, "أَنْواع", "ʔanwā3", "m."],
  [0, "w", "وَضْع", "waɖ3", "situation, status", 216, 5.39, "أَوْضاع", "ʔawɖā3", "m."],
  [0, "w", "مَوْضوع", "mawɖū3", "subject, topic, matter", 644, 5.26, "مَواضيع", "mawaɖī3", "m."],
  [0, "w", "مِثال", "misāl", "example", 59, 5.1, "أَمْثِلة", "ʔamsíla", "m."],
  [0, "w", "مَثَلاً", "másalan", "for example", 226, 4.98],
  [0, "w", "بِداية", "bidāya", "beginning, start", 612, 5.35, "بِدايات", "bidayāt", "f."],
  [0, "w", "نِهاية", "nihāya", "end, ending", 724, 5.48, "نِهايات", "nihayāt", "f."],
  [0, "w", "جُزْء", "guzʔ", "part", 839, 5.3, "أَجْزاء", "ʔagzāʔ", "m."],
  [0, "w", "باقي", "bāʔi", "rest, remainder; change (money)", 155, 4.9, undefined, undefined, "m."],
  [0, "w", "قايْمة", "qáyma", "list", 144, 5.32, "قَوايِم", "qawāyim", "f."],
  [0, "w", "خَبَر", "xábar", "piece of news", 137, 4.99, "أَخْبار", "ʔaxbār", "m."],
  [0, "w", "حَظّ", "ɧaʐʐ", "luck", 73, 4.73, "حُظوظ", "ɧuʐūʐ", "m."],
  [0, "w", "مَحْظوظ", "maɧʐūʐ", "lucky", 5, 3.81, "مَحْظوظين", "maɧʐuʐīn", "m."],
  [0, "w", "صُدْفة", "ȿúdfa", "coincidence, chance", 25, 4.1, "صُدَف", "ȿúdaf", "f."],
  [0, "w", "خَطَر", "xáʈar", "danger, risk", 146, 5.0, "أَخْطار", "ʔaxʈār", "m."],
  [0, "w", "أَمان", "ʔamān", "safety, security", 140, 4.53, undefined, undefined, "m."],
  [0, "w", "قُوّة", "quwwa", "strength, power", 773, 5.31, "قُوّات", "quwwāt", "f."],
  [0, "w", "طاقة", "ʈāqa", "energy", 144, 5.16, "طاقات", "ʈaqāt", "f."],
  [0, "w", "نِظام", "niʐām", "system, order", 1150, 5.51, "أَنْظِمة", "ʔanʐíma", "m."],
  [0, "w", "قاعْدة", "qá3da", "rule, base", 157, 5.02, "قَواعِد", "qawā3id", "f."],
  [0, "w", "اِحْتِرام", "iɧtirām", "respect", 61, 4.5, undefined, undefined, "m."],
  [0, "w", "كَرامة", "karāma", "dignity, self-respect", 55, 4.22, undefined, undefined, "f."],
  [0, "w", "سُمْعة", "súm3a", "reputation", 44, 4.22, undefined, undefined, "f."],
  [0, "w", "هِدِيّة", "hidíyya", "gift, present", 35, 4.55, "هَدايا", "hadāya", "f."],
  [0, "w", "لِسْتة", "lísta", "list", 125, 3.72, "لِسَت", "lísat", "f."],
  [0, "w", "مُحْتَرِف", "muɧtárif", "professional, pro", 194, 4.26, "مُحْتَرِفين", "muɧtarifīn", "m."],
  [57, "w", "خاصّ", "xāȿȿ", "private; special", 503, 5.53, undefined, undefined, "m."],
  [57, "w", "عامّ", "3āmm", "public, general", 1283, 6.09, undefined, undefined, "m."],
  [57, "w", "مَعْروف", "ma3rūf", "known, well-known", 827, 4.92, "مَعْروفين", "ma3rufīn", "m."],
  [57, "w", "كامِل", "kāmil", "complete, full", 803, 5.27, "كامْلين", "kamlīn", "m."],
  [57, "w", "ناقِص", "nāʔiȿ", "missing, incomplete", 17, 3.85, "ناقْصين", "naʔȿīn", "m."],
  [57, "w", "مَوْجود", "mawgūd", "present, available, there", 1113, 4.91, "مَوْجودين", "mawgudīn", "m."],
  [57, "w", "مُناسِب", "munāsib", "suitable, appropriate", 65, 4.77, "مُناسْبين", "munasbīn", "m."],
  [57, "w", "مَكْسور", "maksūr", "broken", 7, 3.7, "مَكْسورين", "maksurīn", "m."],
  [57, "w", "مِسْتَعْمَل", "mistá3mal", "used, second-hand", 15, 3.85, undefined, undefined, "m."],
  [57, "w", "فَظيع", "faʐī3", "terrible, awful; terrific", 21, 3.52, undefined, undefined, "m."],
  [57, "w", "رائِع", "rāʔi3", "wonderful, splendid", 44, 4.97, undefined, undefined, "m."],
  [57, "w", "مُمْتاز", "mumtāz", "excellent", 75, 4.42, "مُمْتازين", "mumtazīn", "m."],
  [57, "w", "هايِل", "hāyil", "great, terrific", 36, 4.42, "هايْلين", "haylīn", "m."],
  [57, "w", "مُقْرِف", "múʔrif", "disgusting, gross", 0, 3.46, undefined, undefined, "m."],
  [57, "w", "مُؤْلِم", "múʔlim", "painful", 5, 4.4, undefined, undefined, "m."],
  [57, "w", "مُرْهَق", "múrhaq", "exhausted", 4, 3.48, "مُرْهَقين", "murhaqīn", "m."],
  [57, "w", "حَلال", "ɧalāl", "permissible, lawful (in Islam)", 28, 4.01, undefined, undefined, "m."],
  [57, "w", "مُباشِر", "mubāšir", "direct; live (broadcast)", 152, 5.33, undefined, undefined, "m."],
  [57, "w", "مُؤَقَّت", "muʔáqqat", "temporary", 48, 4.27, undefined, undefined, "m."],
  [57, "w", "طَبيعي", "ʈabī3i", "natural, normal", 218, 4.85, undefined, undefined, "m."],
  [57, "w", "مُهْتَمّ", "muhtámm", "interested, concerned", 77, 4.25, "مُهْتَمّين", "muhtammīn", "m."],
  [57, "w", "جاي", "gayy", "coming; next (e.g. next week)", 261, 4.63, "جايّين", "gayyīn", "m."],
  [57, "w", "مُعَيَّن", "mu3áyyan", "specific, particular, certain", 389, 4.92, undefined, undefined, "m."],
  [53, "w", "بِالظَّبْط", "biʐʐábʈ", "exactly", 84, 3.51],
  [53, "w", "بِالذّات", "bizzāt", "especially, in particular", 151, 4.3],
  [53, "w", "لِلْأَسَف", "lilʔásaf", "unfortunately", 20, 4.73],
  [53, "w", "فَجْأة", "fágʔa", "suddenly", 20, 4.65],
  [53, "w", "مَع بَعْض", "má3a ba3ɖ", "together", 945, 6.16],
  [53, "w", "لِوَحْدي", "liwáɧdi", "alone, by myself", 3, 3.87],
  [53, "w", "بِصَراحة", "biȿarāɧa", "honestly, frankly", 8, 4.48],
  [53, "w", "بِالصُّدْفة", "biȿȿúdfa", "by chance, accidentally", 16, 3.87],
  [53, "w", "عَلى فِكْرة", "3ála fíkra", "by the way", 330, 5.3],
  [53, "w", "في الآخِر", "fi -lʔāxir", "in the end, finally", 242, 5.49],
  [53, "w", "في الأَوِّل", "fi -lʔáwwil", "at first, in the beginning", 2050, 5.83],
  [53, "w", "قُرَيِّب", "ʔuráyyib", "near, close; soon", 219, 4.89],
  [53, "w", "كُلّ شُوَيّة", "kúllə šuwáyya", "every little while, constantly", 643, 4.17],
  [53, "w", "يا دوْب", "ya dōb", "barely, just about", 6, 3.18],
  [53, "w", "حَوالي", "ɧawāli", "about, around, approximately", 1338, 5.27],
  [53, "w", "أَبَداً", "ʔábadan", "never, not at all", 54, 5.28],
  [53, "w", "زَيّ بَعْضُه", "zayyə bá3ɖu", "it's all the same, makes no difference", 14, 3.82],
  [54, "w", "عَلى حَسَب", "3ála ɧásab", "depending on, it depends", 659, 5.38],
  [54, "w", "بَدَل ما", "bádal ma", "instead of", 253, 4.64],
  [54, "w", "طالَما", "ʈālama", "as long as", 34, 4.73],
  [54, "w", "مَع إِنّ", "má3a ʔinn", "although, even though", 4855, 6.66],
  [54, "w", "لَوْلا", "lōla", "if not for", 40, 4.5],
  [55, "w", "ضِدّ", "ɖidd", "against", 1238, 5.67],
  [55, "w", "بِسَبَب", "bisábab", "because of, due to", 1058, 5.8],
  [55, "w", "وِسْط", "wisʈ", "middle, among", 404, 5.35, undefined, undefined, "m."],
  [58, "w", "أَهْلاً", "ʔáhlan", "hello, hi", 11, 4.28],
  [58, "w", "أَهْلاً وَسَهْلاً", "ʔáhlan wasáhlan", "welcome, hello", 1, 3.86],
  [58, "s", "السَّلامُ عَلَيْكُم", "issalāmu 3alēkum", "hello, peace be upon you", 17, 5.09],
  [58, "w", "أَلو", "ʔalō", "hello (on the phone)", 12, 3.77],
  [58, "w", "شُكْراً", "šúkran", "thank you, thanks", 3, 5.26],
  [58, "w", "نَوَّرْت", "nawwárt", "welcome, great to have you (m., lit. you brought light)", 1, 3.09],
  [58, "w", "رَبِّنا مَعاك", "rabbína ma3āk", "God be with you, good luck (to a man)", 31, 3.86],
  [58, "w", "رَبِّنا يُسْتُر", "rabbína yústur", "God help us, let's hope for the best", 1, 3.47],
  [58, "w", "يا خَسارة", "ya xusāra", "what a pity, too bad", 56, 4.53],
  [58, "w", "يا سَلام", "ya salām", "wow, how nice; oh really? (sarcastic)", 862, 5.56],
  [58, "w", "يا نْهار أَبْيَض", "ya nhār ʔábyaɖ", "oh my goodness!", 95, 4.69],
  [58, "w", "بِالتَّوْفيق", "bittawfīq", "good luck", 1, 3.94],
  [58, "w", "كُلّ سَنة وإنْت طَيِّب", "kullə sána winta ʈáyyib", "happy birthday, happy holidays (to a man)", 59, 4.86],
  [58, "w", "مَفيش مُشْكِلة", "mafīš muškíla", "no problem", 180, 3.85],
  [58, "w", "أَيّ خِدْمة", "ʔáyyə xídma", "any time, at your service", 196, 5.18],
  [58, "w", "يا رَبّ", "ya rabb", "oh God, please God, I hope so", 239, 4.8],
  [58, "w", "وَاللهِ", "wallāhi", "I swear, honestly; really?", 45, 4.99],
  [58, "w", "بُصّ", "buȿȿ", "look! listen (imp. m.)", 24, 3.06],
  [58, "w", "مُزّة", "múzza", "hot girl, babe (slang)", 0, 3.26, "مُزَز", "múzaz", "f."],
  [58, "w", "واد", "wād", "boy, kid; dude (casual)", 215, 4.63, undefined, undefined, "m."],
  [58, "w", "بِتّ", "bitt", "girl (casual, can be rude)", 15, 4.08, undefined, undefined, "f."],
  [58, "w", "بَلْطَجي", "balʈági", "thug", 10, 3.08, "بَلْطَجِيّة", "balʈagíyya", "m."],
  [58, "w", "نَصّاب", "naȿȿāb", "con man, swindler", 12, 3.51, "نَصّابين", "naȿȿabīn", "m."],
  [58, "w", "عَبْقَري", "3abqári", "genius", 29, 3.56, "عَباقْرة", "3abáqra", "m."],
  [58, "w", "مَصْلَحة", "maȿláɧa", "interest, benefit; favor", 50, 4.36, "مَصالِح", "maȿāliɧ", "f."],
  [58, "w", "واسْطة", "wásʈa", "connections, pull (to get things done)", 0, 3.24, undefined, undefined, "f."],
  [58, "w", "دَوْشة", "dáwša", "noise, racket", 5, 2.02, undefined, undefined, "f."],
  [58, "w", "لَخْبَطة", "laxbáʈa", "mess, confusion", 7, 2.5, undefined, undefined, "f."],
  [58, "w", "هِزار", "hizār", "joking, kidding", 2, 2.85, undefined, undefined, "m."],
  [58, "w", "نُكْتة", "núkta", "joke", 5, 3.82, "نُكَت", "núkat", "f."],
  [58, "w", "إِشاعة", "ʔišā3a", "rumor", 65, 3.75, "إِشاعات", "ʔiša3āt", "f."],
  [58, "w", "فَضيحة", "faɖīɧa", "scandal", 25, 4.33, "فَضايِح", "faɖāyiɧ", "f."],
  [58, "w", "مُصيبة", "muȿība", "disaster, calamity", 9, 3.96, "مَصايِب", "maȿāyib", "f."],
  [58, "w", "وَرْطة", "wárʈa", "predicament, tight spot", 2, 3.34, undefined, undefined, "f."],
  [58, "v", "لَخْبَط", "láxbaʈ", "to confuse, mix up", 6, 2.5],
  [58, "v", "اتْخانِق", "itxāniʔ", "to fight, argue", 15, 1.47],
  [58, "v", "صالِح", "ȿāliɧ", "to make up with, reconcile", 360, 5.21],
  [58, "v", "فَضَح", "fáɖaɧ", "to expose, disgrace", 3, 3.77],
  [58, "v", "دَلَّع", "dálla3", "to spoil, pamper", 7, 3.27],
  [58, "v", "زَهَّق", "záhhaʔ", "to bore, annoy", 7, 2.76],
  [56, "v", "خِلِص", "xíliȿ", "to be finished, run out", 365, 4.14],
  [56, "v", "لَقى", "láʔa", "to find", 155, 4.76],
  [56, "v", "ضاع", "ɖā3", "to be lost", 84, 3.88],
  [56, "v", "ضَيَّع", "ɖáyya3", "to lose, waste", 34, 4.18],
  [56, "v", "رَدّ", "radd", "to answer, reply", 242, 5.1],
  [56, "v", "جاوِب", "gāwib", "to answer", 7, 3.58],
  [56, "v", "شَرَح", "šáraɧ", "to explain", 111, 4.79],
  [56, "v", "حَسّ", "ɧass", "to feel", 432, 4.67],
  [56, "v", "اسْتَلَم", "istálam", "to receive", 70, 3.79],
  [56, "v", "دَفَع", "dáfa3", "to pay; to push", 223, 5.05],
  [56, "v", "شارِك", "šārik", "to share, participate", 507, 5.12],
  [56, "v", "أَنْقَذ", "ʔánqaz", "to rescue, save", 35, 3.71],
  [56, "v", "حَمى", "ɧáma", "to protect", 109, 4.15],
  [56, "v", "حافِظ عَلى", "ɧāfiʐ 3ála", "to preserve, take care of", 175, 4.51],
  [56, "v", "حَضَّر", "ɧáɖɖar", "to prepare", 167, 4.54],
  [56, "v", "رَتِّب", "ráttib", "to arrange, organize", 85, 3.94],
  [56, "v", "فَرَّق", "fárraʔ", "to separate; to matter", 484, 4.93],
  [56, "v", "زَوِّد", "záwwid", "to increase", 113, 3.76],
  [56, "v", "قَلِّل", "ʔállil", "to reduce", 71, 4.25],
  [56, "v", "كَبَّر", "kábbar", "to enlarge, make bigger", 174, 4.19],
  [56, "v", "دَخَل", "dáxal", "to enter, go in", 1212, 5.22],
  [56, "v", "خَرَج", "xárag", "to go out, exit", 397, 4.79],
  [56, "v", "هِرِب", "hírib", "to escape, run away", 420, 4.29],
  [56, "v", "اسْتَخَبّى", "istaxábba", "to hide (oneself)", 36, 1.04],
  [56, "v", "خَبّى", "xábba", "to hide (something)", 3, 3.2],
  [56, "v", "دَوَّر عَلى", "dáwwar 3ála", "to look for, search", 1016, 5.34],
  [56, "v", "وَعَد", "wá3ad", "to promise", 101, 4.6],
  [56, "w", "وَعْد", "wa3d", "promise", 91, 4.6, "وُعود", "wu3ūd", "m."],
  [56, "v", "وِثِق في", "wísiq fi", "to trust", 2, 3.92],
  [56, "v", "سامِح", "sāmiɧ", "to forgive", 30, 3.99],
  [56, "v", "أَجْبَر", "ʔágbar", "to force", 63, 4.02],
  [56, "v", "احْتاج", "iɧtāg", "to need", 55, 5.04],
  [56, "v", "عَلِّم", "3állim", "to teach", 774, 5.36],
  [56, "v", "اسْتَعْجِل", "istá3gil", "to hurry, rush", 3, 3.08],
  [56, "v", "فَضَّل", "fáɖɖal", "to prefer", 981, 4.78],
  [56, "v", "احْتَرَم", "iɧtáram", "to respect", 29, 4.03],
  [56, "v", "سِكِت", "síkit", "to be quiet, shut up", 22, 3.83],
  [56, "v", "دافِع عَن", "dāfi3 3an", "to defend", 54, 4.23],
  [56, "v", "فِشِل", "fíšil", "to fail", 254, 4.76],
  [56, "v", "رِجِع", "rígi3", "to return, come back", 1074, 4.72],
  [56, "v", "سَلِّف", "sállif", "to lend", 71, 4.11],
  [56, "v", "اسْتَلَف", "istálaf", "to borrow", 8, 1.83],
  [56, "v", "لَبِّس", "lábbis", "to dress (someone)", 124, 4.17],
  [56, "v", "دَعَم", "dá3am", "to support", 118, 5.2],
  [56, "v", "حَكى", "ɧáka", "to tell (a story)", 201, 4.19],
  [56, "v", "سَجِّل", "sággil", "to record, register", 133, 5.1],
  [9, "w", "مَشْروع", "mašrū3", "project", 190, 5.31, "مَشاريع", "mašarī3", "m."],
  [9, "w", "مَجْهود", "maghūd", "effort", 50, 3.94, undefined, undefined, "m."],
  [9, "w", "مَهارة", "mahāra", "skill", 20, 4.34, "مَهارات", "maharāt", "f."],
  [9, "w", "نَجاح", "nagāɧ", "success", 211, 4.74, "نَجاحات", "nagaɧāt", "m."],
  [9, "w", "فَشَل", "fášal", "failure", 151, 4.76, undefined, undefined, "m."],
  [9, "w", "مُنافْسة", "munáfsa", "competition", 64, 4.57, "مُنافْسات", "munafsāt", "f."],
  [9, "w", "تَحَدّي", "taɧáddi", "challenge", 51, 4.32, "تَحَدِّيات", "taɧaddiyāt", "m."],
  [9, "w", "تَطْوير", "taʈwīr", "development, improvement", 146, 5.0, undefined, undefined, "m."],
  [9, "w", "تَجْهيز", "taghīz", "preparation", 20, 4.04, "تَجْهيزات", "taghizāt", "m."],
  [9, "w", "فَري لانْس", "firi láns", "freelance", 7, 3.32],
  [9, "w", "انْتِرْڤيو", "intirvyū", "job interview", 3, 1.73, undefined, undefined, "m."],
  [9, "w", "شيفْت", "šift", "shift (at work)", 0, 2.54, "شيفْتات", "šiftāt", "m."],
  [28, "w", "مُنْتَج", "múntag", "product", 150, 4.68, "مُنْتَجات", "muntagāt", "m."],
  [28, "w", "تَسْويق", "taswīq", "marketing", 24, 4.33, undefined, undefined, "m."],
  [28, "w", "ماركة", "márka", "brand", 32, 3.93, "مارْكات", "markāt", "f."],
  [27, "w", "مِيزانِيّة", "mizaníyya", "budget", 24, 4.35, "مِيزانِيّات", "mizaniyyāt", "f."],
  [27, "w", "مَكْسَب", "máksab", "profit, gain", 5, 3.66, "مَكاسِب", "makāsib", "m."],
  [27, "w", "خُسارة", "xusāra", "loss", 56, 4.53, "خَسايِر", "xasāyir", "f."],
  [12, "w", "لابْتوب", "labtōb", "laptop", 5, 3.17, undefined, undefined, "m."],
  [12, "w", "واتْساب", "watsāb", "WhatsApp", 0, 4.04, undefined, undefined, "m."],
  [12, "w", "فيس بوك", "fēs būk", "Facebook", 33, 4.47, undefined, undefined, "m."],
  [12, "w", "بوسْت", "bōst", "post (on social media)", 10, 4.26, "بوسْتات", "bostāt", "m."],
  [12, "w", "كومِنْت", "kōmint", "comment (online)", 0, 2.67, "كومِنْتات", "komintāt", "m."],
  [12, "w", "فيدْيو", "vídyu", "video", 101, 5.55, "فيدْيوهات", "vidyuhāt", "m."],
  [12, "w", "سِلْفي", "sílfi", "selfie", 18, 3.78, undefined, undefined, "m."],
  [12, "w", "لينْك", "link", "link (online)", 6, 3.71, "لينْكات", "linkāt", "m."],
  [12, "w", "جْروب", "grūb", "group (chat, social)", 16, 3.68, "جْروبات", "grubāt", "m."],
  [12, "w", "شَبَكة", "šábaka", "network, reception; engagement jewelry", 94, 5.13, "شَبَكات", "šabakāt", "f."],
  [12, "w", "بَطّارِيّة", "baʈʈaríyya", "battery", 6, 3.95, "بَطّارِيّات", "baʈʈariyyāt", "f."],
  [12, "w", "ذَكاء اصْطِناعي", "zakāʔ iȿʈinā3i", "artificial intelligence, AI", 3, 3.89, undefined, undefined, "m."],
  [12, "v", "شَحَن", "šáɧan", "to charge (a phone), top up", 13, 4.36],
  [12, "v", "نَزِّل", "názzil", "to download", 342, 4.52],
  [26, "w", "دَليل", "dalīl", "evidence, proof; guide", 85, 5.05, "أَدِلّة", "ʔadílla", "m."],
  [26, "w", "ضَحِيّة", "ɖaɧíyya", "victim", 80, 4.56, "ضَحايا", "ɖaɧāya", "f."],
  [26, "w", "عُنْف", "3unf", "violence", 161, 4.92, undefined, undefined, "m."],
  [26, "w", "حادْثة", "ɧádsa", "accident", 88, 4.62, "حَوادِث", "ɧawādis", "f."],
  [26, "w", "بَريء", "barīʔ", "innocent", 8, 3.93, "أَبْرِيا", "ʔabríya", "m."],
  [26, "w", "مُذْنِب", "múznib", "guilty", 6, 3.74, "مُذْنِبين", "muznibīn", "m."],
  [42, "w", "بيئة", "bīʔa", "environment; low-class, tacky (slang)", 66, 4.9, undefined, undefined, "f."],
  [42, "w", "طَبيعة", "ʈabī3a", "nature", 190, 4.78, undefined, undefined, "f."],
  [42, "w", "دُنْيا", "dúnya", "world, life; weather", 311, 4.99, undefined, undefined, "f."],
  [42, "w", "مَنْطِقة", "manʈíʔa", "area, region, neighborhood", 1511, 5.58, "مَناطِق", "manāʈiʔ", "f."],
  [42, "w", "ناحْية", "náɧya", "side, direction", 410, 4.95, "نَواحي", "nawāɧi", "f."],
  [42, "w", "اتِّجاه", "ittigāh", "direction", 116, 4.59, "اتِّجاهات", "ittigahāt", "m."],
  [50, "w", "ماضي", "māɖi", "past", 114, 5.47, undefined, undefined, "m."],
  [50, "w", "مُسْتَقْبَل", "mustáqbal", "future", 118, 5.04, undefined, undefined, "m."],
  [50, "w", "لَحْظة", "láɧʐa", "moment, second", 73, 5.09, "لَحَظات", "laɧaʐāt", "f."],
  [50, "w", "مَرّة", "márra", "time, once", 1375, 5.76, "مَرّات", "marrāt", "f."],
  [50, "w", "مُناسْبة", "munásba", "occasion", 47, 4.72, "مُنَاسْبات", "munasbāt", "f."],
  [50, "w", "تاريخ", "tarīx", "date; history", 1777, 5.4, "تَواريخ", "tawarīx", "m."],
  [2, "w", "قَرايِب", "ʔarāyib", "relatives", 50, 1.46, undefined, undefined, "pl."],
  [3, "w", "عَلاقة", "3ilāqa", "relationship", 320, 5.19, "عَلاقات", "3ilaqāt", "f."],
  [3, "w", "صَداقة", "ȿadāqa", "friendship", 18, 4.29, "صَداقات", "ȿadaqāt", "f."],
  [3, "w", "حُضْن", "ɧuɖn", "hug, embrace", 25, 3.69, "أَحْضان", "ʔaɧɖān", "m."],
  [3, "w", "خِيانة", "xiyāna", "betrayal, cheating", 50, 4.13, undefined, undefined, "f."],
  [3, "v", "خان", "xān", "to betray, cheat on", 247, 4.73],
  [3, "v", "حَضَن", "ɧáɖan", "to hug", 25, 3.69],
  [11, "w", "ڤَيْروس", "vayrūs", "virus", 55, 4.48, "ڤَيْروسات", "vayrusāt", "m."],
  [11, "w", "كُورونا", "kurōna", "coronavirus, COVID", 10, 3.93, undefined, undefined, "f."],
  [11, "w", "دُكْتور نَفْساني", "duktōr nafsāni", "psychiatrist, therapist", 7, 2.94],
  [11, "v", "خَفّ", "xaff", "to recover, get better", 44, 4.05],
  [13, "w", "زَحْمة المُرور", "záɧmit ilmurūr", "traffic jam", 7, 3.59],
  [13, "w", "أوبَر", "ʔūbar", "Uber", 3, 3.3, undefined, undefined, "m."],
  [21, "w", "حَفْلة", "ɧáfla", "party, concert", 113, 4.41, "حَفَلات", "ɧafalāt", "f."],
  [21, "w", "خُروجة", "xurūga", "outing, night out", 12, 3.86, "خُروجات", "xurugāt", "f."],
  [23, "w", "لَعّيب", "la33īb", "player", 91, 2.46, "لَعّيبة", "la33ība", "m."],
  [23, "w", "فايِز", "fāyiz", "winner", 36, 4.42, "فايْزين", "fayzīn", "m."],
  [48, "w", "أَغْلَب", "ʔáɣlab", "most of", 291, 4.78],
  [37, "w", "رَبِّنا", "rabbína", "God, our Lord", 80, 4.38],
  [58, "w", "كِده", "kída", "like this, like that, so", 1832, 4.4],
  [58, "w", "أُمّال", "ʔummāl", "then, so (in questions); of course", 41, 3.91],
  [58, "w", "هُوَّ إيه", "húwwa ʔē", "what is it?", 388, 5.08],
  [58, "w", "بَلاوي", "balāwi", "troubles, disasters", 5, 2.4, undefined, undefined, "pl."],
  [58, "w", "هَيْصة", "hēȿa", "commotion, noisy fun", 7, 1.82, undefined, undefined, "f."],
  [58, "w", "سايِب", "sāyib", "loose, unattended", 7, 2.93, undefined, undefined, "m."],
  [6, "w", "شيك", "šīk", "elegant, chic", 0, 3.87, undefined, undefined, "m."],
  [58, "w", "مِعَلِّم", "mi3állim", "boss, master of a trade; dude (slang)", 82, 4.5, "مِعَلِّمين", "mi3allimīn", "m."],
  [58, "w", "رَيِّس", "ráyyis", "boss, chief (address to a man)", 122, 3.99, undefined, undefined, "m."],
  [58, "w", "كابْتِن", "kábtin", "captain, coach; buddy (address)", 30, 4.22, undefined, undefined, "m."],
  [58, "w", "حاجّ", "ɧagg", "pilgrim; respectful address to an older man", 1159, 5.1, "حُجّاج", "ɧuggāg", "m."],
  [58, "w", "سِتّ الكُلّ", "sitt ilkúll", "respectful, affectionate address to a woman", 80, 4.81],
  [58, "w", "بيه", "bēh", "sir (address to a man)", 677, 4.42, "بَهَوات", "bahawāt", "m."],
  [58, "w", "هانِم", "hānim", "lady, madam", 48, 2.93, "هَوانِم", "hawānim", "f."],
  [58, "w", "عَمّو", "3ámmu", "uncle (address to an older man)", 2, 3.37, undefined, undefined, "m."],
  [58, "w", "يا لَهْوي", "ya láhwi", "oh no! (mostly said by women)", 1, 2.8],
  [58, "w", "يا خَبَر", "ya xábar", "oh my! good heavens!", 137, 4.99],
  [58, "w", "إِخْص عَليك", "ʔíxȿə 3alēk", "shame on you (to a man)", 8, 3.65],
  [58, "w", "إيه دَه", "ʔē da", "what is this?!", 388, 4.71],
  [58, "w", "مالَك", "mālak", "what's wrong with you? (to a man)", 70, 4.9],
  [58, "w", "مالِك", "mālik", "what's wrong with you? (to a woman)", 70, 4.9],
  [58, "w", "فيه إيه", "fī ʔē", "what's going on? what's the matter?", 388, 5.08],
  [58, "w", "مِش مُهِمّ", "miš muhímm", "it doesn't matter, not important", 615, 5.1],
  [58, "w", "مِش عارِف", "miš 3ārif", "I don't know (said by a man)", 171, 4.31],
  [58, "w", "عَلى راسي", "3ála rāsi", "with pleasure, gladly (lit. on my head)", 16, 4.26],
  [58, "w", "مِن عينَيَّ", "min 3enáyya", "with pleasure (lit. from my eyes)", 134, 4.6],
  [58, "w", "تَحْت أَمْرَك", "taɧtə ʔámrak", "at your service (to a man)", 3, 4.29],
  [58, "w", "اتْفَضَّل", "itfáɖɖal", "go ahead, here you are, come in (to a man)", 1, 2.55],
  [58, "w", "رَبِّنا يِخَلّيك", "rabbína yixallīk", "God keep you, thank you (to a man)", 5, 3.21],
  [58, "w", "البَقِيّة في حَياتَك", "ilbaʔíyya fi ɧayātak", "my condolences (to a man)", 4, 4.06],
  [58, "w", "حَمْد الله عَلى السَّلامة", "ɧamdilla 3ála -ssalāma", "welcome back, glad you're safe", 11, 4.6],
  [58, "w", "مَع السَّلامة", "má3a -ssalāma", "goodbye", 11, 4.6],
  [58, "w", "تَشَرَّفْنا", "tašarráfna", "nice to meet you", 0, 3.41],
  [58, "w", "فُرْصة سَعيدة", "fúrȿa sa3īda", "nice to meet you", 14, 4.62],
  [58, "v", "بَهْدِل", "báhdil", "to mess up; to humiliate, scold", 4, 2.31],
  [58, "v", "زِهِق", "zíhiʔ", "to get bored, fed up", 7, 2.76],
  [58, "v", "خَرْبِش", "xárbiš", "to scratch", 1, 2.51],
  [56, "v", "فَرْقَع", "fárʔa3", "to pop, explode, burst", 5, 2.71],
  [58, "v", "عاكِس", "3ākis", "to flirt with, catcall, harass", 2, 2.95],
  [58, "v", "اتْشَيِّك", "itšáyyik", "to dress up", 11, 1.25],
  [58, "v", "اتْفَسَّح", "itfássaɧ", "to go out for fun, go on an outing", 12, 1.31],
  [56, "v", "رَوَّح", "ráwwaɧ", "to go home", 532, 4.87],
  [56, "v", "نَسّى", "nássa", "to make (someone) forget", 56, 4.55],
  [56, "v", "بَطَّل", "báʈʈal", "to quit, stop (doing)", 183, 4.78],
  [56, "v", "لِحِق", "líɧiʔ", "to catch up, make it in time", 29, 4.02],
  [56, "v", "فات", "fāt", "to pass, go by", 82, 4.15],
  [56, "v", "عَزَم", "3ázam", "to invite, treat", 19, 3.97],
  [56, "v", "فاصِل", "fāȿil", "to haggle, bargain", 17, 3.78],
  [56, "v", "صَرَف", "ȿáraf", "to spend (money)", 69, 4.43],
  [56, "v", "بَصّ", "baȿȿ", "to look", 38, 3.06],
  [56, "v", "فَرَّج", "fárrag", "to show (something to someone)", 124, 4.09],
  [56, "v", "اتْفَرَّج", "itfárrag", "to watch", 51, 3.29],
  [56, "v", "طَفّى", "ʈáffa", "to turn off, put out", 8, 3.2],
  [56, "v", "كَبّ", "kabb", "to pour out, spill", 18, 3.43],
  [56, "v", "وَلَّع", "wálla3", "to light, set on fire", 32, 3.15],
  [56, "v", "لَفّ", "laff", "to wrap; to turn, go around", 88, 4.15],
  [56, "v", "عَلَّق", "3állaʔ", "to hang; to comment", 27, 4.46],
  [56, "v", "قَصّ", "ʔaȿȿ", "to cut (with scissors)", 389, 5.3],
  [56, "v", "نَقّى", "náʔʔa", "to pick out, choose", 9, 3.92],
  [56, "v", "اسْتاهِل", "istāhil", "to deserve", 2, 2.85],
  [56, "v", "اتْعَوِّد", "it3áwwid", "to get used to", 11, 3.0],
  [56, "v", "اعْتَذَر", "i3tázar", "to apologize", 14, 4.08],
  [56, "v", "حَذَّر", "ɧázzar", "to warn", 50, 4.27],
  [56, "v", "هَدِّد", "háddid", "to threaten", 85, 4.26],
  [56, "v", "اتَّهَم", "ittáham", "to accuse", 134, 4.15],
  [56, "v", "تَرْجِم", "tárgim", "to translate", 141, 4.92],
  [56, "v", "لِعِب", "lí3ib", "to play", 654, 5.12],
  [56, "v", "سِبِق", "sábaʔ", "to get ahead of, precede", 49, 4.97],
  [56, "v", "تابِع", "tābi3", "to follow, keep up with", 237, 4.78],
  [56, "v", "مَلى", "mála", "to fill", 38, 3.85],
  [56, "v", "فَضّى", "fáɖɖa", "to empty; to free up", 20, 3.67],
  [56, "v", "ناقِش", "nāqiš", "to discuss", 82, 4.04],
  [56, "v", "كَلِّم", "kállim", "to talk to, call (someone)", 490, 5.36],
  [21, "w", "مَنْظَر", "mánʐar", "view, scenery; appearance", 49, 4.22, "مَناظِر", "manāʐir", "m."],
  [5, "w", "ريحة", "rīɧa", "smell, scent", 19, 2.91, "رَوايِح", "rawāyiɧ", "f."],
  [48, "w", "كِمِّيّة", "kimmíyya", "amount, quantity", 104, 4.75, "كِمِّيّات", "kimmiyyāt", "f."],
  [0, "w", "عَلامة", "3alāma", "sign, mark", 99, 4.78, "عَلامات", "3alamāt", "f."],
  [7, "w", "خُرْم", "xurm", "hole", 12, 3.4, "خْرام", "xrām", "m."],
  [0, "w", "تَأْثير", "taʔsīr", "effect, influence", 215, 5.04, undefined, undefined, "m."],
  [0, "w", "تَغْيير", "taɣyīr", "change", 166, 5.11, "تَغْييرات", "taɣyirāt", "m."],
  [0, "w", "سَيْطَرة", "sayʈára", "control, domination", 227, 5.0, undefined, undefined, "f."],
  [0, "w", "حِماية", "ɧimāya", "protection", 144, 5.08, undefined, undefined, "f."],
  [33, "w", "مُعامْلة", "mu3ámla", "treatment, dealings", 57, 4.3, "مُعامْلات", "mu3amlāt", "f."],
  [33, "w", "تَعامُل", "ta3āmul", "dealing with, interaction", 68, 4.95, undefined, undefined, "m."],
  [32, "w", "رَدّ فِعْل", "raddə fi3l", "reaction", 154, 5.1],
  [33, "w", "سُلوك", "sulūk", "behavior", 98, 4.58, undefined, undefined, "m."],
  [33, "w", "عادة", "3āda", "habit, custom", 343, 5.2, "عادات", "3adāt", "f."],
  [5, "w", "جَمال", "gamāl", "beauty", 496, 5.17, undefined, undefined, "m."],
  [28, "w", "جَوْدة", "gáwda", "quality", 41, 4.6, undefined, undefined, "f."],
  [0, "w", "مَرْحَلة", "marɧála", "stage, phase", 201, 5.0, "مَراحِل", "marāɧil", "f."],
  [28, "w", "شَرْط", "šarʈ", "condition, term", 63, 5.0, "شُروط", "šurūʈ", "m."],
  [28, "w", "عَقْد", "3aʔd", "contract", 109, 5.13, "عُقود", "3uʔūd", "m."],
  [35, "w", "إِذْن", "ʔizn", "permission", 22, 4.82, undefined, undefined, "m."],
  [0, "w", "مُشارْكة", "mušárka", "participation, sharing", 120, 5.1, "مُشارْكات", "mušarkāt", "f."],
  [23, "w", "جايْزة", "gáyza", "prize, award", 515, 5.01, "جَوايِز", "gawāyiz", "f."],
  [30, "w", "عَدوّ", "3adúww", "enemy", 133, 4.69, "أَعْداء", "ʔa3dāʔ", "m."],
  [37, "w", "جِنّ", "ginn", "jinn, spirits", 55, 4.21, undefined, undefined, "coll."],
  [37, "w", "عَفْريت", "3afrīt", "ghost, demon; little devil (naughty child)", 26, 3.27, "عَفاريت", "3afarīt", "m."],
  [44, "w", "وَحْش", "waɧš", "monster, beast", 150, 4.02, "وُحوش", "wuɧūš", "m."],
  [21, "w", "سِحْر", "siɧr", "magic", 80, 4.48, undefined, undefined, "m."],
  [31, "w", "جُنون", "gunūn", "madness, insanity", 31, 4.3, undefined, undefined, "m."],
  [23, "w", "لُغْز", "luɣz", "riddle, puzzle, mystery", 15, 3.83, "أَلْغاز", "ʔalɣāz", "m."],
  [24, "w", "مُغامْرة", "muɣámra", "adventure", 48, 4.07, "مُغامْرات", "muɣamrāt", "f."],
  [21, "w", "شُهْرة", "šúhra", "fame", 223, 4.34, undefined, undefined, "f."],
  [21, "w", "مَشْهَد", "mášhad", "scene", 51, 4.63, "مَشاهِد", "mašāhid", "m."],
  [23, "w", "مُسابْقة", "musábqa", "contest, competition", 42, 4.76, "مُسابْقات", "musabqāt", "f."],
  [0, "w", "حَدّ", "ɧadd", "someone, anyone; limit", 522, 5.42],
  [0, "w", "كُلّ واحِد", "kullə wāɧid", "each one, everyone", 2930, 5.81],
  [0, "w", "نَفْس", "nafs", "same; self", 1937, 5.64],
  [0, "w", "حاجات كْتير", "ɧagāt kitīr", "lots of things", 331, 3.92],
  [0, "w", "عالَم", "3ālam", "world", 2328, 5.99, undefined, undefined, "m."],
  [0, "w", "اِسْتِعْمال", "isti3māl", "use, usage", 101, 4.61, "اِسْتِعْمالات", "isti3malāt", "m."],
  [0, "w", "ميزة", "mīza", "advantage, feature", 27, 4.28, "مُمَيِّزات", "mumayyizāt", "f."],
  [0, "w", "عيب", "3ēb", "flaw, fault, disadvantage", 27, 4.16, "عُيوب", "3uyūb", "m."],
  [0, "w", "سِلاح", "silāɧ", "weapon", 180, 4.88, "أَسْلِحة", "ʔaslíɧa", "m."],
  [0, "w", "مُؤَسَّسة", "muʔassása", "institution, organization", 206, 5.11, "مُؤَسَّسات", "muʔassasāt", "f."],
  [0, "w", "جَمْعِيّة", "gam3íyya", "association, charity; money-saving circle", 279, 5.02, "جَمْعِيّات", "gam3iyyāt", "f."],
  [0, "w", "مَصْدَر", "máȿdar", "source", 147, 5.05, "مَصادِر", "maȿādir", "m."],
  [0, "w", "نَموذَج", "namūzag", "model, sample, form", 44, 4.64, "نَماذِج", "namāzig", "m."],
  [0, "w", "تَجْميع", "tagmī3", "collecting, assembly", 24, 4.29, undefined, undefined, "m."],
  [0, "w", "إِنْتاج", "ʔintāg", "production", 443, 4.92, undefined, undefined, "m."],
  [0, "w", "أَداء", "ʔadāʔ", "performance", 67, 4.84, undefined, undefined, "m."],
  [0, "w", "مُقابِل", "muqābil", "in exchange for, opposite", 177, 5.24],
  [0, "w", "نَقْص", "naʔȿ", "lack, shortage", 83, 4.83, undefined, undefined, "m."],
  [0, "w", "سِلْبِيّات", "silbiyyāt", "negatives, downsides", 1, 3.58, undefined, undefined, "pl."],
  [0, "w", "إيجابي", "ʔigābi", "positive", 28, 4.47, undefined, undefined, "m."],
  [0, "w", "سَلْبي", "sálbi", "negative; passive", 31, 4.38, undefined, undefined, "m."],
  [0, "w", "إِمْكانِيّة", "ʔimkaníyya", "possibility, potential", 61, 4.79, "إِمْكانِيّات", "ʔimkaniyyāt", "f."],
  [0, "w", "اِحْتِمال", "iɧtimāl", "possibility, probability", 36, 4.54, "اِحْتِمالات", "iɧtimalāt", "m."],
  [0, "w", "سُلْطة", "súlʈa", "authority, power", 440, 5.21, "سُلْطات", "sulʈāt", "f."],
  [0, "w", "حِوار", "ɧiwār", "dialogue, conversation", 115, 4.85, "حِوارات", "ɧiwarāt", "m."],
  [0, "w", "خِلاف", "xilāf", "disagreement, dispute", 152, 4.53, "خِلافات", "xilafāt", "m."],
  [0, "w", "حَضارة", "ɧaɖāra", "civilization", 248, 4.37, "حَضارات", "ɧaɖarāt", "f."],
  [0, "w", "تَقاليد", "taqalīd", "traditions", 82, 4.19, undefined, undefined, "pl."],
  [0, "w", "جيل", "gīl", "generation", 95, 4.69, "أَجْيال", "ʔagyāl", "m."],
  [0, "w", "عادِل", "3ādil", "fair, just", 255, 4.71, undefined, undefined, "m."],
  [0, "w", "عَدْل", "3adl", "justice, fairness", 161, 4.81, undefined, undefined, "m."],
  [0, "w", "ظُلْم", "ʐulm", "injustice", 77, 4.54, undefined, undefined, "m."],
  [0, "w", "مَظْلوم", "maʐlūm", "wronged, treated unfairly", 12, 3.55, "مَظْلومين", "maʐlumīn", "m."],
  [0, "w", "ظالِم", "ʐālim", "unjust, cruel", 18, 3.99, "ظَلَمة", "ʐálama", "m."],
  [57, "w", "ثابِت", "sābit", "fixed, stable, constant", 104, 4.48, "ثابْتين", "sabtīn", "m."],
  [57, "w", "نادِر", "nādir", "rare", 87, 4.41, undefined, undefined, "m."],
  [57, "w", "واطي", "wāʈi", "low; mean, despicable", 11, 2.37, "واطْيين", "waʈyīn", "m."],
  [57, "w", "لازِق", "lāziʔ", "sticky, stuck", 7, 1.69, "لازْقين", "lazʔīn", "m."],
  [57, "w", "فَخْم", "faxm", "luxurious, grand", 21, 3.56, undefined, undefined, "m."],
  [57, "w", "عالَمي", "3alámi", "global, world-class", 375, 5.25, undefined, undefined, "m."],
  [57, "w", "مَحَلّي", "maɧálli", "local", 113, 4.92, undefined, undefined, "m."],
  [57, "w", "رَئيسي", "raʔīsi", "main, principal", 319, 5.1, undefined, undefined, "m."],
  [57, "w", "أَساسي", "ʔasāsi", "basic, essential", 249, 4.69, undefined, undefined, "m."],
  [57, "w", "رَسْمي", "rásmi", "official, formal", 554, 5.12, undefined, undefined, "m."],
  [57, "w", "حالي", "ɧāli", "current, present", 164, 5.13, undefined, undefined, "m."],
  [57, "w", "سابِق", "sābiʔ", "former, previous, ex-", 208, 5.34, "سابْقين", "sabʔīn", "m."],
  [57, "w", "مُتاح", "mutāɧ", "available", 5, 4.34, undefined, undefined, "m."],
  [57, "w", "مَمْنوع", "mamnū3", "forbidden, not allowed", 72, 4.35, undefined, undefined, "m."],
  [57, "w", "مَسْموح", "masmūɧ", "allowed, permitted", 37, 4.08, undefined, undefined, "m."],
  [57, "w", "مَطْلوب", "maʈlūb", "required, wanted", 42, 4.55, "مَطْلوبين", "maʈlubīn", "m."],
  [57, "w", "مُعَقَّد", "mu3áqqad", "complicated, complex", 35, 4.35, "مُعَقَّدين", "mu3aqqadīn", "m."],
  [57, "w", "مُمَيَّز", "mumáyyaz", "special, distinctive", 71, 4.66, "مُمَيَّزين", "mumayyazīn", "m."],
  [57, "w", "وَحيد", "waɧīd", "only, lonely", 216, 5.18, undefined, undefined, "m."],
  [53, "w", "فَوْراً", "fáwran", "immediately, right away", 10, 4.61],
  [53, "w", "تَماماً", "tamāman", "completely, totally", 27, 5.37],
  [53, "w", "في نَفْس الوَقْت", "fi náfs ilwáʔt", "at the same time, meanwhile", 796, 5.64],
  [53, "w", "مِن قَبْل كِده", "min ʔáblə kída", "before, previously", 1832, 4.4],
  [53, "w", "بِسُهولة", "bisuhūla", "easily", 47, 4.71],
  [53, "w", "قَدّ إيه", "ʔaddə ʔē", "how much, how long", 277, 5.08],
  [54, "w", "وَإِلّا", "wílla", "or else, otherwise", 15, 4.64],
  [54, "w", "يا إِمّا", "yaʔímma", "either, or else", 328, 5.65],
  [56, "v", "طَوَّر", "ʈáwwar", "to develop, improve", 200, 4.73],
  [56, "v", "أَنْتَج", "ʔántag", "to produce", 136, 4.4],
  [56, "v", "اعْتَبَر", "i3tábar", "to consider", 1676, 5.25],
  [56, "v", "اتْفاوِض", "itfāwiɖ", "to negotiate", 40, 3.02],
  [56, "v", "خَطَّط", "xáʈʈaʈ", "to plan", 67, 4.61],
  [56, "v", "أَعْلَن", "ʔá3lan", "to announce", 456, 5.12],
  [56, "v", "انْتَشَر", "intášar", "to spread, become widespread", 269, 4.36],
  [56, "v", "وَفَّر", "wáffar", "to save (time, money); to provide", 54, 4.75],
  [56, "v", "اعْتَمَد عَلى", "i3támad 3ála", "to depend on, rely on", 37, 4.79],
  [56, "v", "سَبَّب", "sábbib", "to cause", 572, 5.29],
  [56, "v", "وَصَل", "wáȿal", "to connect", 1513, 5.1],
  [56, "v", "فَصَل", "fáȿal", "to separate, disconnect; to fire (from a job)", 189, 4.81],
  [56, "v", "راقِب", "rāqib", "to watch, monitor", 18, 4.03],
  [56, "v", "اتْحَكِّم في", "itɧákkim fi", "to control", 78, 4.1],
  [56, "v", "انْضَمّ", "inɖámm", "to join", 412, 4.5],
  [56, "v", "انْسَحَب", "insáɧab", "to withdraw", 135, 3.78],
  [56, "v", "تَجاهِل", "tagāhil", "to ignore", 8, 4.32],
  [56, "v", "عاتِب", "3ātib", "to reproach (a friend)", 6, 2.52],
  [56, "v", "واسى", "wāsa", "to console", 2, 2.51],
  [56, "v", "هَنّى", "hánna", "to congratulate", 6, 3.48],
  [56, "v", "بارِك", "bārik", "to bless; to congratulate", 34, 4.72],
  [56, "v", "احْتَفَل", "iɧtáfal", "to celebrate", 95, 4.07],
  [56, "v", "اسْتَفاد", "istafād", "to benefit", 15, 3.75],
  [56, "v", "ضَحّى", "ɖáɧɧa", "to sacrifice", 37, 4.37],
  [56, "v", "قِلِق", "ʔíliʔ", "to worry", 55, 4.62],
  [32, "w", "قَلَق", "ʔálaʔ", "worry, anxiety", 43, 4.62, undefined, undefined, "m."],
  [32, "w", "صَدْمة", "ȿádma", "shock, trauma", 44, 4.28, "صَدَمات", "ȿadamāt", "f."],
  [12, "w", "بَيانات", "bayanāt", "data", 99, 5.06, undefined, undefined, "pl."],
  [12, "w", "كود", "kōd", "code", 65, 4.18, "أَكْواد", "ʔakwād", "m."],
  [28, "w", "اِسْتِثْمار", "istismār", "investment", 25, 4.38, "اِسْتِثْمارات", "istismarāt", "m."],
  [28, "w", "شَريك", "širīk", "partner", 25, 4.83, "شُرَكا", "šúraka", "m."],
  [28, "w", "بِضاعة", "biɖā3a", "goods, merchandise", 1, 3.64, "بَضايِع", "baɖāyi3", "f."],
  [42, "w", "مَكان عامّ", "makān 3āmm", "public place", 811, 5.52],
  [42, "w", "حُفْرة", "ɧúfra", "hole, pit", 9, 4.03, "حُفَر", "ɧúfar", "f."],
];

export const MASRY_CORE_ENTRIES: RawEntry[] = ROWS.map(
  ([t, k, a, r, e, , , pl, plr, g], idx) => ({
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
  79: ["letter"], // a message
  122: ["polite", "well-mannered"], // well-behaved
  158: ["lifetime"], // age, life span
  180: ["sadness", "grief"], // mourning
  269: ["owner"], // boyfriend
  504: ["grab"], // to hold, grip
  825: ["cut off"], // to cut
  989: ["flavor"], // taste
  1320: ["expertise"], // experience
  1328: ["to turn on", "operate"], // to employ
  1344: ["not busy"], // off work, not working
  1506: ["outing"], // break, recess
  1634: ["issue"], // problem
  1635: ["ache"], // pain
  1691: ["therapy"], // treatment
  1745: ["location", "website"], // web site
  1767: ["mobile phone"], // cell phone
  1783: ["call"], // to ring
  1844: ["stand up"], // to stop
  1856: ["to put aside"], // to park
  1870: ["to install", "assemble"], // to pick up
  2013: ["benefit", "use", "point"], // interest
  2035: ["title"], // address
  2066: ["spread"], // to publish
  2087: ["copy", "version"], // a photocopy
  2106: ["don't", "never mind", "free of charge"], // free
  2112: ["announcement"], // advertisement, ad
  2129: ["client"], // customer
  2150: ["favor"], // service
  2154: ["to take a walk", "stroll"], // to go for a walk
  2175: ["software", "app"], // TV show, TV program
  2188: ["TV series"], // series
  2190: ["ring", "circle"], // episode
  2201: ["voice", "sound", "vote"], // volume
  2219: ["to present", "offer", "to apply"], // to forward, skip to the next track
  2304: ["fans", "public"], // audience, crowd
  2396: ["movement"], // move
  2450: ["beat"], // to hit
  2453: ["earn"], // to win (a game)
  2478: ["organ"], // member
  2488: ["to increase", "go up"], // to gain weight
  2519: ["group"], // a set
  2524: ["shove"], // to push
  2623: ["to be late"], // to be delayed
  2734: ["community"], // society
  2803: ["to undo", "loosen"], // to break a bill, make change
  2837: ["management"], // administration
  2842: ["date", "set time"], // appointment
  2848: ["suggestion"], // proposal
  2854: ["to make"], // to manufacture
  2924: ["to think", "suppose"], // to remember
  2931: ["remembrance", "anniversary"], // memory
  2939: ["fantasy"], // imagination
  2947: ["smart"], // intelligent, clever
  2952: ["sensation"], // feeling, emotion
  2983: ["character"], // personality
  2984: ["humble"], // modest
  2989: ["good-hearted"], // kind
  2997: ["good-humored"], // funny, jovial, likable
  3001: ["weird", "stranger"], // strange
  3028: ["approval", "consent"], // agreement
  3035: ["wish"], // desire
  3046: ["I wish", "if only"], // to wish
  3076: ["wicked"], // evil (adjective)
  3166: ["accent"], // dialect
  3167: ["colloquial Arabic"], // colloquial language
  3180: ["standard"], // level
  3183: ["high", "loud"], // advanced
  3194: ["line", "phone line"], // handwriting, penmanship
  3203: ["to talk"], // to speak
  3783: ["look", "appearance"], // shape
  3798: ["to try on"], // to measure
  3822: ["each"], // every; all
  3832: ["much", "many"], // a lot of
  3850: ["individual"], // odd
  3914: ["to gather", "collect"], // to add, add up
  4159: ["thing"], // something
  4200: ["gently", "take it easy"], // slowly
  4204: ["approximately"], // almost, nearly, around, about
  4207: ["still"], // also, too, as well
  4213: ["place"], // somewhere
  4234: ["in general", "anyway"], // usually
  4237: ["probably", "mostly"], // often
  4336: ["to agree", "approve"], // to accept
  4340: ["confess"], // to admit
  4342: ["influence"], // to affect
  4343: ["permit"], // to allow
  4347: ["show up"], // to appear
  4367: ["remove"], // to carry, lift, pick up
  4380: ["complete"], // to continue
  4381: ["to refuse", "reject"], // to decline
  4387: ["to insist", "be determined"], // to design
  4400: ["repair"], // to fix
  4410: ["to knock", "bump"], // to hit
  4417: ["let go"], // to leave; quit
  4418: ["tell lies"], // to lie
  4428: ["cross", "stop by"], // to pass, go past
  4429: ["get ready"], // to prepare
  4430: ["to prevent", "forbid"], // to prohibit
  4432: ["place"], // to put, set (down)
  4435: ["to drown"], // to sink
  4437: ["to sit"], // to stay
  4438: ["pass"], // to succeed
  4446: ["test"], // to try, try out
  4459: ["urgent"], // necessary
  4489: ["helpful"], // useful
  4497: ["locked", "shut"], // closed
  4502: ["coarse"], // rough
  4503: ["soft"], // smooth
  10166: ["to act", "behave", "handle things"], // figure it out, manage (imp. m.)
  259: ["my dear", "my love"], // darling
};
