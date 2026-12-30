// 42 — ta'tillar grafigidagi oyni ko'chirishning sof qoidalari (MK 228, 229, 401). Oylar «YYYY-MM».
import { docDay, paperText as extendPaper, plus } from '../extend/extendRules.js'
export { plus }

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const monthName = (m) => MONTHS[Number(m.slice(5)) - 1]
export const docMonth = (m) => `${m.slice(0, 4)}-yil ${monthName(m)}`
export const monthLabel = (m) => `${monthName(m)[0].toUpperCase()}${monthName(m).slice(1)} ${m.slice(0, 4)}`

export const isNextYear = (plan, month) => `${month}-01` >= plan.period_to
// Ish yili shu oyning o'rtasida tugaydi.
export const endsInMonth = (plan, month) => month === plan.period_to.slice(0, 7) && !isNextYear(plan, month)
// Davr to'liq suriladi; faqat ijtimoiy kunlar keyingi ish yiliga o'tmaydi (MK 401).
export const burnedDays = (plan, month) => (month && isNextYear(plan, month) ? (plan.social ?? 0) : 0)
// Keyingi ish yili oxirigacha; grafikdagi oy undan ham keyin bo'lsa — shu oydan bir yilgacha.
export const monthsFor = (plan, today) => {
  const yearEnd = plus(`${Number(plan.period_to.slice(0, 4)) + 1}${plan.period_to.slice(4)}`, -1).slice(0, 7)
  const last = plan.month > yearEnd ? `${Number(plan.month.slice(0, 4)) + 1}${plan.month.slice(4)}` : yearEnd
  const [y, m] = today.split('-').map(Number)
  return Array.from({ length: 36 }, (_, i) => new Date(Date.UTC(y, m - 1 + i, 1)).toISOString().slice(0, 7)).filter((v) => v <= last && v !== plan.month)
}

export const paperText = (v) => (v.reason.basis ? extendPaper(v) : '')
export const basisOf = (items) => {
  if (!items.length) return ''
  const list = [...new Set(items.flatMap((v) => [229, ...(v.reason.articles ?? [])]))].sort()
  const law = `Mehnat kodeksining ${list.join(', ')}-${list.length > 1 ? 'moddalari' : 'moddasi'}, ta’tillar jadvali`
  if (items.length > 1) return `${law}, xodimlarning arizalari va ro‘yxatda ko‘rsatilgan hujjatlar.`
  const [v] = items
  return `${[law, paperText(v), `xodimning ${v.letter ? `${docDay(v.letter)}dagi ` : ''}arizasi`].filter(Boolean).join(', ')}.`
}
