// 43 — ta'tilni uzaytirish formasining sof hisobi — backend vacation-extend.rules bilan bir xil. Sanalar «YYYY-MM-DD».
import { isoDay } from './vacationGrant.js'

export const EXTEND_TYPE = 43
export const REASONS = ['sick', 'maternity', 'study', 'duty', 'agreement']
export const MAX_CAUSE_DAYS = 366
export const MAX_BACK_SHIFT = 10
const DAY = 86400000
const PUBLIC_HOLIDAY = 1

export const extendRow = () => ({
  leave: null,
  reason: null,
  from: null,
  to: null,
  doc: '',
  letter: null,
  back: null,
  // Tizim taklif qilgan ishga chiqish kuni — o'zgarsagina maydon yangilanadi.
  autoBack: null,
  plan: null,
  collapsed: false
})

export const plus = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)
const max = (a, b) => (a > b ? a : b)
const min = (a, b) => (a < b ? a : b)
export const overlaps = (a, b) => a.from <= b.to && b.from <= a.to
export const overlapDays = (a, b) =>
  Math.round((Date.parse(min(a.to, b.to)) - Date.parse(max(a.from, b.from))) / DAY) + 1

// Bayram kunlari ta'til kuni hisoblanmaydi (MK 221), ko'chirilgan dam olish kuni hisoblanadi.
export const extendPlan = ({ leave, from, to, holidays }) => {
  if (!leave || !from || !to || from > to || from > leave.to || to < leave.from) return null
  const isPublic = (d) => holidays.some((h) => h.type === PUBLIC_HOLIDAY && h.date === d)
  let days = 0
  for (let d = max(from, leave.from); d <= min(to, leave.to); d = plus(d, 1)) if (!isPublic(d)) days++
  days = Math.min(days, leave.all_day)
  if (!days) return null
  // Sabab ta'tildan keyin ham davom etsa, qolgan kunlar sabab tugagach boshlanadi.
  let start = plus(max(leave.to, to), 1)
  while (isPublic(start)) start = plus(start, 1)
  let end = start
  for (let n = 1; n < days; ) {
    end = plus(end, 1)
    if (!isPublic(end)) n++
  }
  let back = plus(end, 1)
  while (isDayOff(back, holidays) || [0, 6].includes(new Date(`${back}T00:00:00Z`).getUTCDay())) back = plus(back, 1)
  return { days, start, end, back }
}
export const isDayOff = (d, holidays) => holidays.some((h) => h.date === d)

// Backendga yuboriladigan qator — chala bo'lsa ham «Asos» matni uchun ishlatiladi.
export const extendItem = (id, form) => ({
  id,
  vacation_id: form.leave?.id,
  extend: {
    reason: form.reason,
    from: isoDay(form.from) || null,
    to: isoDay(form.to) || null,
    doc: form.doc.trim() || null,
    letter_date: isoDay(form.letter) || null,
    back: isoDay(form.back) || null
  }
})

// Formadagi qatorlar — faqat 43 turida.
export const extendItems = (store) =>
  store.payload.command_type === EXTEND_TYPE
    ? store.vacations.filter((v) => v.extend).map((v) => extendItem(v.id, v.extend))
    : undefined
