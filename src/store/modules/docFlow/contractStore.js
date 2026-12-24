import { defineStore } from 'pinia'
import Utils from '@/utils/Utils.js'
import { loadLiveRouteSequential } from '@/utils/liveRouteMode.js'
import { useComponentStore } from '@/store/modules/index.js'

// Lavozim maydonlari — ular o'zgarsa, buyruq ham kerak.
const POSITION_KEYS = [
  'position_date',
  'department_position_id',
  'manual_position',
  'manual_department_name',
  'manual_position_name',
  'current_position_date',
  'group',
  'rank',
  'rate',
  'salary',
  'probation',
  'vacation_main_day',
  'additional_vacation_day'
]
// Qo'lda yoziladigan eski bo'lim/lavozim — faqat profil kartasidan tuzatishda.
const MANUAL_KEYS = [
  'manual_position',
  'manual_department_name',
  'manual_position_name',
  'current_position_date'
]
const positionSnapshot = (payload) =>
  JSON.stringify(POSITION_KEYS.map((key) => String(payload[key] ?? '')))

// Hujjat drawer'idagi «Ma'lumotlar» tabi alohida nusxa bilan ishlaydi — yaratish modaliga tegmaydi.
const storeOptions = {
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
    structureCheck: [],
    structureCheck2: [],
    departmentCheck: [],
    confirmationVisible: false,
    number: null,
    payload: {
      pin: null,
      organization_id: [],
      contract_date: null,
      number: null,
      table_number: null,
      type: null,
      director_id: null,
      department_id: [],
      department_position_id: null,
      position_status: true,
      salary: null,
      position_id: null,
      group: null,
      rank: null,
      rate: null,
      // post_name:null,
      contract_to_date: null,
      probation: null,
      position_date: null,
      vacation_main_day: null,
      additional_vacation_day: null,
      schedule_id: null,
      // files:[],
      command_type: null,
      command_status: false,

      command_date: null,
      command_number: null,
      confirmations: [],
      temporary_worker_id: null,
      // Ishga qabul turlari (contract 1): 4 Tanlov / 9 To'liqsiz kun / 10 hafta.
      competition_decision_date: null,
      competition_decision_number: null,
      work_day: null,
      week_days: null,
      start_time: null,
      end_time: null
    },
    params: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      confirmation: null,
      status: null,
      type: null,
      created: null
    },
    tabList: [
      {
        id: 1,
        name: 'contractType'
      },
      {
        id: 2,
        name: 'contractData'
      },
      {
        id: 3,
        name: 'commandDate'
      },
      {
        id: 4,
        name: 'result'
      }
    ],
    activeTab: 1,
    stepStatus: 'process',
    stepNumber: 1,
    vacationWorkers: [],
    vacationLoading: false,

    sortableConfirmations: [],
    // Yangi hujjatda kelishuvchilar sukut bo'yicha parallel imzolaydi.
    oneByOne: false,
    // Tahrir rejimi: shartnoma id, tiklangan buyruq turi va qayta yuborish modali.
    editId: null,
    editCommandType: null,
    // Ishlab turgan xodim shartnomasi (profil kartasi): { type_ids, directors, position_editable, signed, position }.
    staffEdit: null,
    resendVisible: false,
    resendRows: [],
    resendLoading: false
  }),
  actions: {
    _vacationWorkers(id) {
      this.vacationLoading = true
      $ApiService.applicationService
        ._vacationWorker({ params: { organizations: id, page: 1, per_page: 1000 } })
        .then((res) => {
          this.vacationWorkers = res.data.data.data.map((v) => ({
            ...v,
            name: Utils.combineFullName(v.worker),
            position: v.post_short_name
          }))
        })
        .finally(() => {
          this.vacationLoading = false
        })
    },
    _index() {
      const reqId = ++this.listReqId
      this.loading = true
      const params = {
        ...this.params,
        organizations: this.params.organizations.map((v) => v.id).toString(),
        ...Utils.dateRangeParams(this.params.created),
      }
      $ApiService.contractService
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
    // Yaratish va tahrir uchun bir xil so'rov ma'lumoti.
    buildData() {
      const compStore = useComponentStore()
      const data = {
        ...this.payload,
        ...{
          command_date: Utils.timeToZone(this.payload.command_date),
          contract_date: Utils.timeToZone(this.payload.contract_date),
          contract_to_date: Utils.timeToZone(this.payload.contract_to_date),
          position_date: Utils.timeToZone(this.payload.position_date),
          competition_decision_date: Utils.timeToZone(
            this.payload.competition_decision_date
          ),
          organization_id: this.payload.organization_id[0].id,
          worker_id: compStore.isSelectedWorker ? Number(compStore.worker.pin) : this.payload.pin,
          director_id: this.payload.director_id,
          department_id:
            this.payload.department_id.length > 0 ? this.payload.department_id[0].id : null,
          vacation_main_day: this.payload.vacation_main_day || 0,
          additional_vacation_day: this.payload.additional_vacation_day || 0,
          confirmations: this.sortableConfirmations.map((v, idx) => ({
            id: v.id,
            order: this.oneByOne ? idx + 1 : 1
          }))
        }
      }
      delete data.pin
      // Eski saqlangan formalarda qolgan alohida buxgalter maydoni.
      delete data.finance_id
      MANUAL_KEYS.forEach((key) => delete data[key])
      return data
    },
    _create(callback) {
      this.saveLoading = true
      const data = { ...this.buildData(), form_state: this.snapshotFormState() }
      $ApiService.contractService
        ._create({ data })
        .then(() => {
          this.activeTab = 4
          this.stepNumber = 4
          this._index()
          callback?.()
        })
        // 400 (validatsiya) xabarini interceptor toast qiladi — bu yerda faqat
        // "Uncaught (in promise)" chiqmasligi uchun ushlab qo'yamiz.
        .catch(() => {})
        .finally(() => {
          this.saveLoading = false
        })
    },
    _update() {
      this.saveLoading = true
      $ApiService.nationalityService
        ._update({ data: this.payload, id: this.elementId })
        .then(() => {
          this.visible = false
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _delete() {
      this.deleteLoading = true
      $ApiService.contractService
        ._delete({ id: this.elementId })
        .then((res) => {
          this._index()
        })
        .finally(() => {
          this.deleteLoading = false
        })
    },
    _finishContract(id) {
      this.loading = true

      const data = {
        model: Utils.documentModels.contract,
        command_status: false,
        contract_id: id
      }
      $ApiService.commandService
        ._create({ data })
        .then(() => {
          this._index()
        })
        .finally(() => {
          this.loading = false
        })
    },
    _attachFile(id, callback) {
      this.saveLoading = true
      const formData = new FormData()
      formData.append('document_id', id)
      formData.append('model', 'contracts')
      this.payload.files.forEach((v) => {
        formData.append('file', v.file)
      })
      $ApiService.documentFileService
        ._create({ data: formData })
        .then((res) => {
          this.activeTab = 4
          this.stepNumber = 4
          callback?.()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    openVisible(data) {
      this.visible = data
    },
    // Forma holati — tahrirda ustani aynan shu holatda tiklash uchun backend'da saqlanadi.
    snapshotFormState() {
      const compStore = useComponentStore()
      const clone = (v) => JSON.parse(JSON.stringify(v ?? null))
      const strip = (list) => (list || []).map(({ children: _c, ...v }) => v)
      return {
        payload: { ...clone(this.payload), organization_id: strip(this.payload.organization_id), department_id: strip(this.payload.department_id) },
        structureCheck: clone(this.structureCheck),
        departmentCheck: clone(this.departmentCheck),
        sortableConfirmations: clone(this.sortableConfirmations),
        oneByOne: this.oneByOne,
        worker: clone(compStore.worker)
      }
    },
    restoreFormState(state) {
      const compStore = useComponentStore()
      Object.assign(this.payload, state.payload || {})
      this.structureCheck = state.structureCheck || []
      this.departmentCheck = state.departmentCheck || []
      this.sortableConfirmations = state.sortableConfirmations || []
      // Tartib saqlanmagan bo'lsa — yangi hujjatdagidek parallel (ilgari ketma-ket edi va parallel
      // hujjat tahrirdan keyin ketma-ketga aylanib qolardi). Joriy tartib keyin `_syncRouteMode` da olinadi.
      this.oneByOne = state.oneByOne ?? false
      compStore.worker = state.worker || null
      compStore.isSelectedWorker = Boolean(state.worker)
      // Tanlangan bo'lim/lavozim yorliqlari uchun ro'yxatlar qayta yuklanadi.
      const orgId = this.payload.organization_id?.[0]?.id
      if (orgId) {
        compStore.depParams.organizations = orgId
        compStore._departmentTree()
      }
      const depId = this.payload.department_id?.[0]?.id
      if (depId) compStore._departmentPosition(depId)
    },
    // Tahrir ochilganda yuborish tartibi hujjatning joriy marshrutidan olinadi (aniqlansa).
    async _syncRouteMode(id) {
      const sequential = await loadLiveRouteSequential(Utils.documentModels.contract, id)
      if (sequential !== null) this.oneByOne = sequential
    },
    // Ro'yxatdan «Tahrirlash»: saqlangan forma tiklanib, usta tahrir rejimida ochiladi.
    _openEdit(id, onLocked) {
      $ApiService.contractService._form({ id }).then((res) => {
        const form = res.data.data
        if (!form.editable) return onLocked?.(form.edit_block)
        this.resetForm()
        this.restoreFormState(form.form_state)
        this._syncRouteMode(id)
        this.editCommandType = this.payload.command_type
        this.editId = id
        this.visibleType = false
        this.activeTab = 1
        this.stepNumber = 1
        this.visible = true
      })
    },
    // Profil kartasidan tuzatish: yangi shartnoma ustasi to'ldirilgan holda ochiladi.
    async _openDetails(id) {
      const res = await $ApiService.contractService._details({ id })
      const { form_state, ...staff } = res.data.data
      this.resetForm()
      this.restoreFormState(form_state)
      // Yangi shartnomadagidek buyruq ham sukut bo'yicha yaratiladi.
      this.payload.command_status = true
      this.staffEdit = { ...staff, position: positionSnapshot(this.payload) }
      this.elementId = id
      this.activeTab = 1
      this.stepNumber = 1
      this.visible = true
    },
    // Buyruq bilan ochilgan lavozim maydonlari o'zgarganmi.
    positionChanged() {
      return (
        this.staffEdit?.position_editable === false &&
        this.staffEdit.position !== positionSnapshot(this.payload)
      )
    },
    _updateDetails(callback) {
      this.saveLoading = true
      const manual = Boolean(this.payload.manual_position)
      const { command_status, command_type, command_date, ...body } = this.buildData()
      $ApiService.contractService
        ._updateDetails({
          id: this.elementId,
          data: {
            ...body,
            number: String(body.number).trim(),
            manual_position: manual,
            ...(manual && {
              department_position_id: undefined,
              manual_department_name: this.payload.manual_department_name?.trim(),
              manual_position_name: this.payload.manual_position_name?.trim(),
              current_position_date: this.staffEdit?.needs_current_date
                ? Utils.timeToZone(this.payload.current_position_date)
                : undefined
            }),
            rank: body.rank == null ? null : String(body.rank),
            contract_to_date: body.type === 1 ? null : body.contract_to_date,
            command_status: Boolean(command_status),
            // Buyruqsiz saqlanganda buyruq maydonlari yuborilmaydi.
            command_type: command_status ? command_type : undefined,
            command_date: command_status ? command_date : undefined,
            form_state: this.snapshotFormState()
          }
        })
        .then(() => {
          this.activeTab = 4
          this.stepNumber = 4
          callback?.()
        })
        // Xatoni interceptor ko'rsatadi.
        .catch(() => {})
        .finally(() => {
          this.saveLoading = false
        })
    },
    // Oxirgi qadam: yakuniy imzolovchilar → qayta yuborish modali.
    _submitEdit() {
      this.saveLoading = true
      $ApiService.contractService
        ._signersPreview({ id: this.editId, data: this.buildData() })
        .then((res) => {
          this.resendRows = res.data.data || []
          this.resendVisible = true
        })
        .catch(() => {})
        .finally(() => {
          this.saveLoading = false
        })
    },
    _confirmEdit(resend, callback) {
      this.resendLoading = true
      $ApiService.contractService
        ._update({
          id: this.editId,
          data: { ...this.buildData(), form_state: this.snapshotFormState(), ...resend }
        })
        .then(() => {
          this.resendVisible = false
          this.visible = false
          this.editId = null
          this._index()
          callback?.()
        })
        .catch(() => {})
        .finally(() => {
          this.resendLoading = false
        })
    },
    resetForm() {
      // Tahrirdan keyin yangi shartnoma ochilsa — tahrir rejimi va tiklangan xodim qolmasin.
      if (this.editId) {
        const compStore = useComponentStore()
        compStore.worker = null
        compStore.isSelectedWorker = false
      }
      // Oldingi shartnomaning kelishuvchilari, tartib turi va tanlangan bo'limlari
      // yangi shartnomaga o'tmasin (bekor qilingan, saqlangan yoki tahrirlangan bo'lsa ham).
      this.sortableConfirmations = []
      this.structureCheck = []
      this.departmentCheck = []
      this.oneByOne = false
      this.editId = null
      this.staffEdit = null
      this.editCommandType = null
      MANUAL_KEYS.forEach((key) => delete this.payload[key])
      const now = new Date().getTime()
      this.payload.pin = null
      this.payload.organization_id = []
      this.payload.contract_date = now
      this.payload.number = null
      this.payload.table_number = null
      this.payload.type = null
      // this.payload.director_id = null
      this.payload.department_id = []
      this.payload.department_position_id = null
      this.payload.position_status = true
      this.payload.salary = null
      this.payload.position_id = null
      this.payload.group = 1
      this.payload.rank = null
      this.payload.rate = 1
      this.payload.command_status = true
      this.payload.probation = null
      this.payload.position_date = now
      this.payload.vacation_main_day = '21'
      this.payload.additional_vacation_day = '4'
      this.payload.schedule_id = null
      this.payload.command_type = null
      // this.payload.files = []
      this.payload.contract_to_date = null

      // Buyruq sanasi sukut bo'yicha shartnoma sanasi bilan bir xil.
      this.payload.command_date = now
      this.payload.command_number = null
      this.payload.temporary_worker_id = null
      this.payload.confirmations = []
      this.payload.competition_decision_date = null
      this.payload.competition_decision_number = null
      this.payload.work_day = null
      this.payload.week_days = null
      this.payload.start_time = null
      this.payload.end_time = null
    }
  }
}

export const useContractStore = defineStore('contractStore', storeOptions)
export const useContractEditStore = defineStore('contractEditStore', storeOptions)
