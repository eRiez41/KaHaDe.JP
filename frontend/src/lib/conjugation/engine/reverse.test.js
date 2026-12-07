import { describe, expect, test } from 'vitest'

import { detectForm } from './detectForm.js'
import { AMBIGUOUS_KANA, reverseToKamus } from './reverse.js'

describe('form detection', () => {
  test.each([
    ['たべる', 'dictionary'],
    ['たべます', 'masu'],
    ['たべました', 'masu'],
    ['たべません', 'masu'],
    ['たべませんでした', 'masu'],
    ['たべて', 'te'],
    ['のんで', 'te'],
    ['たべた', 'ta'],
    ['のんだ', 'ta'],
    ['たべない', 'nai'],
    ['たべなかった', 'nai'],
  ])('%s → %s', (input, form) => {
    expect(detectForm(input).form).toBe(form)
  })
})

describe('reverse masu', () => {
  test('ichidan', () => {
    expect(reverseToKamus('たべます').kamus).toBe('たべる')
  })

  test('godan', () => {
    expect(reverseToKamus('のみます').kamus).toBe('のむ')
    expect(reverseToKamus('かいます').kamus).toBe('かう')
    expect(reverseToKamus('かきます').kamus).toBe('かく')
  })

  test('irregular', () => {
    expect(reverseToKamus('します').kamus).toBe('する')
    expect(reverseToKamus('きます').kamus).toBe('くる')
  })

  test('negative and past variants', () => {
    expect(reverseToKamus('たべません').kamus).toBe('たべる')
    expect(reverseToKamus('たべました').kamus).toBe('たべる')
    expect(reverseToKamus('たべませんでした').kamus).toBe('たべる')
  })
})

describe('reverse te-form', () => {
  test.each([
    ['たべて', 'たべる'],
    ['みて', 'みる'],
    ['のんで', 'のむ'],
    ['とって', 'とる'],
    ['かいて', 'かく'],
    ['いそいで', 'いそぐ'],
    ['はなして', 'はなす'],
    ['まって', 'まつ'],
    ['あそんで', 'あそぶ'],
    ['しんで', 'しぬ'],
  ])('%s → %s', (input, expected) => {
    expect(reverseToKamus(input).kamus).toBe(expected)
  })

  test('irregular and exceptions', () => {
    expect(reverseToKamus('して').kamus).toBe('する')
    expect(reverseToKamus('きて').kamus).toBe('くる')
    expect(reverseToKamus('いって').kamus).toBe('いく')
    expect(reverseToKamus('かえって').kamus).toBe('かえる')
    expect(reverseToKamus('はしって').kamus).toBe('はしる')
  })
})

describe('reverse ta-form', () => {
  test.each([
    ['たべた', 'たべる'],
    ['のんだ', 'のむ'],
    ['とった', 'とる'],
    ['かいた', 'かく'],
    ['いそいだ', 'いそぐ'],
    ['はなした', 'はなす'],
    ['まった', 'まつ'],
    ['あそんだ', 'あそぶ'],
    ['しんだ', 'しぬ'],
  ])('%s → %s', (input, expected) => {
    expect(reverseToKamus(input).kamus).toBe(expected)
  })

  test('irregular and exceptions', () => {
    expect(reverseToKamus('した').kamus).toBe('する')
    expect(reverseToKamus('きた').kamus).toBe('くる')
    expect(reverseToKamus('いった').kamus).toBe('いく')
  })
})

describe('reverse nai-form', () => {
  test.each([
    ['たべない', 'たべる'],
    ['のまない', 'のむ'],
    ['かわない', 'かう'],
    ['かかない', 'かく'],
    ['いかない', 'いく'],
    ['しない', 'する'],
    ['こない', 'くる'],
  ])('%s → %s', (input, expected) => {
    expect(reverseToKamus(input).kamus).toBe(expected)
  })

  test('nakatta', () => {
    expect(reverseToKamus('たべなかった').kamus).toBe('たべる')
    expect(reverseToKamus('のまなかった').kamus).toBe('のむ')
  })
})

describe('polite and progressive forms', () => {
  test.each([
    ['たべました', 'mashita'],
    ['たべません', 'masen'],
    ['たべませんでした', 'masendeshita'],
    ['たべなかった', 'nakatta'],
    ['たべている', 'teiru'],
    ['たべています', 'teiruMasu'],
    ['たべていました', 'teitaMasu'],
  ])('%s carries form %s', (input, form) => {
    expect(reverseToKamus(input).kandidat[0].form).toBe(form)
  })

  test('progressive forms reverse to the right verb', () => {
    expect(reverseToKamus('たべています').kamus).toBe('たべる')
    expect(reverseToKamus('のんでいます').kamus).toBe('のむ')
  })
})

describe('adjective candidates', () => {
  test('i-adjective endings add a dictionary candidate', () => {
    expect(reverseToKamus('たかくない').kandidat).toContainEqual(
      expect.objectContaining({ kamus: 'たかい', form: 'iNeg' }),
    )
    expect(reverseToKamus('たかかった').kandidat).toContainEqual(
      expect.objectContaining({ kamus: 'たかい', form: 'iPast' }),
    )
  })

  test('na-adjective endings add a dictionary candidate', () => {
    expect(reverseToKamus('げんきな').kandidat).toContainEqual(
      expect.objectContaining({ kamus: 'げんき', form: 'naAttr' }),
    )
    expect(reverseToKamus('げんきじゃない').kandidat).toContainEqual(
      expect.objectContaining({ kamus: 'げんき', form: 'naNeg' }),
    )
  })
})

describe('derived form candidates', () => {
  test.each([
    ['たべたい', 'たべる', 'tai'],
    ['たべたら', 'たべる', 'tara'],
    ['たべれば', 'たべる', 'ba'],
    ['たべられる', 'たべる', 'potential'],
    ['たべさせる', 'たべる', 'causative'],
    ['たべさせられる', 'たべる', 'causativePassive'],
    ['たべろ', 'たべる', 'imperative'],
    ['たべよう', 'たべる', 'volitional'],
    ['たべなさい', 'たべる', 'nasai'],
    ['たべないで', 'たべる', 'naide'],
    ['たべなくて', 'たべる', 'nakute'],
    ['たべちゃった', 'たべる', 'chatta'],
    ['たべながら', 'たべる', 'nagara'],
    ['たべたり', 'たべる', 'tari'],
    ['たかそう', 'たかい', 'sou'],
    ['たかすぎる', 'たかい', 'sugiru'],
    ['たべすぎる', 'たべる', 'sugiru'],
    ['いったら', 'いく', 'tara'],
    ['いけば', 'いく', 'ba'],
    ['いける', 'いく', 'potential'],
    ['いかせる', 'いく', 'causative'],
    ['いきたい', 'いく', 'tai'],
    ['こさせる', 'くる', 'causative'],
    ['来させる', '来る', 'causative'],
    ['来させられる', '来る', 'causativePassive'],
    ['べんきょうしたい', 'べんきょうする', 'tai'],
    ['べんきょうしたら', 'べんきょうする', 'tara'],
  ])('%s → %s (%s)', (input, kamus, form) => {
    const result = reverseToKamus(input)
    expect(result.form).toBe(form)
    expect(result.kandidat.map((item) => item.kamus)).toContain(kamus)
  })

  test('plain dictionary words still reach the reverse engine', () => {
    expect(() => reverseToKamus('たべる')).not.toThrow()
    expect(reverseToKamus('がくせい').kandidat[0].kamus).toBe('がくせい')
  })
})

describe('ambiguity', () => {
  test('かえる has three curated candidates', () => {
    const result = reverseToKamus('かえる')
    expect(result.kandidat).toHaveLength(3)
    expect(result.kandidat.map((item) => item.word)).toEqual(['帰る', '変える', '蛙'])
  })

  test('きる has three curated candidates', () => {
    expect(reverseToKamus('きる').kandidat.map((item) => item.word)).toEqual([
      '切る',
      '着る',
      '斬る',
    ])
  })

  test('いる has three curated candidates', () => {
    expect(reverseToKamus('いる').kandidat.map((item) => item.word)).toEqual([
      '居る',
      '要る',
      '射る',
    ])
  })

  test('curated map is exposed', () => {
    expect(Object.keys(AMBIGUOUS_KANA)).toEqual(['かえる', 'きる', 'いる'])
  })

  test('empty input throws', () => {
    expect(() => reverseToKamus('')).toThrow(/kosong/)
  })
})
