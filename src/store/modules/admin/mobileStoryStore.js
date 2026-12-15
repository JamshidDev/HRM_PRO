import { defineStore } from 'pinia'
import { generateUUIDKey, MAX_UPLOAD_SIZE } from '@/utils/index.js'
import { detectStoryFit, guessUploadFit, prepareStorySlide } from '@/utils/storySlideFit.js'
import i18n from '@/i18n/index.js'

// Shu seansda yuklangan asl fayllar (slayd id → File): joylashuv o'zgarsa rasm qayta tanlanmasdan qayta tayyorlanadi.
const originals = new Map()

const { t } = i18n.global

const makeLang = () => ({ uz: null, ru: null, en: null })

// {uz,ru,en} -> faqat to'ldirilganlar; hech biri bo'lmasa null (backend jsonb).
const cleanLang = (obj) => {
  const out = {}
  if (obj?.uz) out.uz = obj.uz
  if (obj?.ru) out.ru = obj.ru
  if (obj?.en) out.en = obj.en
  return Object.keys(out).length ? out : null
}

// Yangisi oldin: yaratilgan vaqti, bo'lmasa id bo'yicha (kattasi = yangisi).
const storyTime = (v) => Date.parse(v?.created_at ?? v?.published_at ?? '') || 0
const newestFirst = (a, b) => storyTime(b) - storyTime(a) || (Number(b.id) || 0) - (Number(a.id) || 0)

const emptyPayload = () => ({
  title: makeLang(),
  subtitle: makeLang(),
  action_type: null,
  status: 2, // 1=qoralama, 2=chop etilgan
  published_at: null,
  sort: 1
})

export const useMobileStoryStore = defineStore('mobileStory', {
  state: () => ({
    // ── ro'yxat ──
    list: [],
    loading: false,
    deleteLoading: false,
    elementId: null,
    totalItems: 0,
    params: { page: 1, per_page: 10, search: null },

    // ── form modal ──
    visible: false,
    visibleType: true, // true = yaratish, false = tahrirlash
    detailLoading: false,
    saveLoading: false,
    payload: emptyPayload(),
    slides: [], // {id, media_type, url, sort, fit}
    // Create rejimida — story hali yaratilmagani uchun slaydlar lokal to'planadi
    // ({id, media_type, url: objectURL, file, pending: true}) va saqlashda yuklanadi.
    pendingSlides: [],
    viewsCount: 0,
    slideUploading: false,
    slideDeletingId: null,
    slideReplacingId: null
  }),
  getters: {
    // Preview/overlay matni — joriy interfeys tili, bo'lmasa uz.
    previewTitle: (s) => s.payload.title?.[i18n.global.locale] || s.payload.title?.uz || null,
    previewSubtitle: (s) => s.payload.subtitle?.[i18n.global.locale] || s.payload.subtitle?.uz || null,
    // Lenta va preview shu ro'yxatni ko'rsatadi: yuklangan slaydlar yoki (create) lokal tanlanganlar.
    displaySlides: (s) => (s.slides.length ? s.slides : s.pendingSlides)
  },
  actions: {
    // ── LIST ──
    _index() {
      this.loading = true
      $ApiService.mobileStoryService
        ._index({ params: this.params })
        .then((res) => {
          // Server «yangisi oldin» beradi; bu — sahifa ichidagi zaxira saralash.
          this.list = [...(res.data.data.data ?? [])].sort(newestFirst)
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          this.loading = false
        })
    },

    _delete(id) {
      this.deleteLoading = true
      this.elementId = id
      $ApiService.mobileStoryService
        ._delete({ id })
        .then(() => this._index())
        .finally(() => {
          this.deleteLoading = false
        })
    },

    // ── FORM MODAL (create + edit) ──
    openVisible(data) {
      this.visible = data
      if (!data) this.resetForm()
    },

    _openCreate() {
      this.resetForm()
      this.visibleType = true
      this.visible = true
    },

    _openEdit(id) {
      this.resetForm()
      this.visibleType = false
      this.visible = true
      this._show(id)
    },

    resetForm() {
      this.elementId = null
      this.payload = emptyPayload()
      this.slides = []
      this._clearPendingSlides()
      this.viewsCount = 0
    },

    // Create rejimida slaydni lokal to'plash (server'ga saqlash paytida ketadi).
    // Boshlang'ich vebdagi joylashuv (`fit`) rasmdan taxmin qilinadi: aniq Figma o'lchami → 'design', qolgani → 'full'.
    async _addPendingSlide(file) {
      const isVideo = (file.type ?? '').startsWith('video/')
      // Rasm keyinchalik siqiladi, videoni brauzerda siqib bo'lmaydi — darhol tekshiramiz.
      if (isVideo && file.size > MAX_UPLOAD_SIZE) {
        $Alert.validation(t('mobileStoryPage.form.fileTooLarge'))
        return
      }
      const fit = await guessUploadFit(file)
      this.pendingSlides.push({
        id: generateUUIDKey(),
        media_type: isVideo ? 'video' : 'image',
        url: URL.createObjectURL(file),
        file,
        fit,
        pending: true
      })
    },

    _removePendingSlide(id) {
      const slide = this.pendingSlides.find((s) => s.id === id)
      if (slide) URL.revokeObjectURL(slide.url)
      this.pendingSlides = this.pendingSlides.filter((s) => s.id !== id)
    },

    _clearPendingSlides() {
      this.pendingSlides.forEach((s) => URL.revokeObjectURL(s.url))
      this.pendingSlides = []
    },

    // Edit rejimi: story + slaydlarni (preview URL bilan) yuklaydi.
    _show(id) {
      this.detailLoading = true
      return $ApiService.mobileStoryService
        ._show({ id })
        .then((res) => {
          const d = res.data.data
          this.elementId = d.id
          this.payload = {
            title: { uz: d.title?.uz ?? null, ru: d.title?.ru ?? null, en: d.title?.en ?? null },
            subtitle: {
              uz: d.subtitle?.uz ?? null,
              ru: d.subtitle?.ru ?? null,
              en: d.subtitle?.en ?? null
            },
            action_type: d.action_type,
            status: d.status,
            published_at: d.published_at,
            sort: d.sort
          }
          this.viewsCount = d.views_count ?? 0
          this.slides = (d.slides ?? []).map((s) => ({
            id: s.id,
            media_type: s.media_type,
            url: s.url,
            sort: s.sort,
            fit: s.fit ?? null
          }))
        })
        .finally(() => {
          this.detailLoading = false
        })
    },

    _buildData() {
      return {
        title: cleanLang(this.payload.title),
        subtitle: cleanLang(this.payload.subtitle),
        action_type: this.payload.action_type || undefined,
        status: this.payload.status,
        // Kelajak sana — story shu vaqtgacha ommaviy ro'yxatda chiqmaydi.
        published_at: this.payload.published_at || undefined,
        sort: this.payload.sort ?? 1
      }
    },

    // Yangi story yaratiladi → lokal to'plangan slaydlar ketma-ket yuklanadi → modal yopiladi.
    async _create() {
      this.saveLoading = true
      try {
        const res = await $ApiService.mobileStoryService._create({ data: this._buildData() })
        this.elementId = res.data.data.id

        const pending = [...this.pendingSlides]
        this._clearPendingSlides()
        for (const slide of pending) await this._addSlide(slide.file, slide.fit)

        this.openVisible(false)
        this._index()
      } finally {
        this.saveLoading = false
      }
    },

    // Mavjud story maydonlarini saqlash.
    _update() {
      this.saveLoading = true
      return $ApiService.mobileStoryService
        ._update({ id: this.elementId, data: this._buildData() })
        .then(() => {
          this.openVisible(false)
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },

    // Rasm tanlangan joylashuv o'lchamiga keltiriladi (`utils/storySlideFit.js`: maket 804×1748 / to'liq eni 1080) —
    // vebdagi ko'ruvchi joylashuvni shu o'lchamdan biladi, backend maydoni kerak emas. Video tegilmaydi.
    // Limitdan katta bo'lsa null — yuborilmaydi.
    async _prepareSlideFile(file, fit = 'full') {
      let prepared
      try {
        // ~1 MB ga intiladi (avvalgi siqish bilan bir xil), 4 MB — qat'iy chegara pastda.
        prepared = await prepareStorySlide(file, fit, 1024 * 1024)
      } catch (error) {
        // Brauzer rasmni o'qiy olmadi — avvalgidek asl fayl ketadi (joylashuv o'lchamdan taxmin qilinadi).
        console.error('Story rasmini tayyorlashda xatolik:', error)
        prepared = file
      }
      if (prepared.size > MAX_UPLOAD_SIZE) {
        $Alert.validation(t('mobileStoryPage.form.fileTooLarge'))
        return null
      }
      return prepared
    },

    // Slayd qo'shish — darhol yuklanadi, natija (preview URL bilan) ro'yxatga qo'shiladi.
    // `fit` berilmasa — rasmdan taxmin (aniq Figma o'lchami → maket, qolgani → to'liq).
    async _addSlide(file, fit) {
      this.slideUploading = true
      try {
        const mediaType = (file.type ?? '').startsWith('video/') ? 'video' : 'image'
        if (mediaType === 'image' && !fit) fit = await guessUploadFit(file)
        const prepared = await this._prepareSlideFile(file, fit)
        if (!prepared) return

        const fd = new FormData()
        fd.append('file', prepared)
        fd.append('media_type', mediaType)
        fd.append('sort', this.slides.length + 1)
        const res = await $ApiService.mobileStoryService._createSlide({ id: this.elementId, data: fd })
        const s = res.data.data
        if (mediaType === 'image') originals.set(s.id, file)
        this.slides.push({ id: s.id, media_type: s.media_type, url: s.url, sort: s.sort, fit: mediaType === 'image' ? fit : null })
      } finally {
        this.slideUploading = false
      }
    },

    // Slayd media'sini almashtirish — darhol; ro'yxatdagi slaydni yangilaydi (id saqlanadi).
    async _replaceSlide(slideId, file, fit = 'full') {
      this.slideUploading = true
      this.slideReplacingId = slideId
      try {
        const mediaType = (file.type ?? '').startsWith('video/') ? 'video' : 'image'
        const prepared = await this._prepareSlideFile(file, fit)
        if (!prepared) return

        const fd = new FormData()
        fd.append('file', prepared)
        fd.append('media_type', mediaType)
        const res = await $ApiService.mobileStoryService._replaceSlide({ slideId, data: fd })
        const s = res.data.data
        const idx = this.slides.findIndex((x) => x.id === slideId)
        if (mediaType === 'image') originals.set(s.id, file)
        if (idx !== -1) {
          this.slides[idx] = { id: s.id, media_type: s.media_type, url: s.url, sort: s.sort, fit: mediaType === 'image' ? fit : null }
        }
      } finally {
        this.slideUploading = false
        this.slideReplacingId = null
      }
    },

    // Yuklangan eski slaydning joylashuvi rasm o'lchamidan aniqlanadi (tile rasmi yuklanganda).
    _noteSlideFit(slideId, w, h) {
      const slide = this.slides.find((s) => s.id === slideId)
      if (slide && !slide.fit && slide.media_type === 'image') slide.fit = detectStoryFit(w, h)
    },

    /**
     * Bitta slayd joylashuvini o'zgartirish (har rasm o'ziniki — bir story'da ikkalasi bo'lishi mumkin).
     * Lokal slayd — darhol (saqlashda shu o'lchamga keltiriladi). Yuklangan slayd — joylashuv rasm o'lchamida, shuning
     * uchun rasm qayta tayyorlanib almashtiriladi: asl fayl shu seansda bo'lsa o'shandan, bo'lmasa serverdagi rasmdan.
     * Ikkalasi ham bo'lmasa `false` — sahifa faylni qayta tanlashni so'raydi.
     */
    async _changeSlideFit(slideId, fit) {
      const pending = this.pendingSlides.find((s) => s.id === slideId)
      if (pending) {
        pending.fit = fit
        return true
      }
      const slide = this.slides.find((s) => s.id === slideId)
      if (!slide || slide.fit === fit) return true
      let file = originals.get(slideId)
      if (!file) {
        try {
          const blob = await fetch(slide.url).then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
          if (!blob.type.startsWith('image/')) return false
          file = new File([blob], `slide-${slideId}.${blob.type.split('/')[1] || 'png'}`, { type: blob.type })
        } catch {
          return false
        }
      }
      await this._replaceSlide(slideId, file, fit)
      return true
    },

    // Slayd o'chirish — darhol.
    _deleteSlide(slideId) {
      this.slideDeletingId = slideId
      return $ApiService.mobileStoryService
        ._removeSlide({ id: slideId })
        .then(() => {
          this.slides = this.slides.filter((s) => s.id !== slideId)
        })
        .finally(() => {
          this.slideDeletingId = null
        })
    }
  }
})
