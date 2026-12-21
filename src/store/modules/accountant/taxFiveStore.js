import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'
const { t } = i18n.global
export const useTaxFiveStore = defineStore('taxFiveStore', {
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
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      departments: [], // bo'lim id'lari (ichki bo'limlari bilan) — xodim faol lavozimi
      ones_code: null, // ko'p 1C kod: aynan kod bo'yicha filter (bitta kodli org — null)
      year: null,
      month: null
    },
    structureCheck2: []
  }),
  actions: {
    _index() {
      this.loading = true
      const params = {
        ...this.params,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        departments: this.params.departments?.length
          ? this.params.departments.join(',')
          : undefined,
        ones_code: this.params.ones_code || undefined
      }
      $ApiService.taxFiveService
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
      $ApiService.taxFiveService
        ._show({ params: this.params })
        .then((res) => {
          this.list = res.data.data.data
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          this.showLoading = false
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
