import { reactive } from 'vue'
import { AppLayouts, AppPaths, useAppSetting } from '@/utils/index.js'
import { isSudo } from '@/features/impersonation/sudoState.js'

// «Seans tugadi» holati: token darhol o'chadi, so'rovlar to'xtaydi, alert 5 soniyadan keyin login'ga olib o'tadi.
export const SESSION_ENDED_SECONDS = 5

export const sessionEndedState = reactive({ active: false, info: null, seconds: 0 })

let controller = new AbortController()
// Oynasiz chiqish ketyapti (login sahifasi ochilguncha so'rov yuborilmaydi).
let leaving = false

// Barcha axios so'rovlari shu signal bilan ketadi — seans tugaganda yo'ldagilari ham bekor bo'ladi.
export const sessionSignal = () => controller.signal

export const isSessionEnded = () => sessionEndedState.active || leaving

// Shu sahifa yuklanganidan beri token bilan kamida bitta so'rov muvaffaqiyatli o'tganmi.
// Yo'q bo'lsa — foydalanuvchi saytni endi ochdi va token allaqachon eskirgan: alert emas, darhol login.
let sessionConfirmed = false
export const markSessionConfirmed = () => {
  sessionConfirmed = true
  rememberActivity()
}

export const currentTokenId = () => (localStorage.getItem(useAppSetting.tokenKey) || '').split('|')[0]

// 8 soat faolsizlik brauzerning o'zida ham hisoblanadi (backend muddati bilan bir xil): oxirgi muvaffaqiyatli
// so'rov vaqti barcha tablar uchun umumiy saqlanadi. Qaytgan foydalanuvchi serverdan 401 kutmasdan login'ga o'tadi.
// Brauzer adashsa ham zarari yo'q: muddatni baribir backend tekshiradi (401 `session_ended`).
const IDLE_LIMIT_MS = 8 * 60 * 60 * 1000
const ACTIVITY_SAVE_MS = 30 * 1000
const IDLE_CHECK_MS = 60 * 1000
let activitySavedAt = 0
let activityTokenId = ''

function rememberActivity() {
  const now = Date.now()
  const tokenId = currentTokenId()
  if (!tokenId) return
  if (tokenId === activityTokenId && Math.abs(now - activitySavedAt) < ACTIVITY_SAVE_MS) return
  activitySavedAt = now
  activityTokenId = tokenId
  localStorage.setItem(useAppSetting.lastActivityKey, `${tokenId}|${now}`)
}

function isIdleExpired() {
  // «User nomidan kirish» muddati tugasa login emas, admin akkauntiga qaytiladi (service/index.js).
  if (isSudo()) return false
  const [tokenId, at] = (localStorage.getItem(useAppSetting.lastActivityKey) || '').split('|')
  if (!Number(at)) return false
  // Token yo'q bo'lsa uni boshqa tab shu sabab bilan o'chirgan; boshqa token bo'lsa yangi seans.
  const current = currentTokenId()
  if (current && current !== tokenId) return false
  return Date.now() - Number(at) >= IDLE_LIMIT_MS
}

// Ilova ochilishida, router'dan oldin: eskirgan token bilan so'rov yuborilmaydi, darhol login ochiladi.
export function dropIdleSession() {
  if (!isIdleExpired()) return
  localStorage.removeItem(useAppSetting.tokenKey)
  localStorage.removeItem(useAppSetting.aiSavedKey)
}

// Ochiq qolgan tab: qaytilganda (fokus, uyg'onish) va har daqiqada tekshiriladi.
export function watchIdleSession() {
  const check = async () => {
    if (isSessionEnded() || !isIdleExpired()) return
    const { default: router } = await import('@/router/index')
    const route = router.currentRoute.value
    // Ochiq sahifalarga (QR hujjat, ariza havolasi, login) tegilmaydi.
    const isPrivate = route.meta?.layout === AppLayouts.main || route.matched[0]?.path === AppPaths.Main
    if (isPrivate && !isSessionEnded() && isIdleExpired()) leaveToLogin()
  }
  window.addEventListener('focus', check)
  document.addEventListener('visibilitychange', () => !document.hidden && check())
  setInterval(check, IDLE_CHECK_MS)
}

// Login'ga oynasiz va kutmasdan o'tish.
async function leaveToLogin() {
  if (isSessionEnded()) return
  leaving = true
  localStorage.removeItem(useAppSetting.tokenKey)
  localStorage.removeItem(useAppSetting.aiSavedKey)
  controller.abort()
  import('@/store/modules/index.js').then((m) => m.useSocketStore?.().disconnect?.())
  const { default: router } = await import('@/router/index')
  // Login sahifasi o'z so'rovlarini yuborishidan oldin blok ochilishi kerak.
  const release = () => {
    if (!leaving) return
    leaving = false
    controller = new AbortController()
  }
  const off = router.afterEach(release)
  try {
    if (router.currentRoute.value.path !== AppPaths.Login) await router.push(AppPaths.Login)
  } finally {
    off()
    release()
  }
}

export function endSession(info = {}) {
  if (sessionEndedState.active) return
  sessionEndedState.active = true
  sessionEndedState.info = info
  sessionEndedState.seconds = SESSION_ENDED_SECONDS
  localStorage.removeItem(useAppSetting.tokenKey)
  localStorage.removeItem(useAppSetting.aiSavedKey)
  controller.abort()
  import('@/store/modules/index.js').then((m) => m.useSocketStore?.().disconnect?.())

  const timer = setInterval(async () => {
    sessionEndedState.seconds -= 1
    if (sessionEndedState.seconds > 0) return
    clearInterval(timer)
    const { default: router } = await import('@/router/index')
    await router.push(AppPaths.Login)
    controller = new AbortController()
    sessionEndedState.active = false
    sessionEndedState.info = null
  }, 1000)
}

// Shu brauzerda qayta kirilganda token almashadi — biroz kutib, token hali o'shami tekshiriladi.
const RELOGIN_GRACE_MS = 2000

// Faqat boshqa qurilma/tizim yopgan bo'lsa alert; o'zi qayta kirgan bo'lsa (relogin, token almashgan) — jim.
export function endSessionIfForeign(info = {}, tokenId) {
  if (['logout', 'relogin'].includes(info.reason)) return
  if (!tokenId || String(tokenId) !== currentTokenId()) return
  if (!sessionConfirmed) {
    localStorage.removeItem(useAppSetting.tokenKey)
    localStorage.removeItem(useAppSetting.aiSavedKey)
    import('@/router/index').then(({ default: router }) => {
      if (router.currentRoute.value.path !== AppPaths.Login) router.push(AppPaths.Login)
    })
    return
  }
  // Faolsizlik muddati: foydalanuvchi baribir yo'q edi, oyna va kutish kerak emas.
  if (sessionEndedReasonKey(info) === 'expired_idle') {
    leaveToLogin()
    return
  }
  setTimeout(() => {
    if (String(tokenId) === currentTokenId()) endSession(info)
  }, RELOGIN_GRACE_MS)
}

// Sabab → i18n kaliti (`sessionEnded.reasons.*`).
export function sessionEndedReasonKey(info) {
  if (!info) return 'default'
  if (info.reason === 'revoked') return info.by?.kind === 'web' ? 'revoked_web' : 'revoked_mobile'
  if (info.reason === 'expired')
    return info.expired === 'absolute' ? 'expired_absolute' : 'expired_idle'
  const known = [
    'replaced',
    'password_changed',
    'password_reset',
    'blocked',
    'deleted',
    'no_position'
  ]
  return known.includes(info.reason) ? info.reason : 'default'
}
