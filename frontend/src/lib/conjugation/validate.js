import { lookupWord } from '../api.js'
import { toHira } from '../kuromoji.js'
import { fixAdjectiveMeaning } from './adjectives.js'
import { classifyDictionary, classLabel, golonganLabel, shortClassLabel } from './engine/classify.js'
import { buildForms, buildPrimaryRows } from './engine/conjugate.js'
import { FORM_LABEL } from './engine/detectForm.js'
import { hasKanji, normalizeInput, validateInput } from './engine/normalize.js'
import { reverseDictionary, reverseToKamus } from './engine/reverse.js'
import { adjectiveCandidates } from './engine/reverseAdjective.js'
import { romaji } from './engine/romaji.js'
import { buildPatternTables } from './patternsLoader.js'

const NOT_FOUND_MESSAGE =
  'Kata tidak ditemukan di kamus. Periksa kembali ejaan kata kerja bentuk ます yang kamu masukkan.'

const NO_MATCH_MESSAGE =
  'Kata tidak ditemukan di kamus. Periksa kembali ejaan dan bentuk kata yang kamu masukkan.'

const MEANING_FALLBACK = 'Arti belum tersedia'

function cleanMeaning(dictionary) {
  const value = dictionary?.meanings?.[0] ?? dictionary?.meaningsEn?.[0] ?? ''
  if (!value) return MEANING_FALLBACK
  if (dictionary?.translated) return value
  return value.replace(/^to\s+/i, '')
}

function stripCopula(value) {
  return value.replace(/(です|だ)$/, '')
}

async function lookupFirst(keys) {
  const unique = [...new Set(keys.filter(Boolean))]
  for (const key of unique) {
    try {
      return await lookupWord(key)
    } catch (error) {
      if (error?.status === 404) continue
      throw error
    }
  }
  return null
}

function candidateKeys(candidate) {
  return [candidate.word, candidate.kamus, stripCopula(candidate.kamus ?? '')]
}

// Detected forms are intentionally broader than the generated form tables:
// one input can be a verb or an adjective, so each candidate carries its own
// form key and the dictionary decides which one is real.
const FORM_KEYS = {
  dictionary: 'kamus',
  masu: 'masu',
  masen: 'masen',
  mashita: 'mashita',
  masendeshita: 'masendeshita',
  te: 'te',
  ta: 'ta',
  nai: 'nai',
  nakatta: 'nakatta',
  iNeg: 'neg',
  iPast: 'past',
  iPastNeg: 'pastNeg',
  iTe: 'te',
  iTeNeg: 'teNeg',
  naAttr: 'attributive',
  naPast: 'past',
  naPastNeg: 'pastNeg',
  naNeg: 'neg',
  naPolitePast: 'politePast',
  tai: 'tai',
  tara: 'tara',
  ba: 'ba',
  potential: 'potential',
  passive: 'passive',
  causative: 'causative',
  causativePassive: 'causativePassive',
  volitional: 'volitional',
  imperative: 'imperative',
  nasai: 'nasai',
  naide: 'naide',
  nakute: 'nakute',
  tari: 'tari',
  nagara: 'nagara',
  chatta: 'chatta',
  sou: 'sou',
  sugiru: 'sugiru',
}

const PROGRESSIVE_FORMS = {
  teiru: (forms) => `${forms.te}いる`,
  teita: (forms) => `${forms.te}いた`,
  teiruMasu: (forms) => `${forms.te}います`,
  teitaMasu: (forms) => `${forms.te}いました`,
}

function expectedForm(analysis, form) {
  if (PROGRESSIVE_FORMS[form]) return PROGRESSIVE_FORMS[form](analysis.forms)
  return analysis.forms[FORM_KEYS[form] ?? form] ?? analysis.forms.kamus
}

function matchesInput(analysis, inputHira, form = analysis.inputForm) {
  if (hasKanji(inputHira)) return true
  // Jisho tags suru nouns (質問, 勉強) as "Noun, Suru verb". The bare noun is
  // still a valid dictionary-form input even though its verb reading is
  // 〜する.
  if (
    form === 'dictionary' &&
    analysis.classType === 'verb' &&
    analysis.suruNoun &&
    inputHira === analysis.suruNoun
  ) {
    return true
  }
  const expected = expectedForm(analysis, form)
  if (analysis.classType === 'verb') return expected === inputHira
  return expected === inputHira || expected === stripCopula(inputHira)
}

function buildAnalysis(dictionary, inputHira, inputForm, options = {}) {
  const classified = classifyDictionary(dictionary, { inputHira, ...options })
  const analysis = {
    ...classified,
    dictionary,
    inputForm,
    word: dictionary.word || classified.reading,
    reading: dictionary.reading || classified.reading,
  }

  if (analysis.classType === 'verb') {
    fixVerbMeaning(analysis, dictionary)
  } else if (analysis.classType === 'i-adjective' || analysis.classType === 'na-adjective') {
    fixAdjectiveMeaning(dictionary)
  }

  analysis.meaning = cleanMeaning(dictionary)
  analysis.meaningEn = dictionary.meaningsEn?.[0] ?? ''
  analysis.posLabel =
    analysis.classType === 'verb'
      ? golonganLabel(analysis.golongan)
      : classLabel(analysis.classType)
  analysis.shortClass = shortClassLabel(analysis.classType, analysis.golongan)
  analysis.forms = buildForms(analysis)
  analysis.primary = buildPrimaryRows(analysis)

  const tables = buildPatternTables(analysis)
  analysis.patterns = tables.rows
  analysis.groups = tables.groups
  analysis.romaji = romaji(analysis.reading)
  analysis.badge = analysis.classType === 'verb' ? analysis.golongan : analysis.classType

  return analysis
}

// Jisho does not consistently index hira 〜する spellings (そうじする is 404,
// but 掃除する is 200). Recover the kanji spelling from the suru noun itself.
async function lookupSuruAlternative(candidate) {
  const kamus = candidate.kamus
  if (typeof kamus !== 'string' || !kamus.endsWith('する')) return null
  const noun = kamus.slice(0, -2)
  if (!noun) return null

  try {
    const entry = await lookupWord(noun)
    if (!/Suru verb/i.test((entry.partsOfSpeech ?? []).join(' '))) return null
    if (!hasKanji(entry.word)) return null
    return await lookupWord(`${entry.word}する`)
  } catch (error) {
    if (error?.status === 404) return null
    throw error
  }
}

async function analyzeCandidate(candidate, inputHira, inputForm) {
  const dictionary = (await lookupFirst(candidateKeys(candidate))) ?? (await lookupSuruAlternative(candidate))
  if (!dictionary) return []

  const form = candidate.form ?? inputForm
  const verb = buildAnalysis(dictionary, inputHira, form)
  const analyses = [verb]

  // Show the bare noun first, followed by its 〜する verb reading. The kanji
  // comparison keeps this working when kuromoji cannot resolve the reading.
  const bareSuruNoun =
    inputHira === verb.suruNoun || (hasKanji(inputHira) && inputHira === verb.word)
  if (form === 'dictionary' && verb.classType === 'verb' && verb.suruNoun && bareSuruNoun) {
    analyses.unshift(buildAnalysis(dictionary, inputHira, form, { preferNoun: true }))
  }

  return analyses.filter((analysis) => matchesInput(analysis, inputHira, form))
}

function dedupeReverse(candidates) {
  const seen = new Set()
  return candidates.filter((candidate) => {
    const key = `${candidate.kamus}|${candidate.word ?? ''}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function dedupeCandidates(candidates) {
  const seen = new Set()
  return candidates.filter((candidate) => {
    const key = `${candidate.word}|${candidate.reading}|${candidate.classType}|${candidate.golongan ?? ''}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export async function analyzeWord(input) {
  const original = validateInput(input)
  const inputHira = await normalizeInput(original, { toHira })
  const reverseInput = hasKanji(original) ? original.trim() : inputHira

  let reversed
  try {
    reversed = reverseToKamus(reverseInput)
  } catch {
    reversed = { form: 'dictionary', kandidat: [{ kamus: reverseInput }] }
  }

  // Kanji keeps surface forms the kana rules cannot reverse (勉強して →
  // 勉強する). Kana is only a fallback when the kanji path finds nothing,
  // so it cannot add bogus extra candidates to a successful lookup.
  let reversedHira = null
  if (reverseInput !== inputHira) {
    try {
      reversedHira = reverseToKamus(inputHira)
    } catch {
      reversedHira = null
    }
  }

  const analyzeCandidates = async (list) => {
    const found = []
    for (const candidate of dedupeReverse(list)) {
      found.push(...(await analyzeCandidate(candidate, inputHira, reversed.form)))
    }
    return found
  }

  let candidates = await analyzeCandidates(reversed.kandidat)
  if (!candidates.length && reversedHira) {
    candidates = await analyzeCandidates(reversedHira.kandidat)
  }

  // A derived rule can produce a bogus base candidate (たべる → たぶ for the
  // potential form, for example). Only then do we treat the surface itself as
  // a plain dictionary word. This keeps real derived matches from being
  // replaced by same-spelling Jisho entries like 生ける or 生き体.
  const dictionaryFallback = (source) => [
    ...reverseDictionary(source).map((candidate) => ({ ...candidate, form: 'dictionary' })),
    ...adjectiveCandidates(source),
  ]
  if (!candidates.length) {
    candidates = await analyzeCandidates(dictionaryFallback(reverseInput))
  }
  if (!candidates.length && inputHira !== reverseInput) {
    candidates = await analyzeCandidates(dictionaryFallback(inputHira))
  }

  const unique = dedupeCandidates(candidates)
  if (!unique.length) {
    throw new Error(NO_MATCH_MESSAGE)
  }

  const activeForm = unique[0].inputForm ?? reversed.form
  return {
    input: {
      original,
      hira: inputHira,
      form: activeForm,
      formLabel: FORM_LABEL[activeForm] ?? '',
      romaji: romaji(inputHira),
    },
    candidates: unique,
    active: 0,
  }
}

// ---------------------------------------------------------------------------
// Legacy API — still imported by the hidden v1 modules so their files keep
// building. The v2 page only uses analyzeWord().
// ---------------------------------------------------------------------------

export async function lookupConjugation(result, applyCompound) {
  try {
    const dictionary = await lookupWord(result.kamus)
    return { result: applyCompound(result, dictionary), dictionary }
  } catch (error) {
    if (error?.status !== 404) {
      throw error
    }
  }

  const compound = await trySuruCompound(result, applyCompound)
  if (compound) {
    return compound
  }
  throw new Error(NOT_FOUND_MESSAGE)
}

async function trySuruCompound(result, applyCompound) {
  if (!result.stem.endsWith('し')) {
    return null
  }

  const noun = result.stem.slice(0, -1)
  const kamus = `${noun}する`
  if (result.kamus === kamus) {
    return null
  }

  try {
    const dictionary = await lookupWord(kamus)
    return { result: applyCompound(result, dictionary), dictionary }
  } catch (error) {
    if (error?.status === 404) {
      return null
    }
    throw error
  }
}

export function isSuruNoun(dictionary) {
  return (dictionary?.partsOfSpeech ?? []).some((pos) => /suru verb/i.test(pos))
}

const MEANING_OVERRIDES = {
  ある: { id: ['ada'], en: ['to exist (inanimate)'], word: 'ある', reading: 'ある' },
  有る: { id: ['ada'], en: ['to exist (inanimate)'], word: 'ある', reading: 'ある' },
  くる: { id: ['datang'], en: ['to come'] },
  来る: { id: ['datang'], en: ['to come'] },
  いる: { id: ['ada (makhluk hidup)'], en: ['to exist (animate)'] },
  居る: { id: ['ada (makhluk hidup)'], en: ['to exist (animate)'] },
}

export function fixVerbMeaning(result, dictionary) {
  const override = MEANING_OVERRIDES[result?.kamus]
  if (!override || !dictionary) {
    return
  }
  dictionary.meanings = [...override.id]
  if (override.en) dictionary.meaningsEn = [...override.en]
  if (override.word) dictionary.word = override.word
  if (override.reading) dictionary.reading = override.reading
  dictionary.translated = true
}
