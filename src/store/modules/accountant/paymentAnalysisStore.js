import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'
import { getOneMonthAgoYearMonth } from '@utils'

const { t } = i18n.global
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

// To'lov turlari bo'yicha asossiz to'lovlarni aniqlash — natijalar ro'yxati,
// Tahlil (1C oylik hisobotidan), whitelist yuklash/CRUD, qayta tahlil va Excel eksport.
export const usePaymentAnalysisStore = defineStore('paymentAnalysis', {
  state: () => ({
    // Sahifadagi asosiy ko'rinish tabi: 'analysis' (to'lov tahlili) | 'whitelist'
    // (imtiyozli xodimlar ro'yxati — to'liq sahifa).
    mainView: 'analysis',
    list: [],
    loading: false,
    totalItems: 0,
    // Sahifa filtri.
    params: {
      page: 1,
      per_page: 15,
      search: null,
      // organization_id — YAKKA org (analyze + whitelist amallari uchun; birinchi tanlangan).
      organization_id: null,
      // organizations — ko'p org (o'zi + bolalari subtree) ID massivi; list/export filtri.
      organizations: [],
      departments: [], // bo'lim id'lari (ichki bo'limlari bilan)
      year: null,
      month: null,
      paying_code: null
    },
    // Excelga eksportda faqat asossiz/qo'shimcha tekshiruvlarni chiqarish.
    onlyFlagged: false,
    exportLoading: false,
    analyzeLoading: false,
    // Whitelist yuklash modali.
    whitelistVisible: false,
    whitelistLoading: false,
    whitelistPayload: {
      file: [],
      organization_id: null,
      year: null,
      month: null,
      paying_code: null
    },
    // Yuklangan whitelist (imtiyozli xodimlar) ro'yxati — to'liq sahifa (tab).
    whitelistList: [],
    whitelistListLoading: false,
    whitelistListTotal: 0,
    whitelistListParams: {
      page: 1,
      per_page: 15,
      search: null,
      paying_code: null
    },
    // Imtiyozli xodimni whitelist'ga qo'lda qo'shish modali (summa yo'q).
    whitelistAddVisible: false,
    whitelistAddLoading: false,
    whitelistAddPayload: {
      worker_id: null,
      paying_code: null
    }
  }),
  actions: {
    // Natijalar ro'yxati (server paginatsiyasi).
    _index() {
      this.loading = true
      const params = {
        ...this.params,
        search: this.params.search?.trim() || undefined,
        // Ko'p org (subtree) tanlanganda — CSV; aks holda yakka organization_id.
        organizations: this.params.organizations?.length
          ? this.params.organizations.join(',')
          : undefined,
        organization_id: this.params.organizations?.length
          ? undefined
          : this.params.organization_id || undefined,
        departments: this.params.departments?.length
          ? this.params.departments.join(',')
          : undefined,
        paying_code: this.params.paying_code || undefined,
        only_flagged: this.onlyFlagged || undefined
      }
      $ApiService.accountantService
        ._paymentAnalysisIndex({ params })
        .then((res) => {
          const d = res.data.data ?? {}
          this.list = d.data ?? []
          this.totalItems = d.total ?? 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    // Filtr o'zgarganda — 1-sahifadan qayta yuklaymiz.
    _filter() {
      this.params.page = 1
      this._index()
    },
    // --- Whitelist yuklash (tasdiqlangan xodimlar) ---
    openWhitelist() {
      const fallback = getOneMonthAgoYearMonth()
      this.whitelistPayload = {
        file: [],
        organization_id: this.params.organization_id ?? null,
        year: this.params.year ?? fallback.year,
        month: this.params.month ?? fallback.month,
        paying_code: null
      }
      this.whitelistVisible = true
    },
    _uploadWhitelist() {
      this.whitelistLoading = true
      const data = new FormData()
      data.append('file', this.whitelistPayload.file[0].file)
      data.append('organization_id', this.whitelistPayload.organization_id)
      data.append('year', this.whitelistPayload.year)
      data.append('month', this.whitelistPayload.month)
      data.append('paying_code', this.whitelistPayload.paying_code)
      $ApiService.accountantService
        ._paymentWhitelistUpload({ data })
        .then(() => {
          $Toast.success(t('paymentAnalysis.toast.whitelistUploaded'))
          this.whitelistVisible = false
          this._whitelistIndex()
        })
        .catch(() => {})
        .finally(() => {
          this.whitelistLoading = false
        })
    },
    // --- Yuklangan whitelist (imtiyozli xodimlar) ro'yxati ---
    _whitelistIndex() {
      this.whitelistListLoading = true
      const params = {
        ...this.whitelistListParams,
        search: this.whitelistListParams.search?.trim() || undefined,
        paying_code: this.whitelistListParams.paying_code || undefined,
        organizations: this.params.organizations?.length
          ? this.params.organizations.join(',')
          : undefined,
        organization_id: this.params.organizations?.length
          ? undefined
          : this.params.organization_id || undefined,
        year: this.params.year || undefined,
        month: this.params.month || undefined
      }
      $ApiService.accountantService
        ._paymentWhitelistIndex({ params })
        .then((res) => {
          const d = res.data.data ?? {}
          this.whitelistList = d.data ?? []
          this.whitelistListTotal = d.total ?? 0
        })
        .finally(() => {
          this.whitelistListLoading = false
        })
    },
    // Whitelist filtri o'zgarganda — 1-sahifadan qayta yuklaymiz.
    _whitelistFilter() {
      this.whitelistListParams.page = 1
      this._whitelistIndex()
    },
    // --- Imtiyozli xodimni whitelist'ga qo'lda qo'shish (summa yo'q) ---
    openWhitelistAdd() {
      if (!this.params.organization_id || !this.params.year || !this.params.month) {
        $Alert.validation(t('paymentAnalysis.toast.requiredFilters'))
        return
      }
      this.whitelistAddPayload = {
        worker_id: null,
        paying_code: null
      }
      this.whitelistAddVisible = true
    },
    _addWhitelistRow() {
      if (!this.params.organization_id || !this.params.year || !this.params.month) {
        $Alert.validation(t('paymentAnalysis.toast.requiredFilters'))
        return
      }
      if (!this.whitelistAddPayload.worker_id) {
        $Alert.validation(t('paymentAnalysis.toast.requiredWorker'))
        return
      }
      if (!this.whitelistAddPayload.paying_code) {
        $Alert.validation(t('paymentAnalysis.toast.requiredPayingCode'))
        return
      }
      this.whitelistAddLoading = true
      const data = {
        organization_id: this.params.organization_id,
        year: this.params.year,
        month: this.params.month,
        worker_id: this.whitelistAddPayload.worker_id,
        paying_code: this.whitelistAddPayload.paying_code
      }
      $ApiService.accountantService
        ._paymentWhitelistAddRow({ data })
        .then(() => {
          $Toast.success(t('paymentAnalysis.toast.added'))
          this.whitelistAddVisible = false
          this._whitelistIndex()
        })
        .catch(() => {})
        .finally(() => {
          this.whitelistAddLoading = false
        })
    },
    _removeWhitelistRow(id) {
      $ApiService.accountantService
        ._paymentWhitelistRemove({ id })
        .then(() => {
          $Toast.success(t('paymentAnalysis.toast.deleted'))
          this._whitelistIndex()
        })
        .catch(() => {})
    },
    // --- Qoidalar dvigatelini qayta ishga tushirish ---
    _analyze() {
      if (!this.params.organization_id || !this.params.year || !this.params.month) {
        $Alert.validation(t('paymentAnalysis.toast.requiredFilters'))
        return
      }
      this.analyzeLoading = true
      const data = {
        organization_id: this.params.organization_id,
        year: this.params.year,
        month: this.params.month
      }
      $ApiService.accountantService
        ._paymentAnalysisAnalyze({ data })
        .then(() => {
          $Toast.success(t('paymentAnalysis.toast.analyzed'))
          this._index()
        })
        .catch(() => {})
        .finally(() => {
          this.analyzeLoading = false
        })
    },
    // --- Excelga yuklash (blob) ---
    _export() {
      this.exportLoading = true
      const y = this.params.year
      const m = this.params.month
      const params = {
        organizations: this.params.organizations?.length
          ? this.params.organizations.join(',')
          : undefined,
        organization_id: this.params.organizations?.length
          ? undefined
          : this.params.organization_id || undefined,
        departments: this.params.departments?.length
          ? this.params.departments.join(',')
          : undefined,
        paying_code: this.params.paying_code || undefined,
        year: y || undefined,
        month: m || undefined,
        only_flagged: this.onlyFlagged || undefined
      }
      const name = y && m ? `tolov-tahlili-${y}-${m}.xlsx` : 'tolov-tahlili.xlsx'
      $ApiService.accountantService
        ._paymentAnalysisExport({ params })
        .then((res) => {
          Utils.blobFileDownload(res.data, XLSX_MIME, name)
        })
        .catch(() => {
          $Toast.error(t('content.error'))
        })
        .finally(() => {
          this.exportLoading = false
        })
    }
  }
})
