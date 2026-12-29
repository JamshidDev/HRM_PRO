import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
const { t } = i18n.global
import { useAccountStore } from '@/store/modules/index.js'
import Utils from '@/utils/Utils.js'
import { useAppSetting, backendLanguage } from '@/utils/index.js'
import utils from '@/utils/Utils.js'

// ContractTypeEnum: 2 = fuqarolik-huquqiy shartnoma (FXSH).
const CONTRACT_TYPE_CIVIL = 2

/**
 * Lavozim dropdowni uchun option. `UIHelper.selectRender.labelColor` uni shunday
 * chizadi: `name` (rangli) + `position` + `subPosition`.
 *
 * `rate` (shtat) va `worker_rate` (band) faqat gated javobda bo'ladi — o'shanda
 * lavozim VAKANT bo'lsa yashil, to'la band bo'lsa qizil ko'rinadi va ostida bo'sh
 * stavka soni yoziladi. Permissionsiz (flat) javobda bu maydonlar yo'q, shuning
 * uchun option faqat nomdan iborat qoladi.
 */
const toDepartmentPositionOption = (v) => {
  const base = { ...v, name: v.position?.name, id: v.id }
  const hasRate = v?.rate !== undefined && v?.rate !== null
  if (!hasRate) return { ...base, position: '', color: '' }

  // Stavkalar kasrli bo'lishi mumkin (0.5 stavka) — suzuvchi nuqta xatosini kesamiz.
  const free = Math.round((Number(v.rate) - Number(v.worker_rate)) * 100) / 100
  const rates = `${t('report.form.contingent')} - ${v.rate}; ${t('report.form.worker')} - ${v.worker_rate}`
  return {
    ...base,
    position: v.department?.name,
    subPosition: free > 0 ? `${rates}; ${t('report.form.vakant')} - ${free}` : rates,
    color: free > 0 ? 'text-success' : 'text-danger',
    vacantRate: free
  }
}

export const useComponentStore = defineStore('componentStore', {
  state: () => ({
    structureShort: false,
    organizationLevelList: [],
    organizationLevelLoading: false,

    organizationList: [],
    organizationLoading: false,

    enumLoading: false,
    academicDegreeList: [],
    academicTitleList: [],
    contractTypeList: [],
    educationList: [],
    universityDegrees: [], // bakalavr / magistratura (DAS-22677)
    partyList: [],
    rankList: [],
    groupList: [],
    militaryStatuses: [],
    applicationTypes: [],
    workTypes: [],
    positionCodeList: [],
    vacationAdditional: [],
    medStatus: [],
    organizationDocumentTypes: [],
    roles: [],
    giftTypes: [],
    fineTypes: [],
    financialAssistance: [],
    agreementTypes: [],

    departmentList: [],
    depParams: {
      page: 1,
      per_page: 1000,
      search: null,
      organizations: null
    },
    departmentLoading: false,
    totalDepartment: 0,

    allDepartmentTrees: [],
    allDepartmentLoading: false,

    positionList: [],
    positionLoading: false,

    params: {
      page: 1,
      per_page: 10000
    },

    checkUserVisible: false,
    pin: null,
    worker: null,
    selectedWorker: null,
    pinLoading: false,
    submitted: false,

    regionList: [],
    regionLoading: false,

    countryList: [],
    countryLoading: false,

    nationalityList: [],
    nationalityLoading: false,

    relativesList: [],
    maritalList: [],
    languageList: [],
    confirmationLevels: [],
    confirmationKinds: [],

    structureList: [],
    structureLoading: false,
    structureParams: {
      page: 1,
      per_page: 1000,
      search: null
    },
    logStatusList: [
      {
        name: t('actionLog.status.created'),
        id: 'created'
      },
      {
        name: t('actionLog.status.updated'),
        id: 'updated'
      },
      {
        name: t('actionLog.status.deleted'),
        id: 'deleted'
      }
    ],
    genderList: [
      {
        name: t('enum.man'),
        id: 1
      },
      {
        name: t('enum.woman'),
        id: 0
      }
    ],

    contractTypes: [],
    commandTypes: [],
    scheduleTypes: [],
    workDayTypes: [],
    holidayTypes: [],
    positionCategory: [],

    docExampleList: [],
    docExampleLoading: false,

    departmentPositionList: [],
    departmentPositionLoading: false,
    positionParams: {
      page: 1,
      per_page: 50,
      search: null
    },
    totalPosition: 0,

    confirmationList: [],
    confirmationLoading: false,

    isSelectedWorker: false,

    organizationServiceList: [],
    confirmationStatusList: [],
    // Backend'dagi to'liq ro'yxat (6 Qoralama, 8 Bekor qilingan — faqat HR hujjat filtrlarida).
    allConfirmationStatuses: [],
    enumAdminLoading: false,

    vacationList: [],

    scheduleList: [],
    scheduleLoading: false,

    probationList: [],

    enumExamLoading: false,
    topicTypes: [],
    topicWhomList: [],
    topicFileTypes: [],

    examCategoryLoading: false,
    examCategoryList: [],

    commandTypeList: [],
    commandTypeLoading: false,

    workerList: [],
    workerLoading: false,
    // Xodim so'rovlari navbat raqami (poyga himoyasi — `_workers`ga qarang).
    workerReqId: 0,
    workerParams: {
      page: 1,
      per_page: 50,
      search: null,
      organization_id: null,
      department_id: null,
      organizations: null
    },
    totalWorker: 0,

    adContractTypes: [],
    adContractTypeLoading: false,

    allCityList: [],
    allCityLoading: false,

    previewVisible: false,
    previewLoading: false,
    workerPreview: null,
    // Ko'rish modalida shaxsiy ma'lumot ochiqmi (ko'z tugmasi + parol).
    previewRevealed: false,

    timesheetWorkplace: null,
    timesheetWorkplaceLoading: false,
    timesheetTypes: [],
    timesheetEnumsLoading: false,
    work_Types: [],
    reasonTypes: [],
    deleteCommandEnum: [],
    reasonTypeLoading: false,

    // Buyruq 75 — hujjatning «Asos:» qatori select'i.
    baseTypes: [],
    baseTypeLoading: false,

    workerApplicationTypes: [],
    workerApplicationSchema: null,
    educationTypes: [],
    workerApplicationLoading: false,

    directorList: [],
    directorLoading: false,

    filterPositions: [],
    filterPositionLoading: false,
    filterPositionParams: {
      page: 1,
      per_page: 1000,
      search: null,
      departments: [],
      organizations: []
    },
    resumeLoading: false,
    t2Loading: false,
    resumeId: null,

    allStructureList: [],
    allStructureLoading: false,
    allStructureParams: {
      page: 1,
      per_page: 1000,
      search: null
    },

    turnstileBuildingList: [],
    turnstileBuildingListLoading: false,

    turnstileTerminalList: [],
    turnstileTerminalListLoading: false,
    panelVisible: false,

    fileVisible: false,
    fileLoading: false,
    files: [],

    universityTypes: [],
    vacationTypes: [],

    uploadTypes: [],
    accountantEnumLoading: false,
    workerPinList: [],
    workerPinLoading: false,
    lmsEnumLoading: false,
    lmsEnumTypes: [],
    lmsEnumExamTypes: [],
    lmsSerials: [],
    lmsLearningCenters: [],
    lmsLearningCenterLoading: false,

    departments: {},
    positions: {},
    chatEnumLoading: false,
    chatEnums: []
  }),
  getters: {
    // Hujjat ro'yxatlari filtri uchun holatlar: enum'da 7 «Muammoli» yo'q, lekin ro'yxat
    // `confirmation=7` ni qabul qiladi va dashboard «Hujjatlar holati» plitkasi shu id bilan ochadi.
    // BACKEND: `confirmation_statuses` ga {id: 7, name: «Muammoli»} qo'shilsa, bu qo'shimcha kerak bo'lmaydi.
    documentStatusList(state) {
      const list = state.confirmationStatusList || []
      if (!list.length || list.some((item) => item.id === 7)) return list
      return [...list, { id: 7, name: t('dashboardPage.documents.problem') }]
    },
    // HR: shartnoma / qo'shimcha kelishuv — «Qoralama» bilan.
    draftDocumentStatusList(state) {
      const draft = state.allConfirmationStatuses.find((s) => s.id === 6)
      return draft ? [draft, ...this.documentStatusList] : this.documentStatusList
    },
    // HR: buyruq — «Qoralama» va «Bekor qilingan» bilan.
    commandStatusList(state) {
      const cancelled = state.allConfirmationStatuses.find((s) => s.id === 8)
      return cancelled ? [...this.draftDocumentStatusList, cancelled] : this.draftDocumentStatusList
    }
  },
  actions: {
    fetchChatEnums() {
      this.chatEnumLoading = true
      $ApiService.componentService
        ._chatEnums()
        .then((res) => {
          this.chatEnums = res.data.data.telegram_message_types
        })
        .finally(() => {
          this.chatEnumLoading = false
        })
    },
    createDepartmentFetcher(key) {
      this.departments[key] ??= { list: [], total: 0, loading: false }

      return async (params = {}, infinity = false) => {
        const item = this.departments[key]
        item.loading = true
        try {
          const {
            data: { data }
          } = await $ApiService.componentService._departmentByOrganizations({ params })
          const newData = data.data.map((v) => ({ ...v, position: v?.organization?.name }))
          item.total = data.total
          item.list = infinity ? [...item.list, ...newData] : newData
        } catch (error) {
          console.log(error)
        } finally {
          item.loading = false
        }
      }
    },
    getDepartmentState(key) {
      return (this.departments[key] ??= { list: [], total: 0, loading: false })
    },

    createPositionFetcher(key) {
      this.positions[key] ??= { list: [], total: 0, loading: false }

      return async (params = {}, infinity = false) => {
        const item = this.positions[key]
        item.loading = true
        try {
          const {
            data: { data }
          } = await $ApiService.positionService._filterIndex({ params })
          const newData = data.data
          item.total = data.total
          item.list = infinity ? [...item.list, ...newData] : newData
        } catch (error) {
          console.log(error)
        } finally {
          item.loading = false
        }
      }
    },
    getPositionState(key) {
      return (this.positions[key] ??= { list: [], total: 0, loading: false })
    },

    _lmsEnum() {
      this.lmsEnumLoading = true
      $ApiService.eduPlanService
        ._enum()
        .then((res) => {
          this.lmsEnumTypes = res.data.data?.edu_plan_types
          this.lmsEnumExamTypes = res.data.data?.exam_types
          this.lmsSerials = res.data.data?.serials
        })
        .finally(() => {
          this.lmsEnumLoading = false
        })
    },
    _lmsLearningCenter(callback) {
      this.lmsLearningCenterLoading = true
      $ApiService.eduPlanService
        ._learningCenter({ params: { page: 1, per_page: 1000 } })
        .then((res) => {
          this.lmsLearningCenters = res.data.data
          callback?.()
        })
        .finally(() => {
          this.lmsLearningCenterLoading = false
        })
    },
    _checkWorker(pin, type) {
      this.pinLoading = true
      $ApiService.workerService
        ._checkWorker({ params: { pin, type } })
        .then((res) => {
          this.worker = null
          if (!res.data.error) {
            let data = res.data.data
            this.worker = {
              lastName: data?.last_name,
              firstName: data?.first_name,
              middleName: data?.middle_name,
              position: `${t('workerPage.checkWorker.born')} ${Utils.timeOnlyDate(data?.birthday)}`,
              photo: data?.photo,
              pin: data.id.toString(),
              positions: data.positions
            }
          }
        })
        .finally(() => {
          this.submitted = true
          this.pinLoading = false
        })
    },
    _searchWorkerByPin(queryPin) {
      this.workerPinLoading = true
      this.workerPinList = []
      $ApiService.workerService
        ._checkWorker({ params: { pin: queryPin } })
        .then((res) => {
          if (!res.data.error) {
            let data = res.data.data
            this.workerPinList = [
              {
                id: data.id,
                name: utils.combineFullName(data),
                position: `${t('workerPage.checkWorker.born')} ${Utils.timeOnlyDate(data?.birthday)}`
              }
            ]
          }
        })
        .finally(() => {
          this.workerPinLoading = false
        })
    },
    _refreshPin(params, callback, errorCallback) {
      $ApiService.pensionService
        ._refreshPin({ params })
        .then((res) => {
          callback?.()
        })
        .finally(() => {
          errorCallback?.()
        })
    },
    _enumAccountant() {
      this.accountantEnumLoading = true
      $ApiService.accountantService
        ._enum()
        .then((res) => {
          this.uploadTypes = res.data.data?.upload_types
        })
        .finally(() => {
          this.accountantEnumLoading = false
        })
    },
    clearCache() {
      this.workerParams = {
        ...this.workerParams,
        search: null
      }
    },
    _confirmFile(data, callback) {
      this.fileLoading = true
      $ApiService.componentService
        ._confirmByFile({ data })
        .then((res) => {
          callback?.()
        })
        .finally(() => {
          this.fileLoading = false
        })
    },
    _organizationLevel() {
      this.organizationLevelLoading = true
      $ApiService.organizationService
        ._level()
        .then((res) => {
          this.organizationLevelList = res.data.data
        })
        .finally(() => {
          this.organizationLevelLoading = false
        })
    },
    _organizations() {
      this.organizationLoading = true
      $ApiService.componentService
        ._organization(this.params)
        .then((res) => {
          this.organizationList = res.data.data
        })
        .finally(() => {
          this.organizationLoading = false
        })
    },
    _enums(callback) {
      this.enumLoading = true
      $ApiService.componentService
        ._enums()
        .then((res) => {
          this.academicDegreeList = res.data.data.academic_degrees
          this.academicTitleList = res.data.data.academic_titles
          this.contractTypeList = res.data.data.contract_types
          this.educationList = res.data.data.educations
          this.universityDegrees = res.data.data.university_degrees || []
          this.partyList = res.data.data.parties
          this.groupList = res.data.data.groups
          this.rankList = res.data.data.ranks
          this.probationList = res.data.data.probation_list
          this.relativesList = res.data.data.relatives
          this.maritalList = res.data.data.marital_statuses
          this.languageList = res.data.data.languages
          this.militaryStatuses = res.data.data.military_statuses
          this.confirmationLevels = res.data.data.confirmation_worker
          this.confirmationKinds = res.data.data.confirmation_worker_kind || []
          this.applicationTypes = res.data.data.contract_application_types
          this.workTypes = res.data.data.create_application_types
          this.vacationAdditional = res.data.data.vacation_additional
          this.medStatus = res.data.data.med_statuses
          this.organizationDocumentTypes = res.data.data.organization_document_types
          this.roles = res.data.data.roles
          this.giftTypes = res.data.data.gift_types
          this.financialAssistance = res.data.data.financial_assistance
          this.agreementTypes = res.data.data.agreement_types || []
          this.fineTypes = res.data.data.fine_types
          this.vacationTypes = res.data.data.vacation_types
          this.work_Types = res.data.data.work_types
          this.positionCodeList = res.data.data.position_codes || []
          this.deleteCommandEnum = Object.entries(
            res.data.data.command_additional.delete_additional
          ).map(([key, v]) => ({
            id: key,
            name: v
          }))

          callback?.()
        })
        .finally(() => {
          this.enumLoading = false
        })
    },
    _enumsAdmin() {
      this.enumAdminLoading = true
      $ApiService.componentService
        ._enumAdmin()
        .then((res) => {
          this.contractTypes = res.data.data?.contract_types
          this.commandTypes = res.data.data?.command_types
          this.scheduleTypes = res.data.data?.schedules
          this.positionCategory = res.data.data?.categories
          this.workDayTypes = res.data.data?.work_day_types
          this.holidayTypes = res.data.data?.holiday_types
          this.organizationServiceList = res.data.data?.organization_services
          this.allConfirmationStatuses = res.data.data?.confirmation_statuses || []
          this.confirmationStatusList = this.allConfirmationStatuses.filter(
            (s) => ![6, 8].includes(s.id)
          )
          this.universityTypes = res.data.data?.university_types
          this.educationTypes = res.data.data?.education_types
        })
        .finally(() => {
          this.enumAdminLoading = false
        })
    },
    _enumExam() {
      this.enumExamLoading = true
      $ApiService.componentService
        ._enumExam()
        .then((res) => {
          this.topicTypes = res.data.data?.topic_types
          this.topicWhomList = res.data.data?.topic_whom
          this.topicFileTypes = res.data.data?.topic_file_types
        })
        .finally(() => {
          this.enumExamLoading = false
        })
    },
    _examCategory() {
      this.examCategoryLoading = true
      $ApiService.componentService
        ._examCategory({ params: { ...this.params } })
        .then((res) => {
          this.examCategoryList = res.data.data.data
        })
        .finally(() => {
          this.examCategoryLoading = false
        })
    },
    _docExample() {
      this.docExampleLoading = true
      $ApiService.componentService
        ._docExample({ params: this.params })
        .then((res) => {
          this.docExampleList = res.data.data.map((v) => ({
            name: v.name,
            id: v.id
          }))
        })
        .finally(() => {
          this.docExampleLoading = false
        })
    },
    _departments(infinity = false) {
      this.departmentLoading = true
      let params = {
        ...this.depParams,
        organizations: this.depParams.organizations?.toString()
      }
      $ApiService.componentService
        ._departmentByOrganizations({ params })
        .then((res) => {
          this.totalDepartment = res.data.data.total
          let data = res.data.data.data.map((v) => ({ ...v, position: v?.organization?.name }))
          if (infinity) {
            this.departmentList = [...this.departmentList, ...data]
          } else {
            this.departmentList = data
          }
        })
        .finally(() => {
          this.departmentLoading = false
        })
    },
    _onSearchDepartment(v) {
      this.depParams.page = 1
      this.depParams.search = v
      Utils.debouncedFn(this._departments)
    },
    onOpenDepartmentEv(v) {
      if (!v) return
      this.depParams.search = null
      this.depParams.page = 1
      this._departments()
    },
    _onScrollDepartment(e) {
      const currentTarget = e.currentTarget
      if (
        currentTarget.scrollTop + currentTarget.offsetHeight >= currentTarget.scrollHeight &&
        !this.departmentLoading &&
        this.totalDepartment > this.departmentList.length
      ) {
        this.depParams.page += 1
        this._departments(true)
      }
    },
    _positions() {
      this.positionLoading = true
      $ApiService.positionService
        ._index({ params: this.params })
        .then((res) => {
          this.positionList = res.data.data.data.map((v) => ({
            ...v,
            position: v.id
          }))
        })
        .finally(() => {
          this.positionLoading = false
        })
    },
    _filterPosition() {
      this.filterPositionLoading = true
      const params = {
        ...this.filterPositionParams,
        organizations: this.filterPositionParams.organizations?.toString()
      }
      $ApiService.positionService
        ._filterIndex({ params })
        .then((res) => {
          this.filterPositions = res.data.data.data
        })
        .finally(() => {
          this.filterPositionLoading = false
        })
    },
    _regions(id = undefined, callback) {
      this.regionLoading = true
      const params = {
        ...this.params,
        country_id: id
      }
      $ApiService.regionService
        ._index({ params })
        .then((res) => {
          this.regionList = res.data.data.data
          callback?.()
        })
        .finally(() => {
          this.regionLoading = false
        })
    },
    _countries(callback) {
      this.countryLoading = true
      $ApiService.countryService
        ._index(this.params)
        .then((res) => {
          this.countryList = res.data.data.data
          callback?.()
        })
        .finally(() => {
          this.countryLoading = false
        })
    },
    _nationality(callback) {
      this.nationalityLoading = true
      $ApiService.nationalityService
        ._index({ params: this.params })
        .then((res) => {
          this.nationalityList = res.data.data.data
          callback?.()
        })
        .finally(() => {
          this.nationalityLoading = false
        })
    },
    _structures() {
      this.structureLoading = true
      $ApiService.componentService
        ._structure({ params: this.structureParams })
        .then((res) => {
          this.structureList = res.data.data
        })
        .finally(() => {
          this.structureLoading = false
        })
    },

    _allStructures() {
      this.allStructureLoading = true
      $ApiService.componentService
        ._allStructure({ params: this.structureParams })
        .then((res) => {
          this.allStructureList = res.data.data
        })
        .finally(() => {
          this.allStructureLoading = false
        })
    },
    /**
     * Forma dropdoni uchun bo'lim lavozimlari.
     *
     * Vakansiya (shtat va band stavkalar) FAQAT gated `department-positions`
     * (hr-report) javobida bor — permissionsiz filter `get-department-positions`
     * FLAT shakl qaytaradi: { id, position:{id,name} }, `rate`/`worker_rate` yo'q.
     * Ilgari hamma uchun filter chaqirilardi — Worker ro'yxatni ko'radigan bo'ldi,
     * lekin qo'shimcha kelishuv tuzayotgan kadrlar xodimi qaysi lavozim VAKANT
     * ekanini ko'rmay qoldi. Endi ruxsati borlar boy endpoint'dan oladi (vakansiya
     * bilan), qolganlar esa avvalgidek filter'dan (ro'yxat ko'rinadi, vakansiyasiz).
     * Gated so'rov baribir rad etilsa — filter'ga qaytiladi, ya'ni ro'yxat hech
     * qachon bo'sh qolmaydi.
     */
    _departmentPosition(id = undefined) {
      this.departmentPositionLoading = true
      const accountStore = useAccountStore()

      const fetchPlain = () =>
        $ApiService.componentService
          ._allPosition({ params: { department_id: id } })
          .then((res) => res.data.data || [])

      const fetchWithVacancy = () =>
        $ApiService.departmentPositionService
          ._index({
            // for=form — HR yordamchisi o'tkazish uchun barcha bo'limlar shtatini ko'radi.
            params: { page: 1, per_page: 1000, department_id: id, for: 'form' },
            silentError: true
          })
          .then((res) => res.data.data.data || [])

      const request = accountStore.canView('hr-report')
        ? fetchWithVacancy().catch(() => fetchPlain())
        : fetchPlain()

      request
        .then((list) => {
          this.departmentPositionList = list.map(toDepartmentPositionOption)
        })
        .catch(() => {
          this.departmentPositionList = []
        })
        .finally(() => {
          this.departmentPositionLoading = false
        })
    },
    _confirmations() {
      this.confirmationLoading = true
      $ApiService.confirmationService
        ._index({ params: this.params })
        .then((res) => {
          this.confirmationList = res.data.data.data.map((v) => ({
            position: v.position,
            ...v.worker,
            worker_id: v.worker?.id ?? null,
            id: v.id,
            kind: v.kind?.id ?? null,
            kindName: v.kind?.name ?? null,
            fullName: Utils.combineFullName(v.worker)
          }))
        })
        .finally(() => {
          this.confirmationLoading = false
        })
    },
    // extra.own=1 — HR yordamchisi uchun faqat o'z bo'limlari (shartnoma formasi).
    _departmentTree(extra = {}) {
      this.departmentLoading = true
      let params = {
        ...this.depParams,
        organizations: this.depParams.organizations?.id ?? this.depParams.organizations,
        ...extra
      }
      $ApiService.componentService
        ._departmentTree({ params })
        .then((res) => {
          this.departmentList = res.data.data
        })
        .finally(() => {
          this.departmentLoading = false
        })
    },

    _departmentTreeList(id, callback) {
      let params = {
        organizations: [id].toString() || undefined
      }
      $ApiService.componentService._departmentTree({ params }).then((res) => {
        this.departmentList = res.data.data
        callback?.(res.data.data)
      })
    },
    _allDepartmentTree(id = undefined, callback) {
      this.allDepartmentLoading = true
      let params = {
        organization_id: id
      }
      $ApiService.componentService
        ._allDepartmentTree({ params })
        .then((res) => {
          this.allDepartmentTrees = res.data.data
          callback?.(res.data.data)
        })
        .finally(() => {
          this.allDepartmentLoading = false
        })
    },
    _scheduleList(callback) {
      this.scheduleLoading = true
      $ApiService.scheduleService
        ._index(this.params)
        .then((res) => {
          this.scheduleList = res.data.data.data
          callback?.(res.data.data.data)
        })
        .finally(() => {
          this.scheduleLoading = false
        })
    },
    _commandTypes(data, callback = null) {
      this.commandTypeLoading = true
      $ApiService.componentService
        ._commandTypes({ params: data })
        .then((res) => {
          this.commandTypeList = res.data.data.map((v) => ({ ...v, name: v.id + ' - ' + v.name }))
          if (this.commandTypeList.length === 1) {
            callback?.(this.commandTypeList?.[0]?.id)
          }
        })
        .finally(() => {
          this.commandTypeLoading = false
        })
    },

    _workers(infinity = false) {
      this.workerLoading = true
      let params = {
        ...this.workerParams
      }
      // 🔴 POYGA HIMOYASI. Bitta select uchta manbadan so'rov yuboradi:
      // `onSearchWorker` (har harfda), `onOpenWorkerEv` (ochilganda, search=null)
      // va `onScrollWorker`. Ular ketma-ket ketadi, javoblar esa istalgan
      // tartibda qaytadi — kechroq kelgan FILTRSIZ javob qidiruv natijasini
      // bosib ketardi va qidirilgan xodim ro'yxatda ko'rinmay qolardi.
      // Har so'rovga navbat raqami beriladi; faqat ENG OXIRGISI ro'yxatni yozadi.
      const reqId = ++this.workerReqId
      $ApiService.workerService
        ._search({ params })
        .then((res) => {
          if (reqId !== this.workerReqId) return
          let data = res.data.data.data.map((v) => ({
            ...v,
            name: v.worker.last_name + ' ' + v.worker.first_name + ' ' + v.worker.middle_name,
            position: v.position?.name || v?.post_name,
            positionMeta: Utils.positionMeta(v),
            id: v.id,
            typeId: v.contract?.type?.id,
            // FXSH (shartnoma turi 2) xodimlarida `position` DOIM null: fuqarolik-huquqiy
            // shartnoma shtat lavozimini band qilmaydi (position_id/department_id NULL) —
            // select'da lavozim qatori bo'sh chiqardi. Ular uchun LAVOZIM O'RNIGA
            // shartnoma turi ko'rsatiladi. Boshqa turlarda `null` — ularda lavozim bor,
            // qo'shimcha qator kerak emas.
            contractType:
              v.contract?.type?.id === CONTRACT_TYPE_CIVIL ? v.contract?.type?.name : null,
            photo: v.worker?.photo
          }))
          this.totalWorker = res.data.data.total
          if (infinity) {
            this.workerList = [...this.workerList, ...data]
          } else {
            this.workerList = data
          }
        })
        .finally(() => {
          // Eskirgan so'rov `loading`ni o'chirmasin — eng oxirgisi hali ketmoqda.
          if (reqId === this.workerReqId) this.workerLoading = false
        })
    },
    onSearchWorker(v) {
      this.workerParams.page = 1
      this.workerParams.search = v
      this._workers()
    },
    onScrollWorker(e) {
      const currentTarget = e.currentTarget
      if (
        currentTarget.scrollTop + currentTarget.offsetHeight >= currentTarget.scrollHeight &&
        !this.workerLoading &&
        this.totalWorker > this.workerList.length
      ) {
        this.workerParams.page += 1
        this._workers(true)
      }
    },
    onOpenWorkerEv(v) {
      if (!v) return
      this.workerParams.search = null
      this.workerParams.page = 1
      this._workers()
    },

    _adContractType(id) {
      this.adContractTypeLoading = true
      $ApiService.componentService
        ._contractAddition({ params: { contract_type: id } })
        .then((res) => {
          this.adContractTypes = res.data.data
        })
        .finally(() => {
          this.adContractTypeLoading = false
        })
    },
    _allCities() {
      this.allCityLoading = true
      $ApiService.districtService
        ._index({
          params: {
            page: 1,
            per_page: 1000
          }
        })
        .then((res) => {
          this.allCityList = res.data.data.data
        })
        .finally(() => {
          this.allCityLoading = false
        })
    },
    _workerPreview(id, reveal = false) {
      this.previewLoading = true
      this.resumeId = id
      return $ApiService.workerService
        ._preview({ id, headers: reveal ? { 'X-Pii-Reveal': '1' } : undefined })
        .then((res) => {
          this.workerPreview = res.data.data
          this.previewRevealed = reveal
        })
        .finally(() => {
          this.previewLoading = false
        })
    },
    _workerResume(fileName, fullDates = false) {
      this.resumeLoading = true
      const id = this.resumeId
      const lang = backendLanguage(
        localStorage.getItem(useAppSetting.languageKey) || useAppSetting.defaultLanguage
      )
      const photo = this.workerPreview.worker?.photos.filter((v) => v.current === 1)?.[0]?.id
      $ApiService.workerService
        // full_dates — mehnat faoliyati to'liq sanalar bilan.
        ._resume({ id, params: { lang, photo, ...(fullDates ? { full_dates: 1 } : {}) } })
        .then((res) => {
          const type = res.headers['content-type']
          Utils.blobFileDownload(res.data, type, fileName)
        })
        .finally(() => {
          this.resumeLoading = false
        })
    },
    _workerT2(fileName) {
      this.t2Loading = true
      const id = this.resumeId
      const lang = backendLanguage(
        localStorage.getItem(useAppSetting.languageKey) || useAppSetting.defaultLanguage
      )
      const photo = this.workerPreview.worker?.photos.filter((v) => v.current === 1)?.[0]?.id
      $ApiService.workerService
        ._t2({ id, params: { lang, photo } })
        .then((res) => {
          const type = res.headers['content-type']
          Utils.blobFileDownload(res.data, type, fileName)
        })
        .finally(() => {
          this.t2Loading = false
        })
    },
    _timesheetDepartment() {
      this.timesheetWorkplaceLoading = true
      $ApiService.timesheetService
        ._index_departments()
        .then((res) => {
          this.timesheetWorkplace = res.data.data
        })
        .finally(() => {
          this.timesheetWorkplaceLoading = false
        })
    },
    _timesheetEnums() {
      this.timesheetEnumsLoading = true
      $ApiService.timesheetService
        ._enumTimesheet()
        .then((res) => {
          this.timesheetTypes = res.data.data.timesheet_types
        })
        .finally(() => {
          this.timesheetEnumsLoading = false
        })
    },

    _reasonTypes(id) {
      this.reasonTypeLoading = true
      $ApiService.vacationService
        ._reasonTypes({ params: { type: id } })
        .then((res) => {
          this.reasonTypes = res.data.data
        })
        .finally(() => {
          this.reasonTypeLoading = false
        })
    },
    _baseTypes(id) {
      this.baseTypeLoading = true
      $ApiService.vacationService
        ._baseTypes({ params: { type: id } })
        .then((res) => {
          this.baseTypes = res.data.data
        })
        .finally(() => {
          this.baseTypeLoading = false
        })
    },
    _workerApplicationEnums() {
      this.workerApplicationLoading = true
      $ApiService.componentService
        ._workerApplicationEnum()
        .then((res) => {
          // Tavsif bor bo'lsa — 29 tur guruhlari bilan; bo'lmasa eski 10 tur.
          const schema = res.data.data.application_schema
          this.workerApplicationSchema = schema || null
          this.workerApplicationTypes = (schema?.types || res.data.data.application_types).map(
            (v) => ({ ...v, name: v.id + ' - ' + v.name })
          )
          this.educationTypes = res.data.data.education_types
        })
        .finally(() => {
          this.workerApplicationLoading = false
        })
    },
    _directors(id = undefined, callback) {
      this.directorLoading = true
      $ApiService.componentService
        ._directors({
          params: {
            organizations: id
          }
        })
        .then((res) => {
          this.directorList = res.data.data.map((v) => ({
            ...v,
            name: Utils.combineFullName(v.worker)
          }))
          callback?.(this.directorList)
        })
        .finally(() => {
          this.directorLoading = false
        })
    },
    _turnstileBuilding() {
      this.turnstileBuildingListLoading = true
      $ApiService.turnstileBuildingService
        ._index({ params: { ...this.params } })
        .then((res) => {
          this.turnstileBuildingList = res.data.data.data
        })
        .finally(() => {
          this.turnstileBuildingListLoading = false
        })
    },
    _turnstileTerminal() {
      this.turnstileTerminalListLoading = true
      $ApiService.turnstileTerminalService
        ._index({ params: { ...this.params } })
        .then((res) => {
          this.turnstileTerminalList = res.data.data.data
        })
        .finally(() => {
          this.turnstileTerminalListLoading = false
        })
    }
  }
})
