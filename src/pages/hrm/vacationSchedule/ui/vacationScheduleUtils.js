// Ta'tillar grafigi: oy kalitlari va davr matni.
import { Utils } from '@utils'

export const MONTH_KEYS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
]

// «2027-03-01» → «01.03.2027»; davr: «01.03.2027 – 29.02.2028».
export const dmy = (d) => (d ? Utils.timeOnlyDate(d) : '')
export const periodText = (from, to) => (from && to ? `${dmy(from)} – ${dmy(to)}` : '')

// «YYYY-MM-DD» + n yil.
export const addYears = (d, n) => {
  const [y, m, day] = d.slice(0, 10).split('-')
  return `${Number(y) + n}-${m}-${day}`
}

// Oy (grafik yili, 1–12) davr [from, to) bilan kesishadimi.
export const monthInPeriod = (year, month, from, to) => {
  const start = `${year}-${String(month).padStart(2, '0')}-01`
  const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10)
  return end >= from.slice(0, 10) && start < to.slice(0, 10)
}

// MK 222 ga kirmaydigan qo'shimchalar va ijtimoiy ta'til (MK 401).
export const NON_LEGAL = ['second_day', '6', '2', '3']
export const SOCIAL = ['2', '3']
export const PAYABLE = ['second_day', '1']
export const LEGAL_CAP = 56
export const SOCIAL_MIN = 4
