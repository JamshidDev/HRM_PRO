import { defineStore } from 'pinia'
import { useTopicStore } from './topicStore.js'

const emptyForm = () => ({ language: null, minute: 45, sets: [] })
// Tilga mos yozuv; ro'yxatda yo'q til (qoraqalpoq) uchun hamma to'plam ko'rinadi.
const SCRIPTS = { uz: 'latin', uz_new: 'latin', en: 'latin', uz_kr: 'uz_kr', ru: 'ru' }
// Umumiy sonni to'plamlarga teng bo'ladi; savoli kam to'plam qoldig'ini boshqalari oladi.
const splitEvenly = (sets, total) => {
  sets.forEach((s) => (s.count = 0))
  let left = total
  while (left > 0) {
    const open = sets.filter((s) => s.count < (s.available ?? Infinity))
    if (!open.length) break
    const share = Math.max(1, Math.floor(left / open.length))
    for (const s of open) {
      const add = Math.min(share, (s.available ?? Infinity) - s.count, left)
      s.count += add
      left -= add
    }
  }
}
const sumOf = (sets) => sets.reduce((acc, s) => acc + (s.count || 0), 0)

// Imtihon savollari oynasi: tanlangan to'plamlar karta bo'lib chiqadi, yig'indisi umumiy songa teng bo'ladi.
export const useTopicQuestionStore = defineStore('topicQuestionStore', {
  state: () => ({
    visible: false,
    loading: false,
    saveLoading: false,
    topic: null,
    // Imtihondagi umumiy savollar soni — hamma tilda bir xil.
    total: null,
    // Saqlangan tillar va to'plamlari.
    exams: [],
    form: emptyForm(),
    // Tahrirlanayotgan til (exam id); null — yangi til.
    editing: null,
    // Son qo'lda o'zgartirilsa, keyingi to'plamlar qayta teng bo'linmaydi.
    manual: false,
    // Formaning ochilgandagi holati — saqlanmagan o'zgarishni bilish uchun.
    initial: null,
    // Saqlash bosilgandan keyin xatolar ko'rsatiladi.
    checked: false,
    // Biror narsa saqlangan bo'lsa — yopilganda jadval yangilanadi.
    touched: false,
    // Tanlov ro'yxati — sahifaga kirganda bir marta yuklanadi.
    categories: [],
    categoryLoading: false
  }),
  getters: {
    target: (state) => state.exams.find((e) => e.id === state.editing),
    sum: (state) => sumOf(state.form.sets),
    // Tanlangan tilga mos to'plamlar (yozuvi aralash to'plam hamma tilda bor).
    matching: (state) => {
      const script = SCRIPTS[state.form.language]
      return state.categories.filter((c) => !script || !c.script || c.script === script)
    },
    errors() {
      const { language, minute, sets } = this.form
      return {
        language: !language,
        minute: !minute,
        sets: !sets.length,
        count: sets.some((s) => !s.count || s.count > (s.available ?? Infinity)),
        sum: !this.total || this.sum !== this.total
      }
    },
    dirty: (state) =>
      (!!state.editing || !!state.form.sets.length) && JSON.stringify(state.form) !== state.initial
  },
  actions: {
    _categories() {
      this.categoryLoading = true
      $ApiService.componentService
        ._examCategory({ params: { page: 1, per_page: 1000, brief: 1 } })
        .then((res) => {
          this.categories = res.data.data.data
        })
        .finally(() => {
          this.categoryLoading = false
        })
    },
    open(topic) {
      this.topic = topic
      this.exams = []
      this.total = null
      this.touched = false
      this.resetForm()
      this.visible = true
      this.loading = true
      this._load()
        .catch(() => {
          this.visible = false
          useTopicStore()._index()
        })
        .finally(() => {
          this.loading = false
        })
    },
    close() {
      this.visible = false
      if (this.touched) useTopicStore()._index()
    },
    _load() {
      const id = this.topic.id
      return $ApiService.topicService._show({ id }).then((res) => {
        if (this.topic?.id !== id) return
        this.exams = res.data.data.exams ?? []
        this.total = res.data.data.tests_count
      })
    },
    // Qo'shilgan til tanlansa — uning to'plamlari ochiladi.
    setLanguage(language) {
      const exam = this.exams.find((e) => e.language === language)
      if (exam) return this.edit(exam)
      // Tili ko'rsatilmagan eski imtihonga til beriladi — to'plamlari qoladi.
      if (this.target && !this.target.language) this.form.language = language
      else {
        this.resetForm()
        this.form.language = language
      }
    },
    edit(exam) {
      this.resetForm()
      this.editing = exam.id
      this.form = {
        language: exam.language ?? null,
        minute: exam.minute ?? null,
        sets: exam.questions.map((q) => ({
          exam_category_id: q.exam_category_id,
          name: q.name,
          available: this.categories.find((c) => c.id === q.exam_category_id)?.questions_count,
          count: q.count
        }))
      }
      this.manual = true
      this.initial = JSON.stringify(this.form)
    },
    resetForm() {
      this.form = emptyForm()
      this.editing = null
      this.checked = false
      this.manual = false
      this.initial = null
    },
    addSet(id) {
      const c = this.categories.find((x) => x.id === id)
      if (!c) return
      const left = (this.total ?? 0) - this.sum
      this.form.sets.push({
        exam_category_id: c.id,
        name: c.name,
        available: c.questions_count,
        count: Math.min(Math.max(left, 0), c.questions_count) || null
      })
      if (!this.manual || left <= 0) this._split()
    },
    removeSet(id) {
      this.form.sets = this.form.sets.filter((s) => s.exam_category_id !== id)
      if (!this.manual) this._split()
    },
    setCount(set, count) {
      set.count = count
      this.manual = true
    },
    _split() {
      if (this.total) splitEvenly(this.form.sets, this.total)
    },
    save() {
      this.checked = true
      if (Object.values(this.errors).some(Boolean)) return
      const { language, minute, sets } = this.form
      const questions = sets.map(({ exam_category_id, count }) => ({ exam_category_id, count }))
      const item = { ...(this.editing ? { id: this.editing } : {}), language, minute, questions }
      return this._send({ exams: [item], removed_exam_ids: [] })
    },
    remove(exam) {
      return this._send({ exams: [], removed_exam_ids: [exam.id] })
    },
    _send(data) {
      this.saveLoading = true
      return $ApiService.topicService
        ._saveExams({ id: this.topic.id, data })
        .then(() => {
          this.touched = true
          this.resetForm()
          return this._load()
        })
        .finally(() => {
          this.saveLoading = false
        })
    }
  }
})
