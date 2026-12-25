import { CAREER_EDIT_DEADLINE } from '@/utils/careerEditDeadline.js'

const DAY_MS = 24 * 3600 * 1000
const TASHKENT_MS = 5 * 3600 * 1000

// Muddat tugaganda tizim yopadigan bo'limlar (null — faqat ogohlantirish).
export const NOTICE_LOCKS = ['career']

// Backend ulanguncha amaldagi yagona taymer.
export const BUILTIN_NOTICES = [
  {
    id: 1,
    text: {
      uz: 'Mehnat faoliyatini tahrirlash',
      uz_new: 'Mehnat faoliyatini tahrirlaş',
      uz_kr: 'Меҳнат фаолиятини таҳрирлаш',
      ru: 'Редактирование трудовой деятельности',
      en: 'Editing work history',
      kaa: 'Miynet iskerligin ózgertiw'
    },
    start_at: null,
    end_at: CAREER_EDIT_DEADLINE,
    expired_days: 3,
    lock: 'career',
    is_active: true
  }
]

const ms = (v) => new Date(v).getTime()

/** Admin tanlagan vaqt («YYYY-MM-DD HH:mm») doim Toshkent vaqti — brauzer mintaqasiga bog'liq emas. */
export const toIso = (v) => (v ? `${v.replace(' ', 'T')}:00+05:00` : null)
export const fromIso = (v) =>
  v ? new Date(ms(v) + TASHKENT_MS).toISOString().slice(0, 16).replace('T', ' ') : null

/** «25.12.2026, 23:59» */
export const noticeDate = (v) => {
  if (!v) return null
  const [date, time] = fromIso(v).split(' ')
  return `${date.split('-').reverse().join('.')}, ${time}`
}

export const noticeText = (item, locale) => item.text?.[locale] || item.text?.uz || ''

export const noticeLeft = (item, now) => Math.max(0, ms(item.end_at) - now)

// off — o'chirilgan, scheduled — hali boshlanmagan, active — sanalmoqda, expired — «tugadi» deb turibdi, finished — ko'rinmaydi
export const noticeStatus = (item, now) => {
  if (!item.is_active) return 'off'
  const end = ms(item.end_at)
  if (now < end) return item.start_at && now < ms(item.start_at) ? 'scheduled' : 'active'
  return now < end + (item.expired_days || 0) * DAY_MS ? 'expired' : 'finished'
}

/** Ekranda ko'rinadiganlar: eng kam qolgani birinchi, tugaganlari oxirida. */
export const visibleNotices = (list, now) => {
  const rows = list.map((item) => ({ item, status: noticeStatus(item, now) }))
  return ['active', 'expired'].flatMap((s) =>
    rows
      .filter((r) => r.status === s)
      .map((r) => r.item)
      .sort((a, b) => ms(a.end_at) - ms(b.end_at))
  )
}

// 3 kundan ko'p — ko'k, 3 kun va kam — sariq, 24 soatdan kam / tugagan — qizil.
export const noticeTone = (left) => {
  if (left < DAY_MS) return 'red'
  return left <= 3 * DAY_MS ? 'amber' : 'brand'
}
