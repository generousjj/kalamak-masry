/**
 * Bidirectional English synonym groups for Kalamak dictionary search.
 * Lets learners type natural English variants (US/UK, casual/formal) and
 * still reach the right Cairene Masry word (e.g. "outfit" → clothes,
 * "biscuit" → cookie, "restroom" → bathroom, "sofa" → couch).
 */

const SYNONYM_GROUPS: string[][] = [
  // Clothing & everyday items
  ['clothes', 'clothing', 'outfit', 'apparel', 'garment', 'garments', 'attire', 'wear'],
  ['pants', 'trousers', 'slacks'],
  ['underwear', 'underpants', 'briefs'],
  ['sweater', 'jumper', 'pullover'],
  ['sneakers', 'trainers', 'running shoes'],
  ['coat', 'jacket'],
  ['hat', 'cap'],
  ['purse', 'handbag', 'bag', 'backpack', 'tote'],
  ['wallet', 'billfold'],
  ['glasses', 'eyeglasses', 'spectacles'],
  ['sunglasses', 'shades'],
  ['pajamas', 'pyjamas', 'sleepwear'],
  ['robe', 'bathrobe'],

  // Food & drink
  ['cookie', 'cookies', 'biscuit', 'biscuits', 'cracker', 'wafer'],
  ['fries', 'french fries', 'chips'],
  ['crisps', 'potato chips'],
  ['eggplant', 'aubergine'],
  ['zucchini', 'courgette'],
  ['cilantro', 'coriander'],
  ['pepper', 'bell pepper', 'capsicum'],
  ['soda', 'pop', 'soft drink'],
  ['candy', 'sweets'],
  ['dessert', 'sweets', 'pudding'],
  ['cup', 'mug', 'glass'],
  ['plate', 'dish'],
  ['bowl', 'dish'],
  ['napkin', 'serviette', 'tissue'],
  ['breakfast', 'morning meal'],
  ['lunch', 'midday meal'],
  ['dinner', 'supper'],
  ['store', 'shop', 'market', 'grocery'],
  ['grocery', 'supermarket'],
  ['pharmacy', 'drugstore', 'chemist'],
  ['bakery', 'bakers'],
  ['restaurant', 'eatery', 'diner'],
  ['cafe', 'coffeehouse', 'coffee shop'],
  ['check', 'bill', 'tab'],
  ['tip', 'gratuity'],
  ['takeout', 'takeaway', 'delivery'],
  ['delicious', 'tasty', 'yummy'],

  // Home & tech
  ['apartment', 'flat', 'unit'],
  ['house', 'home', 'residence'],
  ['bathroom', 'restroom', 'toilet', 'washroom', 'wc', 'lavatory'],
  ['couch', 'sofa', 'loveseat'],
  ['rug', 'carpet'],
  ['blanket', 'quilt', 'comforter', 'duvet'],
  ['pillow', 'cushion'],
  ['trash', 'garbage', 'rubbish', 'waste', 'litter'],
  ['fridge', 'refrigerator'],
  ['stove', 'cooker', 'oven'],
  ['elevator', 'lift'],
  ['yard', 'garden'],
  ['hallway', 'corridor'],
  ['faucet', 'tap'],
  ['ac', 'air conditioner', 'air conditioning'],
  ['fan', 'ventilator'],
  ['phone', 'cell', 'cell phone', 'mobile', 'telephone'],
  ['charger', 'charging cable'],
  ['cable', 'cord', 'wire'],
  ['earphone', 'earphones', 'headphone', 'headphones', 'earbuds'],
  ['wifi', 'wi-fi', 'internet', 'wireless', 'online', 'net'],
  ['app', 'application'],
  ['picture', 'photo', 'photograph', 'image', 'pic'],
  ['movie', 'film', 'cinema'],
  ['tv', 'television'],
  ['music', 'song', 'tune'],

  // Transport & places
  ['car', 'auto', 'automobile', 'vehicle'],
  ['cab', 'taxi'],
  ['truck', 'lorry'],
  ['gas', 'petrol', 'fuel', 'gasoline'],
  ['bus', 'coach'],
  ['subway', 'metro', 'underground'],
  ['street', 'road', 'avenue', 'lane'],
  ['sidewalk', 'pavement'],
  ['crosswalk', 'zebra crossing'],
  ['traffic', 'jam', 'congestion', 'crowd'],
  ['line', 'queue'],
  ['vacation', 'holiday', 'trip'],
  ['trip', 'journey', 'outing'],
  ['errand', 'chore'],
  ['city', 'town'],
  ['downtown', 'city center'],
  ['country', 'nation'],
  ['airport', 'airfield'],
  ['ticket', 'pass', 'fare'],
  ['ride', 'lift'],
  ['kiosk', 'booth', 'corner shop'],
  ['mall', 'shopping center'],

  // Money, work & school
  ['money', 'cash', 'currency', 'funds'],
  ['change', 'coins'],
  ['card', 'credit card', 'debit card', 'visa'],
  ['job', 'work', 'career', 'occupation'],
  ['boss', 'manager', 'supervisor'],
  ['coworker', 'colleague', 'workmate'],
  ['salary', 'pay', 'wage', 'wages'],
  ['rent', 'lease'],
  ['price', 'cost', 'rate'],
  ['school', 'academy'],
  ['test', 'exam', 'quiz'],
  ['class', 'lesson', 'course'],
  ['teacher', 'instructor', 'professor'],
  ['notebook', 'notepad', 'journal'],
  ['pen', 'pencil'],
  ['eraser', 'rubber'],

  // People & social
  ['kid', 'child', 'children', 'youngster'],
  ['baby', 'infant', 'toddler'],
  ['guy', 'man', 'male', 'fellow', 'dude', 'bro'],
  ['woman', 'lady', 'female'],
  ['girl', 'lass'],
  ['boy', 'lad'],
  ['friend', 'pal', 'buddy', 'mate'],
  ['crew', 'squad', 'clique', 'group'],
  ['spouse', 'partner'],
  ['mom', 'mother', 'mum', 'mama'],
  ['dad', 'father', 'papa'],
  ['grandma', 'grandmother', 'granny'],
  ['grandpa', 'grandfather'],
  ['neighbor', 'neighbour'],
  ['doctor', 'physician', 'doc'],
  ['medicine', 'medication', 'drug', 'pill'],
  ['sick', 'ill', 'unwell'],
  ['hurt', 'pain', 'ache', 'sore'],

  // Feelings, adjectives & slang
  ['happy', 'glad', 'joyful', 'pleased', 'cheerful', 'delighted'],
  ['sad', 'unhappy', 'down', 'depressed', 'miserable'],
  ['mad', 'angry', 'furious', 'pissed'],
  ['upset', 'annoyed', 'bothered', 'irritated'],
  ['annoying', 'irritating', 'pushy', 'obnoxious', 'jerky'],
  ['bored', 'fed up'],
  ['tired', 'exhausted', 'sleepy', 'wiped', 'drained', 'fatigued'],
  ['scared', 'afraid', 'frightened', 'terrified'],
  ['shy', 'embarrassed', 'bashful'],
  ['relaxed', 'chill', 'calm', 'comfortable', 'easygoing'],
  ['busy', 'occupied'],
  ['lazy', 'idle'],
  ['big', 'large', 'huge', 'giant', 'enormous'],
  ['small', 'little', 'tiny', 'mini'],
  ['tall', 'high'],
  ['short', 'brief'],
  ['fast', 'quick', 'rapid', 'speedy'],
  ['slow', 'sluggish'],
  ['hot', 'warm', 'boiling'],
  ['cold', 'cool', 'chilly', 'freezing'],
  ['good', 'great', 'nice', 'fine', 'pleasant', 'well'],
  ['bad', 'awful', 'terrible', 'poor', 'lousy'],
  ['awesome', 'amazing', 'incredible', 'fantastic', 'wonderful', 'gorgeous', 'fire', 'dope', 'cool'],
  ['pretty', 'beautiful', 'lovely', 'cute', 'attractive'],
  ['handsome', 'good-looking'],
  ['ugly', 'hideous'],
  ['smart', 'clever', 'intelligent', 'bright', 'sharp'],
  ['stupid', 'dumb', 'foolish', 'silly', 'goofy', 'idiot'],
  ['funny', 'hilarious', 'amusing', 'comical'],
  ['weird', 'strange', 'odd', 'bizarre'],
  ['crazy', 'insane', 'mad'],
  ['polite', 'respectful', 'courteous'],
  ['rude', 'impolite', 'disrespectful'],
  ['kind', 'generous', 'decent', 'nice'],
  ['dirty', 'filthy', 'messy'],
  ['clean', 'tidy', 'neat', 'spotless'],
  ['easy', 'simple'],
  ['hard', 'difficult', 'tough'],
  ['new', 'fresh', 'modern'],
  ['old', 'elderly', 'ancient', 'aged'],
  ['cheap', 'inexpensive', 'affordable'],
  ['expensive', 'pricey', 'costly'],
  ['rich', 'wealthy'],
  ['poor', 'broke', 'penniless'],
  ['full', 'packed', 'crowded', 'stuffed'],
  ['empty', 'vacant'],
  ['broken', 'damaged'],
  ['safe', 'secure'],
  ['dangerous', 'risky', 'hazardous'],
  ['quiet', 'silent', 'peaceful'],
  ['loud', 'noisy'],
  ['strong', 'powerful', 'tough', 'solid'],
  ['weak', 'feeble'],
  ['correct', 'right', 'accurate'],
  ['wrong', 'incorrect', 'mistaken'],
  ['true', 'real'],
  ['false', 'fake'],
  ['same', 'similar', 'identical'],
  ['different', 'other'],
  ['normal', 'ordinary', 'regular', 'usual'],
  ['important', 'crucial', 'major'],
  ['famous', 'popular', 'well-known'],
  ['dramatic', 'over the top', 'exaggerated'],
  ['nonsense', 'rubbish', 'rambling', 'bs', 'bullshit'],
  ['fight', 'argument', 'quarrel', 'brawl'],
  ['drama', 'situation', 'mess'],
  ['problem', 'issue', 'trouble'],
  ['mistake', 'error', 'fault'],
  ['idea', 'thought'],
  ['truth', 'fact'],
  ['lie', 'fib'],
  ['news', 'info', 'information'],

  // Verbs & common actions
  ['buy', 'purchase'],
  ['sell', 'vend'],
  ['want', 'need', 'wish', 'desire'],
  ['like', 'enjoy', 'fond'],
  ['love', 'adore'],
  ['hate', 'detest', 'despise'],
  ['eat', 'dine'],
  ['drink', 'sip'],
  ['walk', 'stroll'],
  ['run', 'jog', 'sprint'],
  ['talk', 'speak', 'chat', 'converse'],
  ['say', 'tell'],
  ['ask', 'inquire'],
  ['answer', 'reply', 'respond'],
  ['look', 'see', 'watch', 'view'],
  ['hear', 'listen'],
  ['give', 'hand'],
  ['get', 'receive', 'obtain'],
  ['bring', 'fetch'],
  ['take', 'grab'],
  ['put', 'place', 'set'],
  ['make', 'create', 'build'],
  ['fix', 'repair', 'mend', 'adjust'],
  ['start', 'begin'],
  ['finish', 'end', 'complete', 'done'],
  ['stop', 'quit', 'cease'],
  ['wait', 'hold on'],
  ['hurry', 'rush'],
  ['leave', 'depart', 'go away', 'bounce'],
  ['arrive', 'reach'],
  ['return', 'come back'],
  ['enter', 'go in'],
  ['exit', 'go out'],
  ['open', 'unlock'],
  ['close', 'shut'],
  ['help', 'assist', 'aid'],
  ['ignore', 'brush off'],
  ['forget', 'drop it'],
  ['remember', 'recall'],
  ['think', 'believe'],
  ['know', 'understand'],
  ['try', 'attempt'],
  ['pay', 'settle'],
  ['rent', 'hire'],
  ['sleep', 'nap', 'slumber'],
  ['wake', 'awake'],
  ['wash', 'rinse'],
  ['cook', 'bake'],
  ['drive', 'steer'],
  ['laugh', 'giggle', 'chuckle'],
  ['cry', 'weep'],
  ['smile', 'grin'],
  ['sit', 'seat'],
  ['stand', 'rise'],
  ['wear', 'put on', 'dress'],

  // Greetings, responses, time & adverbs
  ['hi', 'hello', 'hey'],
  ['bye', 'goodbye', 'farewell'],
  ['thanks', 'thank you'],
  ['sorry', 'apologize', 'pardon', 'excuse me'],
  ['ok', 'okay', 'alright', 'all right'],
  ['yes', 'yeah', 'yep', 'sure'],
  ['no', 'nope', 'nah'],
  ['maybe', 'perhaps', 'possibly'],
  ['definitely', 'certainly', 'surely'],
  ['really', 'truly', 'seriously', 'actually'],
  ['very', 'super', 'extremely', 'really'],
  ['also', 'too', 'as well'],
  ['always', 'forever'],
  ['sometimes', 'occasionally'],
  ['usually', 'normally'],
  ['soon', 'shortly'],
  ['later', 'afterward', 'afterwards'],
  ['now', 'currently', 'right now'],
  ['morning', 'dawn'],
  ['noon', 'midday'],
  ['evening', 'night'],
  ['near', 'close'],
  ['far', 'distant'],
  ['dog', 'puppy'],
  ['cat', 'kitten'],
  ['bird', 'sparrow'],
  ['bug', 'insect'],
  ['gift', 'present'],
  ['party', 'celebration'],
  ['color', 'colour'],
  ['flavor', 'flavour'],
  ['center', 'centre'],
  ['favorite', 'favourite'],
  ['humor', 'humour'],
  ['program', 'programme'],
  ['theater', 'theatre'],

  // Common everyday equivalents
  ['biggest', 'largest', 'greatest'],
  ['newest', 'latest'],
  ['nearest', 'closest'],
  ['grey', 'gray'],
  ['labour', 'labor'],
  ['defence', 'defense'],
  ['licence', 'license'],
  ['aeroplane', 'airplane', 'plane'],
  ['plenty', 'lots', 'a lot', 'many'],
  ['simply', 'easily'],
  ['completely', 'totally', 'absolutely', 'entirely', 'fully', 'utterly'],
  ['usually', 'typically', 'commonly'],
  ['mostly', 'mainly', 'largely', 'primarily'],
  ['often', 'frequently'],
  ['obviously', 'clearly'],
  ['rarely', 'seldom'],
  ['seek', 'search', 'look for'],
  ['pick', 'choose', 'select'],
  ['occur', 'happen'],
  ['obtain', 'get', 'acquire'],
  ['permit', 'allow'],
  ['employee', 'worker', 'staff'],
  ['aircraft', 'plane'],
  ['household', 'family'],
  ['option', 'choice'],
  ['selection', 'choice'],
  ['illness', 'disease', 'sickness'],
  ['attorney', 'lawyer'],
  ['youth', 'young people'],
  ['gorgeous', 'beautiful'],
  ['huge', 'enormous', 'massive', 'giant', 'gigantic'],
  ['tiny', 'very small'],
  ['incorrect', 'wrong', 'false'],
  ['unusual', 'strange', 'weird'],
  ['argue', 'quarrel'],
  ['scream', 'shout', 'yell'],
  ['toss', 'throw'],
  ['construct', 'build'],
  ['demolish', 'tear down'],
  ['discover', 'find'],
  ['collect', 'gather'],
  ['assemble', 'gather'],
  ['murder', 'kill'],
  ['thief', 'robber', 'burglar'],
  ['cop', 'policeman', 'police officer'],
  ['jail', 'prison'],
  ['soldier', 'trooper'],
  ['soccer', 'football'],
  ['autumn', 'fall'],
  ['stomach', 'belly', 'tummy'],
  ['bunny', 'rabbit'],
  ['kitten', 'kitty', 'cat'],
  ['butt', 'bottom', 'buttocks'],
  ['smartphone', 'mobile phone', 'cell phone'],
  ['email', 'e-mail'],
  ['website', 'web site'],
  ['disagree', 'to not agree'],
  ['probably', 'most likely'],
  ['approximately', 'about', 'roughly'],
  ['concerning', 'about'],
  ['beneath', 'under', 'below'],
  ['beside', 'next to'],
  ['inside', 'within'],
  ['throughout', 'during'],
  ['whilst', 'while'],
  ['amongst', 'among'],
  ['nobody', 'no one'],
  ['anybody', 'anyone'],
  ['everybody', 'everyone'],
  ['somebody', 'someone'],
  ['evidence', 'proof'],
  ['aim', 'goal', 'target', 'objective'],
  ['wise', 'sensible'],
  ['gentleman', 'sir'],
  ['lady', 'madam'],
  ['hint', 'clue'],
  ['unbelievable', 'incredible'],
  ['fabulous', 'wonderful'],
  ['superb', 'excellent'],
  ['outstanding', 'excellent'],
  ['awful', 'terrible', 'horrible'],
  ['disgusting', 'gross', 'nasty'],
  ['shy', 'timid'],
  ['truthful', 'honest'],
  ['loyal', 'faithful'],
  ['stubborn', 'persistent'],
  ['greedy', 'selfish'],
  ['famous', 'well-known', 'renowned'],
  ['income', 'salary'],
  ['fee', 'price'],
  ['sum', 'total'],
  ['portion', 'part'],
  ['segment', 'part', 'section'],
  ['method', 'way'],
  ['manner', 'way'],
  ['region', 'area'],
  ['location', 'place'],
  ['route', 'road'],
  ['path', 'road'],
  ['sea', 'ocean'],
  ['forest', 'woods'],
  ['stone', 'rock'],
  ['soil', 'earth'],
  ['boat', 'ship'],
  ['bicycle', 'bike'],
  ['motorbike', 'motorcycle'],
  ['could', 'can'],
  ['seem', 'appear'],
  ['unknown', 'anonymous'],
  ['glory', 'honor'],
  ['diamond', 'diamonds'],
  ['expense', 'expenses', 'cost'],
  ['sunshine', 'sun'],
  ['sequence', 'order'],
  ['victor', 'winner'],
  ['exposure', 'scandal'],

  // Everyday equivalents found by the common-word coverage check
  ['favorite', 'favourite'],
  ['damn', 'damned', 'goddamn'],
  ['mom', 'momma', 'mommy', 'mum'],
  ['aunt', 'auntie', 'aunty'],
  ['car', 'automobile', 'auto'],
  ['police', 'cop', 'cops'],
  ['cowboy', 'cowgirl'],
  ['garbage can', 'dumpster', 'trash bin', 'garbage bin'],
  ['highway', 'freeway', 'motorway'],
  ['coffin', 'casket'],
  ['crazy', 'insane', 'lunatic', 'psycho', 'nuts'],
  ['idiot', 'moron', 'dummy', 'imbecile'],
  ['awful', 'pathetic', 'lousy'],
  ['bald', 'hairless'],
  ['nervous', 'anxious', 'uneasy'],
  ['teacher', 'schoolteacher', 'school teacher'],
  ['sick', 'ill', 'unwell'],
  ['vomit', 'throw up', 'puke', 'barf'],
  ['luggage', 'baggage'],
  ['fart', 'pass gas'],
  ['feces', 'poop', 'excrement', 'stool'],
  ['penis', 'dick', 'cock'],
  ['prostitute', 'hooker', 'whore'],
  ['smoke detector', 'smoke alarm'],
  ['elevator', 'lift'],
  ['starving', 'starve', 'famished'],
  ['adorable', 'cute'],
  ['whole', 'entire'],
  ['happiness', 'joy', 'bliss'],
  ['raincoat', 'rain coat'],
  ['bookstore', 'bookshop', 'book shop'],
  ['photograph', 'photo', 'snapshot'],
  ['wristwatch', 'wrist watch', 'watch'],
  ['spider', 'tarantula'],
  ['mansion', 'manor'],
  ['leopard', 'jaguar', 'cougar'],
  ['tomb', 'crypt'],
  ['skull', 'cranium'],
  ['footprint', 'footprints', 'footsteps'],
  ['sweater', 'turtleneck'],
  ['helper', 'associate', 'aide'],
  ['bastard', 'son of a bitch', 'motherfucker'],
  ['delighted', 'thrilled', 'overjoyed'],
  ['lonely', 'lonesome'],
  ['vast', 'huge', 'enormous', 'immense', 'gigantic'],
  ['upon', 'on top of'],
  ['gun', 'firearm'],
  ['boat', 'barge'],
  ['buddy', 'pal', 'chap', 'bud'],
  ['swamp', 'bayou'],
  ['bra', 'brassiere'],
  ['cemetery', 'burial ground'],
  ['clinic', 'infirmary'],
];

const SYNONYM_MAP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    const key = term.toLowerCase();
    const existing = SYNONYM_MAP.get(key) || [];
    for (const alt of group) {
      const a = alt.toLowerCase();
      if (a !== key && !existing.includes(a)) existing.push(a);
    }
    SYNONYM_MAP.set(key, existing);
  }
}

/** Return known English synonyms for a normalized lowercase word (excluding the word itself). */
export function getEnglishSynonyms(word: string): string[] {
  const key = word.toLowerCase().trim();
  const direct = SYNONYM_MAP.get(key);
  if (direct) return direct;
  // Light singular fallback (e.g. "cookies" -> "cookie", "outfits" -> "outfit")
  if (key.length > 3 && key.endsWith('s')) {
    const sing = key.slice(0, -1);
    const sHit = SYNONYM_MAP.get(sing);
    if (sHit) return [sing, ...sHit];
  }
  if (key.length > 4 && key.endsWith('es')) {
    const sing = key.slice(0, -2);
    const sHit = SYNONYM_MAP.get(sing);
    if (sHit) return [sing, ...sHit];
  }
  return [];
}

/** Tiny English filler words ignored only when splitting a multi-word English query. */
export const ENGLISH_STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'to', 'for', 'and', 'or', 'in', 'on', 'at', 'with',
  'is', 'are', 'was', 'were', 'be', 'do', 'does', 'it', 'that', 'this',
]);

/** Irregular forms → base word, for the common verbs, nouns and comparatives learners type. */
const IRREGULAR_FORMS = new Map<string, string>(
  `ate eaten:eat became:become began begun:begin bit bitten:bite blew blown:blow bought:buy
  broke broken:break brought:bring built:build burnt:burn came:come caught:catch chose chosen:choose
  did done:do drank drunk:drink drew drawn:draw driven drove:drive fell fallen:fall fed:feed felt:feel
  flew flown:fly forgave forgiven:forgive forgot forgotten:forget fought:fight found:find froze
  frozen:freeze gave given:give gone went:go got gotten:get grew grown:grow had has:have heard:hear held:hold
  hid hidden:hide hung:hang kept:keep knew known:know laid:lay led:lead learnt:learn left:leave
  lent:lend lit:light lost:lose made:make meant:mean met:meet paid:pay ran:run rang rung:ring
  rode ridden:ride rose risen:rise said:say sang sung:sing sat:sit saw seen:see sent:send shone:shine
  shook shaken:shake shot:shoot shown:show slept:sleep slid:slide smelt:smell sold:sell sought:seek
  spent:spend spoke spoken:speak stole stolen:steal stood:stand stuck:stick swam swum:swim was were:be
  swore sworn:swear swept:sweep taken took:take taught:teach threw thrown:throw told:tell tore torn:tear
  thought:think understood:understand woke woken:wake won:win wore worn:wear wrote written:write
  children:child feet:foot men:man mice:mouse people:person teeth:tooth women:woman wives:wife
  lives:life knives:knife better best:good worse worst:bad`
    .split(/\s*\n\s*|\s+(?=[a-z ]+:)/)
    .join(' ')
    .split(/(?<=:[a-z]+)\s+/)
    .flatMap((group) => {
      const [forms, base] = group.split(':');
      return forms.split(' ').map((form): [string, string] => [form, base]);
    })
);

/** Possible base forms of an inflected English word: "gave" → give, "loved" → love, "stories" → story. */
export function getEnglishBaseForms(word: string): string[] {
  const w = word.toLowerCase();
  const out: string[] = [];
  const irregular = IRREGULAR_FORMS.get(w);
  if (irregular) out.push(irregular);
  const strip = (suffix: string, ...endings: string[]) => {
    if (!w.endsWith(suffix) || w.length - suffix.length < 2) return;
    const stem = w.slice(0, -suffix.length);
    for (const ending of endings) out.push(stem + ending);
    // stopped → stop, planning → plan
    if (suffix !== 's' && /([^aeiou])\1$/.test(stem)) out.push(stem.slice(0, -1));
  };
  if (w.length >= 4) {
    strip('ies', 'y');
    strip('ied', 'y');
    if (!w.endsWith('ss')) strip('s', '');
    if (/(?:s|x|z|ch|sh|o)es$/.test(w)) strip('es', '');
    strip('ed', '', 'e');
    if (w.length >= 5) strip('ing', '', 'e');
  }
  return [...new Set(out)].filter((b) => b !== w);
}
