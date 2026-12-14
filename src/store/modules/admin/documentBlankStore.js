import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import { renderBlankPng } from '@/pages/admin/documentTemplate/blankRender.js'

const { t } = i18n.global

/**
 * «Blankalar» tabi — har bir korxona buyruqlari tepasidagi blanka (`${photo}`, bitta standart o'lcham, 654×87).
 * Ikki turi bor: 'text' — standart shablonga 2 qator matn, 'image' — tayyor blanka rasmi.
 * Ikkala holatda ham backend'ga TAYYOR PNG (1962×261) ketadi — uni frontend chizadi (`blankRender.js` / `blankImage.js`),
 * backend faqat saqlab buyruqqa qo'yadi. Saqlangan blanka shu korxonaning keyingi buyruqlariga qo'llanadi, eskilari o'zgarmaydi.
 * Qator: { organization {id, name, parent_name}, source: custom | legacy | default, mode, title, subtitle, image_url, is_filled,
 * updated_at, updated_by }.
 */
export const useDocumentBlankStore = defineStore('documentBlankStore', {
  state: () => ({
    list: [],
    total: 0,
    loading: false,
    params: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      // null | 'filled' | 'empty'
      status: null
    },
    filterStructureCheck: [],

    // Tahrir oynasi
    visible: false,
    saving: false,
    formKey: 0,
    form: {
      organization_id: null,
      organization_name: '',
      parent_name: '',
      // 'text' | 'image'
      mode: 'text',
      title: '',
      subtitle: '',
      // Saqlangan blanka rasmi URL'i
      image_url: null,
      // Yangi tanlangan, standart o'lchamga moslangan rasm (blankImage.js natijasi) — saqlashda yuklanadi
      image_new: null
    },
    // Oyna ochilgandagi qiymatlar — o'zgarish bo'lmasa «Saqlash» nofaol
    initial: null,
    // «Standartga qaytarish» ketayotgan korxona id'si
    resettingId: null
  }),

  getters: {
    dirty: (state) => {
      const f = state.form
      const i = state.initial
      if (!i) return false
      if (f.mode !== i.mode) return true
      if (f.mode === 'image') return Boolean(f.image_new) || f.image_url !== i.image_url
      return f.title.trim() !== i.title.trim() || f.subtitle.trim() !== i.subtitle.trim()
    },
    // Ko'rinishdagi rasm: yangi tanlangani, bo'lmasa saqlangani
    shownImage: (state) => state.form.image_new?.url ?? state.form.image_url
  },

  actions: {
    async _index() {
      this.loading = true
      const params = {
        ...this.params,
        // Kontrakt: vergul bilan («94,103»), boshqa sahifalardagidek; bo'sh bo'lsa yuborilmaydi.
        organizations: this.params.organizations.map((o) => o.id).join(',') || undefined,
        status: this.params.status || undefined,
        search: this.params.search || undefined
      }
      try {
        const res = await $ApiService.documentBlankService._index({ params })
        // Jadval qator kaliti — korxona id'si (bitta korxonada bitta blanka).
        this.list = (res.data.data.data ?? []).map((r) => ({ ...r, id: r.organization.id }))
        this.total = res.data.data.total ?? 0
      } finally {
        this.loading = false
      }
    },

    openEdit(row) {
      // Oldingi oynada tanlanib saqlanmagan rasm xotiradan bo'shatiladi.
      this.setImage(null)
      this.form = {
        organization_id: row.organization.id,
        organization_name: row.organization.name,
        parent_name: row.organization.parent_name ?? '',
        mode: row.mode === 'image' ? 'image' : 'text',
        title: row.title ?? '',
        subtitle: row.subtitle ?? '',
        image_url: row.image_url ?? null,
        image_new: null
      }
      this.initial = {
        mode: this.form.mode,
        title: this.form.title,
        subtitle: this.form.subtitle,
        image_url: this.form.image_url
      }
      // Forma har ochilishda qayta quriladi — eski xato/holat qolmasin.
      this.formKey++
      this.visible = true
    },

    // Yangi rasm tanlandi — eski tanlov xotiradan bo'shatiladi.
    setImage(prepared) {
      if (this.form.image_new) URL.revokeObjectURL(this.form.image_new.url)
      this.form.image_new = prepared
    },

    // Rasmni olib tashlash (yangi tanlov ham, saqlangani ham)
    removeImage() {
      this.setImage(null)
      this.form.image_url = null
    },

    // Yuboriladigan tayyor PNG: matn — shablonga chizilgani, rasm — yangi tanlangan (allaqachon 1962×261 ga moslangan).
    async _buildFile() {
      if (this.form.mode === 'image') {
        if (!this.form.image_new) throw new Error('blank image missing')
        return new File([this.form.image_new.blob], 'blank.png', { type: 'image/png' })
      }
      const blob = await renderBlankPng({ title: this.form.title, subtitle: this.form.subtitle })
      return new File([blob], 'blank.png', { type: 'image/png' })
    },

    async _save() {
      this.saving = true
      try {
        const form = new FormData()
        form.append('mode', this.form.mode)
        // Matnlar faqat keyin qayta tahrirlash uchun saqlanadi; rasm rejimida bo'sh bo'lsa yuborilmaydi.
        const title = this.form.title.trim()
        const subtitle = this.form.subtitle.trim()
        if (title) form.append('title', title)
        if (subtitle) form.append('subtitle', subtitle)
        form.append('file', await this._buildFile())
        await $ApiService.documentBlankService._save({ organizationId: this.form.organization_id, data: form })
        $Toast.success(t('documentsMenu.blanks.saved'))
        this.visible = false
        await this._index()
      } finally {
        this.saving = false
      }
    },

    // Standart blankaga qaytarish — keyingi buyruqlar standart blanka bilan chiqadi.
    async _reset(row) {
      this.resettingId = row.organization.id
      try {
        await $ApiService.documentBlankService._reset({ organizationId: row.organization.id })
        $Toast.success(t('documentsMenu.blanks.resetDone'))
        await this._index()
      } finally {
        this.resettingId = null
      }
    }
  }
})
