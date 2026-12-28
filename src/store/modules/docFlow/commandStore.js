import { defineStore } from 'pinia'
import Utils from '@/utils/Utils.js'
import i18n from '@/i18n/index.js'

// ContractTypeEnum: 2 = fuqarolik-huquqiy shartnoma (FXSH).
const CONTRACT_TYPE_CIVIL = 2

const today = new Date().getTime()

const addDayToDate = (date, days) => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return new Date(result).getTime()
}

const initialPayload46 = () => ({
  period_from: null,
  period_to: null,
  from: null,
  to: null,
  work_day: null,
  all_day: null,
  main_day: null,
  second_day: null,
  half_one_day: null,
  half_two_day: null,
  half_two_base: null,
  half_two_date: null,
  additional: null,
  result: {
    to: null,
    work_day: null,
    period_from: null,
    period_to: null,
    all_day: null,
    experience: null
  },
  addList: []
})
const initialPayload34 = () => ({
  contract_to_date: null,
  command_additional: [],
  pension_count: {
    year: 1,
    count: 1
  },
  pension_coefficient: {
    year: 1,
    coefficient: 1
  },
  salary_withholding: {
    period1: null,
    period2: null,
    all_day: 0,
    used_day: 0,
    rest_day: 0,
    month: null
  },
  compensation: {
    period1: null,
    period2: null,
    rest_day: 0
  },
  reason: null,
  base: null,
  reasonId: null,
  warning_date: null,
  warning_number: null
})
const initialPayload32 = () => ({
  contract_to_date: null,
  command_additional: [],
  pension_count: {
    year: 1,
    count: 1
  },
  pension_coefficient: {
    year: 1,
    coefficient: 1
  },
  salary_withholding: {
    period1: null,
    period2: null,
    all_day: 0,
    used_day: 0,
    rest_day: 0,
    month: null
  },
  compensation: {
    period1: null,
    period2: null,
    rest_day: 0
  },
  warning_date: null,
  warning_number: null
})

// Buyruq formasining holati — yaratishda saqlanadi, «Ma'lumotlar» tabida aynan tiklanadi.
const FORM_STATE_KEYS = [
  'payload',
  'structureCheck',
  'form_32',
  'form_34',
  'form_46',
  'vacation',
  'form_43',
  'form_44',
  'form_45',
  'form_47',
  'form_48',
  'form_49',
  'form_50',
  'form_51',
  'form_56',
  'form_57',
  'form_58',
  'form_5',
  'form_8',
  'form_59',
  'form_60',
  'form_76',
  'form_79',
  'form_82',
  'form_86',
  'form_87',
  'form_88',
  'form_89',
  'form_83',
  'form_84',
  'form_85',
  'form_80',
  'form_26',
  'form_74',
  'form_75',
  'form_90',
  'vacations',
  'vacations55',
  'vacations62',
  'workerData',
  'workerVacations',
  'recipientType',
  'isSingleSelect',
  'sortableConfirmations',
  'oneByOne',
  'commandBase',
  'agreementType',
  'clauseNumber',
  'aidMonth',
  'fromApplication'
]

const clone = (v) => JSON.parse(JSON.stringify(v ?? null))

// Javobdan kelgan niqoblangan PII (`*`) form_state'ga yozilmaydi — backend 422 qaytaradi.
const PII_KEY = /pin|phone|passport|serial_number|jshshir/i
const isMasked = (val) => [val].flat().some((x) => typeof x === 'string' && x.includes('*'))
const stripMasked = (v) => {
  if (Array.isArray(v)) return v.map(stripMasked)
  if (!v || typeof v !== 'object') return v
  return Object.fromEntries(
    Object.entries(v)
      .filter(([k, val]) => !(PII_KEY.test(k) && isMasked(val)))
      .map(([k, val]) => [k, stripMasked(val)])
  )
}

const commandStoreOptions = {
  state: () => ({
    // Holat tiklanayotganda ichki formalarning avto-to'ldirish watch'lari ishlamasin.
    restoring: false,
    list: [],
    loading: false,
    saveLoading: false,
    deleteLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    totalItems: 0,
    structureCheck: [],

    payload: {
      workers: [],
      worker: null,
      organization_id: [],
      command_date: null,
      command_number: null,
      command_type: null,
      confirmations: [],
      director_id: null,
      finance_id: null,
      // 75 — bekor qilinayotgan buyruq; Korxona bilan bir qatorda, tashqi forma validatsiyasida.
      cancel_command_id: null,
      // «Asos:» qatori: null — shablon matni, '' — qator olib tashlanadi.
      basis: null
    },
    form_32: initialPayload32(),
    form_34: initialPayload34(),
    form_46: initialPayload46(),
    vacation: {
      from: null,
      main_day: null,
      second_day: null,
      additional: null
    },
    form_43: {
      new_date: null,
      work_day: null,
      reason: null
    },
    form_44: {
      // Qaysi ta'tildan qaytarilyapti — buyruq 50 dagi kabi ANIQ tanlanadi.
      // Ilgari bu maydon yo'q edi va backend "eng oxirgi ta'til"ga tayanardi;
      // uzoq muddatli ta'til (masalan bola parvarishi) ochiq turganda esa u
      // eng oxirgi bo'lmasligi mumkin — natijada noto'g'ri qator yopilardi.
      vacation_id: null,
      new_date: null,
      rest_day: null,
      reason: null
    },
    form_47: {
      work_day: null,
      to: null,
      vacation_reason_type: null,
      vacation_reason_day: null,
      type: null,
      base: null
    },
    form_50: {
      work_day: null,
      to: null,
      vacation_status: null,
      vacation_id: null,
      vacation_finish_status: null,
      child_age: null
    },
    form_45: {
      from: null,
      to: null,
      work_day: null
    },
    form_48: {
      from: null,
      to: null,
      work_day: null,
      all_day: null,
      reason: null
    },
    form_49: {
      from: null,
      to: null,
      work_day: null
    },
    form_51: {
      from: null,
      to: null,
      work_day: null,
      reason: null
    },
    // 56 — Ishlanmaydigan kunlarda ishga jalb etish (hujjatgina).
    form_56: {
      work_date: null,
      start_time: null,
      end_time: null,
      duration: null,
      reason: null,
      responsible: null
    },
    // 57 — Ish vaqtidan tashqari ishga jalb (hujjatgina). pay_type: 1=oshirilgan haq,
    // 2=qo'shimcha dam olish vaqti (2 tanlansa rest_* maydonlar so'raladi).
    form_57: {
      work_date: null,
      start_time: null,
      end_time: null,
      duration: null,
      reason: null,
      responsible: null,
      pay_type: 2,
      rest_date: null,
      rest_start_time: null,
      rest_end_time: null
    },
    // 58 — Vaqtincha ishdan chetlashtirish (hujjatgina).
    // 5-turda rahbar select'iga qo'shiladigan PINFL'dagi odam (reyestrda bo'lmasa).
    pinDirector: null,
    // 8 — Ishga tiklash (sud qarori): bo'shatilgan xodim PINFL bilan, yangi shtat joyiga qabul.
    form_8: {
      worker_id: null,
      worker: null,
      termination: null,
      department_id: [],
      department_position_id: null,
      position_date: null,
      from: null,
      to: null,
      court_name: null,
      court_decision_date: null
    },
    // 5 — Lavozimga kirishganlik (rahbar tayinlovi): xodim PINFL bilan butun tizimdan.
    form_5: {
      pin: null,
      worker_id: null,
      worker: null,
      department_id: [],
      department_position_id: null,
      position_date: null,
      contract_date: null,
      number: null,
      superior_position: null,
      superior_order_date: null,
      superior_order_number: null
    },
    form_58: {
      suspension_reason: null,
      from: null,
      to: null,
      act_date: null,
      responsible: null
    },
    // 59 — Bir oylik harbiy yig'inga yuborish (hujjatgina).
    form_59: {
      from: null,
      military_office: null,
      reference_date: null,
      reference_number: null
    },
    // 60 — Harbiy yig'inga yuborish (hujjatgina, from–to).
    form_60: {
      from: null,
      to: null,
      military_office: null,
      reference_date: null,
      reference_number: null
    },
    // 76–78 — Kasbga qayta tayyorlash / malaka oshirish (hujjatgina); `manual` — maydon ro'yxatdanmi yoki qo'lda, `acting_option` — select yorlig'i.
    form_76: {
      from: null,
      to: null,
      training_center: null,
      training_course: null,
      profession: null,
      acting_worker_position_id: null,
      acting_option: null,
      telegram_number: null,
      learning_center_id: null,
      manual: { center: false, course: false, profession: false }
    },
    // 79 — Murabbiylik; `mentor_option` — select yorlig'i (tahrirda tiklash uchun).
    form_79: {
      mentor_worker_position_id: null,
      mentor_option: null,
      mentor_date: null,
      from: null,
      to: null,
      mentor_percent: null
    },
    // 83–85 — asosiy ishdan ozod etmagan holda qo'shimcha ish (hujjatgina).
    form_83: {
      from: null,
      to: null,
      indefinite: false,
      department_id: [],
      department_position_id: null,
      extra_pay_type: 1,
      extra_pay_amount: null,
      extra_pay_percent: null,
      base: null
    },
    form_84: {
      from: null,
      to: null,
      extra_pay_type: 1,
      extra_pay_amount: null,
      extra_pay_percent: null,
      base: null
    },
    form_85: {
      absent_worker_position_id: null,
      absent_option: null,
      absence_reason: null,
      absence_reason_text: null,
      from: null,
      to: null,
      duty_variant: 1,
      extra_pay_type: 1,
      extra_pay_amount: null,
      extra_pay_percent: null,
      base: null
    },
    // 82 — Qo'shimcha dam olish kuni (MK 399); `base` — erkin matn.
    form_82: {
      day_off_date: null,
      base: null
    },
    // 86 — Sudda ishtirok etish (MK 282); `head_option` — rahbar yorlig'i (tahrirda tiklash uchun).
    form_86: {
      court_name: null,
      court_date: null,
      court_time: null,
      reference_date: null,
      reference_number: null,
      head_position_id: null,
      head_option: null
    },
    // 87 — Amaliy yordam; `recipient_manual` — yordam oluvchi nomi qo'lda yoziladi.
    form_87: {
      recipient_manual: false,
      target_organization_id: null,
      target_department_id: null,
      recipient_name: null,
      from: null,
      to: null,
      basis_document: null,
      reference_date: null,
      reference_number: null,
      supervisor_position_id: null,
      supervisor_option: null
    },
    // 88 — Tungi smena; `rows` — har xodimning smena vaqti va davri.
    form_88: {
      rows: [],
      hr_position_id: null,
      hr_option: null,
      head_position_id: null,
      head_option: null,
      supervisor_position_id: null,
      supervisor_option: null
    },
    // 89 — Ta'tilning foydalanilmagan qismi; `vacation_id: 0` — ro'yxatda yo'q, qo'lda.
    form_89: {
      vacation_id: null,
      reason: null,
      leftover_total: null,
      all_day: null,
      from: null,
      to: null,
      work_day: null,
      period_from: null,
      period_to: null,
      reference_number: null,
      reference_date: null
    },
    // 80 — FXSH bekor qilish; `hr_option` — mas'ul xodim yorlig'i (tahrirda tiklash uchun).
    form_80: {
      civil_contract_number: null,
      civil_contract_date: null,
      civil_contract_kind: null,
      civil_cancel_date: null,
      hr_worker_position_id: null,
      hr_option: null
    },
    // 26 — shtati bilan boshqa korxonaga o'tkazish; `hr_option` — mas'ul yorlig'i.
    form_26: {
      target_organization_id: null,
      target_department_id: null,
      reason: null,
      transfer_date: null,
      hr_worker_position_id: null,
      hr_option: null
    },
    // 75 — Buyruqni bekor qilish (faqat tasdiqlangan buyruq bekor qilinadi).
    form_75: {
      cancel_reason: null,
      base_reason: null
    },
    // 90 — Erkin buyruq: nom va mazmun (har qator — xatboshi).
    form_90: {
      title: null,
      body: null
    },
    // F.I.Sh o'zgartirish (74)
    form_74: {
      new_last_name: null,
      new_first_name: null,
      new_middle_name: null,
      change_date: null,
      passport_authority: null,
      passport_serial: null,
      passport_date: null,
      certificate_serial: null,
      certificate_date: null
    },
    params: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      confirmation: null,
      type: null,
      created: null,
      // null — hammasi, 1 — eski (ro'yxatga olingan), 0 — tizimda yaratilgan.
      legacy: null,
      // Saralash: null — standart (yangilari tepada), created_at | command_date.
      sort_by: null,
      sort_dir: 'desc'
    },
    // Eski buyruqni kiritish oynasi.
    // «Qo'shish» oynasi rejimi: create — yaratish, legacy — eski buyruqni ro'yxatdan o'tkazish.
    formMode: 'create',
    legacySaving: false,
    vacations: [],
    vacations55: [],
    vacations62: [],
    workerData: [],
    calculateLoading: false,
    vacationLoading: false,
    vacationId: null,
    structureCheck2: [],
    viewLoading: false,

    workerLoading: false,
    // Xodim/pensioner so'rovlari navbat raqami (poyga himoyasi).
    workerReqId: 0,
    // Ro'yxat so'rovi raqami — kech kelgan eski javob yangi qidiruv natijasini bosib ketmasin.
    listReqId: 0,
    workerList: [],
    // Yuklangan barcha xodimlar (id → option): qidiruvdan keyin `workerList` almashsa ham
    // tanlangan xodim topiladi.
    knownWorkers: {},
    workerParams: {
      organization_id: null,
      page: 1,
      per_page: 100,
      search: null
    },
    totalWorker: 0,

    // Moddiy yordam (73) kimga beriladi: 'worker' | 'pensioner'.
    // Bitta buyruq = bitta tur (aralash emas). Select holati (workerList,
    // workerParams, totalWorker) IKKALASI uchun umumiy — shu sabab qidiruv,
    // scroll va loading ikkala rejimda ham bir xil ishlaydi.
    recipientType: 'worker',

    // Buyruq 75 select'i — bekor qilinadigan (tasdiqlangan) buyruqlar.
    cancelCommandLoading: false,
    cancelCommandReqId: 0,
    cancelCommandList: [],
    cancelCommandParams: {
      // Tanlangan korxona — buyruqlar ro'yxati shu korxona bo'yicha filtrlanadi
      // (backend uni role/org-scope bilan BIRGA qo'llaydi).
      organization_id: null,
      page: 1,
      per_page: 20,
      search: null
    },
    totalCancelCommand: 0,

    isSingleSelect: false,
    sortableConfirmations: [],
    // «Ma'lumotlar» tabi: hujjat tashkilotining mas'ul xodimlari (marshrut API'dan). Rahbar/buxgalter
    // joriy foydalanuvchi ro'yxatida bo'lmasa ham select'da ismi chiqishi uchun qo'shiladi.
    extraConfirmations: [],
    // Yangi buyruqda kelishuvchilar sukut bo'yicha parallel imzolaydi.
    oneByOne: false,
    // 71/73/81 — «Asos» matni (forma holati bilan saqlanadi).
    commandBase: null,
    // 81 — kelishuv turi: 1 tarmoq (default), 2 jamoa.
    agreementType: 1,
    // 81 — kelishuv bandi raqami.
    clauseNumber: null,
    // 81 — moddiy yordam oyi (1–12).
    aidMonth: null,
    // Ariza asosidagi buyruq: { id, number, electronic_number } — korxona/tur/xodim qulflanadi.
    fromApplication: null,
    // Arizadan buyruq yaratilgach o'zgaradi — arizalar ro'yxati yangilanadi.
    applicationLinkedAt: 0,
    workerVacations: [],
    workerVacationLoading: false
  }),
  actions: {
    // `vacationType` — VacationTypeEnum (3 = bola parvarish ta'tili, 45/49).
    // Buyruq 50 faqat shu turdagi faol ta'tilni yakunlaydi, shuning uchun
    // selectda ham boshqa ta'tillar ko'rsatilmaydi (xato tanlash imkonsiz).
    _getWorkerVacation(vacationType = null, latestChildcare = false) {
      const params = {
        page: 1,
        per_page: 100,
        worker_position_id: this.payload.worker,
        vacation_type: vacationType || undefined,
        // Buyruq 50: oxirgi parvarish ta'tili, muddati o'tgan bo'lsa ham.
        latest_childcare: latestChildcare ? 1 : undefined
      }
      this.workerVacationLoading = true
      $ApiService.vacationService
        ._index({ params })
        .then((res) => {
          this.workerVacations = res.data.data.data.map((v) => ({
            id: v.id,
            name: `${v.type.name} (${Utils.timeOnlyDate(v.from)} – ${Utils.timeOnlyDate(v.to)})`,
            to: v.to
          }))
        })
        .finally(() => {
          this.workerVacationLoading = false
        })
    },
    rememberWorkers(list) {
      for (const v of list) this.knownWorkers[v.id] = v
    },
    workerById(id) {
      return this.workerList.find((v) => v.id === id) ?? this.knownWorkers[id]
    },
    // `onFinish` xatoda ham chaqiriladi — aks holda formadagi spinner to'xtamaydi.
    _additionalData(params, callback, onFinish) {
      const id = this.payload.worker
      $ApiService.commandService
        ._additionalData({ id, params })
        .then((res) => {
          callback?.(res.data)
        })
        .finally(() => {
          onFinish?.()
        })
    },
    // Pensioner rejimida ro'yxat `/hrm/pensioner` sahifasi bilan AYNI endpointdan
    // keladi (org-scope backendda xodimlardek qo'llanadi), ustiga tanlangan
    // korxona filtri. Pensionerda foto yo'q — `photo: null`, select fallback
    // avatarni (`Utils.noAvailableImage`) o'zi ko'rsatadi.
    _pensioners(infinity = false) {
      this.workerLoading = true
      // Poyga himoyasi — `_workers`dagi bilan bir xil navbat raqami (select bitta).
      const reqId = ++this.workerReqId
      const params = {
        organization_id: this.workerParams.organization_id,
        page: this.workerParams.page,
        per_page: this.workerParams.per_page,
        search: this.workerParams.search
      }
      $ApiService.pensionerService
        ._index({ params })
        .then((res) => {
          if (reqId !== this.workerReqId) return
          const data = res.data.data.data.map((v) => ({
            ...v,
            name: [v.last_name, v.first_name, v.middle_name].filter(Boolean).join(' '),
            position: v.position,
            id: v.id,
            photo: null
          }))
          this.totalWorker = res.data.data.total
          this.workerList = infinity
            ? Array.from(new Map([...this.workerList, ...data].map((v) => [v.id, v])).values())
            : Array.from(new Map([...data].map((v) => [v.id, v])).values())
          this.rememberWorkers(this.workerList)
        })
        .finally(() => {
          // Eskirgan so'rov `loading`ni o'chirmasin.
          if (reqId === this.workerReqId) this.workerLoading = false
        })
    },
    // Buyruq 75 select'i: tasdiqlangan, bekor qilinmagan buyruqlar (qidiruv + scroll).
    _cancelCommands(infinity = false) {
      this.cancelCommandLoading = true
      const reqId = ++this.cancelCommandReqId
      $ApiService.commandService
        ._selectable({ params: { ...this.cancelCommandParams } })
        .then((res) => {
          if (reqId !== this.cancelCommandReqId) return
          const data = res.data.data.data
          this.totalCancelCommand = res.data.data.total
          this.cancelCommandList = infinity
            ? Array.from(
                new Map([...this.cancelCommandList, ...data].map((v) => [v.id, v])).values()
              )
            : data
        })
        .finally(() => {
          if (reqId === this.cancelCommandReqId) this.cancelCommandLoading = false
        })
    },
    _workers(infinity = false) {
      // Select bitta — manba rejimga qarab almashadi (search/scroll o'zgarmaydi).
      if (this.recipientType === 'pensioner') return this._pensioners(infinity)
      this.workerLoading = true
      let params = {
        ...this.workerParams,
        // 80 — FXSH bekor qilish: faqat FXSH lavozimidagi xodimlar.
        ...(this.payload.command_type === 80 ? { position_type: 2 } : {}),
        // Moddiy yordam (73, 81) — faqat shtatdagi xodimlar (FXSH emas).
        ...([73, 81].includes(this.payload.command_type) ? { staff_only: 1 } : {})
      }
      // 🔴 POYGA HIMOYASI: qidiruv (har harfda), ochilish (search=null) va scroll
      // so'rovlari ketma-ket ketadi, javoblar istalgan tartibda qaytadi —
      // kechroq kelgan FILTRSIZ javob qidiruv natijasini bosib ketardi.
      const reqId = ++this.workerReqId
      $ApiService.workerService
        ._search({ params })
        .then((res) => {
          if (reqId !== this.workerReqId) return
          const data = res.data.data.data.map((v) => ({
            ...v,
            name: v.worker.last_name + ' ' + v.worker.first_name + ' ' + v.worker.middle_name,
            position: v.position?.name || v?.post_name,
            positionMeta: Utils.positionMeta(v),
            id: v.id,
            typeId: v.contract?.type?.id,
            // FXSH xodimida `position` null (shtat lavozimi band qilinmaydi) —
            // lavozim O'RNIGA shartnoma turi ko'rsatiladi. Boshqa turlarda null.
            contractType:
              v.contract?.type?.id === CONTRACT_TYPE_CIVIL ? v.contract?.type?.name : null,
            photo: v.worker?.photo
          }))
          this.totalWorker = res.data.data.total
          this.workerList = infinity
            ? Array.from(new Map([...this.workerList, ...data].map((v) => [v.id, v])).values())
            : Array.from(new Map([...data].map((v) => [v.id, v])).values())
          this.rememberWorkers(this.workerList)
        })
        .finally(() => {
          // Eskirgan so'rov `loading`ni o'chirmasin.
          if (reqId === this.workerReqId) this.workerLoading = false
        })
    },
    // Bir ustun qayta bosilsa yo'nalish almashadi, yangi ustun — kamayish tartibidan.
    _sort(key) {
      if (this.params.sort_by === key) {
        this.params.sort_dir = this.params.sort_dir === 'desc' ? 'asc' : 'desc'
      } else {
        this.params.sort_by = key
        this.params.sort_dir = 'desc'
      }
      this.params.page = 1
      this._index()
    },
    _index() {
      const reqId = ++this.listReqId
      this.loading = true
      const params = {
        ...this.params,
        ...Utils.dateRangeParams(this.params.created),
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined
      }
      $ApiService.commandService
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
    _create(data) {
      this.saveLoading = true
      const applicationId = this.fromApplication?.id

      $ApiService.commandService
        ._create({ data: applicationId ? { ...data, worker_application_id: applicationId } : data })
        .then((res) => {
          this.visible = false
          if (applicationId) {
            this.fromApplication = null
            this.applicationLinkedAt = Date.now()
          } else {
            this._index()
          }
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    // Eski buyruqni ro'yxatga olish (PDF yuklanadi, generatsiya yo'q).
    _createLegacy(formData) {
      this.legacySaving = true
      return $ApiService.commandService
        ._createLegacy({ data: formData })
        .then(() => {
          this.visible = false
          this._index()
        })
        .finally(() => {
          this.legacySaving = false
        })
    },
    _viewCommand(data) {
      this.viewLoading = true
      $ApiService.commandService
        ._viewFile({ data: { ...data, status: 'view' } })
        .then((response) => {
          // Yangi tab o'rniga universal ko'rish oynasi ($MediaViewer) ochiladi;
          // oyna yopilganda blob URL o'zi bo'shatiladi.
          const url = window.URL.createObjectURL(
            new Blob([response.data], { type: 'application/pdf' })
          )
          window.$MediaViewer.showMediaViewer(url, 'pdf', {
            title: i18n.global.t('documentPage.command.previewTitle'),
            revoke: true
          })
        })
        .finally(() => {
          this.viewLoading = false
        })
    },
    snapshotFormState() {
      const state = {}
      for (const key of FORM_STATE_KEYS) state[key] = clone(this[key])
      // Korxona daraxti (children) saqlanmaydi — yorliq uchun o'zi yetarli.
      const stripTree = ({ children: _children, ...org }) => org
      state.payload.organization_id = (state.payload.organization_id || []).map(stripTree)
      state.structureCheck = (state.structureCheck || []).map((v) =>
        v && typeof v === 'object' ? stripTree(v) : v
      )
      // Select yorliqlari uchun faqat tanlangan variantlar saqlanadi.
      const selected = new Set(
        [...(this.payload.workers || []), this.payload.worker].filter(Boolean)
      )
      state.workerList = clone([...selected].map((id) => this.workerById(id)).filter(Boolean))
      state.cancelCommandList = clone(
        this.cancelCommandList.filter((v) => v.id === this.payload.cancel_command_id)
      )
      return stripMasked(state)
    },
    restoreFormState(state) {
      for (const key of FORM_STATE_KEYS) {
        if (state?.[key] !== undefined) this[key] = clone(state[key])
      }
      this.workerList = clone(state?.workerList || [])
      this.knownWorkers = {}
      this.rememberWorkers(this.workerList)
      this.totalWorker = this.workerList.length
      this.cancelCommandList = clone(state?.cancelCommandList || [])
      const orgId = this.payload.organization_id?.[0]?.id ?? null
      this.workerParams.organization_id = orgId
      this.workerParams.page = 1
      this.workerParams.search = null
      this.cancelCommandParams.organization_id = orgId
      if (state?.legacy) this.fillLegacyForm(state.data || {})
      // Eski saqlangan formalarda «Asos» yo'q edi — buyruq ma'lumotidan olinadi.
      if (this.commandBase == null && [71, 73, 81].includes(this.payload.command_type)) {
        this.commandBase = state?.data?.base ?? state?.data?.command_additional?.base ?? null
      }
      if (state?.agreementType === undefined && this.payload.command_type === 81) {
        this.agreementType = Number(state?.data?.command_additional?.agreement_type) || 1
      }
      if (state?.aidMonth === undefined && this.payload.command_type === 81) {
        this.aidMonth = Number(state?.data?.command_additional?.month) || null
      }
      if (state?.clauseNumber === undefined && this.payload.command_type === 81) {
        this.clauseNumber =
          String(state?.data?.command_additional?.clause_number ?? '').trim() || null
      }
    },
    // Eski buyruq: saqlangan `data` maydonlari turga mos `form_N` blokiga ko'chiriladi.
    fillLegacyForm(data) {
      const type = this.payload.command_type
      const key = [51, 52, 53, 54].includes(type)
        ? 'form_51'
        : [34, 35, 39].includes(type)
          ? 'form_34'
          : type >= 32 && type <= 39
            ? 'form_32'
            : `form_${type}`
      const form = this[key]
      if (!form || typeof form !== 'object') return
      const toValue = (v) => {
        if (typeof v !== 'string') return v
        if (/^\d{4}-\d{2}-\d{2}/.test(v)) return new Date(v.slice(0, 10) + 'T00:00:00').getTime()
        if (/^\d{2}:\d{2}/.test(v)) return new Date(`1970-01-01T${v.slice(0, 5)}:00`).getTime()
        return v
      }
      for (const k of Object.keys(form)) {
        if (data[k] !== undefined && data[k] !== null) form[k] = toValue(data[k])
      }
    },
    _form(id) {
      return $ApiService.commandService._form({ id }).then((res) => res.data.data)
    },
    // Hujjatning JORIY marshruti (kelishuvchilar, rollar, tartib) — «Kelishuvchilar» oynasida
    // o'zgartirilgan bo'lishi mumkin, saqlangan forma holati esa eskirgan. Shu sabab «Ma'lumotlar»
    // ochilganda ro'yxat shu yerdan olinadi; saqlashda ham aynan shu yuboriladi (marshrut buzilmaydi).
    async _loadLiveRoute(documentId) {
      const params = { model: Utils.documentModels.command, document_id: documentId }
      const [routeRes, approverRes] = await Promise.all([
        $ApiService.documentService._documentRoute({ params }),
        $ApiService.documentService._documentRouteApprovers({ params })
      ])
      const approvers = (approverRes.data.data || []).map((v) => ({
        position: v.position,
        ...v.worker,
        id: v.id
      }))
      this.extraConfirmations = approvers
      const route = routeRes.data.data
      // Tahrirlanmaydigan hujjat (tasdiqlangan va h.k.) — saqlangan forma holati qoladi.
      if (!route || route.locked || !route.items?.length) return
      // Navbat tartibi `order` bo'yicha (bo'lsa); id'siz qator tashlab ketiladi.
      const routeItems = route.items
        .filter((p) => p.confirmation_worker_id != null)
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      const items = routeItems.map((p) => {
        const id = p.confirmation_worker_id
        const a = approvers.find((v) => v.id === id)
        const saved = this.sortableConfirmations.find((v) => v.id === id)
        return {
          id,
          role: p.role === 'view' ? 'view' : 'sign',
          data: a
            ? {
                firstName: a.first_name,
                lastName: a.last_name,
                middleName: a.middle_name,
                photo: a.photo,
                position: a.position || ''
              }
            : saved?.data || {}
        }
      })
      this.sortableConfirmations = [
        ...items.filter((v) => v.role !== 'view'),
        ...items.filter((v) => v.role === 'view')
      ]
      this.payload.confirmations = this.sortableConfirmations.map((v) => v.id)
      // `mode` kelmasa saqlangan forma holatidagi tartib qoladi — aks holda tartibli buyruq
      // jimgina parallelga aylanib, «Saqlash» da hammaga `order: 1` ketardi.
      if (route.mode) this.oneByOne = route.mode === 'sequential'
    },
    _signersPreview(id, data) {
      return $ApiService.commandService._signersPreview({ id, data }).then((res) => res.data.data)
    },
    _updateCommand(id, data) {
      this.saveLoading = true
      return $ApiService.commandService._update({ id, data }).finally(() => {
        this.saveLoading = false
      })
    },
    _delete() {
      this.deleteLoading = true
      $ApiService.commandService
        ._delete({ id: this.elementId })
        .then((res) => {
          // Oxirgi sahifadagi yagona qator o'chirilsa — bo'sh sahifada qolmasin.
          if (this.list.length === 1 && this.params.page > 1) this.params.page -= 1
          this._index()
        })
        .finally(() => {
          this.deleteLoading = false
        })
    },
    _calculateVacation(data, idx, isActual = () => true) {
      this.calculateLoading = true
      $ApiService.vacationService
        ._vacationCalculate({ data: { worker_positions: [data] } })
        .then((res) => {
          if (!isActual()) return
          const data = res.data.data[0]
          this.vacations[idx].result = {
            ...data,
            all_day: data.all_day.toString(),
            period_from: new Date(data.period_from).getTime(),
            period_to: new Date(data.period_to).getTime(),
            to: new Date(data.to).getTime(),
            work_day: new Date(data.work_day).getTime()
          }
        })
        .finally(() => {
          this.calculateLoading = false
        })
    },
    openVisible(data) {
      this.visible = data
    },
    // Tasdiqlangan arizadan buyruq: forma tozalanib, korxona/tur/xodim arizadan to'ldiriladi.
    openFromApplication(prefill) {
      this.resetForm()
      const wp = prefill.worker_position
      const worker = wp.worker || {}
      const option = {
        id: wp.id,
        name: [worker.last_name, worker.first_name, worker.middle_name].filter(Boolean).join(' '),
        position: wp.position,
        photo: worker.photo,
        worker
      }
      const type = prefill.command_types?.[0] ?? null
      this.fromApplication = {
        id: prefill.application.id,
        number: prefill.application.number,
        electronic_number: prefill.application.electronic_number,
        type_name: prefill.application.type?.name ?? null
      }
      this.payload.organization_id = [prefill.organization]
      this.structureCheck = [prefill.organization.id]
      this.workerParams.organization_id = prefill.organization.id
      this.payload.command_type = type
      this.recipientType = 'worker'
      this.workerList = [option]
      this.rememberWorkers(this.workerList)
      this.totalWorker = 1
      this.payload.workers = [wp.id]
      if (type === 73) {
        this.workerData = [
          {
            worker: option,
            id: wp.id,
            reason: prefill.reason ?? null,
            type: null,
            amount: null,
            base: null
          }
        ]
      }
      this.formMode = 'create'
      this.visible = true
    },

    resetForm() {
      // Formaning BARCHA qismi boshlang'ich holatga qaytadi — rahbar, buxgalter, kelishuvchilar,
      // korxona va xodim qatorlari ham. Ilgari ular qolib ketar, bekor qilib qayta ochilganda
      // eski qiymatlar ko'rinardi. Quyidagi qatorlar ayrim maydonlarga o'z standart qiymatini beradi.
      const fresh = commandStoreOptions.state()
      for (const key of FORM_STATE_KEYS) this[key] = fresh[key]
      this.extraConfirmations = []
      this.workerList = []
      this.knownWorkers = {}
      this.totalWorker = 0
      this.workerParams.page = 1
      this.workerParams.search = null
      this.workerParams.organization_id = null

      this.resetPayload()
      this.resetPayload46()
      this.resetPayload34()
      this.resetPayload32()

      this.vacations = []
      this.commandBase = null
      this.agreementType = 1
      this.clauseNumber = null
      this.aidMonth = null

      this.form_44.vacation_id = null
      this.form_44.new_date = null
      this.form_44.rest_day = null
      this.form_44.reason = null
      this.form_50.to = null
      this.form_50.work_day = null
      this.form_50.vacation_status = 1
      this.form_50.vacation_finish_status = 1
      this.form_50.child_age = 2
      this.form_50.vacation_id = null

      this.form_47.vacation_reason_day = '4'
      this.form_47.vacation_reason_type = null
      this.form_47.to = today
      this.form_47.work_day = addDayToDate(today, 4)
      this.form_47.type = null
      this.form_47.base = null

      this.form_74.new_last_name = null
      this.form_74.new_first_name = null
      this.form_74.new_middle_name = null
      this.form_74.change_date = null
      this.form_74.passport_authority = null
      this.form_74.passport_serial = null
      this.form_74.passport_date = null
      this.form_74.certificate_serial = null
      this.form_74.certificate_date = null

      // 56/57/58 — hujjatgina buyruqlar
      this.form_56 = {
        work_date: null,
        start_time: null,
        end_time: null,
        duration: null,
        reason: null,
        responsible: null
      }
      this.form_57 = {
        work_date: null,
        start_time: null,
        end_time: null,
        duration: null,
        reason: null,
        responsible: null,
        pay_type: 2,
        rest_date: null,
        rest_start_time: null,
        rest_end_time: null
      }
      this.form_58 = {
        suspension_reason: null,
        from: null,
        to: null,
        act_date: null,
        responsible: null
      }
      this.form_59 = {
        from: null,
        military_office: null,
        reference_date: null,
        reference_number: null
      }
      this.form_60 = {
        from: null,
        to: null,
        military_office: null,
        reference_date: null,
        reference_number: null
      }

      this.form_76 = {
        from: null,
        to: null,
        training_center: null,
        training_course: null,
        profession: null,
        acting_worker_position_id: null,
        acting_option: null,
        telegram_number: null,
        learning_center_id: null,
        manual: { center: false, course: false, profession: false }
      }

      this.form_79 = {
        mentor_worker_position_id: null,
        mentor_option: null,
        mentor_date: null,
        from: null,
        to: null,
        mentor_percent: null
      }

      this.form_82 = { day_off_date: null, base: null }

      this.form_86 = {
        court_name: null,
        court_date: null,
        court_time: null,
        reference_date: null,
        reference_number: null,
        head_position_id: null,
        head_option: null
      }

      this.form_87 = {
        recipient_manual: false,
        target_organization_id: null,
        target_department_id: null,
        recipient_name: null,
        from: null,
        to: null,
        basis_document: null,
        reference_date: null,
        reference_number: null,
        supervisor_position_id: null,
        supervisor_option: null
      }

      this.form_89 = {
        vacation_id: null,
        reason: null,
        leftover_total: null,
        all_day: null,
        from: null,
        to: null,
        work_day: null,
        period_from: null,
        period_to: null,
        reference_number: null,
        reference_date: null
      }

      this.form_88 = {
        rows: [],
        hr_position_id: null,
        hr_option: null,
        head_position_id: null,
        head_option: null,
        supervisor_position_id: null,
        supervisor_option: null
      }

      this.form_83 = {
        from: null,
        to: null,
        indefinite: false,
        department_id: [],
        department_position_id: null,
        extra_pay_type: 1,
        extra_pay_amount: null,
        extra_pay_percent: null,
        base: null
      }
      this.form_84 = {
        from: null,
        to: null,
        extra_pay_type: 1,
        extra_pay_amount: null,
        extra_pay_percent: null,
        base: null
      }
      this.form_85 = {
        absent_worker_position_id: null,
        absent_option: null,
        absence_reason: null,
        absence_reason_text: null,
        from: null,
        to: null,
        duty_variant: 1,
        extra_pay_type: 1,
        extra_pay_amount: null,
        extra_pay_percent: null,
        base: null
      }

      this.form_80 = {
        civil_contract_number: null,
        civil_contract_date: null,
        civil_contract_kind: null,
        civil_cancel_date: null,
        hr_worker_position_id: null,
        hr_option: null
      }

      this.form_26 = {
        target_organization_id: null,
        target_department_id: null,
        reason: null,
        transfer_date: null,
        hr_worker_position_id: null,
        hr_option: null
      }

      this.form_75 = {
        cancel_reason: null,
        base_reason: null
      }
      this.form_90 = {
        title: null,
        body: null
      }
      this.pinDirector = null
      this.form_8 = {
        worker_id: null,
        worker: null,
        termination: null,
        department_id: [],
        department_position_id: null,
        position_date: null,
        from: null,
        to: null,
        court_name: null,
        court_decision_date: null
      }
      this.form_5 = {
        pin: null,
        worker_id: null,
        worker: null,
        department_id: [],
        department_position_id: null,
        position_date: null,
        contract_date: null,
        number: null,
        superior_position: null,
        superior_order_date: null,
        superior_order_number: null
      }
      this.cancelCommandList = []
      this.cancelCommandParams.organization_id = null
      this.cancelCommandParams.page = 1
      this.cancelCommandParams.search = null

      // Moddiy yordam (73) qabul qiluvchi turi — har doim xodimdan boshlanadi,
      // aks holda oldingi buyruqdan "pensioner" rejimi qolib ketardi.
      this.recipientType = 'worker'
    },
    resetPayload() {
      this.payload.basis = null
      this.payload.workers = []
      this.payload.worker = null
      this.payload.cancel_command_id = null
      this.payload.organization_id = []
      this.payload.command_number = null
      this.payload.command_type = null
      this.payload.command_date = today
    },
    resetPayload46() {
      this.form_46 = initialPayload46()
      this.form_46.from = today
      this.form_46.main_day = 21
      this.form_46.second_day = 0
      this.form_46.half_two_base = 1
    },
    resetPayload34() {
      this.form_34 = initialPayload34()
      this.form_34.contract_to_date = today
      this.form_34.pension_count.year = 1
      this.form_34.pension_count.count = 1
      this.form_34.pension_coefficient.year = 1
      this.form_34.pension_coefficient.coefficient = 10
      this.form_34.warning_date = today
    },
    resetPayload32() {
      this.form_32 = initialPayload32()
      this.form_32.contract_to_date = today
      this.form_32.pension_count.year = 1
      this.form_32.pension_count.count = 1
      this.form_32.pension_coefficient.year = 1
      this.form_32.pension_coefficient.coefficient = 10
      this.form_32.warning_date = today
    },
    // Xodim almashganda: «Qo'shimchalar» va ularning kun/davrlari oldingi xodimniki — tozalanadi.
    resetAdditional() {
      for (const [form, initial] of [
        [this.form_32, initialPayload32()],
        [this.form_34, initialPayload34()]
      ]) {
        form.command_additional = []
        form.pension_count = initial.pension_count
        form.pension_coefficient = { ...initial.pension_coefficient, coefficient: 10 }
        form.salary_withholding = initial.salary_withholding
        form.compensation = initial.compensation
      }
    },
    lastVacation(callback) {
      let data = {
        worker_positions: [this.vacationId]
      }
      this.vacationLoading = true
      $ApiService.vacationService
        ._lastOne({ data })
        .then((res) => {
          callback?.(res.data.data)
        })
        .finally(() => {
          this.vacationLoading = false
        })
    }
  }
}

export const useCommandStore = defineStore('commandStore', commandStoreOptions)
// «Ma'lumotlar» tabi uchun alohida nusxa — yaratish modalining holatiga tegmaydi.
export const useCommandEditStore = defineStore('commandEditStore', commandStoreOptions)
