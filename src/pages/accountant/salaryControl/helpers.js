// Oylik nazorati dashboard — umumiy yordamchi funksiyalar (bo'lim komponentlari
// shulardan foydalanadi). Maketdagi (oylik_nazorat_dashboard_5.html) sof
// funksiyalarning idiomatik ko'chirmasi.

import Utils from '@/utils/Utils.js'

// —— Formatlash ——————————————————————————————————————————————————————
// To'liq son (so'm) — mavjud Utils bilan.
export const money = (v) => Utils.formatNumberToMoney(Math.round(Number(v) || 0))
// Summa (so'm) — `money` uchun aniq nom (formatSum). Bo'sh joy minglik ajratgich.
export const formatSum = money
// 2 kasrli pul (so'm.tiyin) — BUTUN qism bo'shliq bilan guruhlanadi, kasr NUQTA bilan,
// har doim 2 xona. Masalan 146267.66999999993 → "146 267.67". (Utils.formatNumberToMoney
// kasr qismni ham bo'shliq bilan bo'lib yuborardi → "146 267.66 999 999 993", o'qilmasdi.)
export const money2 = (v) => {
  const n = Number(v) || 0
  const [int, frac] = Math.abs(n).toFixed(2).split('.')
  return (n < 0 ? '−' : '') + int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '.' + frac
}
// Ishlagan vaqt (soat) — butun bo'lsa butun, aks holda 1 kasr xona.
export const formatHours = (v) => {
  const n = Number(v) || 0
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}
// Foiz — standart ko'rinish («50%»). `digits` kasr xonalar soni.
export const formatPercent = (v, digits = 0) => `${(Number(v) || 0).toFixed(digits)}%`
// Mln so'mda, 1 kasr xona (grafik o'qlari/tooltip uchun).
export const mln = (v) => (Number(v) || 0) / 1e6

// —— Davr nomi (DAS-16735) ——————————————————————————————————————————————
// Tanlangan davr (store.params.year/month) → o'qiladigan oy nomi. Grafik/bo'lim
// sub-matnlarida qotirilgan «avgust» o'rniga ishlatiladi.
export const monthName = (month) => Utils.getMonthNameById(Number(month)) || ''
// «Avgust 2026» ko'rinishi (bosh harf katta).
export const periodName = (year, month) => {
  const m = monthName(month)
  const cap = m ? m.charAt(0).toUpperCase() + m.slice(1) : ''
  return [cap, year].filter(Boolean).join(' ')
}
// «yanvar–avgust 2026» (yil boshidan tanlangan oygacha) — ytd grafiklari uchun.
export const ytdPeriodName = (year, month) => {
  const from = monthName(1)
  const to = monthName(month)
  const range = from && to ? `${from}–${to}` : to || ''
  return [range, year].filter(Boolean).join(' ')
}

// —— Findings (holatlar) agregatsiyasi — KPI va grafik BIR xil manbadan (DAS-16732) ——
// info:true — MA'LUMOT belgisi (xavf emas): shubhali summa va belgilangan holatlar
// KPI/grafigidan CHIQARILADI. Bitta joyda hisoblanadi → KPI va jadval/grafik mos keladi.
export const isRiskFinding = (f) => !f?.info
export const riskFindings = (F = []) => F.filter(isRiskFinding)
// Shubhali summa — barcha xavf (info emas) holatlar summasi (modul bo'yicha).
export const suspiciousSum = (F = []) =>
  riskFindings(F).reduce((a, f) => a + Math.abs(Number(f.summa) || 0), 0)
// Muammo turi bo'yicha shubhali summa [{c, v(mln)}] — Overview grafigi va KPI uchun.
export const suspiciousByCat = (F = []) => {
  const map = {}
  for (const f of riskFindings(F)) map[f.cat] = (map[f.cat] || 0) + Math.abs(Number(f.summa) || 0)
  return Object.entries(map)
    .map(([c, v]) => ({ c, v }))
    .sort((a, b) => b.v - a.v)
}
// Reyting ro'yxati (RankList) uchun qisqa «268,4 mln» (100 dan katta — butun son).
export const mlnShort = (v) => {
  const m = mln(v)
  const d = Math.abs(m) >= 100 ? 0 : 1
  return m.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' mln'
}
// Ulush foizi «24%» (1% dan kichik — bir xona kasr bilan, 0 bo'lsa bo'sh).
export const sharePct = (part, total) => {
  const p = total ? ((Number(part) || 0) / total) * 100 : 0
  if (p <= 0) return ''
  if (p < 0.05) return '<0,1%'
  return (p < 1 ? p.toFixed(1).replace('.', ',') : Math.round(p)) + '%'
}
export const mlnText = (v) => {
  const m = mln(v)
  return (Math.abs(m) >= 100 ? Math.round(m) : m.toFixed(1)) + ' mln'
}

// Yagona pul formatlovchi (spec 0.8) — minglik ajratgich bo'shliq, kasr vergul,
// birlik doim ko'rsatiladi. `unit`: 'full' → «… so'm», 'mln' → «… mln so'm».
// Barcha tab va ECharts axis/tooltip shu util'dan foydalanadi (format bir xil bo'lsin).
export function formatMoney(value, { unit = 'full', digits } = {}) {
  const n = Number(value) || 0
  if (unit === 'mln') {
    const m = n / 1e6
    const d = digits ?? (Math.abs(m) >= 100 ? 0 : 1)
    return (
      m.toLocaleString('ru-RU', {
        minimumFractionDigits: d,
        maximumFractionDigits: d
      }) + ' mln so‘m'
    )
  }
  return Math.round(n).toLocaleString('ru-RU') + ' so‘m'
}

// SOF yordamchilar (normText, positionGroup, positionCategory, pinAgeSex) endi
// `engine-helpers.js` da — Vue/Utils'ga bog'liq emas, Web Worker'da ishlaydi.
// Mavjud importlar buzilmasligi uchun shu yerdan RE-EXPORT qilamiz.
export {
  normText,
  positionGroup,
  positionCategory,
  pinAgeSex
} from './engine-helpers.js'

// —— Xavf darajasi → fig rang tokeni ————————————————————————————————————
export const SEV_TOKENS = {
  Yuqori: '--fig-icon-red',
  'O‘rta': '--fig-icon-orange',
  Past: '--fig-icon-amber'
}

// —— echarts uchun tema ranglarini o'qish (dark/light avtomatik) ————————
// appStore.isDark ni computed ichida chaqirib, reaktivlik trigger qiling.
export function tokenColor(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

// Grafiklar uchun umumiy palitra (fig tokenlaridan).
export function chartPalette() {
  return [
    tokenColor('--fig-icon-brand') || '#2e90fa',
    tokenColor('--fig-icon-orange') || '#e8641c',
    tokenColor('--fig-icon-green') || '#159c5b',
    tokenColor('--fig-icon-indigo') || '#7f7af0',
    tokenColor('--fig-icon-amber') || '#b88a00',
    tokenColor('--fig-icon-red') || '#e5383b'
  ]
}

// echarts asosiy o'q/grid ranglari (tema bo'yicha).
export function chartTheme() {
  return {
    text: tokenColor('--fig-text-tertiary') || '#98a2b3',
    textStrong: tokenColor('--fig-text-primary') || '#101828',
    line: tokenColor('--fig-br-disable') || tokenColor('--fig-br-primary') || '#344054',
    tooltipBg: tokenColor('--fig-block-bg') || '#1d2939'
  }
}
