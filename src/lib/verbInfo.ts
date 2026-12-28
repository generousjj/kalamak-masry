const ROMAN_FORMS: Record<string, string> = {
  '1': 'Form I',
  '2': 'Form II',
  '3': 'Form III',
  '4': 'Form IV',
  '5': 'Form V',
  '6': 'Form VI',
  '7': 'Form VII',
  '8': 'Form VIII',
  '9': 'Form IX',
  '10': 'Form X',
  '10.2': 'Form X (var.)',
  '11': 'Quadriliteral',
};

const FORM_NOTES: Record<string, string> = {
  '1': 'Basic root verb (most common everyday verbs).',
  '2': 'Doubled middle consonant — often causative or intensive.',
  '3': 'Long vowel after first consonant — often reciprocal or directed at someone.',
  '4': 'Classical prefix pattern — rare in spoken Egyptian Arabic.',
  '5': 'it- + Form II — often reflexive or passive of Form II.',
  '6': 'it- + Form III — often mutual action (each other).',
  '7': 'in- / it- passive or reflexive of Form I.',
  '8': '-t- infix pattern — often reflexive or acquired action.',
  '9': 'Colors and physical qualities.',
  '10': 'ista- pattern — often seeking, requesting, or considering something.',
  '10.2': 'Egyptian Form X variant.',
  '11': 'Four-consonant root verb (often expressive or sound-based).',
};

const ROOT_TYPES: Record<string, string> = {
  s: 'Sound',
  h: 'Hollow',
  d: 'Defective',
  g: 'Doubled',
  p: 'Assimilated',
  i: 'Irregular',
};

const GRAMMAR_LABELS: Record<string, string> = {
  'coll.': 'Collective',
  coll: 'Collective',
  'f.': 'Feminine',
  f: 'Feminine',
  'm.': 'Masculine',
  m: 'Masculine',
  'pl.': 'Plural',
  pl: 'Plural',
  'f. or pl.': 'Fem. / Plural',
  dual: 'Dual',
  'invar.': 'Invariable',
  'no pl.': 'No plural',
};

export interface VerbPatternInfo {
  code: string;
  shortLabel: string;
  formName: string;
  rootType: string;
  explanation: string;
}

export function describeVerbPattern(code: string | undefined): VerbPatternInfo | null {
  if (!code) return null;
  const clean = code.toLowerCase().trim();

  if (clean.startsWith('i')) {
    return {
      code: clean,
      shortLabel: 'Irregular verb',
      formName: 'Irregular',
      rootType: 'Irregular',
      explanation: 'High-frequency Egyptian verb with its own irregular stem pattern.',
    };
  }

  const m = clean.match(/^(\d+(?:\.\d+)?)([a-z])(\d*)$/);
  if (!m) {
    return {
      code: clean,
      shortLabel: `Pattern ${clean}`,
      formName: `Pattern ${clean}`,
      rootType: '',
      explanation: 'Egyptian Colloquial Arabic verb conjugation group (ECAV).',
    };
  }

  const [, num, letter, sub] = m;
  const formName = ROMAN_FORMS[num] || `Form ${num}`;
  const rootType = ROOT_TYPES[letter] || '';
  const formNote = FORM_NOTES[num] || 'Verb conjugation pattern.';
  const shortLabel = rootType ? `${formName} · ${rootType}` : formName;

  return {
    code: clean,
    shortLabel,
    formName,
    rootType,
    explanation: `${formNote}${sub ? ` (ECAV conjugation group ${clean}).` : ''}`,
  };
}

export function formatGrammarTag(tag: string): string {
  const key = tag.toLowerCase().trim();
  return GRAMMAR_LABELS[key] || tag;
}
