// Backend `{uz, kaa?, ru, en}` ko'p tilli matnini joriy til bo'yicha tanlaydi.
// Push/socket payload'idagi title va message shu shaklda keladi.

import { useAppSetting, backendLanguage } from '@/utils/AppSetting.js'

const FALLBACK_ORDER = ['uz', 'ru', 'en']

export const pickI18nText = (value) => {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (typeof value !== 'object') return String(value)

  const lang = localStorage.getItem(useAppSetting.languageKey) || useAppSetting.defaultLanguage
  // kaa matni bo'lsa (admin bildirishnoma formasida yozadi) — o'sha, bo'lmasa o'zbekchaga tushadi.
  // uz, uz_kr, uz_new — bitta `uz` matni (bildirishnomalarda u yangi alifboda yoziladi).
  if (lang === 'kaa' && value.kaa) return value.kaa
  const primary = lang === 'uz_kr' ? 'uz' : backendLanguage(lang)
  if (value[primary]) return value[primary]
  for (const key of FALLBACK_ORDER) {
    if (value[key]) return value[key]
  }
  return ''
}
