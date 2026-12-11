import { defineStore } from 'pinia'

// «Xabarnoma» — korxonada maxsus bildirishnomalar qaysi xodimga borishi.
export const useNotificationRecipientStore = defineStore('notificationRecipientStore', {
  state: () => ({
    list: [],
    types: [],
    loading: false,
    saveLoading: false,
    visible: false,
    // true — qo'shish (turlar + xodimlar), false — bitta xodim turlarini tahrirlash
    visibleType: true,
    elementId: null,
    editRow: null,
    indexReqId: 0,
    totalItems: 0,
    structureCheck: [],
    structureCheck2: [],
    params: {
      page: 1,
      per_page: 15,
      search: null,
      type: null,
      organizations: []
    },
    payload: {
      types: [],
      organization_id: [],
      worker_position_ids: []
    },
    // Tanlangan xodimlar optionlari — qidiruv o'zgarganda ham nomi ko'rinib tursin.
    selectedWorkers: []
  }),
  actions: {
    _types() {
      if (this.types.length) return
      $ApiService.notificationRecipientService._types().then((res) => {
        this.types = res.data.data
      })
    },
    _index() {
      this.loading = true
      const reqId = ++this.indexReqId
      const params = {
        ...this.params,
        organizations: this.params.organizations.map((o) => o?.id ?? o).toString() || undefined
      }
      $ApiService.notificationRecipientService
        ._index({ params })
        .then((res) => {
          if (reqId !== this.indexReqId) return
          this.list = res.data.data.data
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          if (reqId === this.indexReqId) this.loading = false
        })
    },
    _create() {
      this.saveLoading = true
      const data = {
        types: this.payload.types,
        worker_position_ids: this.payload.worker_position_ids,
        organization_id: this.payload.organization_id[0]?.id
      }
      $ApiService.notificationRecipientService
        ._create({ data })
        .then(() => {
          this.visible = false
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _update() {
      this.saveLoading = true
      $ApiService.notificationRecipientService
        ._update({ id: this.elementId, data: { types: this.payload.types } })
        .then(() => {
          this.visible = false
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _delete() {
      $ApiService.notificationRecipientService._delete({ id: this.elementId }).then(() => {
        this._index()
      })
    },
    resetForm() {
      this.editRow = null
      this.elementId = null
      this.payload = { types: [], organization_id: [], worker_position_ids: [] }
      this.selectedWorkers = []
    }
  }
})
