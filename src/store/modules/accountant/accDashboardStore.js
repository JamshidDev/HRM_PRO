import { defineStore } from 'pinia'
import Utils from '@/utils/Utils.js'

/**
 * Ish haqi fondi (`total_four` = total_one + total_three) tarkibi.
 * MUHIM: `total_two` kodlari ALLAQACHON `total_three` ichida (code-groups.ts:
 * "total_two ham total_three tarkibida" — Laravel parity). Shuning uchun donut
 * va fallback faqat `total_one + total_three` yig'adi; aks holda `total_two`
 * ikki marta sanalib, donut jamisi fonddan katta chiqadi va "jami to'lov
 * turlari yig'indisiga mos emas" yolg'on ogohlantirishi beradi.
 */
const FUND_PARTS = ['total_one', 'total_three']

/** `last_month` bloklaridagi `[{key, value}]` dan `total_four` qiymatini oladi. */
const fundValue = (rows) => {
  const total = (rows || []).find((v) => v.key === 'total_four')
  if (total) return Number(total.value || 0)
  return (rows || [])
    .filter((v) => FUND_PARTS.includes(v.key))
    .reduce((acc, v) => acc + Number(v.value || 0), 0)
}

/**
 * Soliq / INPS bloklari `[baza, asosiy]` tartibida keladi (4/5-ilova: daromad, soliq; INPS: soliqli
 * daromad, jami badallar). Kartadagi raqam sarlavhaga mos bo'lishi uchun 2-qator olinadi.
 */
const mainRow = (rows) => rows?.[1] || rows?.[0]

/** Oylik qatordagi (`{label, amount}`) bir yozuv uchun ish haqi fondi jami. */
const fundAmount = (amount) => {
  const total = Number(amount?.total_four || 0)
  if (total) return total
  return FUND_PARTS.reduce((acc, key) => acc + Number(amount?.[key] || 0), 0)
}

/**
 * Oylik qatordan bitta ko'rsatkich seriyasini (kalitlar yig'indisi) yig'adi.
 * `amount: null` — o'sha oy uchun hisobot yuklanmagan → `null` (0 emas!), aks holda
 * o'tgan oyga nisbatan yolg'on «-100%» chiqardi (QA-44).
 */
const seriesOf = (rows, key) =>
  (rows || []).map((row) => (row?.amount == null ? null : key ? Number(row.amount[key] || 0) : 0))

/**
 * Ikkita seriyani element-ma-element qo'shadi. Ikkalasi ham yuklanmagan oy — null
 * (grafikda bo'sh joy), bittasi bo'lsa — o'sha qiymat.
 */
const sumSeries = (a, b) => {
  const length = Math.max(a.length, b.length)
  return Array.from({ length }, (_, i) => {
    const x = a[i] ?? null
    const y = b[i] ?? null
    if (x === null && y === null) return null
    return Number(x || 0) + Number(y || 0)
  })
}

/**
 * Filtrdagi oy 12 oylik qatorda qaysi indeksga tushishini aniqlaydi.
 * Qator to'liq bo'lmasa oxirgi yozuvga tushamiz.
 */
const rowIndex = (rows, monthIndex) => {
  if (!rows?.length) return -1
  return monthIndex >= 0 && monthIndex < rows.length ? monthIndex : rows.length - 1
}

/**
 * Tanlangan oyni bir oldingi (eskiroq) oy bilan solishtiradi. Seriya YANGI→ESKI
 * tartibda (index 0 = eng yangi/tanlangan oy), shuning uchun oldingi oy = i + 1.
 * Avval `i - 1` (yangiroq oy) olinardi — bu delta'ni noto'g'ri yo'nalishda
 * hisoblardi; monthIndex clamp bilan birga Fevral/Mart kabi tasodifiy oylarni
 * solishtirib, mavjud bo'lmagan "keskin pasayish"ni ko'rsatardi.
 */
const deltaOf = (series, monthIndex) => {
  const i = rowIndex(series, monthIndex)
  if (i < 0) return null
  // Tanlangan oyga hisobot yuklanmagan — foiz o'rniga «Ma'lumot kiritilmagan».
  if (series[i] === null) return { noData: true, diff: null, percent: null, dir: 'flat' }
  if (i + 1 >= series.length) return null
  // Oldingi oy bo'sh bo'lsa `compareDelta` null qaytaradi — katak bo'sh qoladi.
  return Utils.compareDelta(series[i], series[i + 1])
}

/** Seriyadan tanlangan oydagi qiymatni oladi. */
const valueAt = (series, monthIndex) => {
  const i = rowIndex(series, monthIndex)
  return i < 0 ? 0 : Number(series[i] || 0)
}

/**
 * Tanlangan oy qiymatini qolgan (yuklangan) oylar o'rtachasi bilan solishtiradi.
 * `n` — o'rtachaga kirgan oylar soni; 2 tadan kam bo'lsa ma'noli emas → null.
 */
const averageDeltaOf = (series, monthIndex) => {
  const i = rowIndex(series, monthIndex)
  if (i < 0 || series[i] === null) return null
  const others = series.filter((v, k) => k !== i && v !== null)
  if (others.length < 2) return null
  const avg = others.reduce((acc, v) => acc + Number(v || 0), 0) / others.length
  return { n: others.length, avg, delta: Utils.compareDelta(series[i], avg) }
}

/**
 * Kartadagi mini grafik: seriya ESKI→YANGI tartibda (chapdan o'ngga), yuklanmagan oy — null.
 * Eng yuqori / eng past oy ham shu yerda (tooltip uchun).
 */
const sparkOf = (series, labels, monthIndex) => {
  if (series.filter((v) => v !== null).length < 2) return null
  const i = rowIndex(series, monthIndex)
  const points = series
    .map((value, k) => ({ value, label: labels[k], selected: k === i }))
    .reverse()
  const filled = points.filter((p) => p.value !== null)
  const max = filled.reduce((a, b) => (b.value > a.value ? b : a))
  const min = filled.reduce((a, b) => (b.value < a.value ? b : a))
  return { points, max, min }
}

/**
 * Samarali soliq stavkasi (soliq ÷ daromad, %) — oylar bo'yicha seriya.
 * Daromad 0 yoki oy yuklanmagan bo'lsa — null.
 */
const rateSeriesOf = (rows, incomeKey, taxKey) =>
  (rows || []).map((row) => {
    const income = Number(row?.amount?.[incomeKey] || 0)
    if (row?.amount == null || !income) return null
    return (Number(row.amount[taxKey] || 0) / income) * 100
  })

/**
 * 0,1 gacha yaxlitlaydi (-0 → 0). Foiz va stavka ekranda shu aniqlikda ko'rinadi — farq ham ko'rinib turgan
 * sonlardan hisoblanadi, aks holda «11,5% → 11,5%» yonida «-0,1 f.p.» chiqardi.
 */
const round1 = (v) => Math.round(v * 10) / 10 || 0

/** Tanlangan oy stavkasi + o'tgan oyga nisbatan farqi (foiz punktda). */
const rateOf = (rates, monthIndex) => {
  const i = rowIndex(rates, monthIndex)
  if (i < 0 || rates[i] === null) return null
  const prev = i + 1 < rates.length ? rates[i + 1] : null
  return { value: rates[i], diff: prev === null ? null : round1(round1(rates[i]) - round1(prev)) }
}

/** Filtrdagi tashkilotlar → `1,2,3`. Element obyekt yoki xom id bo'lishi mumkin (null'lar tashlanadi). */
const orgIds = (list) =>
  (list || [])
    .map((v) => v?.id ?? v)
    .filter((v) => v !== null && v !== undefined)
    .toString() || undefined

export const useAccDashboardStore = defineStore('accDashboardStore', {
  state: () => ({
    list: [],
    loading: false,
    showLoading: false,
    downloadLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    totalItems: 0,
    allPermissionList: [],
    payload: {},
    params: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      departments: [], // bo'lim id'lari (ichki bo'limlari bilan) — xodim faol lavozimi
      ones_code: null, // ko'p 1C kod: aynan kod bo'yicha (bitta kodli org — null)
      year: null,
      month: null
    },
    structureCheck2: [],
    dashboardData: null,
    dashboardLoading: false,
    // Hisobot yuklash holati widgeti (upload-report-status summary) — dashboard filtri bilan.
    reportStatus: null,
    reportStatusLoading: false
  }),

  getters: {
    /**
     * Tanlangan oyning SERIYADAGI (statements, yangi→eski) pozitsiyasi.
     * Backend tanlangan oydan 8 oy ortga qaytaradi — tanlangan oy odatda index 0.
     * Avval `params.month - 1` (kalendar oyi 0-11) edi: u 8 elementli nisbiy
     * oynaga mos kelmay, Sentyabr uchun index 8 → oxirgi elementga (eng eski oy)
     * clamp bo'lib, delta va grafik qiymatlarini noto'g'ri oyga surardi.
     */
    monthIndex(state) {
      const labels = (state.dashboardData?.statements || []).map((v) => v.label)
      if (!labels.length) return -1
      const y = Number(state.params.year)
      const m = Number(state.params.month)
      if (!(m >= 1 && m <= 12)) return 0
      const target = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`
      const idx = labels.indexOf(target)
      return idx >= 0 ? idx : 0
    },

    /** INPS oylik qatori — backend nomlanishi bir xil emas, ikkalasini ham qaraymiz. */
    pensionRows(state) {
      return state.dashboardData?.pension_payment || state.dashboardData?.pension_payments || []
    },

    /** Maketdagi "Moliyaviy dinamika" grafigining oy nomlari. */
    trendMonths(state) {
      return (state.dashboardData?.statements || []).map((v) => v.label)
    },

    /**
     * Har bir KPI ko'rsatkichining oylik seriyasi. Kalitlar `last_month`
     * bloklaridan olinadi — shu sababli grafik, kartadagi raqam va o'zgarish
     * foizi bir xil ko'rsatkichni tasvirlaydi.
     */
    metricSeries(state) {
      const data = state.dashboardData
      if (!data?.last_month) return { fund: [], tax_four: [], tax_five: [], pension: [] }

      return {
        fund: (data.statements || []).map((row) => (row?.amount == null ? null : fundAmount(row.amount))),
        // Kartadagi asosiy raqam bilan bir xil: soliq kartalarida SOLIQ, INPS da BADALLAR (2-qator).
        tax_four: seriesOf(data.tax_four, mainRow(data.last_month.tax_four)?.key),
        tax_five: seriesOf(data.tax_five, mainRow(data.last_month.tax_five)?.key),
        pension: seriesOf(this.pensionRows, mainRow(data.last_month.pension_payment)?.key)
      }
    },

    /**
     * «Moliyaviy dinamika» ko'rsatkichlari: fond, JSHDS soliqlari (4-ilova + 5-ilova
     * SOLIQ summasi — avval daromad qo'shilardi) va INPS. Seriya YANGI→ESKI,
     * yuklanmagan oy — null (grafikda bo'sh joy, 0 emas).
     */
    trendSeries(state) {
      const data = state.dashboardData
      if (!data?.last_month) return []
      const series = this.metricSeries
      const taxKey = (rows) => rows?.[1]?.key || rows?.[0]?.key

      return [
        { key: 'fund', color: '--fig-icon-brand', data: series.fund },
        {
          key: 'taxes',
          color: '--fig-icon-indigo',
          data: sumSeries(
            seriesOf(data.tax_four, taxKey(data.last_month.tax_four)),
            seriesOf(data.tax_five, taxKey(data.last_month.tax_five))
          )
        },
        { key: 'inps', color: '--fig-icon-amber', data: series.pension }
      ]
    },

    /**
     * Oylar kesimidagi ko'rsatkichlar (heatmap, kichik grafiklar, o'zgarish ustunlari uchun).
     * Har qator: `data` YANGI→ESKI, yuklanmagan oy — null; `unit` — `mln` yoki `%`.
     */
    monthlyMetrics(state) {
      const data = state.dashboardData
      if (!data?.last_month) return []
      const last = data.last_month
      const st = (key) => seriesOf(data.statements, key)
      const key = (rows, i) => rows?.[i]?.key
      const t4i = seriesOf(data.tax_four, key(last.tax_four, 0))
      const t4t = seriesOf(data.tax_four, key(last.tax_four, 1))
      const t5i = seriesOf(data.tax_five, key(last.tax_five, 0))
      const t5t = seriesOf(data.tax_five, key(last.tax_five, 1))
      const income = sumSeries(t4i, t5i)
      const tax = sumSeries(t4t, t5t)
      // Umumiy samarali stavka: (4-ilova + 5-ilova soliq) ÷ (daromadlar), %.
      const rate = income.map((v, i) => (v ? (Number(tax[i] || 0) / v) * 100 : null))

      return [
        { key: 'fund', color: '--fig-icon-brand', unit: 'mln', data: this.metricSeries.fund },
        { key: 'outside', color: '--fig-icon-pink', unit: 'mln', data: st('total_three') },
        { key: 'deductions', color: '--fig-icon-red', unit: 'mln', data: st('total_five') },
        { key: 'tax4_income', color: '--fig-icon-amber', unit: 'mln', data: t4i },
        { key: 'tax4_tax', color: '--fig-icon-amber', unit: 'mln', data: t4t },
        { key: 'tax5_income', color: '--fig-icon-indigo', unit: 'mln', data: t5i },
        { key: 'tax5_tax', color: '--fig-icon-indigo', unit: 'mln', data: t5t },
        { key: 'rate', color: '--fig-icon-brand', unit: '%', data: rate }
      ].map((row) => ({
        ...row,
        // Har oy uchun o'tgan oyga nisbatan o'zgarish (%, 0,1 gacha yaxlit), eskisi yo'q bo'lsa null.
        // Stavka (f.p.) — ko'rinib turgan yaxlit stavkalar farqi.
        changes: row.data.map((v, i) => {
          const prev = row.data[i + 1]
          if (v === null || prev === null || prev === undefined || !prev) return null
          return round1(row.unit === '%' ? round1(v) - round1(prev) : ((v - prev) / prev) * 100)
        })
      }))
    },

    /** Grafik ustidagi tablar: tanlangan oydagi qiymat + o'tgan oyga nisbatan farq. */
    trendTotals() {
      return this.trendSeries.map((item) => ({
        ...item,
        value: valueAt(item.data, this.monthIndex),
        delta: deltaOf(item.data, this.monthIndex),
        // Oylik qator umuman kelmagan (masalan INPS) — tab grafiksiz.
        hasSeries: item.data.some((v) => v !== null)
      }))
    },

    /**
     * Maketdagi to'rtta KPI karta. Asosiy raqam — sarlavhaga mos ko'rsatkich (`mainRow`),
     * pastdagi qator — baza; ish haqi fondi uchun esa jami va "fondga kirmaydigan" qiymat.
     */
    kpiCards(state) {
      const last = state.dashboardData?.last_month
      if (!last) return []

      const series = this.metricSeries
      const labels = this.trendMonths
      const data = state.dashboardData

      // Ko'rsatkichning 8 oylik tahlili: mini grafik va o'rtachaga nisbatan farq.
      const history = (list) => ({
        spark: sparkOf(list || [], labels, this.monthIndex),
        average: averageDeltaOf(list || [], this.monthIndex)
      })

      const simple = (variant, rows) => {
        // Asosiy raqam — sarlavhaga mos qator: «Soliq» kartasida soliq, «INPS badallari» da badallar;
        // pastdagi qator — baza (daromad / soliqli daromad).
        const main = mainRow(rows)
        if (!main) return null
        const extra = rows?.length > 1 ? rows[0] : null
        // Soliq kartalari: 1-qator daromad, 2-qator soliq → samarali stavka.
        const rate =
          rows?.length > 1 && ['tax_four', 'tax_five'].includes(variant)
            ? rateOf(rateSeriesOf(data[variant], rows[0].key, rows[1].key), this.monthIndex)
            : null
        return {
          variant,
          titleKey: `accDashboard.card.${variant}`,
          value: Number(main.value || 0),
          extraKey: extra?.key || null,
          extraValue: extra ? Number(extra.value || 0) : null,
          delta: deltaOf(series[variant], this.monthIndex),
          rate,
          ...history(series[variant])
        }
      }

      const fundExtra = (last.statement || []).find((v) => v.key === 'total_three')

      return [
        {
          variant: 'salary_fund',
          titleKey: 'accDashboard.card.salary_fund',
          value: fundValue(last.statement),
          extraKey: fundExtra?.key || null,
          extraValue: fundExtra ? Number(fundExtra.value || 0) : null,
          delta: deltaOf(series.fund, this.monthIndex),
          rate: null,
          ...history(series.fund)
        },
        simple('tax_four', last.tax_four),
        simple('tax_five', last.tax_five),
        simple('pension', last.pension_payment)
      ].filter(Boolean)
    },

    /** "Fond tarkibi" donuti — statement blokining dastlabki uchta to'lov turi. */
    fundParts(state) {
      const rows = (state.dashboardData?.last_month?.statement || []).filter((v) =>
        FUND_PARTS.includes(v.key)
      )
      const total = rows.reduce((acc, v) => acc + Number(v.value || 0), 0)
      return {
        total,
        items: rows.map((v) => ({
          key: v.key,
          value: Number(v.value || 0),
          percent: total ? (Number(v.value || 0) / total) * 100 : 0
        }))
      }
    },

    /**
     * "E'tibor markazi" — ogohlantirishlar API'dan kelmaydi, shuning uchun ular
     * oydan-oyga o'zgarish va hisobot yig'indisi mosligidan hosil qilinadi.
     */
    alerts(state) {
      const list = []

      this.kpiCards.forEach((card) => {
        const percent = card.delta?.percent
        if (percent === null || percent === undefined) return
        if (percent <= -15) {
          list.push({ type: 'danger', messageKey: 'accDashboard.alert.sharpDrop', card })
        } else if (percent <= -3) {
          list.push({ type: 'warning', messageKey: 'accDashboard.alert.decline', card })
        } else if (percent >= 5) {
          list.push({ type: 'success', messageKey: 'accDashboard.alert.growth', card })
        }
      })

      // Tanlangan oyga biror hisobot yuklanmagan — bitta tushuntirish (foizlar hisoblanmaydi).
      if (this.kpiCards.some((card) => card.delta?.noData)) {
        list.unshift({ type: 'nodata', messageKey: 'accDashboard.alert.noData', card: null })
      }

      // Ish haqi fondi jamisi to'lov turlari yig'indisiga teng bo'lmasa — hisobotda xatolik.
      const statement = state.dashboardData?.last_month?.statement
      if (statement?.length) {
        const total = fundValue(statement)
        const parts = this.fundParts.total
        if (total && parts && Math.round(total) !== Math.round(parts)) {
          list.push({ type: 'mismatch', messageKey: 'accDashboard.alert.mismatch', card: null })
        }
      }

      return list
    }
  },

  actions: {
    _index() {
      const params = {
        ...this.params,
        organizations: orgIds(this.params.organizations),
        departments: this.params.departments?.length
          ? this.params.departments.join(',')
          : undefined
      }
      this.loading = true
      $ApiService.accDashboardService
        ._dashboard({ params })
        .then((res) => {
          this.dashboardData = res.data.data
        })
        .finally(() => {
          this.loading = false
        })
      // Hisobot yuklash holati — dashboard bilan bir xil filtr/davr (mustaqil yuklanadi).
      this._loadReportStatus()
    },

    // upload-report-status summary'ni dashboard filtri (yil/oy + tashkilotlar) bo'yicha oladi.
    // `economist` ruxsati bo'lmasa 403 — jimgina bo'sh qoldiramiz (widget ko'rinmaydi).
    _loadReportStatus() {
      const params = {
        year: this.params.year,
        month: this.params.month,
        organizations: orgIds(this.params.organizations)
      }
      this.reportStatusLoading = true
      $ApiService.accountantService
        ._reportStatus({ params })
        .then((res) => {
          this.reportStatus = res.data.data
        })
        .catch(() => {
          this.reportStatus = null
        })
        .finally(() => {
          this.reportStatusLoading = false
        })
    },

    openVisible(data) {
      this.visible = data
    },
    resetForm() {
      this.elementId = null
      this.payload.name = null
    }
  }
})
