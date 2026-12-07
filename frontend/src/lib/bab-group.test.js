import { describe, expect, it } from 'vitest'

import {
  babNumber,
  countBabsByMinna,
  filterBabsByMinna,
  minnaKey,
} from './bab-group.js'

const bab = (id, nama) => ({ id, nama })

describe('bab-group', () => {
  it('mengambil nomor dari nama bab', () => {
    expect(babNumber(bab(14, 'Bab 13'))).toBe(13)
    expect(babNumber(bab(26, 'Bab 26'))).toBe(26)
    expect(babNumber(bab(1, 'Latihan'))).toBeNull()
  })

  it('mengelompokkan bab 1–25 ke Minna 1 dan 26+ ke Minna 2', () => {
    const items = [
      bab(14, 'Bab 13'),
      bab(26, 'Bab 26'),
      bab(40, 'Bab 40'),
      bab(2, 'Bab 2'),
      bab(99, 'Latihan'),
    ]

    expect(countBabsByMinna(items)).toEqual({ minna1: 3, minna2: 2 })
    expect(filterBabsByMinna(items, 'minna1').map((item) => item.id)).toEqual([14, 2, 99])
    expect(filterBabsByMinna(items, 'minna2').map((item) => item.id)).toEqual([26, 40])
  })

  it('tidak terpengaruh ID bab yang tidak urut dengan nama', () => {
    expect(minnaKey(bab(40, 'Bab 3'))).toBe('minna1')
    expect(minnaKey(bab(3, 'Bab 40'))).toBe('minna2')
  })
})
