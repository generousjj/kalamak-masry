// The app's dictionary and hint finder, bundled for the test page.
import dictionary from '../../public/data/dictionary.json';
import { EXTRA_MEANINGS, MASRY_CORE_ENTRIES } from '../../src/data/masryCore';
import { attachCuratedExamples, MASRY_EXTRA_EXAMPLES } from '../../src/data/masryExamples';
import { MASRY_EXTRA_ENTRIES, SLANG_TOPIC } from '../../src/data/masryExtras';
import { prepareEntries } from '../../src/lib/sameWords';
import { DictionaryIndex } from '../../src/lib/search';
import { createHintFinder } from '../../src/lib/translate';
import type { RawEntry } from '../../src/lib/types';

const deck = dictionary as unknown as { entries: RawEntry[]; topics: ConstructorParameters<typeof DictionaryIndex>[1] };
const entries = prepareEntries(
  [
    ...deck.entries,
    ...attachCuratedExamples(MASRY_EXTRA_ENTRIES),
    ...MASRY_CORE_ENTRIES,
    ...MASRY_EXTRA_EXAMPLES,
  ].map((e) => (EXTRA_MEANINGS[e.i] ? { ...e, x: EXTRA_MEANINGS[e.i] } : e))
);
const index = new DictionaryIndex(entries, [...deck.topics, SLANG_TOPIC]);

export const { setLines, findHints, checkMasry } = createHintFinder(entries, index);
