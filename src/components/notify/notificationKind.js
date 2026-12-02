// Bildirishnoma turi (hujjat / xavfsizlik / yangilik / tizim) — panel, drawer va toast
// bir xil ikonka va rangni shu yerdan oladi.
import { markRaw } from 'vue'
import {
  CheckmarkCircle24Regular,
  DocumentText24Regular,
  ErrorCircle24Regular,
  Info24Regular,
  Megaphone24Regular,
  ShieldKeyhole24Regular,
  Warning24Regular
} from '@vicons/fluent'
import i18n from '@/i18n/index.js'

const { t } = i18n.global

// Tizim xabari — ikonka va rang xabar darajasidan (alert).
const SYSTEM_BY_ALERT = {
  info: { icon: markRaw(Info24Regular), color: 'var(--textColor3)', tone: 'neutral' },
  success: { icon: markRaw(CheckmarkCircle24Regular), color: 'var(--success-color)', tone: 'green' },
  warning: { icon: markRaw(Warning24Regular), color: 'var(--warning-color)', tone: 'amber' },
  error: { icon: markRaw(ErrorCircle24Regular), color: 'var(--danger-color)', tone: 'red' }
}

const KINDS = {
  document: { icon: markRaw(DocumentText24Regular), color: 'var(--primary-color)', tone: 'brand' },
  security: { icon: markRaw(ShieldKeyhole24Regular), color: 'var(--warning-color)', tone: 'amber' },
  news: { icon: markRaw(Megaphone24Regular), color: 'var(--success-color)', tone: 'green' }
}

/**
 * `data` — bildirishnoma payload'i (`kind`, `category`, `alert` / `type`).
 * Qaytaradi: { key, label, icon, color (CSS rang), tone (UIChip), alert }.
 * Xato darajasidagi (error) xabar har qanday turda qizil bo'ladi — ko'zdan qochmasin.
 */
// BACKEND: payload'da hali `category` / `kind` va `action.page` yo'q — real xabarlar «Tizim», tugmasiz
// (docs/api/notifications-payload.md, DAS-18847, Jamshid'ga DM 2026-12-02).
export const notificationKind = (data = {}) => {
  const kind = String(data.kind || '')
  const category = String(data.category || '')
  const alert = data.alert || data.type || 'info'

  let key = 'system'
  if (category === 'document' || kind.startsWith('document')) key = 'document'
  else if (category === 'security' || kind.startsWith('security') || kind.startsWith('session'))
    key = 'security'
  else if (category === 'news' || kind.startsWith('news')) key = 'news'

  const base = KINDS[key] || SYSTEM_BY_ALERT[alert] || SYSTEM_BY_ALERT.info
  const look =
    alert === 'error' ? { ...base, color: SYSTEM_BY_ALERT.error.color, tone: 'red' } : base

  return { key, alert, label: t(`notification.kinds.${key}`), ...look }
}

// Ikonka plitkasi — hamma turda BIR XIL kuchdagi yumshoq fon (14%) + kontur ikonka (`nk-bold-icon`).
export const kindTileStyle = (color) => ({
  background: `color-mix(in srgb, ${color} 14%, transparent)`,
  color
})

/**
 * Xabardan ilova ichidagi sahifa: `action.page` (+ `action.params`) yoki `tap.route` / `tap.page`.
 * Faqat ichki yo'l («/…») qabul qilinadi; yo'q bo'lsa — null (tugma chiqmaydi).
 */
export const notificationTarget = (data = {}) => {
  const src = data.action?.page ? data.action : data.tap || {}
  const path = src.page || src.route || src.path
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return null
  const query = src.params && typeof src.params === 'object' ? src.params : undefined
  return { path, query }
}
