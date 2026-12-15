import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'
const { t } = i18n.global
export const usePositionStore = defineStore('positionStore', {
  state: () => ({
    list: [],
    loading: false,
    saveLoading: false,
    deleteLoading: false,
    downloadLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    totalItems: 0,
    allCountryList: [],
    allLoading: false,
    payload: {
      name: null,
      name_ru: null,
      name_en: null,
      classification_index: null,
      classification_code: null
    },
    headerLang: 'uz',
    params: {
      page: 1,
      per_page: 15,
      search: null
    }
  }),
  actions: {
    _index() {
      this.loading = true
      $ApiService.positionService
        ._index({ params: this.params })
        .then((res) => {
          this.list = res.data.data.data.map((v) => ({
            ...v,
            uz: v.name,
            ru: v.name_ru,
            en: v.name_en
          }))
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          this.loading = false
        })
    },
    _create() {
      this.saveLoading = true
      let data = { ...this.payload }
      $ApiService.positionService
        ._create({ data })
        .then((res) => {
          this.visible = false
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _update() {
      this.saveLoading = true
      let data = { ...this.payload }
      $ApiService.positionService
        ._update({ data, id: this.elementId })
        .then((res) => {
          this.visible = false
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _delete() {
      this.deleteLoading = true
      $ApiService.positionService
        ._delete({ id: this.elementId })
        .then((res) => {
          this._index()
        })
        .finally(() => {
          this.deleteLoading = false
        })
    },
    _getCountryList() {
      this.allLoading = true
      $ApiService.countryService
        ._index({
          params: {
            page: 1,
            per_page: 1000
          }
        })
        .then((res) => {
          this.allCountryList = res.data.data.data
        })
        .finally(() => {
          this.allLoading = false
        })
    },
    // Lavozimlarni Excelga yuklab olish (lavozim id/nomi + tashkilot id/nomi).
    _download() {
      this.downloadLoading = true
      const XLSX_MIME =
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      $ApiService.positionService
        ._export({ params: { search: this.params.search || undefined } })
        .then(async (res) => {
          const blob = res?.data
          // Biznes-xato HTTP 200 + JSON (blob JSON bo'lsa — xato, fayl emas).
          if (blob && blob.type && blob.type.includes('application/json')) {
            let msg = t('content.error')
            try {
              const parsed = JSON.parse(await blob.text())
              if (typeof parsed?.message === 'string') msg = parsed.message
            } catch {
              // JSON emas — standart xato
            }
            $Toast.error(msg)
            return
          }
          Utils.blobFileDownload(blob, XLSX_MIME, 'lavozimlar.xlsx')
        })
        .catch(() => {
          $Toast.error(t('content.error'))
        })
        .finally(() => {
          this.downloadLoading = false
        })
    },
    openVisible(data) {
      this.visible = data
    },
    resetForm() {
      this.elementId = null
      this.payload.name = null
      this.payload.name_ru = null
      this.payload.name_en = null
      this.payload.classification_index = null
      this.payload.classification_code = null
    }
  }
})
