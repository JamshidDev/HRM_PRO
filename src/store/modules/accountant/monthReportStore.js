import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'
import { AppPaths, getOneMonthAgoYearMonth } from '@/utils/index.js'
import router from '@/router/index.js'

export const useMonthReportStore = defineStore('monthReportStore', {
  state: () => ({
    list: [],
    loading: false,
    showLoading: false,
    deleteLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    // 1C'dan bitta xodimni qayta tortish — ishlab turgan statement id (tugma loading).
    repullId: null,
    // Bosilgan qatorning korxonasi (organization_id) — karusel shu org kareshogidan
    // ochilsin (bir xil PINFL bir nechta korxonada bo'lsa).
    showOrgId: null,
    totalItems: 0,
    allPermissionList: [],
    payload: {},
    params: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      code: null,
      ones_code: null, // ko'p 1C kod: aynan kod bo'yicha filter (bitta kodli org — null)
      departments: [], // bo'lim id'lari (ichki bo'limlari bilan)
      year: null,
      month: null,
      sort_by: null,
      sort_order: 1,
      start_hours:null,
      end_hours:null,
      sex: null,
      hours_cmp: null, // Ish soati vs Tizim soati: eq|neq|gt|lt|no_work|no_system
    },
    structureCheck2: [],
    structureCheck: [],
    showList: [],
    showPrams: {
      year: null,
      month: null
    },
    codeList: [],
    enumLoading: false,
    workerPhotoUrl: null,
    downloadLoading: false,
    filteredExporting: false,
    cashedWorkerData: null,

    // Ikki oyni taqqoslash — modalning "compare" rejimi. Har bir tomon o'z oyini
    // va o'z ro'yxatini saqlaydi (bitta xodimda bir oyda bir nechta vedomost
    // bo'lishi mumkin, shu sababli `index` ham bor).
    compareMode: false,
    compareLeft: { year: null, month: null, list: [], index: 0, loading: false },
    compareRight: { year: null, month: null, list: [], index: 0, loading: false },
    exportParams: {
      year: null,
      month: null,
      codes: [],
      organizations: [],
      positions: [],
      byOrganization: true,
      type:'code'
    },
    exportVisible: false,
    activeTab: 1,
    tabList: [1, 2],
    exportType: null,
    mainView: 'workers', // 'workers' | 'ved' — sahifadagi asosiy ko'rinish tabi

    // Ved oralig'i — chegara tahlili.
    thresholdVisible: false,
    thresholdLoading: false,
    thresholdExporting: false,
    thresholdResult: null,
    vedCodeList: [], // shablondagi barcha ved kodlari + nomlari (istisno uchun)
    vedCodesLoading: false,

    // Ved kesimida hisobot (oy oralig'i × tanlangan vedlar).
    vedReportParams: {
      page: 1,
      per_page: 20,
      year_from: null,
      month_from: null,
      year_to: null,
      month_to: null,
      codes: [],
      search: null
    },
    vedReportColumns: [],
    vedReportList: [],
    vedReportTotal: 0,
    vedReportLoading: false,
    vedReportExporting: false,
    thresholdParams: {
      from_code: 1,
      to_code: 999,
      exclude: [], // istisno kodlar (string massiv)
      thresholds: [null] // chegara summalar (min 1, max 5)
    },

    filterPosParams: {
      page: 1,
      per_page: 1000,
      search: null,
      key: null
    }
  }),
  actions: {
    _exportByPosition(params) {
      this.showLoading = true
      $ApiService.monthReportService
        ._exportByPosition({ params })
        .then(() => {
          this.exportVisible = false
          router.push(Utils.routeHrmPathMaker(AppPaths.Export))
        })
        .finally(() => {
          this.showLoading = false
        })
    },
    _exportMultiple(params) {
      this.showLoading = true
      $ApiService.monthReportService
        ._exportMultiple({ params })
        .then(() => {
          this.exportVisible = false
          router.push(Utils.routeHrmPathMaker(AppPaths.Export))
        })
        .finally(() => {
          this.showLoading = false
        })
    },
    _exportWithCode(data) {
      this.showLoading = true
      $ApiService.monthReportService
        ._exportWithCode({ data })
        .then(() => {
          this.exportVisible = false
        })
        .finally(() => {
          this.showLoading = false
        })
    },
    _exportWithCodeByYear(data) {
      this.showLoading = true
      $ApiService.monthReportService
        ._exportWithCodeByYear({ data })
        .then(() => {
          this.exportVisible = false
        })
        .finally(() => {
          this.showLoading = false
        })
    },
    // Shablondagi barcha ved kodlari + nomlari (istisno tanlash uchun).
    _vedCodes() {
      if (this.vedCodeList.length) return
      this.vedCodesLoading = true
      $ApiService.monthReportService
        ._vedCodes()
        .then((res) => {
          this.vedCodeList = res.data.data
        })
        .finally(() => {
          this.vedCodesLoading = false
        })
    },
    // Ved kesimida hisobot — umumiy so'rov parametrlari.
    _vedReportRequestParams() {
      return {
        year_from: this.vedReportParams.year_from,
        month_from: this.vedReportParams.month_from,
        year_to: this.vedReportParams.year_to,
        month_to: this.vedReportParams.month_to,
        codes: this.vedReportParams.codes.join(','),
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        search: this.vedReportParams.search || undefined
      }
    },
    _vedReport() {
      const p = this._vedReportRequestParams()
      if (!p.codes) {
        $Alert.validation(i18n.global.t('monthReport.vedReport.selectCodes'))
        return
      }
      this.vedReportLoading = true
      $ApiService.monthReportService
        ._vedReport({
          params: { ...p, page: this.vedReportParams.page, per_page: this.vedReportParams.per_page }
        })
        .then((res) => {
          this.vedReportColumns = res.data.data.columns
          this.vedReportList = res.data.data.data
          this.vedReportTotal = res.data.data.total
        })
        .catch((e) => {
          $Alert.error(e, i18n.global.t('content.error'))
        })
        .finally(() => {
          this.vedReportLoading = false
        })
    },
    _onVedReportPage(p) {
      // UIPagination { page, per_page } obyekt emitadi — ikkala maydonni ham yozamiz
      // (avval butun obyekt .page'ga tushib qolib, № ustuni va matn NaN bo'lib ketardi).
      this.vedReportParams.page = p.page
      this.vedReportParams.per_page = p.per_page
      this._vedReport()
    },
    _vedReportExport() {
      const p = this._vedReportRequestParams()
      if (!p.codes) {
        $Alert.validation(i18n.global.t('monthReport.vedReport.selectCodes'))
        return false
      }
      this.vedReportExporting = true
      $ApiService.monthReportService
        ._vedReportExport({ params: p })
        .catch((e) => {
          $Alert.error(e, i18n.global.t('content.error'))
        })
        .finally(() => {
          this.vedReportExporting = false
        })
      return true
    },
    // Ved oralig'i chegara tahlili — umumiy so'rov parametrlari.
    _thresholdRequestParams() {
      const thresholds = this.thresholdParams.thresholds
        .filter((v) => v !== null && v !== '' && Number(v) > 0)
        .join(',')
      return {
        year: this.params.year,
        month: this.params.month,
        from_code: this.thresholdParams.from_code,
        to_code: this.thresholdParams.to_code,
        exclude_codes:
          this.thresholdParams.exclude.filter((v) => v !== null && v !== '').join(',') || undefined,
        thresholds,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined
      }
    },
    _vedThresholdCompute() {
      const params = this._thresholdRequestParams()
      if (!params.thresholds) {
        $Alert.validation(i18n.global.t('monthReport.threshold.atLeastOneAmount'))
        return
      }
      this.thresholdLoading = true
      $ApiService.monthReportService
        ._vedThreshold({ params })
        .then((res) => {
          this.thresholdResult = res.data.data
        })
        .catch((e) => {
          $Alert.error(e, i18n.global.t('content.error'))
        })
        .finally(() => {
          this.thresholdLoading = false
        })
    },
    // Export — fly animatsiyasi bilan (navigatsiyasiz). Muvaffaqiyat/xato toast.
    _vedThresholdExport() {
      const params = this._thresholdRequestParams()
      if (!params.thresholds) {
        $Alert.validation(i18n.global.t('monthReport.threshold.atLeastOneAmount'))
        return false
      }
      this.thresholdExporting = true
      $ApiService.monthReportService
        ._vedThresholdExport({ params })
        .catch((e) => {
          $Alert.error(e, i18n.global.t('content.error'))
        })
        .finally(() => {
          this.thresholdExporting = false
        })
      return true
    },
    // Joriy filtr bo'yicha statements ro'yxatini Excel'ga (shablon + Korxona ustuni)
    // fonda yuklash. Filtrlar list (_index) bilan bir xil (sort/page'siz).
    _exportFiltered() {
      const params = {
        year: this.params.year,
        month: this.params.month,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        search: this.params.search || undefined,
        code: this.params.code || undefined,
        // Ko'p 1C kod: tanlangan kod bo'yicha Excel ham ro'yxat (_index) bilan bir xil
        // filtrlansin — 2 kodli korxonada har 1C ID ni ALOHIDA yuklab, 1C bilan solishtirish uchun.
        ones_code: this.params.ones_code || undefined,
        departments: this.params.departments.join(',') || undefined,
        sex: this.params.sex ?? undefined,
        start_hours: this.params.start_hours ?? undefined,
        end_hours: this.params.end_hours ?? undefined,
        // Ish soati vs Tizim soati solishtiruvi — ro'yxat (_index) bilan bir xil
        // filtrlansin (aks holda "ko'rgan ≠ yuklagan"). Backend buildListWhere qabul qiladi.
        hours_cmp: this.params.hours_cmp ?? undefined
      }
      this.filteredExporting = true
      $ApiService.monthReportService
        ._exportFiltered({ params })
        .catch((e) => {
          $Alert.error(e, i18n.global.t('content.error'))
        })
        .finally(() => {
          this.filteredExporting = false
        })
      return true
    },
    // Korxona tanlab (forma orqali) QISQARTIRILGAN oylik hisobot (6 ustun: FISH,
    // JSHSHIR, Lavozim, Oklad, ishlagan vaqti, kiruvchi to'lovlar) Excel'ga fonda
    // yuklash. Boshqa forma-eksportlari kabi Export sahifasiga o'tadi.
    _exportSummaryByOrg(params) {
      this.showLoading = true
      $ApiService.monthReportService
        ._exportSummary({ params })
        .then(() => {
          this.exportVisible = false
          router.push(Utils.routeHrmPathMaker(AppPaths.Export))
        })
        .catch((e) => {
          $Alert.error(e, i18n.global.t('content.error'))
        })
        .finally(() => {
          this.showLoading = false
        })
    },
    _index() {
      this.loading = true
      const params = {
        ...this.params,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        departments: this.params.departments.join(',') || undefined,
        sort_order:
          this.params.sort_by === 'status' || this.params.sort_by === null
            ? undefined
            : this.params.sort_order === 1
              ? 'asc'
              : 'desc',
        status:
          this.params.sort_by === 'status'
            ? this.params.sort_order === 1
              ? 1
              : undefined
            : undefined,
        sort_by: this.params.sort_by === 'status' ? undefined : this.params.sort_by,
        // sex=0 (ayol) ham to'g'ri qiymat → faqat null bo'lsa yubormaymiz (?? undefined).
        sex: this.params.sex ?? undefined,
        // Ish soati vs Tizim soati solishtiruvi (null bo'lsa yuborilmaydi).
        hours_cmp: this.params.hours_cmp ?? undefined
      }
      $ApiService.monthReportService
        ._index({ params })
        .then((res) => {
          this.list = res.data.data.data
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          this.loading = false
        })
    },
    _show() {
      this.showLoading = true
      let params = {
        year: this.showPrams.year,
        month: this.showPrams.month
      }
      let id = this.elementId
      $ApiService.monthReportService
        ._show({ params, id })
        .then(async (res) => {
          if (res.data.data.length > 0) {
            this.cashedWorkerData = res.data.data[0]?.worker
          }
          this.showList = []
          await nextTick()
          this.showList = res.data.data
        })
        .finally(() => {
          this.showLoading = false
        })
    },
    // Bitta xodimni 1C'dan qayta tortib o'sha oy ma'lumotini yangilash. Faqat statement
    // `id` yuboriladi — backend xom pinfl/korxona/1C kodini bazadan topadi (pinfl maskali).
    _refreshOne(row) {
      const id = row?.id ?? this.elementId
      if (!id || this.repullId) return
      this.repullId = id
      $ApiService.monthReportService
        ._refreshOne({ data: { id } })
        .then(() => {
          // Ro'yxat va (ochiq bo'lsa) batafsil modal yangilanadi. Backend statement id'ni
          // saqlaydi, shuning uchun `elementId` o'z kuchida qoladi va `_show` to'ldiradi.
          this._index()
          if (this.visible && this.elementId === id) this._show()
        })
        .catch((e) => {
          $Alert.error(e, i18n.global.t('content.error'))
        })
        .finally(() => {
          this.repullId = null
        })
    },
    // Taqqoslashning bitta tomoni — `_show` bilan bir xil endpoint, faqat oy
    // boshqacha. `showList` ga tegmaydi, ya'ni oddiy ko'rinish saqlanib qoladi.
    _compareShow(side) {
      const target = side === 'left' ? this.compareLeft : this.compareRight
      if (!this.elementId || !target.year || !target.month) return
      target.loading = true
      $ApiService.monthReportService
        ._show({ params: { year: target.year, month: target.month }, id: this.elementId })
        .then((res) => {
          target.list = res.data.data
          target.index = 0
        })
        .catch(() => {
          target.list = []
        })
        .finally(() => {
          target.loading = false
        })
    },
    _onCompareMonth(side) {
      this._compareShow(side)
    },
    // Default: o'ngda modalda ochilgan (eng oxirgi) oy, chapda bitta oldingisi.
    openCompare() {
      const year = Number(this.showPrams.year)
      const month = Number(this.showPrams.month)
      const prev = getOneMonthAgoYearMonth(new Date(year, month - 1, 1))
      this.compareRight.year = year
      this.compareRight.month = month
      this.compareLeft.year = prev.year
      this.compareLeft.month = prev.month
      this.compareMode = true
      this._compareShow('left')
      this._compareShow('right')
    },
    closeCompare() {
      this.compareMode = false
      this.compareLeft.list = []
      this.compareRight.list = []
      this.compareLeft.index = 0
      this.compareRight.index = 0
    },
    _enum() {
      this.enumLoading = true
      $ApiService.accountantService
        ._enum()
        .then((res) => {
          this.codeList = Object.entries(res.data.data.codes)
            .map(([key, value]) => ({
              id: key,
              name: value,
              position: key
            }))
            .sort((a, b) => a.position - b.position)
        })
        .finally(() => {
          this.enumLoading = false
        })
    },
    _download() {
      this.downloadLoading = true
      $ApiService.monthReportService
        ._template()
        .then((res) => {
          Utils.downloadFileByUrl(res.data.data.url)
        })
        .finally(() => {
          this.downloadLoading = false
        })
    },
    _filterCol(key) {
      this.params.sort_by = key
      this.params.sort_order *= -1
      this._index()
    },
    _filterStatus(key) {
      this.params.sort_order =
        this.params.sort_by !== key ? 1 : this.params.sort_order === 1 ? -1 : 1
      this.params.sort_by = key
      this._index()
    },

    openVisible(data) {
      this.visible = data
    },
    resetForm() {
      this.elementId = null
      this.payload.name = null
    }
  }
})
