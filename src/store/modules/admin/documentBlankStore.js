import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'

const { t } = i18n.global

/**
 * «Blankalar» tabi — har bir korxona hujjatlari tepasidagi blanka (bitta standart o'lcham, 654×87).
 * Ikki turi bor: 'text' — standart shablonga 2 qator matn, 'image' — tayyor blanka rasmi.
 * Saqlangan blanka shu korxonaning keyingi buyruq / shartnoma / qo'shimcha kelishuv / arizalariga qo'llanadi.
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
    initial: null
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
        organizations: this.params.organizations.map((o) => o.id)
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

    async _uploadImage() {
      const file = new File([this.form.image_new.blob], 'blank.png', { type: 'image/png' })
      const form = new FormData()
      form.append('file', file)
      const res = await $ApiService.documentBlankService._uploadImage({ data: form })
      return res.data.data.url
    },

    async _save() {
      this.saving = true
      try {
        const isImage = this.form.mode === 'image'
        // Rasm avval yuklanadi; yuklanmasa blanka saqlanmaydi.
        const imageUrl =
          isImage && this.form.image_new ? await this._uploadImage() : this.form.image_url
        // Ikkala turdagi ma'lumot ham yuboriladi — turi almashtirilsa, ikkinchisi yo'qolmasin.
        const data = {
          mode: this.form.mode,
          title: this.form.title.trim(),
          subtitle: this.form.subtitle.trim(),
          image_url: imageUrl
        }
        await $ApiService.documentBlankService._update({
          organizationId: this.form.organization_id,
          data
        })
        $Toast.success(t('documentsMenu.blanks.saved'))
        this.visible = false
        await this._index()
      } finally {
        this.saving = false
      }
    }
  }
})
