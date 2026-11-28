import { getKanjiLessons, getLessons } from './api.js'
import { readState } from './ui-state.js'

class KanjiLessonStore {
  lessons = $state([])
  items = $state([])
  status = $state('loading')
  error = $state('')

  // Restored from localStorage so a sleep/wake or refresh does not jump back
  // to "Semua Lesson" page 1. Invalid values are sanitised on load().
  savedView = readState('kanji-lesson:view', {})
  search = $state(typeof this.savedView?.search === 'string' ? this.savedView.search : '')
  page = $state(
    Number.isInteger(this.savedView?.page) && this.savedView.page > 0 ? this.savedView.page : 1,
  )
  selectedLessonId = $state(
    typeof this.savedView?.selectedLessonId === 'string'
      ? this.savedView.selectedLessonId
      : 'all',
  )
  pageSize = 50

  get selectedLesson() {
    if (this.selectedLessonId === 'all') {
      return null
    }
    return this.lessons.find((lesson) => String(lesson.id) === this.selectedLessonId) || null
  }

  get scoped() {
    return this.selectedLesson
      ? this.items.filter((item) => item.lessonId === this.selectedLesson.id)
      : this.items
  }

  get filtered() {
    const query = this.search.trim().toLowerCase()
    if (!query) {
      return this.scoped
    }
    return this.scoped.filter((item) =>
      [item.kanji, item.hira, item.romaji, item.arti].some((value) =>
        String(value || '').toLowerCase().includes(query),
      ),
    )
  }

  get audioReady() {
    return this.filtered.filter((item) => item.audioStatus === 'ready').length
  }

  get scopedAudioReady() {
    return this.scoped.filter((item) => item.audioStatus === 'ready').length
  }

  get totalPages() {
    return Math.max(1, Math.ceil(this.filtered.length / this.pageSize))
  }

  get paged() {
    return this.filtered.slice((this.page - 1) * this.pageSize, this.page * this.pageSize)
  }

  get showLessonColumn() {
    return this.selectedLessonId === 'all'
  }

  get defaultLessonId() {
    return this.selectedLesson?.id || this.lessons[0]?.id || null
  }

  get targetItems() {
    return this.selectedLesson
      ? this.items.filter((item) => item.lessonId === this.selectedLesson.id)
      : []
  }

  get flashcardTitle() {
    return `Flashcard Kanji Lesson · ${this.selectedLesson?.nama || 'Semua Lesson'}`
  }

  resetPage() {
    this.page = 1
  }

  clampPage() {
    if (this.page > this.totalPages) {
      this.page = this.totalPages
    }
  }

  applyGenerated(generatedItems) {
    if (!Array.isArray(generatedItems) || generatedItems.length === 0) {
      return
    }

    const items = [...this.items]
    let changed = false

    for (const generated of generatedItems) {
      const index = items.findIndex((item) => item.id === generated.id)
      if (index !== -1) {
        items[index] = generated
        changed = true
      }
    }

    if (changed) {
      this.items = items
    }
  }

  async load({ silent = false } = {}) {
    if (!silent) {
      this.status = 'loading'
    }
    this.error = ''
    try {
      const [lessonList, lessonItems] = await Promise.all([getLessons(), getKanjiLessons()])
      this.lessons = lessonList
      this.items = lessonItems
      if (
        this.selectedLessonId !== 'all' &&
        !lessonList.some((lesson) => String(lesson.id) === this.selectedLessonId)
      ) {
        this.selectedLessonId = 'all'
      }
      this.status = 'success'
    } catch (loadError) {
      this.error = loadError?.message || 'Gagal memuat kanji lesson.'
      this.status = 'error'
    }
  }
}

export function createKanjiLessonStore() {
  return new KanjiLessonStore()
}
