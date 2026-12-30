// Mehnat ta'tili (41 — to'liq, 46 — qisman) formasining sof qoidalari — backend vacation-grant.rules bilan bir xil.
import Utils from '@/utils/Utils.js'
import i18n from '@/i18n/index.js'

export const FULL_TYPE = 41
export const PART_TYPE = 46
// Qoldiq uchun eski alohida tur — yangi buyruqda «Qisman berish» o'rnini bosadi.
export const LEFTOVER_TYPE = 89
export const GRANT_TYPES = [FULL_TYPE, PART_TYPE]

export const MAIN = 'main'
export const SECOND_DAY = 'second_day'
// MK 231: bitta qism kamida 14 kun; MK 217: 21 kun pulga almashmaydi; MK 401: ijtimoiy kamida 4 kun.
export const MIN_PART = 14
export const MIN_LEAVE = 21
export const SOCIAL_MIN = 4
export const SOCIAL_IDS = [2, 3]
// Ijtimoiy va donor kunlari mehnat ta'tili emas: 14 kunlik qism va zaxiraga kirmaydi.
export const NON_LABOUR_IDS = [...SOCIAL_IDS, 6]
// Tartib va guruhlar ta'tillar grafigidagi bilan bir xil.
export const GROUPS = [
  { key: 'main', ids: [MAIN] },
  { key: 'additional', title: 'vacationSchedule.work.additional', ids: [SECOND_DAY, 1, 4, 5, 6] },
  { key: 'social', title: 'vacationSchedule.work.social', ids: SOCIAL_IDS }
]
export const DAY_IDS = GROUPS.flatMap((g) => g.ids)
// Sabab → Mehnat kodeksi moddasi.
export const REASON_ARTICLES = { 1: 232, 2: 231, 3: 230, 4: 229, 5: 229, 6: 229, 7: 229, 8: 228 }
export const SPLIT_REASON = 2

export const num = (v) => Number(v) || 0
export const isLabour = (id) => !NON_LABOUR_IDS.includes(id)
export const valueOf = (list, id) =>
  (list ?? []).filter((v) => v.id === id).reduce((acc, v) => acc + num(v.value), 0)
export const totalOf = (period, id) =>
  id === MAIN
    ? Math.max(0, period.all_days - period.additional.reduce((acc, v) => acc + num(v.value), 0))
    : valueOf(period.additional, id)

export const toMs = (v) => (v ? new Date(`${v}T00:00:00`).getTime() : null)
export const isoDay = (v) => (v ? Utils.timeToZone(v) : '')
export const dmy = (v) => (v ? (typeof v === 'string' ? v : isoDay(v)).split('-').reverse().join('.') : '')
export const addDays = (ms, n) => {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime()
}
// Ish yilining oxirgi kuni: undan keyin farzandlar uchun kun kuyadi (MK 239, 401).
export const yearEndOf = (period) => {
  const d = new Date(toMs(period?.period_from))
  const year = new Date(d.getFullYear() + 1, d.getMonth(), d.getDate()).getTime()
  // Stajga kirmagan vaqtga cho'zilgan davr grafikdagi sanada tugaydi (MK 225).
  return addDays(Math.max(year, toMs(period?.period_to) ?? 0), -1)
}
// Reja oyi yili bilan: «2027-03» → «mart 2027»; eski serverda faqat oy keladi.
export const planMonthOf = (p) => p.plan_month ?? (p.month ? `${p.year}-${String(p.month).padStart(2, '0')}` : null)
export const planMonthText = (p) => {
  const v = planMonthOf(p)
  return v ? `${i18n.global.t(`commandPage.form_46.months.m${Number(v.slice(5))}`)} ${v.slice(0, 4)}` : ''
}
export const periodLabel = (p) => `${dmy(p.period_from)} – ${dmy(p.period_to)}`

// 14 kunlik qism olinmaguncha qoldiqda 14 kun zaxira turadi.
export const allowedRanges = (left, closed) => {
  if (closed || left < MIN_PART) return left > 0 ? [[1, left]] : []
  const small = left - MIN_PART
  if (!small) return [[MIN_PART, left]]
  return small < MIN_PART - 1 ? [[1, small], [MIN_PART, left]] : [[1, left]]
}
export const isAllowed = (days, left, closed) =>
  allowedRanges(left, closed).some(([a, b]) => days >= a && days <= b)

// Hujjatga yoziladigan asos — har doim o'zbek lotinida.
const REASON_TEXTS = {
  1: 'ta’tildan chaqirib olinganligi',
  3: 'ishlab chiqarish zarurati',
  4: 'vaqtincha mehnatga qobiliyatsizlik',
  5: 'homiladorlik va tug‘ish ta’tili',
  6: 'o‘quv ta’tili yoki davlat, jamoat majburiyati',
  7: 'ta’til haqida kech xabardor qilinganlik yoki ta’til puli o‘z vaqtida to‘lanmaganlik',
  8: 'jadvaldagi muddat kelishuv bilan o‘zgartirilganligi'
}
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
// Hujjatdagi sana: «2027-yil 8-fevral».
const dayText = (v) => {
  const [y, m, d] = String(v).slice(0, 10).split('-').map(Number)
  return `${y}-yil ${d}-${MONTHS[m - 1]}`
}
export const basisText = ({ reason, social, order }) => {
  const articles = [...new Set([REASON_ARTICLES[reason], 231, ...(social ? [401] : [])].filter(Boolean))].sort(
    (a, b) => a - b
  )
  const cause = REASON_TEXTS[reason]
  return [
    `Mehnat kodeksining ${articles.join(', ')}-${articles.length > 1 ? 'moddalari' : 'moddasi'}${cause ? ` (${cause})` : ''}`,
    order?.number && order?.date && `${dayText(order.date)}dagi ${order.number}-sonli ta’til buyrug‘i`,
    'xodimning arizasi',
    'ta’tillar jadvali'
  ]
    .filter(Boolean)
    .join(', ')
}
