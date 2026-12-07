const ENDPOINT = '/api/visit'
const HINTS_TIMEOUT = 1200

let lastPayload = ''
let hintsPromise = null

// Chrome/Edge expose device model + platform version through User-Agent
// Client Hints. Cache the result once per page load so route changes stay fast.
function collectHints() {
  const hints = {
    model: '',
    platform: '',
    platformVersion: '',
    screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
    pixelRatio: window.devicePixelRatio || 1,
    touchPoints: navigator.maxTouchPoints || 0,
  }

  const uaData = navigator.userAgentData
  if (!uaData) {
    return Promise.resolve(hints)
  }

  hints.platform = uaData.platform || ''
  if (uaData.mobile) {
    hints.mobile = true
  }

  if (!uaData.getHighEntropyValues) {
    return Promise.resolve(hints)
  }

  return uaData
    .getHighEntropyValues(['model', 'platformVersion', 'architecture'])
    .then((high) => {
      hints.model = high.model || ''
      hints.platformVersion = high.platformVersion || ''
      hints.architecture = high.architecture || ''
      return hints
    })
    .catch(() => hints)
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((resolve) => {
      setTimeout(() => resolve({}), ms)
    }),
  ])
}

function loadHints() {
  if (!hintsPromise) {
    hintsPromise = collectHints()
  }
  return hintsPromise
}

function send(payload) {
  const body = JSON.stringify(payload)
  if (body === lastPayload) {
    return
  }
  lastPayload = body

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' })
      if (navigator.sendBeacon(ENDPOINT, blob)) {
        return
      }
    }
  } catch {
    // Fall through to fetch when sendBeacon is unavailable.
  }

  fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {
    // Access logging must never break the app.
  })
}

// Send one lightweight beacon per route change. The backend logs it to the
// terminal, so page visits through ngrok are visible in realtime.
export function logVisit(page) {
  if (typeof window === 'undefined') {
    return
  }

  withTimeout(loadHints(), HINTS_TIMEOUT).then((hints) => {
    send({
      page,
      hash: window.location.hash || '#dashboard',
      ...hints,
    })
  })
}
