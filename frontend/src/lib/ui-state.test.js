import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { readState, removeState, writeState } from './ui-state.js'

function makeStorage() {
  const values = new Map()
  return {
    values,
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  }
}

describe('ui-state', () => {
  let storage

  beforeEach(() => {
    storage = makeStorage()
    vi.stubGlobal('window', { localStorage: storage })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('returns the fallback for a missing key', () => {
    expect(readState('view', { page: 1 })).toEqual({ page: 1 })
  })

  test('round-trips JSON values under a namespaced key', () => {
    const value = { input: 'しつもん', page: 3, pinned: { 0: ['te'] } }
    writeState('view', value)
    expect(JSON.parse(storage.values.get('kahade:ui:view'))).toEqual(value)
    expect(readState('view')).toEqual(value)
  })

  test('ignores corrupt JSON and can remove a key', () => {
    storage.values.set('kahade:ui:view', '{oops')
    expect(readState('view', 'fallback')).toBe('fallback')

    writeState('view', 42)
    removeState('view')
    expect(storage.values.has('kahade:ui:view')).toBe(false)
  })
})
