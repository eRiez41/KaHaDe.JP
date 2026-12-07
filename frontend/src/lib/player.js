import { PlayerCore } from './player-core.js'
import { getPlayerState, updatePlayerState } from './stores/player.js'
import { getNextTarget, getPreviousTarget } from './player-queue.js'
import { setMediaSession } from './player-media.js'
import { clamp, notifyPlayer, withCacheBust } from './player-tracks.js'

function shuffleCopy(items) {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

class AudioPlayer extends PlayerCore {
  playAll(items) {
    this.baseItems = Array.isArray(items) ? [...items] : []
    this.items = getPlayerState().shuffle ? shuffleCopy(this.baseItems) : [...this.baseItems]
    this.applyQueue(this.items)
    if (this.queue.length === 0) {
      notifyPlayer('Belum ada audio siap untuk diputar.')
      return 0
    }
    this.index = -1
    this.current = null
    this.playNextEntry()
    return this.itemTotal
  }

  playAt(items, itemId) {
    this.baseItems = Array.isArray(items) ? [...items] : []
    let ordered = getPlayerState().shuffle ? shuffleCopy(this.baseItems) : [...this.baseItems]
    if (getPlayerState().shuffle) {
      const picked = ordered.findIndex((item) => item.id === itemId)
      if (picked > 0) {
        const [item] = ordered.splice(picked, 1)
        ordered = [item, ...ordered]
      }
    }

    this.items = ordered
    this.applyQueue(ordered)
    if (this.queue.length === 0) {
      notifyPlayer('Belum ada audio siap untuk diputar.')
      return 0
    }

    const start = this.queue.findIndex((entry) => entry.itemId === itemId && entry.lang === 'jp')
    this.current = null
    if (start === -1) {
      this.index = -1
      this.playNextEntry()
    } else {
      this.playEntryAt(start)
    }
    return this.itemTotal
  }

  toggleShuffle() {
    const shuffle = !getPlayerState().shuffle
    updatePlayerState({ shuffle })

    if (!this.baseItems?.length) {
      return
    }

    if (!this.current) {
      this.items = shuffle ? shuffleCopy(this.baseItems) : [...this.baseItems]
      this.applyQueue(this.items)
      updatePlayerState({ queue: this.queue, total: this.itemTotal, currentIndex: -1, position: 0 })
      return
    }

    const currentItemId = this.current.itemId
    let ordered = [...this.baseItems]
    if (shuffle) {
      const rest = ordered.filter((item) => item.id !== currentItemId)
      const currentItem = ordered.find((item) => item.id === currentItemId)
      ordered = currentItem ? [currentItem, ...shuffleCopy(rest)] : shuffleCopy(ordered)
    }

    this.items = ordered
    this.applyQueue(ordered)
    this.syncCurrentAfterQueueChange()
  }

  cycleRepeat() {
    const modes = ['off', 'all', 'one']
    const current = getPlayerState().repeat
    const index = modes.indexOf(current)
    updatePlayerState({ repeat: modes[(index + 1) % modes.length] })
  }

  stop() {
    super.stop()
    this.baseItems = []
  }

  playItem(item) {
    this.baseItems = [item]
    this.applyQueue([item])
    if (this.queue.length === 0) {
      notifyPlayer('Audio untuk kata ini belum siap.')
      return 0
    }
    this.index = -1
    this.current = null
    this.playNextEntry()
    return 1
  }

  playNextEntry() {
    const repeat = getPlayerState().repeat
    if (this.current?.lang === 'id' && repeat === 'one') {
      const start = this.queue.findIndex(
        (entry) => entry.itemIndex === this.current.itemIndex && entry.lang === 'jp',
      )
      if (start !== -1) {
        this.playEntryAt(start)
        return
      }
    }

    const nextIndex = this.index + 1
    if (nextIndex < this.queue.length) {
      this.playEntryAt(nextIndex)
      return
    }
    if (repeat === 'all' && this.queue.length > 0) {
      this.playEntryAt(0)
      return
    }
    this.finish()
  }

  playEntryAt(index) {
    const entry = this.queue[index]
    if (!entry) {
      this.finish()
      return
    }

    this.clearTimers()
    this.index = index
    this.current = entry
    this.ignorePause = true
    this.errorHandledFor = ''

    this.audio.pause()
    this.audio.src = withCacheBust(entry.url, entry.version)
    this.audio.playbackRate = clamp(Number(this.settings.speed) || 1, 0.25, 4)
    this.audio.volume = clamp(Number(this.settings.volume ?? 1), 0, 1)

    updatePlayerState({
      status: 'loading',
      playing: false,
      loading: true,
      current: entry,
      queue: this.queue,
      currentIndex: index,
      position: entry.itemIndex + 1,
      total: this.itemTotal,
      currentTime: 0,
      duration: 0,
      progress: 0,
      error: '',
    })

    this.preloadNext()
    setMediaSession(entry)

    this.audio
      .play()
      .then(() => {
        this.ignorePause = false
        this.syncTime()
      })
      .catch((error) => {
        this.ignorePause = false
        if (error?.name === 'AbortError') {
          return
        }
        if (error?.name === 'NotAllowedError') {
          updatePlayerState({
            status: 'paused',
            playing: false,
            loading: false,
            error: 'Tap untuk memutar',
          })
          return
        }
        this.handleError('Gagal memutar audio.')
      })
  }

  toggle() {
    if (!this.current) {
      if (this.queue.length > 0) {
        this.index = -1
        this.playNextEntry()
      }
      return
    }

    if (getPlayerState().status === 'finished') {
      this.index = -1
      this.playNextEntry()
      return
    }

    if (this.audio.paused) {
      this.ignorePause = false
      updatePlayerState({ status: 'loading', loading: true, error: '' })
      this.audio
        .play()
        .then(() => this.syncTime())
        .catch((error) => {
          if (error?.name === 'AbortError') {
            return
          }
          updatePlayerState({
            status: 'paused',
            playing: false,
            loading: false,
            error: error?.name === 'NotAllowedError' ? 'Tap untuk memutar' : 'Gagal memutar audio.',
          })
        })
      return
    }

    this.audio.pause()
    updatePlayerState({ status: 'paused', playing: false, loading: false })
  }

  next() {
    if (!this.current) {
      return
    }
    const target = getNextTarget(this.queue, this.index, this.current)
    if (target === -1) {
      if (getPlayerState().repeat === 'all' && this.queue.length > 0) {
        this.playEntryAt(0)
        return
      }
      this.finish()
      return
    }
    this.playEntryAt(target)
  }

  previous() {
    if (!this.current) {
      return
    }

    if (this.audio.currentTime > 3) {
      this.seek(0)
      return
    }

    const target = getPreviousTarget(this.queue, this.index, this.current)
    if (target < 0) {
      if (getPlayerState().repeat === 'all' && this.queue.length > 0) {
        const lastItemIndex = this.itemTotal - 1
        const start = this.queue.findIndex(
          (entry) => entry.itemIndex === lastItemIndex && entry.lang === 'jp',
        )
        if (start !== -1) {
          this.playEntryAt(start)
          return
        }
      }
      this.seek(0)
      return
    }
    this.playEntryAt(target)
  }
}

export const player = new AudioPlayer()
