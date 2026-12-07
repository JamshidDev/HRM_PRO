// Bildirishnoma turi (hujjat / xavfsizlik / yangilik / tizim) — panel, drawer va toast
// bir xil ikonka va rangni shu yerdan oladi.
import { markRaw } from 'vue'
import {
  CheckmarkCircle24Regular,
  DataBarVertical24Regular,
  DocumentText24Regular,
  ErrorCircle24Regular,
  Info24Regular,
  Megaphone24Regular,
  ShieldKeyhole24Regular,
  Warning24Regular
} from '@vicons/fluent'
import i18n from '@/i18n/index.js'
import bannerInfo from '@/assets/images/notify/info.webp'
import bannerSuccess from '@/assets/images/notify/success.webp'
import bannerWarning from '@/assets/images/notify/warning.webp'
import bannerError from '@/assets/images/notify/error.webp'
import bannerInfoDark from '@/assets/images/notify/info-dark.webp'
import bannerSuccessDark from '@/assets/images/notify/success-dark.webp'
import bannerWarningDark from '@/assets/images/notify/warning-dark.webp'
import bannerErrorDark from '@/assets/images/notify/error-dark.webp'

const { t } = i18n.global

// Tizim xabari — ikonka va rang xabar darajasidan (alert).
const SYSTEM_BY_ALERT = {
  // Ma'lumot — ko'k (standart rasm ham ko'k); hujjatdan ikonkasi bilan ajraladi.
  info: { icon: markRaw(Info24Regular), color: 'var(--info-color)', tone: 'brand' },
  success: { icon: markRaw(CheckmarkCircle24Regular), color: 'var(--success-color)', tone: 'green' },
  warning: { icon: markRaw(Warning24Regular), color: 'var(--warning-color)', tone: 'amber' },
  error: { icon: markRaw(ErrorCircle24Regular), color: 'var(--danger-color)', tone: 'red' }
}

const KINDS = {
  document: { icon: markRaw(DocumentText24Regular), color: 'var(--primary-color)', tone: 'brand' },
  security: { icon: markRaw(ShieldKeyhole24Regular), color: 'var(--warning-color)', tone: 'amber' },
  news: { icon: markRaw(Megaphone24Regular), color: 'var(--success-color)', tone: 'green' },
  report: { icon: markRaw(DataBarVertical24Regular), color: '#7a5af8', tone: 'indigo' }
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
  // Admin «Bildirishnomalar» sahifasidan yuborilgan xabar (backend `news.message` deb belgilaydi) —
  // tizim xabari: rang, ikonka va standart rasm admin tanlagan «Turi» (alert) bo'yicha.
  if (kind === 'news.message') key = 'system'
  else if (category === 'document' || kind.startsWith('document')) key = 'document'
  else if (category === 'security' || kind.startsWith('security') || kind.startsWith('session'))
    key = 'security'
  else if (category === 'news' || kind.startsWith('news')) key = 'news'
  else if (category === 'report' || kind.startsWith('report')) key = 'report'

  const base = KINDS[key] || SYSTEM_BY_ALERT[alert] || SYSTEM_BY_ALERT.info
  const look =
    alert === 'error' ? { ...base, color: SYSTEM_BY_ALERT.error.color, tone: 'red' } : base

  return { key, alert, label: t(`notification.kinds.${key}`), ...look }
}

/**
 * Xabardan ilova ichidagi sahifa: `action.page` (+ `action.params`) yoki `tap.route` / `tap.page`.
 * Faqat ichki yo'l («/…») qabul qilinadi; yo'q bo'lsa — null (tugma chiqmaydi).
 */
// v3 `target` → veb sahifasi: hujjat modeli bo'yicha docflow sahifasi, `screen`/`route` — ichki yo'l.
const DOC_PAGES = {
  commands: '/docflow/conf-command',
  contracts: '/docflow/conf-contract',
  'contract-additional': '/docflow/conf-ad-contract',
  'worker-application': '/docflow/conf-application',
  documents: '/docflow/conf-employee-documents',
  'material-liability': '/docflow/conf-employee-documents'
}
const isInternal = (p) => typeof p === 'string' && p.startsWith('/') && !p.startsWith('//')
export const resolveTarget = (target) => {
  if (!target || typeof target !== 'object') return null
  if (target.type === 'document' && DOC_PAGES[target.model]) {
    const id = target.id
    return { path: DOC_PAGES[target.model], query: { id, model: target.model, document_id: id } }
  }
  const path = target.route || target.page || target.path
  if (!isInternal(path)) return null
  return { path, query: target.params && typeof target.params === 'object' ? target.params : undefined }
}

export const notificationTarget = (data = {}) => {
  const v3 = resolveTarget(data.target)
  if (v3) return v3
  const src = data.action?.page ? data.action : data.tap || {}
  const path = src.page || src.route || src.path
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return null
  const query = src.params && typeof src.params === 'object' ? src.params : undefined
  return { path, query }
}

// Admin «Bildirishnomalar» sahifasidan hammaga yuboriladigan (tizim) xabarlarning standart
// yuqori rasmi — xabar darajasi bo'yicha. Admin o'z rasmini qo'shsa yoki xabar boshqa turda
// (hujjat / xavfsizlik / yangilik) bo'lsa — null. Qaytaradi: { light, dark } — ikkala <img> chiziladi,
// mavzuga qarab bittasi `.nk-theme-light` / `.nk-theme-dark` (style.css) orqali yashiriladi.
const BANNERS = {
  info: { light: bannerInfo, dark: bannerInfoDark },
  success: { light: bannerSuccess, dark: bannerSuccessDark },
  warning: { light: bannerWarning, dark: bannerWarningDark },
  error: { light: bannerError, dark: bannerErrorDark }
}
export const notificationBanner = (data = {}) => {
  if (data.image_url) return null
  const kind = notificationKind(data)
  return kind.key === 'system' ? BANNERS[kind.alert] || BANNERS.info : null
}
