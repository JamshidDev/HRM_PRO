// 43 — ta'tilni uzaytirishning sof qoidalari (MK 221, 229). Sanalar «YYYY-MM-DD».
const DAY = 86400000
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
// Hujjatdagi sana: «2027-yil 8-fevral».
export const docDay = (v) => {
  const [y, m, d] = v.split('-').map(Number)
  return `${y}-yil ${d}-${MONTHS[m - 1]}`
}
// Bir kunlik davr «…kuni» deb yoziladi.
export const docSpan = (from, to) => (from === to ? `${docDay(from)} kuni` : `${docDay(from)}dan ${docDay(to)}gacha`)
export const plus = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)
const weekday = (d) => new Date(`${d}T00:00:00Z`).getUTCDay()
const max = (a, b) => (a > b ? a : b)
const min = (a, b) => (a < b ? a : b)

// Bayram kunlari ta'til kuni hisoblanmaydi (MK 221).
export const leaveDays = (from, to, holidays) => {
  let n = 0
  for (let d = from; d <= to; d = plus(d, 1)) if (!holidays[d]) n++
  return n
}

export const extendLeave = ({ leave, from, to, holidays, extraOff }) => {
  if (from > to || to < leave.from || from > leave.to) return null
  const lost = { from: max(from, leave.from), to: min(to, leave.to) }
  const days = leaveDays(lost.from, lost.to, holidays)
  if (!days) return null
  // Sabab ta'tildan keyin ham davom etsa, qolgan kunlar sabab tugagach boshlanadi.
  let start = plus(max(leave.to, to), 1)
  while (holidays[start]) start = plus(start, 1)
  let end = start
  for (let n = 1; n < days; ) {
    end = plus(end, 1)
    if (!holidays[end]) n++
  }
  let back = plus(end, 1)
  while (holidays[back] || extraOff.includes(back) || [0, 6].includes(weekday(back))) back = plus(back, 1)
  return { lost, days, start, end, back, gap: to > leave.to }
}

// Tasdiqlovchi hujjat: jamoa shartnomasida raqam emas, band yoziladi.
export const paperText = ({ reason, doc }) => {
  if (!doc) return reason.basis
  return reason.value === 'agreement' ? `jamoa shartnomasining ${doc}-bandi` : `${reason.basis} № ${doc}`
}
export const basisOf = (items) => {
  if (!items.length) return ''
  if (items.length > 1) return 'Mehnat kodeksining 229-moddasi, xodimlarning arizalari, 1-bandda ko‘rsatilgan hujjatlar va ta’til buyruqlari.'
  const [v] = items
  const letter = v.letter ? `${docDay(v.letter)}dagi ` : ''
  return `Mehnat kodeksining 229-moddasi, ${paperText(v)}, xodimning ${letter}arizasi, ${docDay(v.leave.order.date)}dagi ${v.leave.order.number}-sonli ta’til buyrug‘i.`
}
