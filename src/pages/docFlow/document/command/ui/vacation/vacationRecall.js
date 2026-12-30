// 44 — ta'tildan chaqirib olish formasining sof hisobi — backend vacation-recall.rules bilan bir xil.
import {
  addDays,
  dmy,
  isLabour,
  isoDay,
  MIN_PART,
  SOCIAL_IDS,
  toMs,
  yearEndOf
} from './vacationGrant.js'

export const RECALL_TYPE = 44
export const THIS = 'this'
export const NEXT = 'next'
const DAY = 86400000
const PUBLIC_HOLIDAY = 1

export const recallRow = () => ({
  leave: null,
  back: null,
  rest: null,
  month: null,
  socialMonth: null,
  consent: null,
  collapsed: false
})
// Ish yili oxirgi kuni bilan ko'rsatiladi.
export const workYear = (leave) => ({
  period_from: leave.period_from,
  period_to: isoDay(yearEndOf(leave))
})
export const workYearText = (leave) => {
  const y = workYear(leave)
  return `${dmy(y.period_from)} – ${dmy(y.period_to)}`
}

// Bayramlarsiz kalendar kunlar.
const daysBetween = (from, to, holidays) =>
  Math.round((toMs(to) - toMs(from)) / DAY) +
  1 -
  holidays.filter((h) => h.type === PUBLIC_HOLIDAY && h.date >= from && h.date <= to).length

export const isBackOff = (leave, ts) => {
  if (!leave) return true
  const day = isoDay(ts)
  return day <= leave.from || day > leave.to || leave.holidays.some((h) => h.date === day)
}

// O'tgan ish yili uchun berilgan ta'tilda muddat xodim hozir ishlayotgan ish yili bo'yicha.
export const currentYearEnd = (leave) => {
  let end = yearEndOf(leave)
  const next = new Date(addDays(end, 1))
  for (let n = 1; end < toMs(leave.from); n++)
    end = addDays(new Date(next.getFullYear() + n, next.getMonth(), next.getDate()).getTime(), -1)
  return end
}

const sum = (list) => list.reduce((acc, v) => acc + v.value, 0)
const startOfMonth = (ts, n = 0) => {
  const d = new Date(ts)
  return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime()
}
const monthsOf = (from, to) => {
  const out = []
  for (let m = startOfMonth(from); m <= startOfMonth(to); m = startOfMonth(m, 1))
    out.push(isoDay(m).slice(0, 7))
  return out
}

export const recallState = ({ leave, back }) => {
  if (!leave || !back) return null
  const yearEnd = currentYearEnd(leave)
  const overdue = yearEndOf(leave) < toMs(leave.from)
  // Qolgan kun ta'til oxiridan sanaladi: kun soni sanalarga mos bo'lmagan ta'tillar ham bor.
  const start = isoDay(back)
  // Uzaytirishga sabab bo'lgan kunlar (kasallik va h.k.) ta'til kuni emas.
  const lost = (leave.causes ?? []).reduce((acc, c) => {
    const from = c.from > start ? c.from : start
    const to = c.to < leave.to ? c.to : leave.to
    return to < from ? acc : acc + daysBetween(from, to, leave.holidays)
  }, 0)
  const rest = Math.min(leave.all_day, daysBetween(start, leave.to, leave.holidays) - lost)
  const taken = leave.all_day - rest
  const separate = (leave.days ?? []).filter((v) => !isLabour(v.id))
  // Avval ijtimoiy va donor kunlari ishlatilgan hisoblanadi.
  let used = taken
  const stay = separate
    .map((v) => {
      const own = Math.min(v.value, used)
      used -= own
      return { id: v.id, value: v.value - own }
    })
    .filter((v) => v.value > 0)
  const stayDays = Math.min(rest, sum(stay))
  const labour = rest - stayDays
  const social = stay.some((v) => SOCIAL_IDS.includes(v.id))
  const fits = (n) => addDays(back, n) <= yearEnd
  // MK 231: kamida bitta qism 14 kun bo'lsin, ijtimoiy va donor kunlari hisobga kirmaydi.
  const part = Math.max(taken - (sum(separate) - stayDays), leave.before)
  const small = (n) =>
    Math.max(part, n) < MIN_PART && {
      key: part ? 'w_part_max' : 'w_part',
      args: { min: MIN_PART, n: part }
    }
  const warn = (...list) => list.filter(Boolean)
  const kind = stay.length === 1 ? `kinds.k${stay[0].id}` : social ? 'kinds.social' : 'kinds.k6'
  return {
    yearEnd,
    overdue,
    rest,
    taken,
    stay,
    stayDays,
    labour,
    social,
    kind,
    fits,
    warnings: {
      [THIS]: warn(
        !fits(rest) && { key: 'w_not_fit', args: { n: rest } },
        small(labour + leave.left),
        overdue && social && { key: 'w_social_late' }
      ),
      [NEXT]: warn(
        overdue && { key: 'w_overdue' },
        small(leave.left),
        stayDays > 0 && !labour && { key: social ? 'w_social_next' : 'w_stay_next' },
        stayDays > 0 &&
          labour > 0 &&
          !fits(stayDays) && { key: 'w_stay_not_fit', args: { n: stayDays } }
      )
    }
  }
}

// Kunlar oy oxirigacha ham, ish yili oxirigacha ham sig'ishi kerak.
const thisYearMonths = (s, back, n) => {
  if (!s.fits(n)) return monthsOf(back, Math.max(s.yearEnd, startOfMonth(back, 2)))
  const max = startOfMonth(addDays(s.yearEnd, 1 - n))
  return monthsOf(Math.min(startOfMonth(addDays(back, n)), max), max)
}
export const isSplit = (s, rest) => Boolean(s) && rest === NEXT && s.stayDays > 0 && s.labour > 0
export const recallMonths = (s, { back, rest }) => {
  if (!s || !rest) return { main: [], social: [] }
  const split = isSplit(s, rest)
  return {
    main:
      rest === THIS
        ? thisYearMonths(s, back, s.rest)
        : monthsOf(
            Math.max(addDays(s.yearEnd, 1), addDays(back, split ? s.labour : s.rest)),
            startOfMonth(s.yearEnd, 12)
          ),
    social: split ? thisYearMonths(s, back, s.stayDays) : []
  }
}

export const isWeekend = (ts) => [0, 6].includes(new Date(ts).getDay())

// Backendga yuboriladigan qator — chala bo'lsa ham «Asos» matni uchun ishlatiladi.
export const recallItem = (id, form) => ({
  id,
  vacation_id: form.leave?.id,
  recall: {
    new_date: isoDay(form.back) || null,
    rest: form.rest,
    month: form.month,
    social_month: form.socialMonth,
    consent_date: isoDay(form.consent) || null
  }
})

// Formadagi qatorlar — faqat 44 turida.
export const recallItems = (store) =>
  store.payload.command_type === RECALL_TYPE
    ? store.vacations.filter((v) => v.recall).map((v) => recallItem(v.id, v.recall))
    : undefined
