import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import { Utils } from '@utils'
import { useAccountStore } from '@/store/modules/app/accountStore.js'
import { showAlert } from '@/components/notify/alertDialog.js'
import { signersToRequest } from '@/utils/signerRoute.js'

const { t } = i18n.global

const initialPayload = () => ({
  year: new Date().getFullYear() + 1,
  director_id: null,
  trade_union_id: null,
  creator_id: null,
  date: new Date().getTime()
})

const initialGrid = () => ({
  visible: false,
  id: null,
  summary: null,
  rows: [],
  total: 0,
  loading: false,
  exporting: false,
  // Saqlanmagan o'zgarishlar: { [rowId]: { month, period_from, period_to, table_number, main_day, additional } }.
  dirty: {},
  // O'zgargan qatorlarning to'liq holati (sahifa almashsa ham tekshirish uchun) va xato qatorlar.
  dirtyRows: {},
  invalidIds: [],
  saving: false,
  params: {
    page: 1,
    per_page: 50,
    search: null,
    department_id: null,
    state: 'all',
    month: null
  }
})

const initialWork = () => ({
  department_id: null,
  summary: null,
  workers: [],
  total: 0,
  loading: false,
  params: { page: 1, per_page: 30, search: null, state: 'all', month: null },
  workerId: null,
  // Tanlangan xodimning ro'yxatdagi oxirgi o'rni — filtr sabab ro'yxatdan chiqsa ham «Keyingi» ishlaydi.
  lastIdx: 0,
  card: null,
  cardLoading: false,
  periodId: null,
  // Tanlangan davr formasi: { month, main_day, additional: { [id]: kun }, rest_day }.
  form: null,
  // Formaning saqlangan holati (o'zgarishni aniqlash uchun) va saqlashga tayyorligi.
  saved: '',
  canSave: false,
  saving: false
})

// Forma holati solishtirish uchun: 0 kunli qo'shimchalar hisobga olinmaydi.
const formKey = (f) =>
  f
    ? JSON.stringify([
        f.month || null,
        Number(f.main_day) || 0,
        Object.entries(f.additional)
          .filter(([, v]) => Number(v) > 0)
          .sort(([a], [b]) => a.localeCompare(b))
      ])
    : ''

// Bo'linma hujjati formasi.
const initialDocForm = () => ({
  year: null,
  // Tanlangan korxona: { id, name }.
  organization: null,
  // departments — bo'limlar bo'yicha, workers — bittalab xodimlar.
  mode: 'departments',
  // Tanlangan bo'limlar yoki xodimlar (mode bo'yicha).
  ids: [],
  document_date: new Date().getTime(),
  number: null,
  director_id: null,
  confirmations: []
})

const initialDocs = () => ({
  list: [],
  loading: false,
  visible: false,
  saving: false,
  previewing: false,
  // Yaratilgandan keyin ochiladigan hujjat id.
  openId: null,
  // Ro'yxat filtri: bo'lim.
  department_id: null,
  form: initialDocForm(),
  // Tanlangan korxonaning rahbar va kelishuvchilari.
  people: [],
  peopleLoading: false,
  // Bittalab tanlash uchun: hali hujjatga kirmagan xodimlar.
  workers: { list: [], total: 0, loading: false, page: 1, per_page: 50, search: null },
  // Kelishuvchilar tartibi (UISignerList) va ketma-ket/parallel rejim.
  signers: [],
  oneByOne: false,
  readiness: null,
  readinessLoading: false,
  // Tanlangan bo'limlar xodimlari (hujjat jadvali ko'rinishi).
  rows: { list: [], total: 0, loading: false, page: 1, per_page: 20, part: 0 }
})

export const useVacationScheduleStore = defineStore('vacationScheduleStore', {
  state: () => ({
    list: [],
    loading: false,
    saveLoading: false,
    deleteLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    totalItems: 0,
    // Oxirgi so'rovda qidiruv yoki filtr bo'lganmi — bo'sh holat matni shunga qarab.
    searched: false,
    structureCheck: [],
    structureCheck2: [],
    payload: initialPayload(),
    params: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: []
    },
    // Tahrirlashda grafikning o'z rahbari va kasaba raisi — ular joriy foydalanuvchining kelishuvchilar
    // ro'yxatida bo'lmasligi mumkin (boshqa tashkilot), aks holda select bo'sh ko'rinadi.
    headerPeople: [],
    creator: {
      list: [],
      loading: false,
      total: 0,
      params: {
        page: 1,
        per_page: 15,
        search: null
      }
    },
    // Sahifa tablari: list — Ro'yxat, work — Ishlash, docs — Hujjatlar.
    tab: 'docs',
    // Tanlangan grafik (yil); tablar shu grafik bo'yicha ishlaydi.
    activeId: null,
    // Yil almashganda yangi yilga o'tadigan tanlov va filtrlar.
    keep: null,
    // Yil/korxona so'rovi tartib raqami: faqat oxirgi tanlov ochiladi.
    openSeq: 0,
    // Tanlangan yil (grafigi bo'lmasa ham saqlanadi).
    year: null,
    // Grafigi yo'q yilda tanlangan korxona: { id, name }.
    org: null,
    years: [],
    yearsLoading: false,
    // Ro'yxat tabi (grafik qatorlari).
    grid: initialGrid(),
    work: initialWork(),
    // Hujjatlar tabi: tanlangan grafikning bo'linma hujjatlari.
    docs: initialDocs()
  }),
  getters: {
    // Umumiy yil ro'yxati; grafik id selectYearValue'da aniqlanadi.
    yearOptions: () => Utils.yearList.map((y) => ({ label: y.name, value: y.id })),
    // Hujjatlar filtri: tanlangan yilda grafigi bor korxonalar (qiymat — grafik id).
    docOrgOptions: (state) => {
      const year = state.year ?? state.years.find((v) => v.id === state.activeId)?.year
      return state.years
        .filter((v) => v.year === year && v.organization)
        .map((v) => ({ label: v.organization.name, value: v.id }))
    },
    activeOrg: (state) => state.years.find((v) => v.id === state.activeId)?.organization ?? state.org,
    activeOrgId() {
      return this.activeOrg?.id ?? null
    },
    workDirty: (state) => Boolean(state.work.form) && formKey(state.work.form) !== state.work.saved,
    workIdx: (state) => state.work.workers.findIndex((r) => r.worker.id === state.work.workerId),
    activeYear: (state) => state.year ?? state.years.find((v) => v.id === state.activeId)?.year ?? null
  },
  actions: {
    _fetchCreator(infinity = false) {
      this.creator.loading = true
      const params = { ...this.creator.params }
      $ApiService.workerService
        ._index({ params })
        .then((res) => {
          const data = res.data.data.data.map((v) => ({
            name: v.worker.last_name + ' ' + v.worker.first_name + ' ' + v.worker.middle_name,
            position: v.position?.name || v?.post_name,
            id: v.id,
            photo: v.worker?.photo
          }))
          this.creator.total = res.data.data.total
          // Tahrirlashda tanlangan tuzuvchi birinchi sahifada bo'lmasa ham nomi yo'qolmasin.
          const selected = this.creator.list.filter((v) => v.id === this.payload.creator_id)
          this.creator.list = infinity
            ? Array.from(new Map([...this.creator.list, ...data].map((v) => [v.id, v])).values())
            : Array.from(new Map([...selected, ...data].map((v) => [v.id, v])).values())
        })
        .finally(() => {
          this.creator.loading = false
        })
    },
    // `search` — korxona / rahbar / tuzuvchi F.I.Sh. (backend `year` filtrini ham qabul qiladi).
    _index() {
      this.loading = true
      this.searched = !!this.params.search?.trim() || this.params.organizations.length > 0
      const params = {
        ...this.params,
        organizations: this.params.organizations.map((v) => v.id).toString() || undefined
      }
      $ApiService.vacationScheduleService
        ._index({ params })
        .then((res) => {
          this.list = res.data.data.data
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          this.loading = false
        })
    },
    headerData() {
      return {
        director_id: this.payload.director_id,
        trade_union_id: this.payload.trade_union_id,
        creator_id: this.payload.creator_id,
        date: Utils.timeToZone(this.payload.date)
      }
    },
    // Yaratilgach grafik ichi darhol ochiladi.
    _createSchedule() {
      this.saveLoading = true
      $ApiService.vacationScheduleService
        ._createSchedule({ data: { ...this.headerData(), year: this.payload.year } })
        .then((res) => {
          this.visible = false
          this._index()
          const id = res.data?.data?.id
          this._years(id)
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _updateHeader() {
      this.saveLoading = true
      $ApiService.vacationScheduleService
        ._updateHeader({ id: this.elementId, data: this.headerData() })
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
      $ApiService.vacationScheduleService
        ._delete({ id: this.elementId })
        .then(() => {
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
      this.headerPeople = []
      this.payload = initialPayload()
    },

    // ---- Tanlangan grafik ----
    // Korxona grafiklari (yil tanlovi uchun); berilgan yoki eng oxirgi yil tanlanadi.
    _years(selectId = null) {
      const seq = this.openSeq
      const stale = () => seq !== this.openSeq
      this.yearsLoading = true
      return $ApiService.vacationScheduleService
        ._index({ params: { page: 1, per_page: 50 } })
        .then((res) => {
          const list = res.data.data.data
          if (stale()) {
            // Kutish paytida boshqa yil tanlangan: ro'yxat to'ldiriladi, tanlov o'zgarmaydi.
            const rest = this.years.filter((v) => !list.some((n) => n.id === v.id))
            this.years = [...list, ...rest].sort((a, b) => b.year - a.year)
            return
          }
          this.years = [...list].sort((a, b) => b.year - a.year)
          const keep = this.years.find((v) => v.id === (selectId ?? this.activeId))
          if (!keep && !selectId && this.canWrite())
            return this.openOrgYear(useAccountStore().account?.organization, this.defaultYear())
          // Berilgan grafik ro'yxatning birinchi 50 tasiga kirmasa ham tanlanadi.
          const id = keep?.id ?? selectId ?? this.pickGrafik(this.years[0]?.year) ?? null
          if (id !== this.activeId || selectId) this.selectYear(id)
        })
        .finally(() => {
          if (!stale()) this.yearsLoading = false
        })
    },
    ownOrgId() {
      return useAccountStore().account?.organization?.id ?? null
    },
    // Yil bo'yicha grafik: avval tanlangan (bo'lmasa o'z) korxonaniki, bo'lmasa shu yilning birinchisi.
    pickGrafik(year) {
      const list = this.years.filter((v) => v.year === year)
      const orgId = this.activeOrgId ?? this.ownOrgId()
      return (list.find((v) => v.organization?.id === orgId) ?? list[0])?.id ?? null
    },
    selectYearValue(year) {
      // Boshqa yil hali ochilayotgan bo'lsa, avvalgi yilga qaytish ham ishlaydi.
      if (year === this.activeYear && !this.yearsLoading) return
      const org = this.activeOrg ?? useAccountStore().account?.organization
      // Korxona o'sha-o'sha: tanlangan xodim, bo'lim va filtrlar yangi yilda ham qoladi.
      const { workerId, department_id, lastIdx, params } = this.work
      const page = params.state === 'all' && !params.month ? params.page : 1
      return this.openOrgYear(org, year, {
        work: { workerId, department_id, lastIdx, params: { ...params, page } },
        gridParams: { ...this.grid.params, page: 1 }
      })
    },
    // Korxona+yil grafigini ochadi; yil almashsa ham korxona o'zgarmaydi.
    async openOrgYear(org, year, keep = null) {
      // Tez-tez almashtirilsa faqat oxirgi tanlov ochiladi.
      const seq = ++this.openSeq
      const stale = () => seq !== this.openSeq
      this.keep = keep
      const own = !org || org.id === this.ownOrgId()
      this.yearsLoading = true
      try {
        const found = await this._findGrafik(org?.id ?? this.ownOrgId(), year)
        if (stale()) return
        // O'z korxonasi: borida yangi xodimlar qo'shiladi; yangi grafik faqat joriy va kelasi yilga yaratiladi.
        if (own && this.canWrite() && (found || this.canCreateYear(year)))
          return await this._ensure(year, found, stale)
        // Boshqa korxona grafigi ham hozirgi shtat bilan to'ldiriladi.
        if (found && this.canWrite()) await $ApiService.vacationScheduleService._sync({ id: found.id })
        if (stale()) return
        this.year = year
        // Grafik bo'lmasa ham korxona xodimlari bo'sh grafik bilan chiqadi.
        this.org = found ? null : org
        this.selectYear(found?.id ?? null)
      } finally {
        if (!stale()) {
          this.keep = null
          this.yearsLoading = false
        }
      }
    },
    // Ro'yxatning birinchi 50 tasiga kirmagan grafik alohida so'raladi.
    async _findGrafik(orgId, year) {
      const same = (v) => v.year === year && v.organization?.id === orgId
      const cached = this.years.find(same)
      if (cached || !orgId) return cached ?? null
      const res = await $ApiService.vacationScheduleService._index({
        params: { page: 1, per_page: 1, year, organizations: `${orgId}` }
      })
      const found = res.data.data.data.find(same) ?? null
      if (found) this.years = [...this.years, found].sort((a, b) => b.year - a.year)
      return found
    },
    canReadDocs() {
      const acc = useAccountStore()
      return acc.checkPermission(acc.pn.hrVacationScheduleDocsRead)
    },
    canWrite() {
      const acc = useAccountStore()
      return acc.checkPermission(acc.pn.hrVacationScheduleWrite)
    },
    // Standart yil: tanlangan, bo'lmasa o'z korxonasining oxirgi grafigi, bo'lmasa oktyabrdan keyingi yil.
    defaultYear() {
      const orgId = useAccountStore().account?.organization?.id
      const own = this.years.find((v) => v.organization?.id === orgId)?.year
      const now = new Date()
      return this.year ?? own ?? now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0)
    },
    // Boshqa yilni ko'rishning o'zi bo'sh grafik yaratmasin.
    canCreateYear(year) {
      const now = new Date().getFullYear()
      return year === now || year === now + 1
    },
    // Korxona+yil grafigini yaratadi yoki shtat bilan to'ldiradi, keyin u tanlanadi.
    _ensure(year, found, stale) {
      this.year = year
      this.org = useAccountStore().account?.organization ?? null
      return $ApiService.vacationScheduleService
        ._ensure({ data: { year } })
        .then((res) => (stale() ? null : this._years(res.data.data.id)))
        .then(() => (stale() ? null : this._findGrafik(this.ownOrgId(), year)))
        .catch(() => {
          // Boshqa korxona grafigi emas, o'ziniki (bo'lmasa bo'sh holat) ochiladi.
          if (!stale()) this.selectYear(found?.id ?? null)
        })
    },
    // Foydalanuvchi grafikni bevosita tanladi: kutilayotgan yil so'rovi bekor.
    openGrafik(id) {
      this.openSeq++
      this.yearsLoading = false
      this.keep = null
      this.selectYear(id)
    },
    selectYear(id) {
      const keep = this.keep
      this.keep = null
      this.activeId = id
      this.docs = initialDocs()
      if (id) this._docs()
      if (id) this.year = this.years.find((v) => v.id === id)?.year ?? this.year
      this.grid = initialGrid()
      this.grid.id = id
      if (keep) this.grid.params = keep.gridParams
      // Yil almashganda Ishlash ro'yxati darhol yuklanish holatida (bo'sh «Ma'lumot yo'q» chaqnamasin).
      // Yangi forma kelguncha eskisi (yuklanish holatida) turadi — sahifa sakramaydi.
      const { card, form, saved, periodId } = this.work
      const shown = id && card ? { card, form, saved, periodId, cardLoading: true } : {}
      this.work = { ...initialWork(), ...shown, ...keep?.work, loading: Boolean(id) }
      if (!id) return this._gridRows()
      // Xodim bu yil grafigida bo'lmasa — ro'yxatdagi birinchisi ochiladi.
      if (this.work.workerId) this._workCard().catch(() => this.openFirstWorker())
      this._gridSummary()
      this._gridRows()
    },
    // ---- Hujjatlar tabi ----
    _docs() {
      const id = this.activeId
      if (!id || !this.canReadDocs()) return
      this.docs.loading = true
      return $ApiService.vacationScheduleService
        ._documents({ id, params: { department_id: this.docs.department_id || undefined } })
        .then((res) => {
          if (id === this.activeId) this.docs.list = res.data.data
        })
        .finally(() => {
          this.docs.loading = false
        })
    },
    // Formada tanlangan korxona va yil grafigi (bo'lmasa — null).
    docYearId() {
      const { year, organization } = this.docs.form
      return (
        this.years.find((v) => v.year === year && v.organization?.id === organization?.id)?.id ??
        null
      )
    },
    openDocForm() {
      const { list, department_id } = this.docs
      this.docs = {
        ...initialDocs(),
        list,
        department_id,
        form: { ...initialDocForm(), year: this.activeYear, organization: this.activeOrg },
        visible: true
      }
      this._docPeople()
    },
    // Rahbar va kelishuvchilar — tanlangan korxonaniki.
    _docPeople() {
      const org = this.docs.form.organization?.id
      this.docs.people = []
      if (!org) return
      this.docs.peopleLoading = true
      return $ApiService.confirmationService
        ._index({ params: { page: 1, per_page: 10000, organizations: org } })
        .then((res) => {
          if (org !== this.docs.form.organization?.id) return
          this.docs.people = res.data.data.data.map((v) => ({
            ...v.worker,
            position: v.position,
            id: v.id,
            kind: v.kind?.id ?? null,
            kindName: v.kind?.name ?? null
          }))
        })
        .finally(() => {
          this.docs.peopleLoading = false
        })
    },
    _docWorkers(more = false) {
      const w = this.docs.workers
      const id = this.docYearId()
      w.page = more ? w.page + 1 : 1
      if (!more) w.list = []
      if (!id) return
      const search = w.search
      w.loading = true
      return $ApiService.vacationScheduleService
        ._documentWorkers({
          id,
          params: { page: w.page, per_page: w.per_page, search: search || undefined }
        })
        .then((res) => {
          // Kechikkan javob: qidiruv yoki grafik almashgan bo'lsa tashlab ketiladi.
          if (search !== w.search || id !== this.docYearId()) return
          w.list = more ? [...w.list, ...res.data.data.data] : res.data.data.data
          w.total = res.data.data.total
        })
        .finally(() => {
          w.loading = false
        })
    },
    docTarget() {
      const { mode, ids } = this.docs.form
      return mode === 'workers' ? { worker_ids: ids } : { department_ids: ids }
    },
    // Tanlov o'zgardi: tayyorlik va xodimlar qayta olinadi.
    _docReadiness() {
      const ids = this.docs.form.ids
      const id = this.docYearId()
      this.docs.rows.page = 1
      this.docs.rows.part = 0
      this.docs.readiness = null
      this._docRows()
      if (!ids.length || !id) return
      this.docs.readinessLoading = true
      return $ApiService.vacationScheduleService
        ._documentReadiness({ id, target: this.docTarget() })
        .then((res) => {
          // Javob kechiksa — tanlov o'zgargan bo'lishi mumkin.
          if (ids === this.docs.form.ids && id === this.docYearId())
            this.docs.readiness = res.data.data
        })
        .finally(() => {
          if (ids === this.docs.form.ids) this.docs.readinessLoading = false
        })
    },
    _docRows() {
      const ids = this.docs.form.ids
      const id = this.docYearId()
      const rows = this.docs.rows
      if (!ids.length || !id) {
        rows.list = []
        rows.total = 0
        return
      }
      rows.loading = true
      const { page, per_page, part } = rows
      return $ApiService.vacationScheduleService
        ._documentRows({ id, target: this.docTarget(), params: { page, per_page, part } })
        .then((res) => {
          if (ids !== this.docs.form.ids || page !== rows.page || part !== rows.part) return
          rows.list = res.data.data.data
          rows.total = res.data.data.total
        })
        .finally(() => {
          if (ids === this.docs.form.ids) rows.loading = false
        })
    },
    // Saqlashdan oldin PDF ko'rinishi ($MediaViewer'da).
    _previewDoc() {
      this.docs.previewing = true
      return $ApiService.vacationScheduleService
        ._previewDocument({
          id: this.docYearId(),
          data: { ...this.docPayload(), part: this.docs.rows.part }
        })
        .then((res) => {
          const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
          window.$MediaViewer.showMediaViewer(url, 'pdf', {
            title: i18n.global.t('vacationSchedule.docs.createTitle'),
            revoke: true
          })
        })
        .finally(() => {
          this.docs.previewing = false
        })
    },
    docPayload() {
      const f = this.docs.form
      return {
        ...this.docTarget(),
        document_date: Utils.timeToZone(f.document_date),
        number: f.number?.trim() || undefined,
        director_id: f.director_id,
        confirmations: signersToRequest(this.docs.signers, this.docs.oneByOne)
      }
    },
    _createDoc() {
      const id = this.docYearId()
      this.docs.saving = true
      return $ApiService.vacationScheduleService
        ._createDocument({ id, data: this.docPayload() })
        .then((res) => {
          const ids = res.data.data?.ids ?? []
          this.docs.visible = false
          // Boshqa yil yoki korxona uchun tuzilgan bo'lsa — ro'yxat o'sha grafikka o'tadi.
          if (id !== this.activeId) this.selectYear(id)
          else this._docs()
          // Bitta qoralama PDF tayyor bo'lgach ko'rish oynasida ochiladi (DocsTab).
          this.docs.openId = ids.length === 1 ? ids[0] : null
        })
        .finally(() => {
          this.docs.saving = false
        })
    },
    _deleteDoc(docId) {
      return $ApiService.vacationScheduleService._deleteDocument({ id: this.activeId, docId }).then(() => this._docs())
    },
    openGrid(id) {
      this.tab = 'list'
      this._years(id)
    },
    _gridSummary() {
      const id = this.grid.id
      return $ApiService.vacationScheduleService._summary({ id }).then((res) => {
        // Kechikkan javob: yil yoki korxona almashgan bo'lsa tashlab ketiladi.
        if (id === this.grid.id) this.grid.summary = res.data.data
      })
    },

    // ---- Ishlash tabi ----
    // «Grafik qilinmagan» xodimda oy bo'lmaydi — oy filtri tozalanadi.
    setWorkState(state) {
      this.work.params.state = state
      if (state === 'unfilled') this.work.params.month = null
      return this.reloadWork()
    },
    reloadWork() {
      this.work.params.page = 1
      this.work.lastIdx = 0
      return this._workWorkers().then(() => {
        // Filtrdan chiqib qolgan xodim formasi qolmasin; saqlanmagan o'zgarish bo'lsa — tegilmaydi.
        if (this.work.loading || this.workIdx >= 0 || this.workDirty) return
        this.openFirstWorker()
      })
    },
    setWorkDepartment(id) {
      this.work.department_id = id
      this._workSummary()
      return this.reloadWork()
    },
    _workSummary() {
      if (!this.activeId) return
      const params = this.work.department_id ? { department_id: this.work.department_id } : {}
      const yid = this.activeId
      return $ApiService.vacationScheduleService
        ._summary({ id: yid, params })
        .then((res) => {
          if (yid !== this.activeId) return
          this.work.summary = res.data.data
        })
    },
    _workWorkers() {
      if (!this.activeId) return Promise.resolve()
      const work = this.work
      const seq = (work.seq = (work.seq ?? 0) + 1)
      work.loading = true
      const params = Object.fromEntries(
        Object.entries({ ...this.work.params, department_id: this.work.department_id }).filter(
          ([, v]) => v !== null && v !== '' && v !== 'all'
        )
      )
      const yid = this.activeId
      return $ApiService.vacationScheduleService
        ._rows({ id: yid, params })
        .then((res) => {
          // Eski yil yoki eski qidiruv javobi kech kelsa — tashlanadi.
          if (yid !== this.activeId || work !== this.work || seq !== work.seq) return
          this.work.workers = res.data.data.data
          this.work.total = res.data.data.total
          if (this.workIdx >= 0) this.work.lastIdx = this.workIdx
          if (!this.work.workerId) this.openFirstWorker()
        })
        .finally(() => {
          if (seq !== work.seq) return
          work.loading = false
          if (!work.workerId) work.cardLoading = false
        })
    },
    // Grafik qatori yo'q xodim (manfiy id) kartasi ochilmaydi.
    openFirstWorker() {
      const first = this.work.workers.find((r) => r.id > 0)
      if (first) this.openWorker(first.worker.id)
      else {
        this.work.workerId = null
        this.work.card = null
        this.pickPeriod(null)
        this.work.cardLoading = false
      }
    },
    openWorker(workerId, periodId = null) {
      this.work.workerId = workerId
      if (this.workIdx >= 0) this.work.lastIdx = this.workIdx
      return this._workCard(periodId)
    },
    // Saqlanmagan o'zgarish bo'lsa so'raladi: true — davom etish mumkin, false — joyida qolish.
    leaveWorker() {
      if (!this.workDirty) return Promise.resolve(true)
      const discard = () => this.pickPeriod(this.currentPeriod())
      return new Promise((resolve) => {
        const opts = {
          type: 'warning',
          title: t('alertDialog.unsaved.title'),
          message: t('vacationSchedule.work.unsavedText'),
          onClose: () => resolve(false)
        }
        const leave = () => {
          discard()
          resolve(true)
        }
        // Forma to'liq bo'lmasa saqlab bo'lmaydi — faqat tashlab ketish taklif qilinadi.
        const added = showAlert(
          this.work.canSave
            ? {
                ...opts,
                cancelText: t('vacationSchedule.work.discard'),
                cancelType: 'error',
                confirmText: t('content.save'),
                onCancel: leave,
                onConfirm: () => this._savePeriod().then(() => resolve(true))
              }
            : { ...opts, confirmText: t('vacationSchedule.work.discard'), danger: true, onConfirm: leave }
        )
        if (!added) resolve(false)
      })
    },
    async pickWorker(workerId) {
      if (workerId === this.work.workerId || !(await this.leaveWorker())) return
      return this.openWorker(workerId)
    },
    // Oldingi (-1) / keyingi (1) xodim; sahifa tugasa qo'shni sahifa yuklanadi. Boshqa xodim bo'lmasa — false.
    async stepWorker(d) {
      const w = this.work
      const found = this.workIdx
      let i = found >= 0 ? found + d : d > 0 ? w.lastIdx : w.lastIdx - 1
      while (w.workers[i] && w.workers[i].id < 0) i += d
      if (!w.workers[i]) {
        const more = d > 0 ? w.params.page * w.params.per_page < w.total : w.params.page > 1
        if (!more) return false
        w.params.page += d
        await this._workWorkers()
        const list = w.workers.filter((r) => r.id > 0)
        const row = d > 0 ? list[0] : list[list.length - 1]
        if (!row) return false
        this.openWorker(row.worker.id)
        return true
      }
      this.openWorker(w.workers[i].worker.id)
      return true
    },
    // «Ro'yxat»dagi xodim shu filtr va sahifa bilan «Xodim» tabida ochiladi.
    async openFromList(row) {
      if (!this.activeId || !(row.id > 0) || !(await this.leaveWorker())) return
      const { page, per_page, search, state, month, department_id } = this.grid.params
      this.work = {
        ...initialWork(),
        department_id,
        params: { page, per_page, search, state, month }
      }
      this.work.workerId = row.worker.id
      this.work.lastIdx = Math.max(0, this.grid.rows.findIndex((r) => r.id === row.id))
      this._workSummary()
      this._workWorkers()
      this._workCard()
      this.tab = 'work'
    },
    _workCard(periodId = null) {
      this.work.cardLoading = true
      const yid = this.activeId
      const wid = this.work.workerId
      return $ApiService.vacationScheduleService
        ._workerCard({ id: yid, workerId: wid })
        .then((res) => {
          if (yid !== this.activeId || wid !== this.work.workerId) return
          this.work.card = res.data.data
          const periods = this.work.card.periods
          const pick =
            periods.find((p) => p.id === periodId) ||
            // Shu yilga biriktirilgan davr.
            periods.find((p) => p.period_from && p.month) ||
            periods.find((p) => p.kind === 1) ||
            periods[0]
          this.pickPeriod(pick)
        })
        .finally(() => {
          if (yid === this.activeId && wid === this.work.workerId) this.work.cardLoading = false
        })
    },
    currentPeriod() {
      return this.work.card?.periods.find((x) => x.id === this.work.periodId) ?? null
    },
    pickPeriod(p) {
      this.work.periodId = p?.id ?? null
      this.work.form = p
        ? {
            month: p.month || null,
            main_day: p.main_day,
            rest_day: p.rest_day,
            additional: Object.fromEntries((p.additional || []).map((a) => [String(a.id), a.value]))
          }
        : null
      this.work.saved = formKey(this.work.form)
    },
    // next — saqlangach darhol keyingi xodim ochiladi.
    _savePeriod({ next = false } = {}) {
      const f = this.work.form
      const p = this.currentPeriod()
      if (!f || !p) return Promise.resolve()
      const data = { month: f.month ?? null }
      // Barcha davr turlari bir xil: asosiy + qo'shimcha kunlar.
      data.main_day = Number(f.main_day) || 0
      data.additional = Object.entries(f.additional)
        .filter(([, v]) => Number(v) > 0)
        .map(([id, v]) => ({ id: id === 'second_day' ? id : Number(id), value: Number(v) }))
      this.work.saving = true
      return $ApiService.vacationScheduleService
        ._savePeriod({ id: this.activeId, rowId: p.id, data })
        .then(async () => {
          this._workSummary()
          if (next) {
            await this._workWorkers()
            if (await this.stepWorker(1)) return
          } else this._workWorkers()
          await this._workCard(p.id)
        })
        .finally(() => {
          this.work.saving = false
        })
    },
    _addPeriod(data) {
      return $ApiService.vacationScheduleService
        ._addPeriod({ id: this.activeId, workerId: this.work.workerId, data })
        .then((res) => {
          this._workCard(res.data.data.id)
          this._workSummary()
          this._workWorkers()
        })
    },
    _removePeriod(rowId) {
      return $ApiService.vacationScheduleService
        ._removePeriod({ id: this.activeId, rowId })
        .then(() => {
          this._workCard()
          this._workSummary()
          this._workWorkers()
        })
    },
    // Qidiruv: raqam — JSHSHIR/tabel, matn — F.I.Sh. bo'yicha aniq moslik.
    _gridRows() {
      const grid = this.grid
      const seq = (grid.seq = (grid.seq ?? 0) + 1)
      // Eski yil, korxona yoki filtr javobi kech kelsa — tashlanadi.
      const stale = () => grid !== this.grid || seq !== grid.seq
      grid.loading = true
      const params = Object.fromEntries(
        Object.entries(this.grid.params).filter(([, v]) => v !== null && v !== '' && v !== 'all')
      )
      // Grafik yo'q bo'lsa — korxona xodimlari, ma'lumotlari bo'sh.
      const svc = $ApiService.vacationScheduleService
      const id = this.grid.id
      return (id ? svc._rows({ id, params }) : svc._staff({ params: { ...params, organization_id: this.activeOrgId ?? undefined } }))
        .then((res) => {
          if (stale()) return
          // Boshqa sahifada qilingan, hali saqlanmagan o'zgarishlar ham ko'rinadi.
          this.grid.rows = res.data.data.data.map((v) =>
            this.viewRow({ ...v, ...(this.grid.dirty[v.id] || {}) })
          )
          this.grid.total = res.data.data.total
        })
        .finally(() => {
          if (!stale()) grid.loading = false
        })
    },
    refreshCounters() {
      this._gridSummary()
    },
    // API qiymatlari → jadval ko'rinishi (sana — timestamp, jami kun qayta hisoblanadi).
    viewRow(v) {
      const additional = v.additional || []
      const parts =
        (Number(v.main_day) || 0) +
        (Number(v.rest_day) || 0) +
        additional.reduce((s, a) => s + (Number(a.value) || 0), 0)
      return {
        ...v,
        period_from: Utils.datePickerFormatter(v.period_from),
        period_to: Utils.datePickerFormatter(v.period_to),
        table_number: v.table_number ?? '',
        month: v.month || null,
        // Eski formatdagi qatorda (kun qismlari 0) serverdagi all_days olinadi.
        all_days: v.period_from == null ? null : parts > 0 ? parts : Math.max(0, Number(v.all_days) || 0)
      }
    },
    // O'zgarish darhol yuborilmaydi — «Saqlash» bosilguncha to'planadi.
    setField(row, patch) {
      this.grid.dirty[row.id] = { ...(this.grid.dirty[row.id] || {}), ...patch }
      Object.assign(row, this.viewRow({ ...row, ...this.toApi(row), ...patch }))
      this.grid.dirtyRows[row.id] = { ...row }
      this.grid.invalidIds = this.grid.invalidIds.filter(
        (id) => id !== row.id || !this.isComplete(row)
      )
    },
    // Grafik qatori: davr (dan/gacha) va ta'til oyi majburiy.
    isComplete(row) {
      return Boolean(row.period_from && row.period_to && row.month)
    },
    toApi(row) {
      return {
        period_from: row.period_from ? Utils.timeToZone(row.period_from) : null,
        period_to: row.period_to ? Utils.timeToZone(row.period_to) : null
      }
    },
    // Barcha o'zgargan qatorlar bitta so'rovda saqlanadi (boshqa sahifadagilar ham). Davr yoki oy o'zgargan
    // qatorda davr (dan/gacha) va oy majburiy — bittasi to'liq bo'lmasa hech narsa yuborilmaydi, qatorlar qizaradi.
    _saveAll() {
      const ids = Object.keys(this.grid.dirty)
      if (!ids.length || this.grid.saving) return Promise.resolve()
      const invalid = ids.filter((id) => {
        const patch = this.grid.dirty[id]
        const touchesSchedule = ['month', 'period_from', 'period_to'].some((k) => k in patch)
        return touchesSchedule && !this.isComplete(this.grid.dirtyRows[id] || {})
      })
      if (invalid.length) {
        this.grid.invalidIds = invalid.map(Number)
        $Alert.validation(t('vacationSchedule.grid.requiredFields', { n: invalid.length }))
        return Promise.resolve()
      }
      const rows = ids.map((id) => ({ id: Number(id), ...this.grid.dirty[id] }))
      this.grid.saving = true
      return $ApiService.vacationScheduleService
        ._saveRows({ id: this.grid.id, data: { rows } })
        .then(() => {
          this.grid.dirty = {}
          this.grid.dirtyRows = {}
          this.grid.invalidIds = []
          $Toast.success(t('vacationSchedule.grid.saved', { n: rows.length }))
          this.refreshCounters()
        })
        .finally(() => {
          this.grid.saving = false
        })
    },
    gridParams() {
      return Object.fromEntries(
        Object.entries(this.grid.params).filter(
          ([k, v]) => v !== null && v !== '' && v !== 'all' && k !== 'page' && k !== 'per_page'
        )
      )
    },
    _export() {
      this.grid.exporting = true
      return $ApiService.vacationScheduleService
        ._export({ id: this.grid.id, params: this.gridParams() })
        .then((res) => {
          const url = URL.createObjectURL(new Blob([res.data]))
          const a = document.createElement('a')
          a.href = url
          a.download = `tatillar-grafigi-${this.grid.summary?.year ?? ''}.xlsx`
          a.click()
          URL.revokeObjectURL(url)
        })
        .finally(() => {
          this.grid.exporting = false
        })
    },
    discardChanges() {
      this.grid.dirty = {}
      this.grid.dirtyRows = {}
      this.grid.invalidIds = []
      return this._gridRows()
    },
    _sync() {
      return $ApiService.vacationScheduleService._sync({ id: this.grid.id }).then((res) => {
        $Toast.success(t('vacationSchedule.grid.syncDone', { n: res.data.data.added }))
        this.refreshCounters()
        return this._gridRows()
      })
    }
  }
})
