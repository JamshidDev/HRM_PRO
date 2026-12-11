import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'
const { t } = i18n.global
import router from '@/router/index.js'
import { AppPaths } from '@/utils/index.js'
export const useSalaryReportStore = defineStore('salaryReportStore', {
  state: () => ({
    list: [],
    loading: false,
    showLoading: false,
    downloadLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    totalItems: 0,
    allPermissionList: [],
    payload: {},
    params: {
      search: null,
      organizations: [],
      ones_code: null, // ko'p 1C kod: aynan kod bo'yicha ved (bitta kodli org — null)
      departments: [], // bo'lim id'lari (ichki bo'limlari bilan)
      year: null,
      month: null
    },
    tabs: [
      {
        name: t('salaryCategory.tab.month'),
        id: 1
      },
      {
        name: t('salaryCategory.tab.organization'),
        id: 2
      }
    ],
    activeTab: 1,
    structureCheck2: [],
    organizationList: [],
    organizationData: [],
    organizationCount: 0,
    expandList: [1, 2, 3, 4, 5, 6]
  }),
  actions: {
    _downloadExcel() {
      this.downloadLoading = true
      const params = {
        ...this.params,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        departments: this.params.departments.join(',') || undefined,
        download: true
      }
      const service =
        this.activeTab === 1
          ? $ApiService.salaryReportService._indexByMonth({ params })
          : $ApiService.salaryReportService._indexByOrg({ params })
      service
        .then((res) => {
          // router.push(Utils.routeHrmPathMaker(AppPaths.Export))
        })
        .finally(() => {
          this.downloadLoading = false
        })
    },
    _index() {
      this.loading = true
      const params = {
        ...this.params,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        departments: this.params.departments.join(',') || undefined
      }
      $ApiService.salaryReportService
        ._indexByMonth({ params })
        .then((res) => {
          this.list = res.data.data.filter((_, index) => index > 2)
        })
        .finally(() => {
          this.loading = false
        })
    },
    _indexOrg() {
      this.loading = true
      const params = {
        ...this.params,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        departments: this.params.departments.join(',') || undefined
      }
      $ApiService.salaryReportService
        ._indexByOrg({ params })
        .then((res) => {
          const { type_name, type_code, total_year, ...organizations } = res.data.data[0]
          this.organizationList = organizations
          // Korxona kesimi javobida BITTA sarlavha qatori bor (0 — korxona kodlari),
          // oylik javobida esa IKKITA (0 — yil, 1 — oy nomlari). Shuning uchun bu yerda
          // `index > 1` (oylikdagi `index > 2` EMAS) — aks holda 2-indeksdagi birinchi
          // to'lov kodi (001) kesilib, jadvalda ko'rinmay qolardi.
          this.organizationData = res.data.data
            .filter((_, index) => index > 1)
            .map((v, index) => ({ id: index + 1, ...v }))
        })
        .finally(() => {
          this.loading = false
        })
    },
    _download() {
      this.downloadLoading = true
      $ApiService.taxFiveService
        ._template()
        .then((res) => {
          Utils.downloadFileByUrl(res.data.data.url)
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
    }
  }
})
