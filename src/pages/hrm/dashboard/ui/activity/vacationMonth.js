// «Ta'tilga chiqqanlar» — karta va «Batafsil» oynasi uchun umumiy holat va hisob-kitoblar.
import i18n from '@/i18n/index.js'
import ApiService from '@/service/ApiService.js'
import { useDashboardStore } from '@/store/modules/index.js'
import { monthName } from './utils.js'

const { t } = i18n.global
const DAY_MS = 86400000

export const currentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}
export const shiftMonth = (month, step) => {
  const [y, m] = month.split('-').map(Number)
  const idx = y * 12 + (m - 1) + step
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`
}
export const monthLabel = (month) => {
  const [y, m] = month.split('-').map(Number)
  return `${monthName(m - 1)} ${y}`
}

// Har ta'til turi (1..8) rangi — TodayStatusCard bilan bir xil.
export const TYPE_TOKENS = {
  1: '--fig-icon-green',
  2: '--fig-icon-pink',
  3: '--fig-icon-brand',
  4: '--fig-blue-300',
  5: '--fig-icon-purple',
  6: '--fig-icon-amber',
  7: '--fig-icon-orange',
  8: '--fig-icon-yellow'
}
export const STATE_CLASS = {
  active: { chip: 'bg-fig-chip-green text-fig-chip-green-text', bar: 'bg-fig-green' },
  planned: { chip: 'bg-fig-chip-brand text-fig-chip-brand-text', bar: 'bg-fig-brand' },
  finished: { chip: 'bg-fig-bg-tertiary text-fig-text-secondary', bar: 'bg-fig-text-tertiary' }
}

const utc = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))
export const dayGap = (a, b) => Math.round((utc(b) - utc(a)) / DAY_MS)

const dm = (d) => `${d.slice(8, 10)}.${d.slice(5, 7)}`
const dmy = (d) => `${dm(d)}.${d.slice(0, 4)}`
/** «07.12 – 31.12.2026»; yillar farq qilsa ikkalasi ham to'liq. */
export const rangeText = (from, to) =>
  `${from.slice(0, 4) === to.slice(0, 4) ? dm(from) : dmy(from)} – ${dmy(to)}`

/** Muddat chizig'i foizi va izohi («22 kun qoldi», «Ertaga», «10 kun oldin»). */
export const periodInfo = ({ from, to, state }, today) => {
  const p = 'dashboardPage.vacationMonth.'
  if (state === 'planned') {
    const n = dayGap(today, from)
    return { percent: 0, note: n === 1 ? t(`${p}tomorrow`) : t(`${p}inDays`, { n }) }
  }
  if (state === 'finished') {
    const n = dayGap(to, today)
    return { percent: 100, note: n === 1 ? t(`${p}yesterday`) : t(`${p}daysAgo`, { n }) }
  }
  const left = dayGap(today, to)
  const passed = dayGap(from, today) + 1
  return {
    percent: Math.max(3, Math.round((passed / (dayGap(from, to) + 1)) * 100)),
    note: left === 0 ? t(`${p}endsToday`) : t(`${p}daysLeft`, { n: left })
  }
}

/** Ta'til davri yil/oy/kunda (tugash kuni ham kiradi); bir oydan kam bo'lsa — null. */
export const calendarSpan = (from, to) => {
  const s = new Date(utc(from))
  const e = utc(to) + DAY_MS
  const end = new Date(e)
  // n oy keyingi sana; oyda bunday kun bo'lmasa — oyning oxirgi kuni.
  const at = (n) => {
    const last = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + n + 1, 0)).getUTCDate()
    return Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + n, Math.min(s.getUTCDate(), last))
  }
  let months =
    (end.getUTCFullYear() - s.getUTCFullYear()) * 12 + end.getUTCMonth() - s.getUTCMonth()
  if (at(months) > e) months -= 1
  if (months < 1) return null
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days: Math.round((e - at(months)) / DAY_MS)
  }
}
/** «4 oy 5 kun», «1 yil 11 oy» (yillikda kunlar yozilmaydi). */
export const spanText = (from, to) => {
  const s = calendarSpan(from, to)
  if (!s) return ''
  const p = 'dashboardPage.vacationMonth.'
  return [
    s.years && t(`${p}years`, { n: s.years }),
    s.months && t(`${p}months`, { n: s.months }),
    !s.years && s.days && t(`${p}days`, { n: s.days })
  ]
    .filter(Boolean)
    .join(' ')
}

/** Oy, tur, qidiruv va sahifa holati + yuklash. */
export const useVacationMonth = (defaultPerPage) => {
  const store = useDashboardStore()
  const loading = ref(false)
  const data = ref(null)
  const query = reactive({
    month: currentMonth(),
    type: null,
    search: '',
    page: 1,
    per_page: defaultPerPage
  })

  // Ketma-ket so'rovlarda faqat oxirgisining javobi qabul qilinadi.
  let seq = 0
  const load = () => {
    const id = ++seq
    loading.value = true
    const params = store.appendParams({
      month: query.month,
      type: query.type || undefined,
      search: query.search || undefined,
      page: query.page,
      per_page: query.per_page
    })
    return ApiService.dashboardService
      ._vacationMonth({ params })
      .then((res) => id === seq && (data.value = res.data?.data ?? null))
      .catch(() => id === seq && (data.value = null))
      .finally(() => id === seq && (loading.value = false))
  }
  const change = (patch) => {
    Object.assign(query, { page: 1 }, patch)
    return load()
  }
  // Boshqa oyda bu tur bo'lmasligi mumkin — tur filtri tozalanadi.
  const setMonth = (month) => change({ month, type: null })
  const setType = (type) => change({ type: query.type === type ? null : type })

  return { store, loading, data, query, load, change, setMonth, setType }
}
