import dayjs from 'dayjs'
import i18n from '@/i18n/index.js'
import Utils from '@/utils/Utils.js'

// Davr: «y yil m oy d kun»; tugash sanasi yo'q bo'lsa — bugungacha.
export const diffYmd = (from, to) => {
  let a = dayjs(from).startOf('day')
  const b = (to ? dayjs(to) : dayjs()).startOf('day')
  if (!from || !a.isValid() || !b.isValid() || b.isBefore(a)) return null
  const y = b.diff(a, 'year')
  a = a.add(y, 'year')
  const m = b.diff(a, 'month')
  const d = b.diff(a.add(m, 'month'), 'day')
  return { y, m, d }
}

// days=false — faqat yil va oy (staj kartalari uchun).
export const formatYmd = (v, days = true) => {
  if (!v) return ''
  const { t } = i18n.global
  const parts = []
  if (v.y) parts.push(t('oldCareerPage.years', { n: v.y }))
  if (v.m || (!days && !parts.length)) parts.push(t('oldCareerPage.months', { n: v.m }))
  if (days && (v.d || !parts.length)) parts.push(t('oldCareerPage.days', { n: v.d }))
  return parts.join(' ')
}

// Umumiy staj: ustma-ust davrlar bir marta hisoblanadi; 30 kun = 1 oy, 12 oy = 1 yil.
export const totalStaj = (rows) => {
  const spans = (rows ?? [])
    .filter((r) => r.in_staj && r.from_date)
    .map((r) => [dayjs(r.from_date).startOf('day'), (r.to_date ? dayjs(r.to_date) : dayjs()).startOf('day')])
    .filter(([a, b]) => !b.isBefore(a))
    .sort((x, y) => x[0].valueOf() - y[0].valueOf())
  const merged = []
  for (const [a, b] of spans) {
    const last = merged[merged.length - 1]
    if (last && !a.isAfter(last[1])) {
      if (b.isAfter(last[1])) last[1] = b
    } else merged.push([a, b])
  }
  if (!merged.length) return null
  const sum = merged.reduce(
    (acc, [a, b]) => {
      const v = diffYmd(a, b)
      return { y: acc.y + v.y, m: acc.m + v.m, d: acc.d + v.d }
    },
    { y: 0, m: 0, d: 0 }
  )
  sum.m += Math.floor(sum.d / 30)
  sum.d %= 30
  sum.y += Math.floor(sum.m / 12)
  sum.m %= 12
  return sum
}

// Umumiy va uzluksiz staj kartalari (profil va ko'rish oynasi uchun bir xil).
export const stajCards = (rows, experienceDate) => {
  const { t } = i18n.global
  const cards = []
  const total = totalStaj(rows)
  if (total) {
    const first = (rows ?? [])
      .filter((r) => r.in_staj && r.from_date)
      .map((r) => r.from_date)
      .sort()[0]
    cards.push({
      key: 'total',
      title: t('oldCareerPage.totalStajTitle'),
      value: formatYmd(total, false),
      hint: first ? t('oldCareerPage.continuousSince', { date: Utils.timeOnlyDate(first) }) : null
    })
  }
  if (experienceDate) {
    cards.push({
      key: 'continuous',
      title: t('oldCareerPage.continuousStajTitle'),
      value: formatYmd(diffYmd(experienceDate), false),
      hint: t('oldCareerPage.continuousSince', { date: Utils.timeOnlyDate(experienceDate) })
    })
  }
  return cards
}
