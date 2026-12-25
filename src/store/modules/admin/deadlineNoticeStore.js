import { defineStore } from 'pinia'
import { fromIso, toIso } from '@/utils/deadlineNotices.js'

const REFRESH_MS = 5 * 60 * 1000

const emptyPayload = () => ({
  text: { uz: '', uz_kr: '', ru: '', en: '' },
  start_at: null,
  end_at: null,
  expired_days: 1,
  is_active: true
})

const toData = ({ text, start_at, end_at, expired_days, is_active }) => ({
  text,
  start_at,
  end_at,
  expired_days,
  is_active
})

export const useDeadlineNoticeStore = defineStore('deadlineNoticeStore', {
  state: () => ({
    // Panel uchun amaldagi muddatlar
    visibleList: [],
    loadedAt: 0,
    // Admin sahifasi
    list: [],
    loading: false,
    saveLoading: false,
    togglingId: null,
    visible: false,
    elementId: null,
    payload: emptyPayload()
  }),
  actions: {
    _loadVisible() {
      this.loadedAt = Date.now()
      return $ApiService.deadlineNoticeService
        ._visible()
        .then((res) => (this.visibleList = res.data.data))
        .catch(() => {})
    },
    // Uzoq ochiq turgan sahifa admin o'zgartirgan muddatni ham ko'rsin.
    refreshVisible() {
      if (Date.now() - this.loadedAt > REFRESH_MS) this._loadVisible()
    },
    _index(silent = false) {
      this.loading = !silent
      return $ApiService.deadlineNoticeService
        ._index()
        .then((res) => (this.list = res.data.data))
        .finally(() => (this.loading = false))
    },
    reload(silent = false) {
      return Promise.all([this._index(silent), this._loadVisible()])
    },
    _save() {
      this.saveLoading = true
      const p = this.payload
      const data = { ...toData(p), start_at: toIso(p.start_at), end_at: toIso(p.end_at) }
      const service = $ApiService.deadlineNoticeService
      const request = this.elementId
        ? service._update({ id: this.elementId, data })
        : service._create({ data })
      return request
        .then(() => {
          this.visible = false
          return this.reload()
        })
        .finally(() => (this.saveLoading = false))
    },
    _toggle(item) {
      this.togglingId = item.id
      return $ApiService.deadlineNoticeService
        ._update({ id: item.id, data: { ...toData(item), is_active: !item.is_active } })
        .then(() => this.reload(true))
        .catch(() => {})
        .finally(() => (this.togglingId = null))
    },
    _delete(item) {
      return $ApiService.deadlineNoticeService._delete({ id: item.id }).then(() => this.reload())
    },
    openCreate() {
      this.elementId = null
      this.payload = emptyPayload()
      this.visible = true
    },
    openEdit(item) {
      this.elementId = item.id
      this.payload = {
        ...toData(item),
        text: { ...emptyPayload().text, ...item.text },
        start_at: fromIso(item.start_at),
        end_at: fromIso(item.end_at)
      }
      this.visible = true
    }
  }
})
