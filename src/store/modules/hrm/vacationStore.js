import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'
import router from '@/router/index.js'
import { AppPaths } from '@/utils/index.js'
const { t } = i18n.global
export const useVacationStore = defineStore('vacationStore', {
  state: () => ({
    list: [],
    loading: false,
    // Ro'yxat so'rovi raqami — kech kelgan eski javob yangi qidiruv natijasini bosib ketmasin.
    listReqId: 0,
    saveLoading: false,
    deleteLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    totalItems: 0,
    payload: {
      uuid: null,
      status: null,
      name: null,
      number: null,
      speciality: null,
      commissariat: null
    },
    params: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      vacation_type: null,
      // Sukut — faqat hozir ta'tilda bo'lganlar.
      status: 'active'
    },
    uuid: null
  }),
  actions: {
    _download() {
      this.loading = true
      const params = {
        ...this.params,
        uuid: this.uuid,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        download: true
      }
      $ApiService.vacationService
        ._index({ params })
        .then((res) => {
          // router.push(Utils.routeHrmPathMaker(AppPaths.Export))
        })
        .finally(() => {
          this.loading = false
        })
    },
    _index() {
      const reqId = ++this.listReqId
      this.loading = true
      const params = {
        ...this.params,
        uuid: this.uuid,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined
      }
      $ApiService.vacationService
        ._index({ params })
        .then((res) => {
          if (reqId !== this.listReqId) return
          this.list = res.data.data.data
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          if (reqId === this.listReqId) this.loading = false
        })
    },

    _create() {
      this.saveLoading = true
      const data = {
        ...this.payload,
        uuid: this.uuid
      }
      $ApiService.militaryService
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
      const data = {
        ...this.payload,
        uuid: this.uuid
      }
      $ApiService.militaryService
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
      $ApiService.militaryService
        ._delete({ id: this.elementId })
        .then((res) => {
          this._index()
        })
        .finally(() => {
          this.deleteLoading = false
        })
    },
    openVisible(data) {
      this.visible = data
    },
    resetForm() {
      this.elementId = null
      this.payload.uuid = null
      this.payload.status = null
      this.payload.name = null
      this.payload.number = null
      this.payload.speciality = null
      this.payload.commissariat = null
    }
  }
})
