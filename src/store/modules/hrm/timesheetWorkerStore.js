import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import dayjs from 'dayjs'
import Utils from '@/utils/Utils.js'
// Tabel turi id → harf. Backenddagi TIMESHEET_TYPE_KEY bilan bir xil.
const TIMESHEET_KEY_BY_ID = {
  1: 'K', 2: 'T', 3: 'РП', 5: 'С', 10: 'К', 14: 'MT', 15: 'ОД', 16: 'У',
  17: 'УВ', 18: 'УД', 19: 'Р', 20: 'ОЧ', 21: 'ОЖ', 22: 'ДО', 24: 'ОЗ',
  25: 'Б', 26: 'Т', 27: 'ЛЧ', 28: 'ВП', 29: 'Г', 31: 'ПР', 32: 'НС',
  33: 'D', 34: 'ЗБ', 35: 'НН'
}
// «Umumiy ish kuni» — Excel'dagi «Форма ФТУ №3» «Haqiqiy ish» ustuni bilan bir xil: kamida bitta
// turda soat > 0 bo'lgan kun. Ta'til, kasallik, safar, «D» va «K 0 soat» sanalmaydi
// (2026-11-13 dev'da eksport bilan solishtirildi: Р×5 + K8 + K0 + T8 → 2 kun, 16 soat).
const isWorkDay = (details) => (details ?? []).some((d) => Number(d.hours) > 0)
// Soat yuritiladigan turlar (backend TIMESHEET_TYPE_HOURS).
export const TIMESHEET_TYPES_WITH_HOURS = new Set([1, 2, 3, 5, 17, 27, 32])
const { t } = i18n.global

// Katak qiymatining solishtiriladigan ko'rinishi: tartib va `null`/`0` soat farqi ahamiyatsiz.
const cellKey = (details) =>
  (details ?? [])
    .map((d) => `${d.status_id ?? d.status}:${d.hours || 0}`)
    .sort()
    .join(',')
export const useTimesheetWorkerStore = defineStore('timesheetWorkerStore', {
  state: () => ({
    list: [],
    days: [],
    totalItems: 0,
    // Saqlanmagan kataklar: `${workerPositionId}|${day}` → { id, day, details }.
    // Qator indeksi emas — sahifa/qidiruv o'zgarsa ham to'g'ri xodimga yoziladi.
    pending: {},
    // Bazadagi holat: `${workerPositionId}|${day}` → cellKey. Faqat undan farq qilgan katak yuboriladi.
    saved: {},
    // Bazadagi katak qiymati (details nusxasi) — tahrirlangan katakda «Oldin: …» ko'rsatish uchun.
    savedCells: {},
    // Tizim hisobi (auto natijasi) — `${wpId}|${day}` → { status, status_id, hours }; bazadan (`auto`) yuklanadi.
    calcBase: {},
    // Tungi smena davomi kunlari (`${wpId}|${day}` → true) — katakda «↳» belgisi.
    nightCont: {},
    calcWorkers: {},
    loading: false,
    saveLoading: false,
    exportLoading: false,
    pinLoading: false,
    pinWorkers: [],
    visible: false,
    elementId: null,
    allPermissionList: [],
    structureCheck: [],
    department: null,
    month: null,
    year: null,
    payload: {
      status: null,
      hours: null,
      status2: null,
      hours2: null,
      // Pastki paneldagi 2-tur juftligi ochiqmi («+» / «−») — 2-tur tozalanganda u ham yopiladi.
      extraOpen: false,
      start: null,
      end: null,
      isClearing: false
    },
    params: {
      page: 1,
      per_page: 20,
      search: null,
      department_id: null
    },
    // Modal ichidagi bo'lim filtri uchun (tabel korxonasi bo'yicha).
    organizationId: null,
    organization: null,
    // Tabelchi rejimi — hujjat aylanishidagi «Tabellar» sahifasidan ochilganda.
    // Bo'lim filtri korxonaning HAMMA bo'limi emas, faqat biriktirilganlari.
    timekeeperMode: false,
    // Ta'til buyrug'i o'zgargan kunlar: `wpId` → kun → { day, status_id }.
    leaveChanged: {},
    autoLoading: false,
    autoRules: null,
    // «Tabelchilar» tabi — tabel korxonasiga biriktirilgan mas'ul xodimlar.
    timekeeperList: [],
    timekeeperLoading: false,
    timekeeperTotal: 0,
    timekeeperParams: { page: 1, per_page: 20, search: null },
    // Ruxsat qulflari: `worker_position_id` → true (qulflangan). Yo'q = OCHIQ,
    // ya'ni default holatda hamma tabelchi shu oy tabelini o'zgartira oladi.
    // Manba — `time_sheet_timekeeper_locks` (tabel + lavozim juftligi).
    timekeeperLocks: {},
    timekeeperLockSaving: false,
    // Tasdiqlovchilar zanjiri — har birining joriy holati bilan.
    confirmationList: [],
    confirmationLoading: false,
    historyList: [],
    historyLoading: false,
    // Ro'yxatdan kelgan qulf holati: yakunlangan / yuborilgan tabel yozilmaydi.
    lock: { status: false, sent_at: null, confirmation: null, locked: false }
  }),
  actions: {
    _confirmations() {
      this.confirmationLoading = true
      $ApiService.timesheetConfirmService
        ._index({ id: this.elementId })
        .then((res) => {
          this.confirmationList = res.data.data.confirmations ?? []
        })
        .finally(() => {
          this.confirmationLoading = false
        })
    },
    // Kelishuvchini ro'yxatdan olib tashlash. Tasdiqlaganini backend bermaydi.
    _deleteConfirmation(confirmationId) {
      return $ApiService.timesheetConfirmService
        ._delete({ id: this.elementId, elementId: confirmationId })
        .then(() => this._confirmations())
    },
    _confirmationHistory() {
      this.historyLoading = true
      $ApiService.timesheetConfirmService
        ._history({ id: this.elementId })
        .then((res) => {
          this.historyList = res.data.data.history ?? []
        })
        .finally(() => {
          this.historyLoading = false
        })
    },
    // Tabelchilar — TABELGA bog'langan endpoint: doira tabel korxonasiga
    // biriktirilganlar bo'yicha (xodimning lavozimi qaysi korxonada ekani emas).
    // Qulf holati ham shu javobda keladi — alohida so'rov shart emas.
    _timekeepers() {
      this.timekeeperLoading = true
      $ApiService.timesheetWorkerService
        ._timekeepers({ id: this.elementId, params: { ...this.timekeeperParams } })
        .then((res) => {
          const rows = res.data.data.data
          this.timekeeperList = rows
          this.timekeeperTotal = res.data.data.total
          this.timekeeperLocks = Object.fromEntries(
            rows.filter((v) => v.locked).map((v) => [v.id, true])
          )
        })
        .finally(() => {
          this.timekeeperLoading = false
        })
    },
    // Optimistik: switch darhol o'zgaradi, so'rov yiqilsa holat qaytariladi.
    // Boshqa tabel ochilganda filtrlarni tozalaydi (eski korxona bo'limi qolmasin).
    resetForTimesheet() {
      this.params.page = 1
      this.params.search = null
      this.params.department_id = null
      this.organizationId = null
      this.organization = null
      this.list = []
      this.days = []
      this.totalItems = 0
      this.timekeeperList = []
      this.timekeeperLocks = {}
      this.timekeeperTotal = 0
      this.timekeeperParams.page = 1
      this.confirmationList = []
      this.historyList = []
      this.pending = {}
      this.saved = {}
      this.savedCells = {}
      this.calcBase = {}
      this.nightCont = {}
      this.calcWorkers = {}
    },
    // Yuklangan qatorlarning bazadagi holati eslab qolinadi (kutilayotganlar qo'yilishidan oldin).
    rememberSaved() {
      for (const w of this.list) {
        for (let day = 1; day <= (this.days.length || 31); day++) {
          this.saved[`${w.id}|${day}`] = cellKey(w.days?.[day])
          this.savedCells[`${w.id}|${day}`] = (w.days?.[day] ?? []).map((d) => ({ ...d }))
        }
      }
    },
    // Ro'yxat qayta yuklangach saqlanmagan kataklar ustidan qayta qo'yiladi.
    reapplyPending() {
      for (const p of Object.values(this.pending)) {
        const row = this.list.findIndex((w) => w.id === p.id)
        if (row >= 0) this.applyLocalCell(row, p.day - 1, p.details, false)
      }
    },
    setTimekeeperLock(workerPositionId, locked) {
      const prev = Boolean(this.timekeeperLocks[workerPositionId])
      if (locked) this.timekeeperLocks[workerPositionId] = true
      else delete this.timekeeperLocks[workerPositionId]

      this.timekeeperLockSaving = true
      $ApiService.timesheetWorkerService
        ._set_timekeeper_lock({
          id: this.elementId,
          data: { worker_position_id: workerPositionId, locked }
        })
        .catch(() => {
          if (prev) this.timekeeperLocks[workerPositionId] = true
          else delete this.timekeeperLocks[workerPositionId]
        })
        .finally(() => {
          this.timekeeperLockSaving = false
        })
    },
    _export(departmentId) {
      if (!departmentId) return Promise.resolve()
      this.exportLoading = true
      return $ApiService.timesheetWorkerService
        ._export({ id: this.elementId, params: { department_id: departmentId } })
        .then((res) => {
          const month = String(this.month + 1).padStart(2, '0')
          Utils.blobFileDownload(
            res.data,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            `tabel-${this.year}-${month}.xlsx`
          )
        })
        .finally(() => {
          this.exportLoading = false
        })
    },
    _index() {
      this.loading = true
      let promises = []
      let params = {
        ...this.params
      }
      promises.push(
        $ApiService.timesheetWorkerService._index({ id: this.elementId, params }).then((res) => {
          this.list = res.data.data.data.map((i) => ({
            ...i,
            days: Object.fromEntries(i.days.map((i) => [i.day, i.details])),
            halfMonth: {
              days: i.days.filter((i) => i.day <= 15 && isWorkDay(i.details)).length,
              hours: i.days
                .filter((i) => i.day <= 15)
                .reduce((sum, day) => {
                  const dayHours = day.details.reduce((daySum, detail) => {
                    return daySum + detail.hours
                  }, 0)
                  return sum + dayHours
                }, 0)
            },
            allMonth: {
              days: i.days.filter((i) => isWorkDay(i.details)).length,
              hours: i.days.reduce((sum, day) => {
                const dayHours = day.details.reduce((daySum, detail) => {
                  return daySum + detail.hours
                }, 0)

                return sum + dayHours
              }, 0)
            }
          }))
          this.hydrateAuto(res.data.data.data)
          this.totalItems = res.data.data.total
          this.rememberSaved()
          this.reapplyPending()
        })
      )
      promises.push(
        $ApiService.timesheetWorkerService._get_days({ id: this.elementId }).then((res) => {
          this.days = res.data.data.days
          this.month = res.data.data.month - 1
          this.year = res.data.data.year
          this.department = res.data.data.department
          this.organization = res.data.data.organization ?? null
          if (res.data.data.organization_id) this.organizationId = res.data.data.organization_id
        })
      )
      Promise.all(promises).then(() => {
        this.loading = false
      })
    },
    _index_workers() {
      this.loading = true
      let params = {
        ...this.params
      }
      $ApiService.timesheetWorkerService
        ._index({ id: this.elementId, params })
        .then((res) => {
          this.list = res.data.data.data.map((i) => ({
            ...i,
            days: Object.fromEntries(i.days.map((i) => [i.day, i.details])),
            halfMonth: {
              days: i.days.filter((i) => i.day <= 15 && isWorkDay(i.details)).length,
              hours: i.days
                .filter((i) => i.day <= 15)
                .reduce((sum, day) => {
                  const dayHours = day.details.reduce((daySum, detail) => {
                    return daySum + detail.hours
                  }, 0)
                  return sum + dayHours
                }, 0)
            },
            allMonth: {
              days: i.days.filter((i) => isWorkDay(i.details)).length,
              hours: i.days.reduce((sum, day) => {
                const dayHours = day.details.reduce((daySum, detail) => {
                  return daySum + detail.hours
                }, 0)

                return sum + dayHours
              }, 0)
            }
          }))
          this.hydrateAuto(res.data.data.data)
          this.totalItems = res.data.data.total
          this.rememberSaved()
          this.reapplyPending()
        })
        .finally(() => {
          this.loading = false
        })
    },
    // Filtr o'zgarganda ro'yxat birinchi sahifadan qayta yuklanadi.
    applyFilters() {
      this.params.page = 1
      this._index_workers()
    },
    // Lokal ko'rinish: tanlangan katakcha darhol qiymat bilan to'ladi (yoki
    // tozalash rejimida bo'shaydi). Serverga esa «Saqlash» bosilganda ketadi —
    // navbatchilik grafigidagi bilan bir xil yondashuv.
    applyLocalCell(row, col, details, track = true) {
      const worker = this.list[row]
      if (!worker) return
      const day = col + 1
      if (track) {
        const key = `${worker.id}|${day}`
        // Bazadagi bilan bir xil bo'lsa kutilayotganlardan chiqadi — o'zgarmagan katak yuborilmaydi.
        if (cellKey(details) === (this.saved[key] ?? '')) delete this.pending[key]
        else {
          this.pending[key] = {
            id: worker.id,
            day,
            details: (details ?? []).map((d) => ({ ...d }))
          }
        }
      }
      if (!details?.length) delete worker.days[day]
      else {
        // `status_id` SHART — rang shu bo'yicha tanlanadi (har tur o'z rangida).
        // Soat qo'yilmaydigan turda `null` qoladi — katakchada `0` chiqmasin
        // («Natija» namunasidagi bilan bir xil ko'rinish).
        worker.days[day] = details.map((d) => ({
          status: d.status,
          status_id: d.status_id,
          hours: d.hours ?? null
        }))
      }
      this.recalcWorker(row)
    },

    recalcWorker(row) {
      const worker = this.list[row]
      if (!worker) return
      const entries = Object.entries(worker.days || {})
      const sum = (list) =>
        list.reduce((total, [, details]) => total + details.reduce((a, d) => a + (d.hours || 0), 0), 0)
      const half = entries.filter(([day]) => Number(day) <= 15)
      worker.allMonth = { days: entries.filter(([, d]) => isWorkDay(d)).length, hours: sum(entries) }
      worker.halfMonth = { days: half.filter(([, d]) => isWorkDay(d)).length, hours: sum(half) }
    },

    // Har katak O'Z qiymati bilan bitta so'rovda; xato bo'lsa kutilayotganlar saqlanib qoladi.
    async _save() {
      const items = Object.values(this.pending)
      if (!items.length) return false
      const dayOf = (day) =>
        dayjs().year(this.year).month(this.month).date(day).format('YYYY-MM-DD')
      const cells = items.map((p) => ({
        id: p.id,
        day: dayOf(p.day),
        details: p.details.map((d) => ({ status: d.status_id, hours: d.hours ?? null }))
      }))
      this.saveLoading = true
      try {
        await $ApiService.timesheetWorkerService._saveCells({
          id: this.elementId,
          data: { cells }
        })
        // Yuborilganlar endi bazadagi holat; o'rtada o'zgargan katak kutishda qoladi.
        for (const p of items) {
          const key = `${p.id}|${p.day}`
          const was = this.savedCells[key]?.[0]?.status_id
          this.saved[key] = cellKey(p.details)
          this.savedCells[key] = p.details.map((d) => ({ ...d }))
          if (p.details[0]?.status_id !== was) delete this.leaveChanged[p.id]?.[p.day]
          if (this.pending[key] === p) delete this.pending[key]
        }
        // Ikkinchi tur saqlangach tozalanadi — keyingi to'ldirishlarga ergashmasin.
        // Juftlik ham yopiladi, aks holda panelda bo'sh «Qo'shimcha tur» qolib ketadi.
        this.payload.status2 = null
        this.payload.hours2 = null
        this.payload.extraOpen = false
        this._index_workers()
        return true
      } finally {
        this.saveLoading = false
      }
    },
    // Auto hisoblash — JORIY SAHIFADAGI xodimlar uchun. Natija lokal
    // qo'yiladi (katakchalar to'ladi), bazaga «Saqlash» bosilganda ketadi.
    // `workerPositionIds` berilsa faqat o'shalar hisoblanadi (qator menyusidagi
    // «Qayta hisoblash»); berilmasa — joriy sahifadagi hamma xodim («Auto»).
    // Saqlangan tizim hisobi — «tizimdan farq» belgisi qayta ochilganda ham ko'rinsin.
    hydrateAuto(rows) {
      for (const w of rows ?? []) {
        this.leaveChanged[w.id] = Object.fromEntries((w.leave_changed ?? []).map((d) => [d.day, d]))
        if (w.auto) this.applyAutoBase(w.id, w.auto.days ?? [], w.auto.continuation_days ?? [])
      }
    },
    // Xodimning tizim hisobini (avto) panjara xotirasiga qo'yadi.
    applyAutoBase(id, days, continuationDays) {
      this.calcWorkers[id] = true
      for (let day = 1; day <= (this.days.length || 31); day++) {
        delete this.calcBase[`${id}|${day}`]
        delete this.nightCont[`${id}|${day}`]
      }
      for (const day of continuationDays) this.nightCont[`${id}|${day}`] = true
      for (const d of days) {
        this.calcBase[`${id}|${d.day}`] = {
          status: TIMESHEET_KEY_BY_ID[d.status] ?? null,
          status_id: d.status,
          hours: TIMESHEET_TYPES_WITH_HOURS.has(d.status) ? (d.hours ?? 0) : null,
          // Tungi smenada kirish/chiqish yo'q — katak sariq belgilanadi.
          needs_check: Boolean(d.needs_check)
        }
      }
    },
    async autoCalc(workerPositionIds = null) {
      const ids = (workerPositionIds ?? this.list.map((w) => w.id)).filter(Boolean)
      if (!ids.length) return null
      this.autoLoading = true
      try {
        const res = await $ApiService.timesheetWorkerService._auto_calc({
          id: this.elementId,
          data: { worker_position_ids: ids }
        })
        const items = res.data.data ?? []
        let filled = 0
        for (const item of items) {
          const row = this.list.findIndex((w) => w.id === item.id)
          if (row < 0) continue
          // Tizim hisobi eslab qolinadi (backend ham saqlaydi): qaytmagan kunlar bo'sh (0 soat).
          this.applyAutoBase(item.id, item.days ?? [], item.continuation_days ?? [])
          for (const d of item.days ?? []) {
            this.applyLocalCell(row, d.day - 1, [
              {
                status: TIMESHEET_KEY_BY_ID[d.status] ?? null,
                status_id: d.status,
                hours: TIMESHEET_TYPES_WITH_HOURS.has(d.status) ? (d.hours ?? 0) : null
              }
            ])
            filled++
          }
        }
        const checks = items.reduce((n, it) => n + (it.days ?? []).filter((d) => d.needs_check).length, 0)
        return { workers: items.length, cells: filled, checks }
      } finally {
        this.autoLoading = false
      }
    },

    // Tabel raqamini saqlaydi; muvaffaqiyatli bo'lsa qatordagi qiymat ham yangilanadi.
    async updateTableNumber(workerPositionId, value) {
      const res = await $ApiService.timesheetWorkerService._update_table_number({
        id: this.elementId,
        workerPositionId,
        data: { table_number: value || null }
      })
      const table = res.data?.data?.table ?? null
      const row = this.list.find((w) => w.id === workerPositionId)
      if (row) row.table = table
      return table
    },

    async dayDetail(workerPositionId, date) {
      const res = await $ApiService.timesheetWorkerService._day_detail({
        id: this.elementId,
        params: { worker_position_id: workerPositionId, date }
      })
      return res.data.data
    },

    // O'zgarishlar tarixi — `{ current_page, total, data }`.
    async fetchChanges(params) {
      const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v != null))
      const res = await $ApiService.timesheetWorkerService._changes({ id: this.elementId, params: clean })
      return res.data.data
    },
    async autoCalcRules() {
      if (this.autoRules) return this.autoRules
      const res = await $ApiService.timesheetWorkerService._auto_calc_rules()
      this.autoRules = res.data.data
      return this.autoRules
    },

    _check_pin(v) {
      this.pinLoading = true
      $ApiService.timesheetWorkerService
        ._check_worker(v)
        .then((res) => {
          this.pinWorkers = res.data.data.map((i) => ({
            ...i,
            disabled: !!this.list.find((j) => j.id === i.id)
          }))
        })
        .finally(() => {
          this.pinLoading = false
        })
    },
    _prepend_workers(v) {
      this.list.unshift({
        days: {},
        allMonth: {},
        halfMonth: {},
        id: v.id,
        name: `${v.worker.last_name[0]}.${v.worker.middle_name[0]}.${v.worker.first_name}`,
        photo: v.worker?.photo,
        position: v.post_name
      })
      this.pinWorkers = []
    },
    openVisible(data) {
      this.visible = data
    },
    resetSelection() {
      this.payload.start = null
      this.payload.end = null
    },
    resetStatuses() {
      this.payload.status = null
      this.payload.hours = null
      this.payload.status2 = null
      this.payload.hours2 = null
      this.payload.extraOpen = false
    },
    resetAll() {
      this.payload.status = null
      this.payload.hours = null
      this.payload.status2 = null
      this.payload.hours2 = null
      this.payload.extraOpen = false
      this.payload.start = null
      this.payload.end = null
      this.payload.isClearing = false
    }
  }
})
