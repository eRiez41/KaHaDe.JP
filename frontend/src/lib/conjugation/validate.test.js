import { beforeEach, describe, expect, test, vi } from 'vitest'

vi.mock('../api.js', () => {
  const FIXTURES = {
    たべる: {
      query: 'たべる',
      word: '食べる',
      reading: 'たべる',
      meanings: ['makan'],
      meaningsEn: ['to eat'],
      partsOfSpeech: ['Ichidan verb', 'Transitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    のむ: {
      query: 'のむ',
      word: '飲む',
      reading: 'のむ',
      meanings: ['minum'],
      meaningsEn: ['to drink'],
      partsOfSpeech: ['Godan verb with mu ending', 'Transitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    かえる: {
      query: 'かえる',
      word: '帰る',
      reading: 'かえる',
      meanings: ['pulang'],
      meaningsEn: ['to return home'],
      partsOfSpeech: ['Godan verb with ru ending', 'Intransitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    帰る: {
      query: '帰る',
      word: '帰る',
      reading: 'かえる',
      meanings: ['pulang'],
      meaningsEn: ['to return home'],
      partsOfSpeech: ['Godan verb with ru ending', 'Intransitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    変える: {
      query: '変える',
      word: '変える',
      reading: 'かえる',
      meanings: ['mengubah'],
      meaningsEn: ['to change'],
      partsOfSpeech: ['Ichidan verb', 'Transitive verb'],
      jlpt: 'N4',
      isCommon: true,
      translated: true,
    },
    蛙: {
      query: '蛙',
      word: '蛙',
      reading: 'かえる',
      meanings: ['katak'],
      meaningsEn: ['frog'],
      partsOfSpeech: ['Noun'],
      jlpt: 'N3',
      isCommon: false,
      translated: true,
    },
    がくせい: {
      query: 'がくせい',
      word: '学生',
      reading: 'がくせい',
      meanings: ['siswa'],
      meaningsEn: ['student'],
      partsOfSpeech: ['Noun'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    たかい: {
      query: 'たかい',
      word: '高い',
      reading: 'たかい',
      meanings: ['tinggi'],
      meaningsEn: ['tall', 'expensive'],
      partsOfSpeech: ['I-adjective'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    げんき: {
      query: 'げんき',
      word: '元気',
      reading: 'げんき',
      meanings: ['sehat'],
      meaningsEn: ['healthy'],
      partsOfSpeech: ['Na-adjective', 'Noun'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    いい: {
      query: 'いい',
      word: 'いい',
      reading: 'いい',
      meanings: ['bagus'],
      meaningsEn: ['good'],
      partsOfSpeech: ['I-adjective'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    しつもん: {
      query: 'しつもん',
      word: '質問',
      reading: 'しつもん',
      meanings: ['pertanyaan'],
      meaningsEn: ['question'],
      partsOfSpeech: ['Noun', 'Suru verb', 'Transitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    質問: {
      query: '質問',
      word: '質問',
      reading: 'しつもん',
      meanings: ['pertanyaan'],
      meaningsEn: ['question'],
      partsOfSpeech: ['Noun', 'Suru verb', 'Transitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    しつもんする: {
      query: 'しつもんする',
      word: '質問',
      reading: 'しつもん',
      meanings: ['pertanyaan'],
      meaningsEn: ['question'],
      partsOfSpeech: ['Suru verb', 'Transitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    いく: {
      query: 'いく',
      word: '行く',
      reading: 'いく',
      meanings: ['pergi'],
      meaningsEn: ['to go'],
      partsOfSpeech: ['Godan verb with ku ending', 'Intransitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    行く: {
      query: '行く',
      word: '行く',
      reading: 'いく',
      meanings: ['pergi'],
      meaningsEn: ['to go'],
      partsOfSpeech: ['Godan verb with ku ending', 'Intransitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    する: {
      query: 'する',
      word: 'する',
      reading: 'する',
      meanings: ['melakukan'],
      meaningsEn: ['to do'],
      partsOfSpeech: ['Suru verb', 'Transitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    くる: {
      query: 'くる',
      word: '来る',
      reading: 'くる',
      meanings: ['datang'],
      meaningsEn: ['to come'],
      partsOfSpeech: ['Kuru verb', 'Intransitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    来る: {
      query: '来る',
      word: '来る',
      reading: 'くる',
      meanings: ['datang'],
      meaningsEn: ['to come'],
      partsOfSpeech: ['Kuru verb', 'Intransitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    べんきょうする: {
      query: 'べんきょうする',
      word: '勉強',
      reading: 'べんきょう',
      meanings: ['belajar'],
      meaningsEn: ['to study'],
      partsOfSpeech: ['Suru verb', 'Transitive verb'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
    // Same-spelling Jisho entries that must not be used for derived forms.
    いきたい: {
      query: 'いきたい',
      word: '生き体',
      reading: 'いきたい',
      meanings: ['tubuh hidup'],
      meaningsEn: ['living body'],
      partsOfSpeech: ['Noun'],
      jlpt: 'N1',
      isCommon: false,
      translated: true,
    },
    いける: {
      query: 'いける',
      word: '生ける',
      reading: 'いける',
      meanings: ['hidup'],
      meaningsEn: ['to live'],
      partsOfSpeech: ['Ichidan verb'],
      jlpt: 'N2',
      isCommon: false,
      translated: true,
    },
    たべられる: {
      query: 'たべられる',
      word: '食べられる',
      reading: 'たべられる',
      meanings: ['dimakan'],
      meaningsEn: ['to be eaten'],
      partsOfSpeech: ['Ichidan verb'],
      jlpt: 'N4',
      isCommon: true,
      translated: true,
    },
    よい: {
      query: 'よい',
      word: '良い',
      reading: 'よい',
      meanings: ['bagus'],
      meaningsEn: ['good'],
      partsOfSpeech: ['I-adjective'],
      jlpt: 'N5',
      isCommon: true,
      translated: true,
    },
  }

  return {
    lookupWord: vi.fn(async (query) => {
      const entry = FIXTURES[query]
      if (entry) {
        return structuredClone(entry)
      }
      const error = new Error('kata tidak ditemukan di kamus')
      error.status = 404
      throw error
    }),
  }
})

import { lookupWord } from '../api.js'
import { reverseToKamus } from './engine/reverse.js'
import { analyzeWord } from './validate.js'

describe('analyzeWord', () => {
  beforeEach(() => {
    vi.mocked(lookupWord).mockClear()
  })

  test('dictionary input produces one candidate', async () => {
    const result = await analyzeWord('たべる')
    expect(result.candidates).toHaveLength(1)
    expect(result.candidates[0].classType).toBe('verb')
    expect(result.candidates[0].golongan).toBe('ichidan')
    expect(result.input.form).toBe('dictionary')
  })

  test('masu input reverses to dictionary form', async () => {
    const result = await analyzeWord('たべます')
    expect(result.input.form).toBe('masu')
    expect(result.candidates[0].kamus).toBe('たべる')
    expect(result.candidates[0].primary[0].jp).toBe('たべます')
  })

  test('romaji input is normalized', async () => {
    const result = await analyzeWord('tabemasu')
    expect(result.input.hira).toBe('たべます')
    expect(result.candidates[0].kamus).toBe('たべる')
  })

  test('katakana input is normalized to hiragana', async () => {
    const result = await analyzeWord('タベマス')
    expect(result.input.hira).toBe('たべます')
  })

  test('て-form input reverses correctly', async () => {
    const result = await analyzeWord('のんで')
    expect(result.candidates[0].kamus).toBe('のむ')
    expect(result.candidates[0].golongan).toBe('godan')
  })

  test('かえる shows three ambiguity candidates', async () => {
    const result = await analyzeWord('かえる')
    expect(result.candidates).toHaveLength(3)
    expect(result.candidates.map((candidate) => candidate.classType)).toEqual([
      'verb',
      'verb',
      'noun',
    ])
    expect(result.candidates.map((candidate) => candidate.golongan)).toEqual([
      'godan',
      'ichidan',
      null,
    ])
  })

  test('かえって keeps only the matching candidate', async () => {
    const result = await analyzeWord('かえって')
    expect(result.candidates).toHaveLength(1)
    expect(result.candidates[0].word).toBe('帰る')
  })

  test('noun input is classified', async () => {
    const result = await analyzeWord('がくせい')
    expect(result.candidates[0].classType).toBe('noun')
    expect(result.candidates[0].primary[0].jp).toBe('がくせいです')
  })

  test('i-adjective input has the expected forms', async () => {
    const result = await analyzeWord('たかい')
    const candidate = result.candidates[0]
    expect(candidate.classType).toBe('i-adjective')
    expect(candidate.primary[0].jp).toBe('たかいです')
    expect(candidate.forms.neg).toBe('たかくない')
  })

  test('na-adjective input is classified before noun', async () => {
    const result = await analyzeWord('げんき')
    expect(result.candidates[0].classType).toBe('na-adjective')
    expect(result.candidates[0].primary[4].jp).toBe('げんきだ')
  })

  test('いい keeps the いい surface and uses よ stem', async () => {
    const result = await analyzeWord('いい')
    expect(result.candidates[0].forms.past).toBe('よかった')
    expect(result.candidates[0].primary[4].jp).toBe('いい')
  })

  test('polite masu inflections keep the matching form', async () => {
    for (const input of ['たべました', 'たべません', 'たべませんでした']) {
      const result = await analyzeWord(input)
      expect(result.candidates[0].kamus).toBe('たべる')
    }
    expect((await analyzeWord('たべました')).input.form).toBe('mashita')
    expect((await analyzeWord('たべませんでした')).input.form).toBe('masendeshita')
  })

  test('plain past negative is accepted', async () => {
    const result = await analyzeWord('たべなかった')
    expect(result.candidates[0].kamus).toBe('たべる')
    expect(result.input.form).toBe('nakatta')
  })

  test('progressive ている forms are accepted', async () => {
    const result = await analyzeWord('たべていました')
    expect(result.candidates[0].kamus).toBe('たべる')
    expect(result.input.form).toBe('teitaMasu')
    expect((await analyzeWord('のんでいます')).candidates[0].kamus).toBe('のむ')
  })

  test('i-adjective inflections are accepted', async () => {
    for (const input of ['たかくない', 'たかかった', 'たかくなかった']) {
      const result = await analyzeWord(input)
      expect(result.candidates[0].classType).toBe('i-adjective')
      expect(result.candidates[0].kamus).toBe('たかい')
    }
    expect((await analyzeWord('よかった')).candidates[0].forms.past).toBe('よかった')
  })

  test('na-adjective inflections are accepted', async () => {
    for (const input of ['げんきな', 'げんきだった', 'げんきでした', 'げんきじゃない']) {
      const result = await analyzeWord(input)
      expect(result.candidates[0].classType).toBe('na-adjective')
      expect(result.candidates[0].kamus).toBe('げんき')
    }
  })

  test('suru noun input shows noun and 〜する candidates', async () => {
    for (const input of ['しつもん', 'shitsumon', '質問']) {
      const result = await analyzeWord(input)
      expect(result.candidates.map((candidate) => candidate.classType)).toEqual(['noun', 'verb'])
      expect(result.candidates[0].kamus).toBe('しつもん')
      expect(result.candidates[1].kamus).toBe('しつもんする')
    }
  })

  test('inflected hira suru nouns reverse to 〜する', async () => {
    for (const input of ['しつもんします', 'しつもんして', 'しつもんしない']) {
      const result = await analyzeWord(input)
      expect(result.candidates[0].kamus).toBe('しつもんする')
    }
  })

  test('godan 〜す verbs are not misread as suru nouns', async () => {
    expect(reverseToKamus('はなします').kandidat[0].kamus).toBe('はなす')
  })

  test('derived forms reverse to their base word', async () => {
    const cases = [
      ['たべたい', 'たべる', 'tai'],
      ['たべたら', 'たべる', 'tara'],
      ['たべれば', 'たべる', 'ba'],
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
      ['いったら', 'いく', 'tara'],
      ['いけば', 'いく', 'ba'],
      ['いかせる', 'いく', 'causative'],
      ['こさせる', 'くる', 'causative'],
      ['来させる', 'くる', 'causative'],
      ['来させられる', 'くる', 'causativePassive'],
      ['べんきょうしたい', 'べんきょうする', 'tai'],
      ['べんきょうしたら', 'べんきょうする', 'tara'],
    ]
    for (const [input, kamus, form] of cases) {
      const result = await analyzeWord(input)
      expect(result.candidates[0].kamus).toBe(kamus)
      expect(result.input.form).toBe(form)
    }
  })

  test('derived forms ignore same-spelling dictionary entries', async () => {
    const cases = [
      ['いきたい', 'いく'],
      ['いける', 'いく'],
      ['たべられる', 'たべる'],
    ]
    for (const [input, kamus] of cases) {
      const result = await analyzeWord(input)
      expect(result.candidates[0].kamus).toBe(kamus)
    }
    expect(lookupWord).not.toHaveBeenCalledWith('いきたい')
    expect(lookupWord).not.toHaveBeenCalledWith('いける')
    expect(lookupWord).not.toHaveBeenCalledWith('たべられる')
  })

  test('unknown word throws a friendly error', async () => {
    await expect(analyzeWord('ぬぬぬ')).rejects.toThrow(/tidak ditemukan/)
  })

  test('input is validated before network calls', async () => {
    await expect(analyzeWord('')).rejects.toThrow(/kosong/)
    await expect(analyzeWord('a b')).rejects.toThrow(/tanpa spasi/)
  })
})
