// Adjective inflections share endings with verbs (かった, ない, た, な), so
// they are generated alongside the verb candidates. The dictionary lookup in
// validate.js decides which candidate is real.

const I_ADJECTIVE = [
  { suffix: 'くなかった', form: 'iPastNeg', offset: -5 },
  { suffix: 'くなくて', form: 'iTeNeg', offset: -4 },
  { suffix: 'くない', form: 'iNeg', offset: -3 },
  { suffix: 'かった', form: 'iPast', offset: -3 },
  { suffix: 'くて', form: 'iTe', offset: -2 },
]

const NA_ADJECTIVE = [
  { suffix: 'じゃなかった', form: 'naPastNeg' },
  { suffix: 'じゃない', form: 'naNeg' },
  { suffix: 'だった', form: 'naPast' },
  { suffix: 'でした', form: 'naPolitePast' },
  { suffix: 'な', form: 'naAttr' },
]

function add(list, kamus, form) {
  if (!kamus || list.some((item) => item.kamus === kamus)) return
  list.push({ kamus, form, class: 'adjective' })
}

export function adjectiveCandidates(value) {
  const list = []

  for (const rule of I_ADJECTIVE) {
    if (!value.endsWith(rule.suffix)) continue
    const stem = value.slice(0, rule.offset)
    if (stem) add(list, `${stem}い`, rule.form)
    break
  }

  for (const rule of NA_ADJECTIVE) {
    if (!value.endsWith(rule.suffix)) continue
    const kamus = value.slice(0, -rule.suffix.length)
    if (kamus) add(list, kamus, rule.form)
    break
  }

  return list
}
