const STORAGE_KEY = 'bab-minna'

export const MINNA_TABS = [
  { key: 'minna1', label: 'Minna 1', range: 'Bab 1–25' },
  { key: 'minna2', label: 'Minna 2', range: 'Bab 26–50' },
]

export function babNumber(bab) {
  const match = String(bab?.nama || '').match(/\d+/)
  if (!match) {
    return null
  }
  const value = Number(match[0])
  return Number.isFinite(value) ? value : null
}

export function minnaKey(bab) {
  const number = babNumber(bab)
  return number !== null && number > 25 ? 'minna2' : 'minna1'
}

export function filterBabsByMinna(items, key) {
  return (Array.isArray(items) ? items : []).filter((bab) => minnaKey(bab) === key)
}

export function countBabsByMinna(items) {
  const counts = { minna1: 0, minna2: 0 }
  for (const bab of Array.isArray(items) ? items : []) {
    counts[minnaKey(bab)] += 1
  }
  return counts
}

export function loadMinnaTab() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return MINNA_TABS.some((tab) => tab.key === saved) ? saved : 'minna1'
  } catch {
    return 'minna1'
  }
}

export function saveMinnaTab(key) {
  try {
    localStorage.setItem(STORAGE_KEY, key)
  } catch {
    // ignore storage failures
  }
}
