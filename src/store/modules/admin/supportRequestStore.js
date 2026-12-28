import { defineStore } from 'pinia'

export const SUPPORT_STATUS = { new: 1, viewed: 2, answered: 3 }

// Kechikkan eski javob yangisini bosib ketmasin.
let listSeq = 0
let detailSeq = 0
let countSeq = 0
// Foydalanuvchi amali (filtr, ochish, javob) — undan oldin ketgan fon so'rovi javobi tashlab yuboriladi.
let actionSeq = 0
let refreshing = false

export const useSupportRequestStore = defineStore('supportRequestStore', {
  state: () => ({
    organizations: [],
    orgLoading: false,
    orgError: false,
    list: [],
    total: 0,
    loading: false,
    listError: false,
    // Ko'rilgan, lekin javob berilmaganlar soni (tanlangan korxona bo'yicha); null — hali noma'lum.
    unansweredTotal: null,
    // Yangi kelgan sahifa / filtr natijasi — ro'yxat boshidan, animatsiya bilan chiqadi (fon yangilanishida o'zgarmaydi).
    listVersion: 0,
    // Sahifa ochilganda faqat korxonalar; murojaatlar korxona (yoki «Barchasi») tanlangach chiqadi.
    orgPicked: false,
    params: { page: 1, per_page: 20, search: '', status: 0, organization_id: null },

    // Tanlangan yozishma — xodimning user_id si.
    selectedId: null,
    detail: null,
    detailLoading: false,
    detailError: false,
    // Yozilayotgan javob har yozishma uchun alohida — boshqasiga adashib ketmasin.
    drafts: {},
    sendingId: null,

    templates: [],
    templatesLoading: false,
    templatesVisible: false,
    templateSaving: false,
    templateDeleting: false
  }),
  getters: {
    // Ro'yxatdagi keyingi javobsiz yozishma: joriydan pastdagisi, bo'lmasa boshidan.
    nextUnanswered(state) {
      const i = state.list.findIndex((v) => v.user_id === state.selectedId)
      return [...state.list.slice(i + 1), ...state.list.slice(0, Math.max(i, 0))].find(
        (v) => v.status !== SUPPORT_STATUS.answered
      )
    }
  },
  actions: {
    _organizations() {
      this.orgLoading = true
      this.orgError = false
      return $ApiService.supportRequestService
        ._organizations()
        .then((res) => {
          this.organizations = res.data.data
        })
        .catch(() => {
          this.orgError = true
        })
        .finally(() => {
          this.orgLoading = false
        })
    },
    listParams() {
      const { status, search, organization_id, ...page } = this.params
      return {
        ...page,
        // Bazada oʻ / gʻ «’» bilan — umumiy input formatlagichidagi kabi.
        search: search?.trim().replace(/([og])'/gi, '$1’') || undefined,
        status: status || undefined,
        organization_id: organization_id ?? undefined
      }
    },
    // API bu sonni alohida bermaydi — bitta qatorli so'rovning `total` idan olinadi.
    _unanswered() {
      const seq = ++countSeq
      const organization_id = this.params.organization_id ?? undefined
      return $ApiService.supportRequestService
        ._index({
          params: { page: 1, per_page: 1, status: SUPPORT_STATUS.viewed, organization_id },
          silentError: true
        })
        .then((res) => {
          if (seq === countSeq) this.unansweredTotal = res.data.data.total
        })
        .catch(() => {})
    },
    _index() {
      const seq = ++listSeq
      actionSeq++
      this.loading = true
      this.listError = false
      return $ApiService.supportRequestService
        ._index({ params: this.listParams() })
        .then((res) => {
          if (seq !== listSeq) return
          this.list = res.data.data.data
          this.total = res.data.data.total
          this.listVersion++
        })
        .catch(() => {
          if (seq === listSeq) this.listError = true
        })
        .finally(() => {
          if (seq === listSeq) this.loading = false
        })
    },
    // Fon rejimida yangilash: yuklanish belgisi, skroll, ochiq yozishma va qoralama javobga tegmaydi.
    async _refresh() {
      if (refreshing || this.loading || this.orgLoading || this.detailLoading || this.sendingId !== null) return
      refreshing = true
      const seq = actionSeq
      const id = this.detail ? this.selectedId : null
      const api = $ApiService.supportRequestService
      const [orgs, list, detail] = await Promise.allSettled([
        api._organizations({ silentError: true }),
        this.orgPicked ? api._index({ params: this.listParams(), silentError: true }) : Promise.reject(),
        id === null ? Promise.reject() : api._show({ id, silentError: true })
      ])
      refreshing = false
      if (seq !== actionSeq) return
      if (this.orgPicked) this._unanswered()

      if (orgs.status === 'fulfilled') {
        this.organizations = orgs.value.data.data
        this.orgError = false
      }
      if (list.status === 'fulfilled') {
        const { data, total } = list.value.data.data
        // Ro'yxat qisqarib, joriy sahifa bo'shab qoldi.
        if (!data.length && total && this.params.page > 1) return this.reload()
        this.list = this.keepSelected(data)
        this.total = total
        this.listError = false
      }
      if (detail.status === 'fulfilled') {
        this.detail = detail.value.data.data
        this.syncRow(this.detail)
      }
    },
    // «Yangi» tabida ochilgan murojaat «Ko'rildi» bo'lib filtrdan chiqadi — javob yozilayotganda qatori yo'qolmasin.
    keepSelected(rows) {
      const i = this.list.findIndex((v) => v.user_id === this.selectedId)
      if (i < 0 || rows.some((v) => v.user_id === this.selectedId)) return rows
      return [...rows.slice(0, i), this.list[i], ...rows.slice(i)]
    },
    reload() {
      this.params.page = 1
      return this._index()
    },
    // Sahifa har ochilganda birinchi bosqichdan boshlanadi.
    start() {
      listSeq++
      this.close()
      this.orgPicked = false
      this.list = []
      this.total = 0
      this.loading = false
      this.listError = false
      Object.assign(this.params, { page: 1, search: '', status: 0, organization_id: null })
      return this._organizations()
    },
    selectOrganization(id) {
      if (this.orgPicked && id === this.params.organization_id) return
      // Boshqa korxona tanlandi — ochiq yozishma unga tegishli emas (qoralama saqlanadi).
      if (id !== null) this.close()
      this.orgPicked = true
      this.params.organization_id = id
      this.unansweredTotal = null
      this._unanswered()
      this.reload()
    },
    open(id) {
      if (id === this.selectedId && this.detail) return
      actionSeq++
      this.selectedId = id
      this.detail = null
      this._show()
    },
    close() {
      detailSeq++
      actionSeq++
      this.selectedId = null
      this.detail = null
      this.detailLoading = false
    },
    _show() {
      const seq = ++detailSeq
      this.detailLoading = true
      this.detailError = false
      return $ApiService.supportRequestService
        ._show({ id: this.selectedId })
        .then((res) => {
          if (seq !== detailSeq) return
          this.detail = res.data.data
          this.syncRow(this.detail)
        })
        .catch(() => {
          if (seq === detailSeq) this.detailError = true
        })
        .finally(() => {
          if (seq === detailSeq) this.detailLoading = false
        })
    },
    // Ochilgan/javob berilgan murojaat ro'yxatda va korxona sanog'ida ham yangilanadi.
    syncRow({ user_id, status }) {
      const row = this.list.find((v) => v.user_id === user_id)
      if (!row) return
      // Ochilgan yozishmada yangi (ko'rilmagan) xabar qolmaydi.
      row.new_count = 0
      if (row.status === status) return
      if (row.status === SUPPORT_STATUS.new) {
        const org = this.organizations.find((v) => v.organization_id === row.organization_id)
        if (org?.new_count) org.new_count--
      }
      // Yo'ldagi eski son bosib ketmasin.
      countSeq++
      if (this.unansweredTotal !== null) {
        if (row.status === SUPPORT_STATUS.viewed) this.unansweredTotal--
        if (status === SUPPORT_STATUS.viewed) this.unansweredTotal++
      }
      row.status = status
      if (status === SUPPORT_STATUS.answered) row.waiting_since = null
    },
    _reply() {
      const id = this.selectedId
      const text = this.drafts[id]?.trim()
      if (!text || this.sendingId) return
      this.sendingId = id
      actionSeq++
      return $ApiService.supportRequestService
        // Ekranda ko'ringan oxirgi xabar: undan keyin kelgani javobsiz bo'lib qoladi.
        ._reply({ id, data: { text, last_request_id: this.detail?.last_request_id } })
        .then((res) => {
          delete this.drafts[id]
          this.syncRow(res.data.data)
          if (this.selectedId === id) this.detail = res.data.data
        })
        .catch(() => {})
        .finally(() => {
          this.sendingId = null
        })
    },

    _templates() {
      this.templatesLoading = true
      return $ApiService.supportRequestService
        ._templates()
        .then((res) => {
          this.templates = res.data.data
        })
        .catch(() => {})
        .finally(() => {
          this.templatesLoading = false
        })
    },
    _saveTemplate(id, data) {
      const api = $ApiService.supportRequestService
      this.templateSaving = true
      return (id ? api._updateTemplate({ id, data }) : api._createTemplate({ data }))
        .then(() => {
          this._templates()
          return true
        })
        .catch(() => false)
        .finally(() => {
          this.templateSaving = false
        })
    },
    _deleteTemplate(id) {
      this.templateDeleting = true
      return $ApiService.supportRequestService
        ._deleteTemplate({ id })
        .then(() => {
          this._templates()
          return true
        })
        .catch(() => false)
        .finally(() => {
          this.templateDeleting = false
        })
    }
  }
})
