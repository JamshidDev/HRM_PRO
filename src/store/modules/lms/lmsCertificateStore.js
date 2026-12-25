import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'
import router from '@/router'

const { t } = i18n.global
export const useLmsCertificateStore = defineStore('lmsCertificateStore', {
  state: () => ({
    list: [],
    loading: false,
    // Fon ishlari (PDF yasash/imzolash) tugaguncha ro'yxat o'zi yangilanadi.
    refreshTimer: null,
    autoRefreshUntil: 0,
    downloadLoading: false,
    zipLoading: false,
    signLoading: false,
    signAllLoading: false,
    // Ommaviy tasdiqlash modali: nechta imzolanmagan sertifikat topilgani.
    signConfirmVisible: false,
    unsignedCount: 0,
    saveLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    totalItems: 0,
    params: {
      page: 1,
      per_page: 15,
      search: null,
      learning_center_id: null,
      organization_id: [],
      year: null,
      month: null,
      direction_id: null,
      specialization_id: null,
      edu_plan_id: null,
      confirmation: null
    },

    payload: {
      group_id: null,
      protocol_id: null,
      workers: [],
      protocol_date: null,
      cert_from: null,
      cert_to: null
    },
    workerStats: { members: 0, with_certificate: 0, signed: 0 },
    workerLoading: false,
    exam: {
      loading: false
    },
    group: {
      list: [],
      loading: false,
      totalItems: 0,
      params: {
        page: 1,
        per_page: 100,
        search: null
      }
    },
    // O'quv markaz filtri (guruh filtri o'rniga) — paginatsiyali ro'yxat.
    learningCenter: {
      list: [],
      loading: false,
      totalItems: 0,
      params: {
        page: 1,
        per_page: 100,
        search: null
      }
    },
    eduPlan: {
      list: [],
      loading: false,
      totalItems: 0,
      params: {
        page: 1,
        per_page: 100,
        search: null
      }
    },
    direction: {
      list: [],
      loading: false,
      totalItems: 0,
      params: {
        page: 1,
        per_page: 100,
        search: null
      }
    },
    spn: {
      list: [],
      loading: false,
      totalItems: 0,
      params: {
        page: 1,
        per_page: 100,
        search: null
      }
    },
    protocol: {
      list: [],
      params: {
        page: 1,
        per_page: 15,
        search: null
      },
      loading: false,
      totalItems: 0,
      visible: false
    }
  }),
  actions: {
    _group(infinity) {
      this.group.loading = true
      const params = {
        ...this.group.params
      }
      $ApiService.certificateService
        ._group({ params })
        .then((res) => {
          const data = res.data.data.data.map((v) => ({ id: v.id, name: v.code }))
          this.group.list = infinity ? [...this.group.list, ...data] : data
          this.group.totalItems = res.data.data.total
        })
        .finally(() => {
          this.group.loading = false
        })
    },
    // O'quv markazlar ro'yxati (filtr dropdowni) — /structure/learning-centers.
    _learningCenter(infinity) {
      this.learningCenter.loading = true
      const params = {
        ...this.learningCenter.params
      }
      $ApiService.learningCenterService
        ._index({ params })
        .then((res) => {
          const data = res.data.data.data.map((v) => ({ id: v.id, name: v.name }))
          this.learningCenter.list = infinity ? [...this.learningCenter.list, ...data] : data
          this.learningCenter.totalItems = res.data.data.total
        })
        .finally(() => {
          this.learningCenter.loading = false
        })
    },
    _eduPlan(infinity) {
      this.eduPlan.loading = true
      const params = {
        ...this.eduPlan.params
      }
      $ApiService.certificateService
        ._eduPlan({ params })
        .then((res) => {
          const data = res.data.data.data.map((v) => ({
            id: v.id,
            name: v.name,
            position: `${t('content.group')}-${v.count_groups};  ${t('content.worker')}-${v.count_workers}`
          }))
          this.eduPlan.list = infinity ? [...this.eduPlan.list, ...data] : data
          this.eduPlan.totalItems = res.data.data.total
        })
        .finally(() => {
          this.eduPlan.loading = false
        })
    },
    _direction(infinity) {
      this.direction.loading = true
      const params = {
        ...this.direction.params
      }
      $ApiService.certificateService
        ._direction({ params })
        .then((res) => {
          const data = res.data.data.data.map((v) => ({ id: v.id, name: v.name }))
          this.direction.list = infinity ? [...this.direction.list, ...data] : data
          this.direction.totalItems = res.data.data.total
        })
        .finally(() => {
          this.direction.loading = false
        })
    },
    _spn(infinity) {
      this.spn.loading = true
      const params = {
        ...this.spn.params
      }
      $ApiService.certificateService
        ._specializations({ params })
        .then((res) => {
          const data = res.data.data.data.map((v) => ({
            id: v.id,
            name: v.name,
            position: v?.direction?.name
          }))
          this.spn.list = infinity ? [...this.spn.list, ...data] : data
          this.spn.totalItems = res.data.data.total
        })
        .finally(() => {
          this.spn.loading = false
        })
    },
    _index(silent = false) {
      const params = {
        ...this.params,
        organization_id: this.params.organization_id?.[0]?.id || undefined
      }
      if (!silent) this.loading = true
      $ApiService.certificateService
        ._index({ params })
        .then((res) => {
          this.list = res.data.data.data
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          this.loading = false
          this._scheduleRefresh()
        })
    },
    // «Jarayonda» (generate=2) hujjat bo'lsa yoki fon ishi yangi boshlangan bo'lsa — 10 s dan keyin jim yangilash.
    _scheduleRefresh() {
      clearTimeout(this.refreshTimer)
      this.refreshTimer = null
      const pending = this.list.some((r) => r.generate === 2)
      if (pending || Date.now() < this.autoRefreshUntil) {
        this.refreshTimer = setTimeout(() => this._index(true), 10_000)
      }
    },
    _stopRefresh() {
      clearTimeout(this.refreshTimer)
      this.refreshTimer = null
      this.autoRefreshUntil = 0
    },
    // Hisobot — joriy filtrlarni (_index bilan bir xil) export endpointiga yuboradi.
    // Modal yo'q; natija fonda yig'ilib "Eksport" bo'limida paydo bo'ladi.
    _downloadReport() {
      this.downloadLoading = true
      const params = {
        ...this.params,
        page: undefined,
        per_page: undefined,
        organization_id: this.params.organization_id?.[0]?.id || undefined
      }
      $ApiService.certificateService._export({ params }).finally(() => {
        this.downloadLoading = false
      })
    },
    // Imzolangan sertifikatlarni ZIP bilan yuklash — joriy filtrlar (_index bilan
    // bir xil). Fonda yig'ilib "Eksport" bo'limida paydo bo'ladi.
    _downloadCertificates() {
      this.zipLoading = true
      const params = {
        ...this.params,
        page: undefined,
        per_page: undefined,
        organization_id: this.params.organization_id?.[0]?.id || undefined
      }
      $ApiService.certificateService._downloadCertificates({ params }).finally(() => {
        this.zipLoading = false
      })
    },
    _openModal(v) {
      this.payload.group_id = v.id
      // this._getWorkers()
      this._getProtocols()
      this.protocol.visible = true
    },
    _workerExam(index, status) {
      this.workerLoading = true
      const workerId = this.payload.workers[index].workerId
      $ApiService.certificateService
        ._workerExams({ params: { worker_id: workerId } })
        .then((res) => {
          this.payload.workers[index][status ? 'startOption' : 'endOption'] =
            res.data.data.data.map((v) => ({
              id: v.id,
              // Asosiy qatorda mavzu nomi, imtihon nomi ikkinchi qatorda.
              name: v.exam?.topic?.name || v.exam?.name,
              position: [
                v.exam?.topic?.type?.name,
                v.exam?.name !== v.exam?.topic?.name && v.exam?.name
              ]
                .filter(Boolean)
                .join(' · '),
              subPosition:
                `${v.result}/${v?.exam?.tests_count}` + ' ' + Utils.timeHHMMWithMonth(v.ended)
            }))
        })
        .finally(() => {
          this.workerLoading = false
        })
    },
    _getProtocols() {
      this.protocol.loading = true
      const params = {
        ...this.protocol.params,
        group_id: this.payload.group_id
      }
      $ApiService.certificateService
        ._protocol({ params })
        .then((res) => {
          this.protocol.list = res.data.data.data
          this.protocol.totalItems = res.data.data.total
        })
        .finally(() => {
          this.protocol.loading = false
        })
    },
    // Guruh to'liq yuklanadi (sahifalab) — katta guruhda xodimlar tushib qolmasin.
    async _getWorkers() {
      const group_id = this.payload.group_id
      const protocol_id = this.payload.protocol_id === 0 ? undefined : this.payload.protocol_id
      const perPage = 500
      this.workerLoading = true
      this.payload.workers = []
      try {
        const rows = []
        for (let page = 1; ; page++) {
          const res = await $ApiService.lmsGroupService._groupWorkers({
            params: { group_id, protocol_id, page, per_page: perPage }
          })
          const body = res.data.data
          if (page === 1 && body.stats) this.workerStats = body.stats
          rows.push(...body.data)
          if (!body.data.length || rows.length >= Number(body.total)) break
        }
        this.payload.workers = rows.map((v) => ({
          id: v.id,
          workerId: v.worker?.id,
          workerPositionId: v?.worker_position_id,
          data: {
            photo: v?.worker?.photo,
            lastName: v?.worker?.last_name,
            firstName: v?.worker?.first_name,
            middleName: v?.worker?.middle_name,
            position: v?.position ?? ''
          },
          certificate: v?.certificate
            ? {
                number: v.certificate.number,
                signed: v.certificate.confirmation?.id === 3
              }
            : null,
          // Sertifikati borlar standart holatda tanlanmaydi; imzolanganlari umuman tanlanmaydi.
          selected: !v?.certificate,

          start_exam_result: v?.certificate?.start_exam_result || null,
          end_exam_result: v?.certificate?.end_exam_result || null,
          start_exam_id: null,
          end_exam_id: null,

          showStartInput: true,
          showEndInput: true,

          startOption: [],
          endOption: []
        }))
      } finally {
        this.workerLoading = false
      }
    },
    _create(data) {
      this.saveLoading = true
      $ApiService.certificateService
        ._create({ data })
        .then((res) => {
          this.visible = false
          const count = res.data?.data?.certificates ?? 0
          window.$Toast?.success(t('lmsCertificate.generateQueued', { count }))
          this.autoRefreshUntil = Date.now() + 5 * 60_000
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    // Ommaviy tasdiqlash: avval filtrga mos imzolanmaganlar sanaladi, keyin modal.
    _openSignConfirm() {
      this.signAllLoading = true
      $ApiService.certificateService
        ._unsignedCount({ params: this._signParams() })
        .then((res) => {
          const total = res.data?.data?.total ?? 0
          this.unsignedCount = total
          if (total === 0) {
            window.$Toast?.info(t('lmsCertificate.signAllEmpty'))
            return
          }
          this.signConfirmVisible = true
        })
        .finally(() => {
          this.signAllLoading = false
        })
    },
    // Modal tasdiqlangach — fon jobi ishga tushadi (javob darhol qaytadi).
    _signAllCertificates() {
      this.signConfirmVisible = false
      this.signAllLoading = true
      $ApiService.certificateService
        ._signAllCertificates({ params: this._signParams() })
        .then(() => {
          const count = this.unsignedCount
          window.$Toast?.success(t('lmsCertificate.signAllQueued', { count }))
          // Taxminan har sertifikat ~3 s; ko'pi bilan 30 daqiqa kuzatamiz.
          this.autoRefreshUntil = Date.now() + Math.min(Math.max(count * 3000, 60_000), 30 * 60_000)
          this._index(true)
        })
        .finally(() => {
          this.signAllLoading = false
        })
    },
    // Ro'yxat filtrlari (sahifalashsiz) — sanoq va job aynan shu to'plam bo'yicha.
    _signParams() {
      return {
        ...this.params,
        page: undefined,
        per_page: undefined,
        organization_id: this.params.organization_id?.[0]?.id || undefined
      }
    },
    // Bitta sertifikatni imzolash (qator menyusi) — muvaffaqiyatda ro'yxat yangilanadi,
    // ya'ni holat "Tasdiqlangan" bo'lib ko'rinadi va hujjatda QR paydo bo'ladi.
    _signCertificate(row) {
      this.signLoading = true
      $ApiService.certificateService
        ._signCertificate({ id: row.id })
        .then(() => {
          window.$Toast?.success(t('lmsCertificate.signDone'))
          this._index()
        })
        .finally(() => {
          this.signLoading = false
        })
    },
    _delete() {
      this.deleteLoading = true
      $ApiService.certificateService
        ._delete({ id: this.elementId })
        .then((res) => {
          this._index()
        })
        .finally(() => {
          this.deleteLoading = false
        })
    },
    _resetParams() {
      Object.assign(this.params, {
        organization_id: [],
        search: null,
        year: null,
        month: null,
        direction_id: null,
        specialization_id: null,
        edu_plan_id: null,
        group_id: null,
        confirmation: null
      })
    }
  }
})
