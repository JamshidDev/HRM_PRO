import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'

const { t } = i18n.global

const FIELDS = [
  'backdate_days',
  'sign_deadline_days',
  'electronic_prefix',
  'effective_grace_days',
  'effective_future_months',
  'org_transfer_max_workers',
  'aid_agreement_max_workers',
  'period_lock_enabled'
]

// Hujjat sozlamalari (barcha korxonalar uchun bitta): sana/imzo muddatlari, elektron raqam prefiksi, xodimlar soni chegaralari.
export const useDocumentSettingsStore = defineStore('documentSettingsStore', {
  state: () => ({
    loading: false,
    saving: false,
    loaded: null,
    form: {
      backdate_days: 7,
      sign_deadline_days: 3,
      electronic_prefix: 'UTY',
      effective_grace_days: 5,
      effective_future_months: 1,
      org_transfer_max_workers: 50,
      aid_agreement_max_workers: 30,
      period_lock_enabled: false
    }
  }),

  getters: {
    dirty: (state) => !!state.loaded && FIELDS.some((k) => state.form[k] !== state.loaded[k])
  },

  actions: {
    _apply(data) {
      this.loaded = data
      this.form = Object.fromEntries(FIELDS.map((k) => [k, data[k]]))
    },

    async _show() {
      this.loading = true
      try {
        const res = await $ApiService.documentSettingsService._show()
        this._apply(res.data.data)
      } finally {
        this.loading = false
      }
    },

    async _save() {
      this.saving = true
      try {
        const res = await $ApiService.documentSettingsService._update({ data: { ...this.form } })
        this._apply(res.data.data)
        $Toast.success(t('documentSettings.saved'))
        return true
      } catch {
        // Xabarni axios interceptor ko'rsatadi.
        return false
      } finally {
        this.saving = false
      }
    }
  }
})
