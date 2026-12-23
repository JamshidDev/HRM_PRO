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

// Stajga kiradigan davrlar: ustma-ust tushganlari birlashtiriladi.
const mergedSpans = (rows) => {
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
  return merged
}

// Umumiy staj: ustma-ust davrlar bir marta hisoblanadi; 30 kun = 1 oy, 12 oy = 1 yil.
export const totalStaj = (rows) => {
  const merged = mergedSpans(rows)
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

// Ishlar orasidagi bir necha kunlik tanaffus xato emas — shu kungacha farq belgilanmaydi.
const STAJ_DIFF_TOLERANCE_DAYS = 31

// Uzluksiz staj umumiydan necha kun katta (ruxsat etilgan farq ichida yoki qator yo'q — 0).
export const continuousExcessDays = (rows, experienceDate) => {
  const merged = mergedSpans(rows)
  const start = dayjs(experienceDate).startOf('day')
  if (!experienceDate || !start.isValid() || !merged.length) return 0
  const total = merged.reduce((sum, [a, b]) => sum + b.diff(a, 'day'), 0)
  const excess = dayjs().startOf('day').diff(start, 'day') - total
  return excess > STAJ_DIFF_TOLERANCE_DAYS ? excess : 0
}

// Kiritilgan sanadan keyin uzilish bo'lsa — uzilish davri va tavsiya etiladigan sana (oxirgi uzluksiz davr boshi).
export const continuousAdvice = (rows, experienceDate) => {
  const merged = mergedSpans(rows)
  const start = dayjs(experienceDate).startOf('day')
  if (!experienceDate || !start.isValid() || !merged.length) return null
  const gapDays = (a, b) => b.diff(a, 'day')
  let i = merged.length - 1
  // Hozir ishlamayotgan xodimga tavsiya berilmaydi.
  if (gapDays(merged[i][1], dayjs().startOf('day')) > STAJ_DIFF_TOLERANCE_DAYS) return null
  while (i > 0 && gapDays(merged[i - 1][1], merged[i][0]) <= STAJ_DIFF_TOLERANCE_DAYS) i -= 1
  const to = merged[i][0]
  if (gapDays(start, to) <= STAJ_DIFF_TOLERANCE_DAYS) return null
  const prevEnd = i > 0 ? merged[i - 1][1] : null
  const from = prevEnd && prevEnd.isAfter(start) ? prevEnd : start
  // Eski yozuvlarda faqat yil bo'lgan (1-yanvar yoki bir kunlik qator) — bunday chetdan sana tavsiya qilinmaydi.
  const isYearOnly = (d) => d.format('MM-DD') === '01-01'
  const oneDayRow = (rows ?? []).some((r) => {
    const d = dayjs(r.from_date).startOf('day')
    return r.in_staj && r.to_date && d.isSame(dayjs(r.to_date), 'day') && !d.isBefore(from) && !d.isAfter(to)
  })
  const exact = !oneDayRow && !isYearOnly(to) && !(prevEnd && isYearOnly(prevEnd))
  return { from: from.format('YYYY-MM-DD'), to: to.format('YYYY-MM-DD'), exact }
}

// Ogohlantirish matni: aniq uzilish — tavsiya bilan; noaniq sanalar — faqat uzluksiz staj umumiydan katta bo'lsa.
export const continuousWarning = (rows, experienceDate) => {
  const { t } = i18n.global
  const a = continuousAdvice(rows, experienceDate)
  const period = a && { from: Utils.timeOnlyDate(a.from), to: Utils.timeOnlyDate(a.to) }
  if (a?.exact) return t('oldCareerPage.continuousAdvice', period)
  if (!continuousExcessDays(rows, experienceDate)) return null
  if (a) return t('oldCareerPage.continuousInexact', period)
  // Farq kartada ko'ringan yil/oydan olinadi — matn ekrandagi raqamlarga mos chiqsin.
  const months = (v) => (v ? v.y * 12 + v.m : 0)
  const diff = Math.max(1, months(diffYmd(experienceDate)) - months(totalStaj(rows)))
  return t('oldCareerPage.continuousTooBig', {
    diff: formatYmd({ y: Math.trunc(diff / 12), m: diff % 12 }, false)
  })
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
