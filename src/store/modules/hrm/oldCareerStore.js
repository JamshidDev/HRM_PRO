import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'
const { t } = i18n.global
export const useOldCareerStore = defineStore('oldCareerStore', {
  state: () => ({
    list: [],
    loading: false,
    saveLoading: false,
    deleteLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    // Joriy ish joyi: formada faqat lavozim nomi.
    nameOnly: false,
    totalItems: 0,
    allRegionList: [],
    allLoading: false,
    payload: {
      uuid: null,
      sort: null,
      from_date: null,
      to_date: null,
      post_name: null
    },
    params: {
      page: 1,
      per_page: 15,
      search: null
    },
    uuid: null,
    sortableLoading: false,
    newCareers: [],
    newCareerLoading: false,
    // Profilda bitta jadval (qo'lda + buyruqdan) rejimi.
    unified: false,
    unifiedList: [],
    // Joriy ish joyi boshlanishi — qo'lda faqat shu sanagacha tugagan davr.
    currentStart: null
  }),
  actions: {
    _newCareer() {
      this.newCareerLoading = true
      $ApiService.olCareerService
        ._newCareer({ id: this.uuid })
        .then((res) => {
          this.newCareers = res.data.data
        })
        .finally(() => {
          this.newCareerLoading = false
        })
    },
    _unified() {
      this.loading = true
      $ApiService.olCareerService
        ._unified({ params: { uuid: this.uuid } })
        .then((res) => {
          this.unifiedList = res.data.data
          const open = this.unifiedList.filter((r) => r.locked).map((r) => r.from_date)
          this.currentStart = open.length ? open.sort()[0] : null
        })
        .finally(() => {
          this.loading = false
        })
    },
    _reload() {
      if (this.unified) this._unified()
      else this._index()
    },
    _index() {
      this.loading = true
      $ApiService.olCareerService
        ._index({ params: { uuid: this.uuid } })
        .then((res) => {
          this.list = res.data.data
        })
        .finally(() => {
          this.loading = false
        })
    },
    _create() {
      this.saveLoading = true
      let data = {
        ...this.payload,
        uuid: this.uuid,
        from_date: Utils.timeToZone(this.payload.from_date),
        to_date: Utils.timeToZone(this.payload.to_date),
        sort: 1
      }
      $ApiService.olCareerService
        ._create({ data })
        .then((res) => {
          this.visible = false
          this._reload()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _update() {
      this.saveLoading = true
      let data = {
        ...this.payload,
        uuid: this.uuid,
        from_date: Utils.timeToZone(this.payload.from_date),
        to_date: this.nameOnly ? null : Utils.timeToZone(this.payload.to_date),
        sort: 1
      }
      $ApiService.olCareerService
        ._update({ data, id: this.elementId })
        .then((res) => {
          this.visible = false
          this._reload()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _sortable(data) {
      this.sortableLoading = true
      $ApiService.olCareerService
        ._sortable({ data })
        .then((res) => {})
        .finally(() => {
          this.sortableLoading = false
        })
    },
    _delete() {
      this.loading = true
      $ApiService.olCareerService._delete({ id: this.elementId }).then((res) => {
        this._reload()
      })
    },
    _delete_new_career() {
      $ApiService.olCareerService._delete_new_career({ id: this.elementId }).then((res) => {
        this._newCareer()
      })
    },    
    openVisible(data) {
      this.visible = data
    },
    resetForm() {
      this.nameOnly = false
      this.elementId = null
      this.payload.sort = null
      this.payload.from_date = null
      this.payload.to_date = null
      this.payload.post_name = null
    }
  }
})
