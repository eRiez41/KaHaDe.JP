import { getBabList, getKanjiLessons, getKosakataList, getLessons } from '../api.js'

const EMPTY_STATUS = { bab: 'idle', kanji: 'idle' }
const EMPTY_ERRORS = { bab: '', kanji: '' }

class AudioLibrary {
  tab = $state('bab')
  groups = $state({ bab: [], kanji: [] })
  status = $state({ ...EMPTY_STATUS })
  errors = $state({ ...EMPTY_ERRORS })
  expanded = $state({})
  cache = $state({})
  itemStatus = $state({})
  itemErrors = $state({})
  selected = $state(new Set())
  pendingGroups = new Map()
  pendingItems = new Map()

  get currentGroups() {
    return this.groups[this.tab]
  }

  get currentStatus() {
    return this.status[this.tab]
  }

  get currentError() {
    return this.errors[this.tab]
  }

  get selectedGroups() {
    return this.currentGroups.filter((group) => this.selected.has(group.key))
  }

  get selectionCount() {
    return this.selectedGroups.length
  }

  setTab(tab) {
    if (tab === 'bab' || tab === 'kanji') {
      this.tab = tab
    }
  }

  isExpanded(key) {
    return Boolean(this.expanded[key])
  }

  isLoading(key) {
    return this.itemStatus[key] === 'loading'
  }

  itemError(key) {
    return this.itemErrors[key] || ''
  }

  itemsFor(key) {
    return this.cache[key] || []
  }

  isSelected(key) {
    return this.selected.has(key)
  }

  async loadGroups(tab = this.tab) {
    if (this.status[tab] === 'ready') {
      return this.groups[tab]
    }
    if (this.pendingGroups.has(tab)) {
      return this.pendingGroups.get(tab)
    }

    const task = this.fetchGroups(tab)
    this.pendingGroups.set(tab, task)
    try {
      return await task
    } finally {
      this.pendingGroups.delete(tab)
    }
  }

  async fetchGroups(tab) {
    this.status = { ...this.status, [tab]: 'loading' }
    this.errors = { ...this.errors, [tab]: '' }

    try {
      const data = tab === 'bab' ? await getBabList() : await getLessons()
      const groups = (Array.isArray(data) ? data : []).map((item) =>
        tab === 'bab' ? this.normalizeBab(item) : this.normalizeLesson(item),
      )
      this.groups = { ...this.groups, [tab]: groups }
      this.status = { ...this.status, [tab]: 'ready' }
      return groups
    } catch (error) {
      this.status = { ...this.status, [tab]: 'error' }
      this.errors = {
        ...this.errors,
        [tab]: error?.message || 'Gagal memuat daftar audio.',
      }
      return []
    }
  }

  async toggleGroup(group) {
    const open = !this.isExpanded(group.key)
    this.expanded = { ...this.expanded, [group.key]: open }
    if (open) {
      await this.loadGroupItems(group)
    }
    return open
  }

  async loadGroupItems(group) {
    const key = group.key
    if (key in this.cache) {
      return this.itemsFor(key)
    }
    if (this.pendingItems.has(key)) {
      return this.pendingItems.get(key)
    }

    const task = this.fetchGroupItems(group)
    this.pendingItems.set(key, task)
    try {
      return await task
    } finally {
      this.pendingItems.delete(key)
    }
  }

  async fetchGroupItems(group) {
    const key = group.key
    this.itemStatus = { ...this.itemStatus, [key]: 'loading' }
    this.itemErrors = { ...this.itemErrors, [key]: '' }

    try {
      const raw =
        group.tab === 'bab'
          ? await getKosakataList(group.id)
          : await getKanjiLessons(group.id)
      const items = (Array.isArray(raw) ? raw : [])
        .filter((item) => item.audioStatus === 'ready')
        .map((item) =>
          group.tab === 'bab' ? this.decorateBab(item, group) : this.decorateKanji(item, group),
        )

      this.cache = { ...this.cache, [key]: items }
      this.itemStatus = { ...this.itemStatus, [key]: 'ready' }
      this.groups = {
        ...this.groups,
        [group.tab]: this.groups[group.tab].map((entry) =>
          entry.key === key ? { ...entry, audioReady: items.length } : entry,
        ),
      }
      return items
    } catch (error) {
      this.itemStatus = { ...this.itemStatus, [key]: 'error' }
      this.itemErrors = {
        ...this.itemErrors,
        [key]: error?.message || 'Gagal memuat audio grup.',
      }
      return []
    }
  }

  async collectItems(groups) {
    const results = await Promise.all(
      groups.map((group) => {
        if (!this.isExpanded(group.key)) {
          this.expanded = { ...this.expanded, [group.key]: true }
        }
        return this.loadGroupItems(group)
      }),
    )
    return results.flat()
  }

  async collectSelectedOrAll() {
    if (!this.currentGroups.length) {
      await this.loadGroups()
    }
    const groups = this.selectionCount > 0 ? this.selectedGroups : this.currentGroups
    return this.collectItems(groups)
  }

  toggleSelection(group) {
    const next = new Set(this.selected)
    if (next.has(group.key)) {
      next.delete(group.key)
    } else {
      next.add(group.key)
    }
    this.selected = next
  }

  clearSelection() {
    this.selected = new Set()
  }

  normalizeBab(bab) {
    return {
      key: `bab:${bab.id}`,
      id: bab.id,
      tab: 'bab',
      nama: bab.nama,
      count: Number(bab.countKosakata) || 0,
      audioReady: Number(bab.audioReadyCount) || 0,
    }
  }

  normalizeLesson(lesson) {
    return {
      key: `kanji:${lesson.id}`,
      id: lesson.id,
      tab: 'kanji',
      nama: lesson.nama,
      count: Number(lesson.countKanji) || 0,
      audioReady: null,
    }
  }

  decorateBab(item, group) {
    return {
      ...item,
      sourceType: 'bab',
      groupId: group.id,
      groupName: group.nama,
      trackKey: `bab:${item.id}`,
    }
  }

  decorateKanji(item, group) {
    return {
      ...item,
      sourceType: 'kanji',
      groupId: item.lessonId ?? group.id,
      groupName: item.lessonNama || group.nama,
      trackKey: `kanji:${item.id}`,
    }
  }
}

export const audioLibrary = new AudioLibrary()
