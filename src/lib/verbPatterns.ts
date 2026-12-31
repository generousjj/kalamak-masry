/**
 * Present-tense vowels for Form I verbs that carry no pattern code in the source
 * deck (mostly the curated additions). The past stem alone does not reveal the
 * present vowel, so these are listed by hand, keyed by unstressed romanization.
 * Editorial, not reviewed by a native speaker.
 */
const SOUND: Record<'a' | 'i' | 'u', string> = {
  a: `ʔirif fa3aȿ dabaɧ zaɣad faɖaɧ šaraɧ dafa3 nafa3 waɧaš waga3 garaɧ xada3 ʈaɧan zaɧaf laɧas šaɧan la3an naɧat šaɧat raka3
    da3ak šaxaʈ dahan nahaš bahar nahag da3am ladaɣ naʔa3 raɧal nadah šahaʔ waȿal ʈa3an ɖaɣaʈ xalaʔ xaʈaf
    laʔaf lazaʔ nasax ɖaman šarax saɧaʔ sabaʔ zi3il firiɧ nidim xiliȿ fišil rigi3 zihiʔ liɧiʔ siʔi3
    li3ib ʔiliʔ niɖig dibil bihit ʔibil wirim ni3is šihid`,
  i: `rafad saʈal ɣazal hadam ɣasal ȿadam ȿaraf 3azam ʔafaš xalaʈ šatam hamas nazaf hazam ɧabas ɧazaf ɧaʔan ɧasad 3azaf šamal
    3abad gazab lafat ɧaram 3akas 3agan ɧadaf kabas haras ɧaras kalak faȿal kašaf laɧam wa3ad
    ra3ab hirib ɧilif wiris xadam`,
  u: `zanaʔ ȿarax xanaʔ ɧaɖan dalaʔ rafas haraš 3aȿar naȿab sakan ȿadar faram bašar šaʈab šanaʔ laʈam šaʈaf ʔaʈaf
    ɧašar nakaš naɣaz ȿabaɣ zakar nafax ʔaraȿ daxal xarag ɧaȿad sikit`,
};

const HOLLOW: Record<string, string> = {
  // past short vowel + present long vowel
  uū: 'xān fāt lām ȿām qād tāh dāb dār dāx dās',
  iī: 'zā3 ɖā3 ɖāf sāl ȿād bāɖ ɣāʐ',
  iā: 'bān bāt',
  uā: 'xāf',
};

const DOUBLED: Record<'i' | 'u', string> = {
  i: 'zann hamm šall hagg xaff lamm fašš madd hazz bass ɧall ball namm naff taff habb ɣašš ʔall laff ɧass',
  u: 'xamm ɖamm ȿamm kabb ʔaȿȿ ȿabb garr ɧakk rašš ɣazz ragg šaʔʔ maȿȿ xaɖɖ raȿȿ ɧaʈʈ baȿȿ radd šakk',
};

const DEFECTIVE: Record<string, string> = {
  // past ending + present ending
  ēi: 'ɧama šawa raɣa ɧaka raša lawa ɧaba rasa ɣala',
  ēa: 'mala ʔara baʔa gara',
  īa: 'hidi nigi',
  īi: 'ɣili',
};

function invert(groups: Record<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [code, words] of Object.entries(groups)) {
    for (const w of words.split(/\s+/)) if (w) out.set(w, code);
  }
  return out;
}

export const FORM_I_SOUND = invert(SOUND);
export const FORM_I_HOLLOW = invert(HOLLOW);
export const FORM_I_DOUBLED = invert(DOUBLED);
export const FORM_I_DEFECTIVE = invert(DEFECTIVE);
