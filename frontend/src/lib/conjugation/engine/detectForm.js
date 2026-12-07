const U_DAN_END = /[うくぐすつぬぶむる]$/

export const FORM_LABEL = {
  dictionary: 'Bentuk kamus',
  masu: 'Bentuk ます',
  masen: 'Bentuk ません',
  mashita: 'Bentuk ました',
  masendeshita: 'Bentuk ませんでした',
  te: 'Bentuk て',
  ta: 'Bentuk た',
  nai: 'Bentuk ない',
  nakatta: 'Bentuk なかった',
  teiru: 'Bentuk ている',
  teita: 'Bentuk ていた',
  teiruMasu: 'Bentuk ています',
  teitaMasu: 'Bentuk ていました',
  iNeg: 'Bentuk くない (adjektiva-i)',
  iPast: 'Bentuk かった (adjektiva-i)',
  iPastNeg: 'Bentuk くなかった (adjektiva-i)',
  iTe: 'Bentuk くて (adjektiva-i)',
  iTeNeg: 'Bentuk くなくて (adjektiva-i)',
  naAttr: 'Bentuk な (adjektiva-na)',
  naPast: 'Bentuk だった (adjektiva-na)',
  naPastNeg: 'Bentuk じゃなかった (adjektiva-na)',
  naNeg: 'Bentuk じゃない (adjektiva-na)',
  naPolitePast: 'Bentuk でした (adjektiva-na)',
  tai: 'Bentuk たい',
  tara: 'Bentuk たら',
  ba: 'Bentuk ば',
  potential: 'Bentuk potensial',
  passive: 'Bentuk pasif',
  causative: 'Bentuk kausatif',
  causativePassive: 'Bentuk kausatif-pasif',
  volitional: 'Bentuk volitional (よう/おう)',
  imperative: 'Bentuk imperatif',
  nasai: 'Bentuk なさい',
  naide: 'Bentuk ないで',
  nakute: 'Bentuk なくて',
  tari: 'Bentuk たり',
  nagara: 'Bentuk ながら',
  chatta: 'Bentuk ちゃった/じゃった',
  sou: 'Bentuk そう',
  sugiru: 'Bentuk すぎる',
}

// Detect the five input forms supported in Phase 1. The order matters:
// polite past/negative endings also end in た, so they must be checked before
// the plain ta-form rule.
export function detectForm(input) {
  const value = (input ?? '').trim()
  if (!value) {
    return { form: null, label: '' }
  }

  if (value.endsWith('ませんでした') || value.endsWith('ません') || value.endsWith('ました') || value.endsWith('ます')) {
    return { form: 'masu', label: FORM_LABEL.masu }
  }

  if (value.endsWith('なかった') || value.endsWith('ない')) {
    return { form: 'nai', label: FORM_LABEL.nai }
  }

  if (value.endsWith('て') || value.endsWith('で')) {
    return { form: 'te', label: FORM_LABEL.te }
  }

  if (value.endsWith('た') || value.endsWith('だ')) {
    return { form: 'ta', label: FORM_LABEL.ta }
  }

  if (U_DAN_END.test(value)) {
    return { form: 'dictionary', label: FORM_LABEL.dictionary }
  }

  // Adjectives and nouns do not end in u-dan. They still go through the
  // dictionary path so Jisho can classify them.
  return { form: 'dictionary', label: FORM_LABEL.dictionary }
}
