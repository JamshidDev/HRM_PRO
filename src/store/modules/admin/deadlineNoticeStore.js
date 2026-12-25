import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import { BUILTIN_NOTICES, fromIso, toIso } from '@/utils/deadlineNotices.js'

const emptyPayload = () => ({
  text: { uz: '', uz_kr: '', ru: '', en: '' },
  start_at: null,
  end_at: null,
  expired_days: 3,
  lock: null,
  is_active: true
})

export const useDeadlineNoticeStore = defineStore('deadlineNoticeStore', {
  state: () => ({
    list: BUILTIN_NOTICES,
    loading: false,
    saveLoading: false,
    visible: false,
    elementId: null,
    payload: emptyPayload()
  }),
  actions: {
    _index() {
      this.loading = true
      return $ApiService.deadlineNoticeService
        ._index()
        .then((list) => (this.list = list))
        .finally(() => (this.loading = false))
    },
    _save() {
      this.saveLoading = true
      const p = this.payload
      const text = Object.fromEntries(
        Object.entries(p.text)
          .map(([k, v]) => [k, v?.trim()])
          .filter(([, v]) => v)
      )
      const data = { ...p, text, start_at: toIso(p.start_at), end_at: toIso(p.end_at) }
      const service = $ApiService.deadlineNoticeService
      const request = this.elementId
        ? service._update({ id: this.elementId, data })
        : service._create({ data })
      return request
        .then(() => {
          this.visible = false
          $Toast.success(i18n.global.t('deadlineNotices.saved'))
          return this._index()
        })
        .finally(() => (this.saveLoading = false))
    },
    _toggle(item) {
      return $ApiService.deadlineNoticeService
        ._update({ id: item.id, data: { is_active: !item.is_active } })
        .then(() => this._index())
    },
    _delete(item) {
      return $ApiService.deadlineNoticeService._delete({ id: item.id }).then(() => this._index())
    },
    openCreate() {
      this.elementId = null
      this.payload = emptyPayload()
      this.visible = true
    },
    openEdit(item) {
      this.elementId = item.id
      this.payload = {
        text: { ...emptyPayload().text, ...item.text },
        start_at: fromIso(item.start_at),
        end_at: fromIso(item.end_at),
        expired_days: item.expired_days,
        lock: item.lock,
        is_active: item.is_active
      }
      this.visible = true
    }
  }
})
