import { defineStore } from 'pinia'
import Utils from '@/utils/Utils.js'
import i18n from '@/i18n/index.js'
import { usePdfViewerStore } from '@/store/modules/index.js'

export const useApplicationStore = defineStore('applicationStore', {
  state: () => ({
    list: [],
    // Tab badge'lari: holatlar bo'yicha soni (backend `stage_counts`).
    stageCounts: {},
    loading: false,
    saveLoading: false,
    deleteLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    totalItems: 0,
    departmentCheck: [],
    payload: {
      director_id: true,
      type: null,
      from_date: null,
      status: null,
      department_id: [],
      department_position_id: null
    },
    params: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      created: null,
      confirmation: null,
      // Ariza turi (worker_applications.type).
      type: null,
      // HR bo'limi: new | process | rejected | approved | closed | all
      stage: 'all',
      // 'notice' — faqat xodim bildirgilari (Bildirgilar menyusi); null — arizalar.
      kind: null,
      // Dashboarddan: due_soon | overdue (15 kunlik muddat).
      review: null
    },
    // HR: imzolab kelishuvchilarga yo'naltirish modali.
    signStartLoading: false,
    forwardVisible: false,
    forwardLoading: false,
    forwardDirector: null,
    forwardMode: 'parallel',
    forwardIds: [],
    forwardViewerIds: [],
    // 'forward' — birinchi yo'naltirish, 'edit' — jarayonda o'zgartirish.
    forwardAction: 'forward',
    forwardPrefill: [],
    routeLoading: false,
    approverList: [],
    approverLoading: false,
    approverTotal: 0,
    viewerList: [],
    viewerLoading: false,
    viewerParams: { page: 1, per_page: 50, search: null, director_id: null },
    form: {
      first_name: null,
      last_name: null,
      middle_name: null,
      birthday: null,
      country_id: null,
      region_id: null,
      city_id: null,
      current_region_id: null,
      current_city_id: null,
      nationality_id: null,
      address: null,
      pin: null,
      inn: null,
      marital_status: null,
      key: null,
      phones: [
        {
          id: 1,
          phone: '+998',
          main: true
        }
      ]
    },

    cityLoading: false,
    cityList: [],

    liveCityLoading: false,
    liveCityList: [],

    checkLoading: false,

    acceptLoading: false,
    modalLoading: false
  }),
  actions: {
    _index() {
      this.loading = true
      const params = {
        ...this.params,
        ...Utils.dateRangeParams(this.params.created),
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined,
        stage: this.params.stage === 'all' ? undefined : this.params.stage,
        kind: this.params.kind || undefined,
        review: this.params.review || undefined
      }
      $ApiService.applicationService
        ._index({ params })
        .then((res) => {
          this.list = res.data.data.data
          this.totalItems = res.data.data.total
          this.stageCounts = res.data.data.stage_counts ?? {}
        })
        .finally(() => {
          this.loading = false
        })
    },
    _signStart(id, callback) {
      this.signStartLoading = true
      $ApiService.applicationService
        ._signStart({ id })
        .then((res) => callback?.(res.data.data))
        .finally(() => {
          this.signStartLoading = false
        })
    },
    openForward(director, action = 'forward', route = null) {
      this.forwardDirector = director
      this.forwardAction = action
      this.forwardPrefill = route?.items || []
      this.forwardMode = route?.mode || 'parallel'
      this.forwardIds = []
      this.forwardViewerIds = []
      this.approverList = []
      this.viewerList = []
      this.viewerParams = { page: 1, per_page: 50, search: null, director_id: director?.id ?? null }
      this.forwardVisible = true
      this._approvers()
    },
    // Kelishuvchilar — ariza korxonasining «Mas'ul xodimlar» ro'yxati (barcha xodimlar emas).
    _approvers() {
      this.approverLoading = true
      const pdfStore = usePdfViewerStore()
      $ApiService.applicationService
        ._approverOptions({ id: pdfStore.document_id })
        .then((res) => {
          this.approverList = (res.data.data || []).map((v) => ({
            ...v,
            name: Utils.combineFullName(v.worker)
          }))
        })
        .finally(() => {
          this.approverLoading = false
        })
    },
    // Tanishuvchilar — istalgan faol xodim (qidiruv + scroll).
    _viewers(infinite) {
      this.viewerLoading = true
      $ApiService.applicationService
        ._confirmation({ params: { ...this.viewerParams } })
        .then((res) => {
          const newData = res.data.data.data.map((v) => ({
            ...v,
            name: Utils.combineFullName(v.worker),
            position: v?.post_short_name,
            subPosition: v?.organization?.name
          }))
          this.viewerList = infinite ? [...this.viewerList, ...newData] : newData
        })
        .finally(() => {
          this.viewerLoading = false
        })
    },
    onSearchViewer(v) {
      this.viewerParams.page = 1
      this.viewerParams.search = v
      this._viewers()
    },
    onScrollViewer() {
      this.viewerParams.page += 1
      this._viewers(true)
    },
    // Joriy marshrut (tahrir/qayta yuborish uchun) + rahbar → modal.
    // Yangi yo'naltirish: qaytarilgan ariza bo'lsa — eski marshrut oldindan tanlanadi.
    _openForwardWithPrevious(id, director) {
      this.routeLoading = true
      $ApiService.applicationService
        ._previousRoute({ id })
        .then((res) => this.openForward(director, 'forward', res.data.data))
        .catch(() => this.openForward(director))
        .finally(() => {
          this.routeLoading = false
        })
    },
    _openRoute(id, action, director) {
      this.routeLoading = true
      $ApiService.applicationService
        ._route({ id })
        .then((res) => this.openForward(director, action, res.data.data))
        .finally(() => {
          this.routeLoading = false
        })
    },
    _forward(id, callback) {
      this.forwardLoading = true
      const method = {
        forward: '_forward',
        edit: '_updateRoute'
      }[this.forwardAction]
      const send = $ApiService.applicationService[method]
      send({
        id,
        data: {
          mode: this.forwardMode,
          confirmations: this.forwardIds,
          viewers: this.forwardViewerIds
        }
      })
        .then(() => {
          this.forwardVisible = false
          callback?.()
        })
        .finally(() => {
          this.forwardLoading = false
        })
    },
    // HR arizani xodimga tuzatish uchun qaytaradi (Qoralama).
    _returnToOwner(comment, id, callback) {
      this.modalLoading = true
      $ApiService.applicationService
        ._returnToOwner({ id, data: { comment } })
        .then(() => {
          callback?.()
        })
        .finally(() => {
          this.modalLoading = false
        })
    },
    _accept(data, id, loadingKey = 'acceptLoading', callback) {
      this[loadingKey] = true
      const payload = {
        data: {
          ...data,
          status: data.status ? 1 : 2
        },
        id,
        // Rad etishda backend «Hujjat muvaffaqiyatli bekor qilindi» deydi — sahifadagi «rad etildi»
        // bilan zid (DAS-14207). O'z xabarimizni chiqaramiz.
        silentSuccess: !data.status
      }

      $ApiService.applicationService
        ._accept(payload)
        .then(() => {
          if (!data.status) $Toast.success(i18n.global.t('documentPage.signature.rejectedPanel.title'))
          callback?.()
        })
        .finally(() => {
          this[loadingKey] = false
        })
    },

    _update() {
      this.saveLoading = true
      $ApiService.nationalityService
        ._update({ data: this.payload, id: this.elementId })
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
      // Ilgari commandService._delete edi — ariza id'si bilan begona buyruq o'chardi.
      $ApiService.applicationService
        ._deleteWorkerApplication({ id: this.elementId })
        .then((res) => {
          this._index()
        })
        .finally(() => {
          this.deleteLoading = false
        })
    },

    _getCity() {
      this.cityList = []
      this.form.city_id = null
      const id = this.form.region_id
      this.cityLoading = true
      $ApiService.districtService
        ._index({ params: { page: 1, per_page: 1000, region_id: id } })
        .then((res) => {
          this.cityList = res.data.data.data
        })
        .finally(() => {
          this.cityLoading = false
        })
    },
    _getLiveCity() {
      this.liveCityList = []
      this.form.current_city_id = null
      const id = this.form.current_region_id
      this.liveCityLoading = true
      $ApiService.districtService
        ._index({ params: { page: 1, per_page: 1000, region_id: id } })
        .then((res) => {
          this.liveCityList = res.data.data.data
        })
        .finally(() => {
          this.liveCityLoading = false
        })
    },

    openVisible(data) {
      this.visible = data
    },
    resetForm() {
      this.payload.director_id = null
      this.payload.type = null
      this.payload.work_type = null
      this.payload.from_date = null
      this.payload.status = null
    }
  }
})
