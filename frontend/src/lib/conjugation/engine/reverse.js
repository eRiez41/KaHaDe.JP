import { analyzeMasuVerb } from '../masuBase.js'
import { detectForm } from './detectForm.js'
import { adjectiveCandidates } from './reverseAdjective.js'

const A_TO_U = {
  わ: 'う',
  か: 'く',
  が: 'ぐ',
  さ: 'す',
  た: 'つ',
  な: 'ぬ',
  ば: 'ぶ',
  ま: 'む',
  ら: 'る',
}

const I_OR_E_DAN = new Set([
  'い',
  'き',
  'ぎ',
  'し',
  'じ',
  'ち',
  'に',
  'ひ',
  'び',
  'ぴ',
  'み',
  'り',
  'え',
  'け',
  'げ',
  'せ',
  'ぜ',
  'て',
  'で',
  'ね',
  'へ',
  'べ',
  'ぺ',
  'め',
  'れ',
])

// Known ambiguous kana readings. These three are required by the Phase 1 spec:
// かえる, きる, いる. The order is the default tab order.
export const AMBIGUOUS_KANA = {
  かえる: [
    { word: '帰る', golongan: 'godan', class: 'verb' },
    { word: '変える', golongan: 'ichidan', class: 'verb' },
    { word: '蛙', golongan: null, class: 'noun' },
  ],
  きる: [
    { word: '切る', golongan: 'godan', class: 'verb' },
    { word: '着る', golongan: 'ichidan', class: 'verb' },
    { word: '斬る', golongan: 'godan', class: 'verb' },
  ],
  いる: [
    { word: '居る', golongan: 'ichidan', class: 'verb' },
    { word: '要る', golongan: 'godan', class: 'verb' },
    { word: '射る', golongan: 'ichidan', class: 'verb' },
  ],
}

// Handy common readings for reverse-ambiguous te/ta forms. They only affect
// candidate ordering; Jisho still validates every candidate.
const COMMON_TE = {
  かえって: ['かえる'],
  まって: ['まつ'],
  かって: ['かう'],
  いって: ['いく', 'いう'],
  のんで: ['のむ'],
  よんで: ['よむ'],
  あそんで: ['あそぶ'],
  かいて: ['かく'],
  いそいで: ['いそぐ'],
  はなして: ['はなす'],
  たべて: ['たべる'],
  みて: ['みる'],
  きて: ['くる', 'きる'],
  して: ['する'],
  あって: ['ある'],
  とって: ['とる'],
  はいって: ['はいる'],
  はしって: ['はしる'],
  しって: ['しる'],
  きって: ['きる'],
}

const COMMON_TA = {
  かえった: ['かえる'],
  まった: ['まつ'],
  かった: ['かつ', 'かう'],
  いった: ['いく', 'いう'],
  のんだ: ['のむ'],
  よんだ: ['よむ'],
  あそんだ: ['あそぶ'],
  かいた: ['かく'],
  いそいだ: ['いそぐ'],
  はなした: ['はなす'],
  たべた: ['たべる'],
  みた: ['みる'],
  きた: ['くる', 'きる'],
  した: ['する'],
  あった: ['ある'],
  とった: ['とる'],
  はいった: ['はいる'],
  はしった: ['はしる'],
  しった: ['しる'],
  きった: ['きる'],
}

const KANJI_OR_KATAKANA = /[\u3400-\u4dbf\u4e00-\u9fff\u30a0-\u30ff]/
const U_DAN_NOUN_END = /[うくぐすつぬぶむるんじ]$/

// A する compound needs a noun before する. This keeps はなして from becoming
// the bogus candidate はなする while still allowing べんきょうする, コピーする,
// and 運動する.
function looksLikeSuruNoun(base) {
  if (!base || base.length < 2) return false
  return KANJI_OR_KATAKANA.test(base) || U_DAN_NOUN_END.test(base)
}

function addCandidate(list, candidate) {
  const existing = list.find((item) => item.kamus === candidate.kamus)
  if (existing) {
    // たべる / みる arrive both from the common-reading table (Godan default)
    // and from the Ichidan rule. くる / する arrive from the common table and
    // the irregular rule. Keep the more specific classification.
    if (candidate.golongan === 'irregular' && existing.golongan !== 'irregular') {
      existing.golongan = 'irregular'
    } else if (existing.golongan === 'godan' && candidate.golongan === 'ichidan') {
      existing.golongan = 'ichidan'
    }
    return
  }
  list.push(candidate)
}

export function reverseDictionary(value) {
  const ambiguous = AMBIGUOUS_KANA[value]
  if (ambiguous) {
    return ambiguous.map((item) => ({
      kamus: value,
      word: item.word,
      golongan: item.golongan,
      class: item.class,
      ambiguous: true,
    }))
  }
  return [{ kamus: value }]
}

function reconstructMasu(value) {
  if (value.endsWith('ませんでした')) return value.slice(0, -6) + 'ます'
  if (value.endsWith('ません')) return value.slice(0, -3) + 'ます'
  if (value.endsWith('ました')) return value.slice(0, -3) + 'ます'
  if (value.endsWith('ます')) return value
  return null
}

function masuForm(value) {
  if (value.endsWith('ませんでした')) return 'masendeshita'
  if (value.endsWith('ません')) return 'masen'
  if (value.endsWith('ました')) return 'mashita'
  return 'masu'
}

function reverseMasu(value) {
  const masu = reconstructMasu(value)
  if (!masu) throw new Error('Bentuk ます tidak dikenali')
  const base = analyzeMasuVerb(masu)
  const form = masuForm(value)
  const list = [
    {
      kamus: base.kamus,
      golongan: base.golongan,
      suruNoun: base.suruNoun,
      isException: base.isException,
      note: base.alasan,
      source: 'masu',
      form,
    },
  ]

  // A hira suru noun such as しつもんします looks like a godan verb to
  // analyzeMasuVerb. Offer しつもんする as an extra candidate; the dictionary
  // rejects it for godan verbs like はなします.
  if (!base.kamus.endsWith('する') && base.stem.endsWith('し')) {
    const noun = base.stem.slice(0, -1)
    if (noun.length >= 2) {
      list.push({
        kamus: `${noun}する`,
        golongan: 'irregular',
        suruNoun: noun,
        source: 'masu-suru',
        form,
      })
    }
  }

  return list
}

function addCommon(list, map, value, golongan = 'godan') {
  for (const kamus of map[value] ?? []) {
    addCandidate(list, { kamus, golongan })
  }
}

function addIchidanCandidate(list, stem, golongan = 'ichidan') {
  if (stem && I_OR_E_DAN.has(stem.slice(-1))) {
    addCandidate(list, { kamus: `${stem}る`, golongan })
  }
}

function addGodanBaseCandidates(list, base, tail) {
  if (tail === 'って' || tail === 'った') {
    addCandidate(list, { kamus: `${base}う`, golongan: 'godan' })
    addCandidate(list, { kamus: `${base}つ`, golongan: 'godan' })
    addCandidate(list, { kamus: `${base}る`, golongan: 'godan' })
    if (base === 'い' || base === '行') {
      addCandidate(list, { kamus: base === '行' ? '行く' : 'いく', golongan: 'godan' })
    }
  } else if (tail === 'んで' || tail === 'んだ') {
    addCandidate(list, { kamus: `${base}ぬ`, golongan: 'godan' })
    addCandidate(list, { kamus: `${base}ぶ`, golongan: 'godan' })
    addCandidate(list, { kamus: `${base}む`, golongan: 'godan' })
  } else if (tail === 'いて' || tail === 'いた') {
    addCandidate(list, { kamus: `${base}く`, golongan: 'godan' })
  } else if (tail === 'いで' || tail === 'いだ') {
    addCandidate(list, { kamus: `${base}ぐ`, golongan: 'godan' })
  } else if (tail === 'して' || tail === 'した') {
    addCandidate(list, { kamus: `${base}す`, golongan: 'godan' })
  }
}

function reverseTeTa(value, ta) {
  const list = []
  const suffix = ta ? (value.endsWith('だ') ? 'だ' : 'た') : value.endsWith('で') ? 'で' : 'て'
  const stem = value.slice(0, -1)
  const tail = value.slice(-2)

  addCommon(list, ta ? COMMON_TA : COMMON_TE, value)

  // Irregular verbs first so the common reading becomes the default tab.
  if (value === 'して' || value === 'した') {
    addCandidate(list, { kamus: 'する', golongan: 'irregular' })
  }
  if (value === 'きて' || value === 'きた') {
    addCandidate(list, { kamus: 'くる', golongan: 'irregular' })
    addCandidate(list, { kamus: '来る', golongan: 'irregular' })
  }
  if (value.endsWith('来て') || value.endsWith('来た')) {
    addCandidate(list, { kamus: '来る', golongan: 'irregular' })
  }
  if (value === 'いって' || value === 'いった') {
    addCandidate(list, { kamus: 'いく', golongan: 'godan' })
  }
  if (value.endsWith('行って') || value.endsWith('行った')) {
    addCandidate(list, { kamus: '行く', golongan: 'godan' })
  }
  if (value === 'あって' || value === 'あった') {
    addCandidate(list, { kamus: 'ある', golongan: 'godan' })
  }

  // Compound する: べんきょうして → べんきょうする.
  if (value.endsWith('して') || value.endsWith('した')) {
    const noun = value.slice(0, -2)
    if (looksLikeSuruNoun(noun)) {
      addCandidate(list, { kamus: `${noun}する`, golongan: 'irregular' })
    }
  }

  // Compound くる: やってきて → やってくる.
  if ((value.endsWith('きて') || value.endsWith('きた')) && value.length > 2) {
    const compound = value.slice(0, -2) + 'くる'
    if (compound.length > 2) {
      addCandidate(list, { kamus: compound, golongan: 'irregular' })
    }
  }

  addIchidanCandidate(list, stem)
  addGodanBaseCandidates(list, value.slice(0, -2), tail)

  // The suffix variable is intentionally kept for readability of the rules
  // above; it also documents which ending produced this candidate set.
  void suffix
  return list
}

function reverseNai(value) {
  const list = []
  const suffix = value.endsWith('なかった') ? 'なかった' : 'ない'
  const stem = value.slice(0, -suffix.length)

  if (value === 'ない' || value === 'なかった') {
    addCandidate(list, { kamus: 'ある', golongan: 'godan' })
  }
  if (value === 'しない' || value === 'しなかった') {
    addCandidate(list, { kamus: 'する', golongan: 'irregular' })
  }
  if (value === 'こない' || value === 'こなかった') {
    addCandidate(list, { kamus: 'くる', golongan: 'irregular' })
    addCandidate(list, { kamus: '来る', golongan: 'irregular' })
  }
  if (value.endsWith('来ない') || value.endsWith('来なかった')) {
    addCandidate(list, { kamus: '来る', golongan: 'irregular' })
  }
  if (stem.endsWith('し')) {
    const noun = stem.slice(0, -1)
    if (looksLikeSuruNoun(noun)) {
      addCandidate(list, { kamus: `${noun}する`, golongan: 'irregular' })
    }
  }
  if (stem.endsWith('こ') && stem.length > 1) {
    addCandidate(list, { kamus: `${stem.slice(0, -1)}くる`, golongan: 'irregular' })
  }

  addIchidanCandidate(list, stem)

  const last = stem.slice(-1)
  const kamusEnd = A_TO_U[last]
  if (kamusEnd) {
    addCandidate(list, { kamus: stem.slice(0, -1) + kamusEnd, golongan: 'godan' })
  }

  const form = value.endsWith('なかった') ? 'nakatta' : 'nai'
  return list.map((candidate) => ({ ...candidate, form }))
}

// 〜ている / 〜ていた are polite or plain progressive/resultative forms. Strip
// the auxiliary first, then reuse the te-form rules to find the base verb.
const PROGRESSIVE_SUFFIXES = [
  { suffix: 'ていました', form: 'teitaMasu' },
  { suffix: 'でいました', form: 'teitaMasu' },
  { suffix: 'ています', form: 'teiruMasu' },
  { suffix: 'でいます', form: 'teiruMasu' },
  { suffix: 'ていた', form: 'teita' },
  { suffix: 'でいた', form: 'teita' },
  { suffix: 'ている', form: 'teiru' },
  { suffix: 'でいる', form: 'teiru' },
]

function reverseProgressive(value) {
  for (const { suffix, form } of PROGRESSIVE_SUFFIXES) {
    if (!value.endsWith(suffix)) continue
    const teForm = value.slice(0, -suffix.length) + suffix[0]
    const kandidat = reverseTeTa(teForm, false).map((candidate) => ({ ...candidate, form }))
    if (kandidat.length) return { form, kandidat }
  }
  return null
}

const E_TO_U = {
  え: 'う',
  け: 'く',
  げ: 'ぐ',
  せ: 'す',
  て: 'つ',
  ね: 'ぬ',
  べ: 'ぶ',
  め: 'む',
  れ: 'る',
}

const O_TO_U = {
  お: 'う',
  こ: 'く',
  ご: 'ぐ',
  そ: 'す',
  と: 'つ',
  の: 'ぬ',
  ぼ: 'ぶ',
  も: 'む',
  ろ: 'る',
}

// 〜える and 〜せる are also plain dictionary / causative endings, so they are
// deliberately excluded from the godan potential guess (かえる must stay 帰る,
// たべさせる must stay causative).
const POTENTIAL_E_TO_U = {
  け: 'く',
  げ: 'ぐ',
  て: 'つ',
  ね: 'ぬ',
  べ: 'ぶ',
  め: 'む',
  れ: 'る',
}

// Derived stems are masu stems: たべたい → たべます, いきなさい → いきます,
// べんきょうしよう → べんきょうします. Reuse the tested masu path instead of
// writing a second set of godan/ichidan/suru rules.
function candidatesFromStem(stem) {
  if (!stem) return []
  try {
    return reverseMasu(`${stem}ます`).map(({ kamus, golongan, suruNoun }) => ({
      kamus,
      golongan,
      suruNoun,
    }))
  } catch {
    return []
  }
}

function suruCandidates(noun) {
  if (!noun) {
    return [{ kamus: 'する', golongan: 'irregular' }]
  }
  if (!looksLikeSuruNoun(noun)) return []
  return [{ kamus: `${noun}する`, golongan: 'irregular', suruNoun: noun }]
}

function addDanCandidate(list, stem, map) {
  if (!stem) return
  const u = map[stem.slice(-1)]
  if (u) {
    addCandidate(list, { kamus: `${stem.slice(0, -1)}${u}`, golongan: 'godan' })
  }
}

// Every rule returns its own form. The dictionary in validate.js decides
// which candidate is real, so ambiguous surfaces can have several candidates.
const DERIVED_RULES = [
  {
    form: 'chatta',
    candidates(value) {
      if (value.endsWith('ちゃった')) return reverseTeTa(`${value.slice(0, -4)}て`, false)
      if (value.endsWith('じゃった')) return reverseTeTa(`${value.slice(0, -4)}で`, false)
      return []
    },
  },
  {
    form: 'sou',
    candidates(value) {
      if (!value.endsWith('そう')) return []
      const stem = value.slice(0, -2)
      if (!stem) return []
      const list = []
      addCandidate(list, { kamus: `${stem}い`, class: 'adjective' })
      addCandidate(list, { kamus: stem, class: 'adjective' })
      if (stem.endsWith('さ')) {
        addCandidate(list, { kamus: `${stem.slice(0, -1)}い`, class: 'adjective' })
      }
      return list
    },
  },
  {
    form: 'sugiru',
    candidates(value) {
      if (!value.endsWith('すぎる')) return []
      const stem = value.slice(0, -3)
      if (!stem) return []
      const list = []
      addCandidate(list, { kamus: `${stem}い`, class: 'adjective' })
      addCandidate(list, { kamus: stem, class: 'adjective' })
      if (stem.endsWith('さ')) {
        addCandidate(list, { kamus: `${stem.slice(0, -1)}い`, class: 'adjective' })
      }
      for (const candidate of candidatesFromStem(stem)) addCandidate(list, candidate)
      return list
    },
  },
  {
    form: 'tai',
    candidates(value) {
      if (!value.endsWith('たい')) return []
      return candidatesFromStem(value.slice(0, -2))
    },
  },
  {
    form: 'tara',
    candidates(value) {
      if (!value.endsWith('たら')) return []
      return reverseTeTa(`${value.slice(0, -2)}た`, true)
    },
  },
  {
    form: 'tari',
    candidates(value) {
      if (!value.endsWith('たり')) return []
      return reverseTeTa(`${value.slice(0, -2)}た`, true)
    },
  },
  {
    form: 'ba',
    candidates(value) {
      const list = []
      if (value.endsWith('すれば')) {
        for (const candidate of suruCandidates(value.slice(0, -3))) addCandidate(list, candidate)
        return list
      }
      if (value.endsWith('れば')) {
        // たべれば → たべる, くれば → くる: the れ belongs to the ending.
        const stem = value.slice(0, -2)
        const base = stem.endsWith('れ') ? stem.slice(0, -1) : stem
        if (base) addCandidate(list, { kamus: `${base}る` })
        addDanCandidate(list, stem, E_TO_U)
        return list
      }
      if (value.endsWith('ば')) {
        addDanCandidate(list, value.slice(0, -1), E_TO_U)
      }
      return list
    },
  },
  {
    form: 'nasai',
    candidates(value) {
      if (!value.endsWith('なさい')) return []
      return candidatesFromStem(value.slice(0, -3))
    },
  },
  {
    form: 'naide',
    candidates(value) {
      if (!value.endsWith('ないで')) return []
      return candidatesFromStem(value.slice(0, -3))
    },
  },
  {
    form: 'nakute',
    candidates(value) {
      if (!value.endsWith('なくて')) return []
      return candidatesFromStem(value.slice(0, -3))
    },
  },
  {
    form: 'nagara',
    candidates(value) {
      if (!value.endsWith('ながら')) return []
      return candidatesFromStem(value.slice(0, -3))
    },
  },
  {
    form: 'causativePassive',
    candidates(value) {
      const list = []
      if (value.endsWith('させられる')) {
        const stem = value.slice(0, -5)
        if (stem === 'こ') {
          addCandidate(list, { kamus: 'くる', golongan: 'irregular' })
        } else if (stem && looksLikeSuruNoun(stem)) {
          for (const candidate of suruCandidates(stem)) addCandidate(list, candidate)
        } else if (stem) {
          addCandidate(list, { kamus: `${stem}る` })
        }
        return list
      }
      if (value.endsWith('せられる')) {
        addDanCandidate(list, value.slice(0, -4), A_TO_U)
      }
      return list
    },
  },
  {
    form: 'causative',
    candidates(value) {
      const list = []
      if (value.endsWith('させる')) {
        const stem = value.slice(0, -3)
        if (stem === 'こ') {
          addCandidate(list, { kamus: 'くる', golongan: 'irregular' })
        } else if (!stem) {
          addCandidate(list, { kamus: 'する', golongan: 'irregular' })
        } else if (looksLikeSuruNoun(stem)) {
          for (const candidate of suruCandidates(stem)) addCandidate(list, candidate)
        } else {
          addCandidate(list, { kamus: `${stem}る` })
        }
        return list
      }
      if (value.endsWith('せる')) {
        addDanCandidate(list, value.slice(0, -2), A_TO_U)
      }
      return list
    },
  },
  {
    form: 'potential',
    candidates(value) {
      const list = []
      if (value === 'こられる') {
        addCandidate(list, { kamus: 'くる', golongan: 'irregular' })
        return list
      }
      if (value.endsWith('られる')) {
        const stem = value.slice(0, -3)
        if (stem) addCandidate(list, { kamus: `${stem}る` })
        if (stem.endsWith('し')) {
          for (const candidate of suruCandidates(stem.slice(0, -1))) addCandidate(list, candidate)
        }
        return list
      }
      if (value === 'できる' || value.endsWith('できる')) {
        const noun = value === 'できる' ? '' : value.slice(0, -3)
        for (const candidate of suruCandidates(noun)) addCandidate(list, candidate)
        return list
      }
      if (value === 'される' || value.endsWith('される')) {
        const noun = value === 'される' ? '' : value.slice(0, -3)
        for (const candidate of suruCandidates(noun)) addCandidate(list, candidate)
        if (list.length) return list
      }
      if (value.endsWith('れる')) {
        addDanCandidate(list, value.slice(0, -2), A_TO_U)
        if (list.length) return list
      }
      if (value.endsWith('る')) {
        addDanCandidate(list, value.slice(0, -1), POTENTIAL_E_TO_U)
      }
      return list
    },
  },
  {
    form: 'volitional',
    candidates(value) {
      const list = []
      if (value.endsWith('よう')) {
        const stem = value.slice(0, -2)
        if (stem === 'し') {
          addCandidate(list, { kamus: 'する', golongan: 'irregular' })
        } else if (stem === 'こ') {
          addCandidate(list, { kamus: 'くる', golongan: 'irregular' })
        } else if (stem.endsWith('し') && looksLikeSuruNoun(stem.slice(0, -1))) {
          for (const candidate of suruCandidates(stem.slice(0, -1))) addCandidate(list, candidate)
        } else if (stem && I_OR_E_DAN.has(stem.slice(-1))) {
          addCandidate(list, { kamus: `${stem}る` })
        }
        return list
      }
      if (value.endsWith('う')) {
        addDanCandidate(list, value.slice(0, -1), O_TO_U)
      }
      return list
    },
  },
  {
    form: 'imperative',
    candidates(value) {
      const list = []
      if (value.endsWith('しろ')) {
        for (const candidate of suruCandidates(value.slice(0, -2))) addCandidate(list, candidate)
        return list
      }
      if (value === 'こい') {
        addCandidate(list, { kamus: 'くる', golongan: 'irregular' })
        return list
      }
      if (value.endsWith('ろ')) {
        const stem = value.slice(0, -1)
        if (stem && I_OR_E_DAN.has(stem.slice(-1))) {
          addCandidate(list, { kamus: `${stem}る` })
        }
      }
      return list
    },
  },
]

function reverseDerived(value) {
  for (let i = 0; i < DERIVED_RULES.length; i += 1) {
    const rule = DERIVED_RULES[i]
    const found = rule.candidates(value)
    if (!found.length) continue

    const kandidat = []
    for (const candidate of found) addCandidate(kandidat, candidate)
    // 〜すぎる can be an adjective or a verb with the same surface. Keep the
    // other candidates that share the form before handing them to Jisho.
    for (let j = i + 1; j < DERIVED_RULES.length; j += 1) {
      if (DERIVED_RULES[j].form !== rule.form) continue
      for (const candidate of DERIVED_RULES[j].candidates(value)) addCandidate(kandidat, candidate)
    }
    return { form: rule.form, kandidat }
  }
  return null
}

export function reverseToKamus(input) {
  const value = (input ?? '').trim()
  if (!value) {
    throw new Error('Input kosong')
  }

  // Derived forms must win over the bare-dictionary path. Otherwise a surface
  // like いける or いきたい is accepted as an unrelated Jisho noun instead of
  // being reversed to いく.
  const derived = reverseDerived(value)
  if (derived) {
    return {
      form: derived.form,
      kamus: derived.kandidat[0].kamus,
      kandidat: [...derived.kandidat, ...adjectiveCandidates(value)],
    }
  }

  const progressive = reverseProgressive(value)
  const detected = progressive ?? { form: detectForm(value).form }
  let kandidat = progressive?.kandidat ?? []

  if (!progressive) {
    if (detected.form === 'masu') {
      kandidat = reverseMasu(value)
    } else if (detected.form === 'te') {
      kandidat = reverseTeTa(value, false)
    } else if (detected.form === 'ta') {
      kandidat = reverseTeTa(value, true)
    } else if (detected.form === 'nai') {
      kandidat = reverseNai(value)
    } else {
      kandidat = reverseDictionary(value)
    }
  }

  kandidat = [...kandidat, ...adjectiveCandidates(value)]

  if (!kandidat.length) {
    throw new Error('Bentuk input tidak dikenali')
  }

  return {
    form: detected.form,
    kamus: kandidat[0].kamus,
    kandidat,
  }
}
