const PREFIX = 'kahade:ui:'

// Lightweight, best-effort persistence for view state (input, selected tab,
// lesson, page). It uses localStorage so a discarded mobile tab or a desktop
// refresh does not throw the user back to the first page.
export function readState(key, fallback = null) {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeState(key, value) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage can be unavailable (private mode / quota). Never break the UI.
  }
}

export function removeState(key) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(PREFIX + key)
  } catch {
    // Ignore storage failures.
  }
}
