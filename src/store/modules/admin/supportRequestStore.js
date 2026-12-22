import { defineStore } from 'pinia'

export const SUPPORT_STATUS = { new: 1, viewed: 2, answered: 3 }

// Kechikkan eski javob yangisini bosib ketmasin.
let listSeq = 0
let detailSeq = 0

export const useSupportRequestStore = defineStore('supportRequestStore', {
  state: () => ({
    organizations: [],
    orgLoading: false,
    list: [],
    total: 0,
    loading: false,
    listError: false,
    params: { page: 1, per_page: 20, search: '', status: 0, organization_id: null },

    selectedId: null,
    detail: null,
    detailLoading: false,
    detailError: false,
    // Yozilayotgan javob har murojaat uchun alohida — boshqasiga adashib ketmasin.
    drafts: {},
    sendingId: null,

    templates: [],
    templatesLoading: false,
    templatesVisible: false,
    templateSaving: false,
    templateDeleting: false
  }),
  actions: {
    _organizations() {
      this.orgLoading = true
      return $ApiService.supportRequestService
        ._organizations()
        .then((res) => {
          this.organizations = res.data.data
        })
        .catch(() => {})
        .finally(() => {
          this.orgLoading = false
        })
    },
    _index() {
      const seq = ++listSeq
      const { status, search, organization_id, ...page } = this.params
      this.loading = true
      this.listError = false
      return $ApiService.supportRequestService
        ._index({
          params: {
            ...page,
            search: search?.trim() || undefined,
            status: status || undefined,
            organization_id: organization_id ?? undefined
          }
        })
        .then((res) => {
          if (seq !== listSeq) return
          this.list = res.data.data.data
          this.total = res.data.data.total
        })
        .catch(() => {
          if (seq === listSeq) this.listError = true
        })
        .finally(() => {
          if (seq === listSeq) this.loading = false
        })
    },
    reload() {
      this.params.page = 1
      return this._index()
    },
    selectOrganization(id) {
      this.params.organization_id = id
      this.reload()
    },
    open(id) {
      this.selectedId = id
      this.detail = null
      this._show()
    },
    close() {
      detailSeq++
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
    syncRow({ id, status }) {
      const row = this.list.find((v) => v.id === id)
      if (!row || row.status === status) return
      if (row.status === SUPPORT_STATUS.new) {
        const org = this.organizations.find((v) => v.organization_id === row.organization_id)
        if (org?.new_count) org.new_count--
      }
      row.status = status
    },
    _reply() {
      const id = this.selectedId
      const text = this.drafts[id]?.trim()
      if (!text || this.sendingId) return
      this.sendingId = id
      return $ApiService.supportRequestService
        ._reply({ id, data: { text } })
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
