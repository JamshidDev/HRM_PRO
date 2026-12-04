// Brauzer push (FCM Web Push) — token LOGIN so'rovi bilan birga ketadi, alohida API yo'q.
//
// Sahifa OCHIQ bo'lganda bildirishnomani socket ko'rsatadi (socketStore), shuning uchun
// foreground'da qayta chizilmaydi. Sahifa yopiq holat `public/firebase-messaging-sw.js` da.

import { useAppSetting } from '@/utils/AppSetting.js'
import { isSudo } from '@/features/impersonation/sudoState.js'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
}
const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY

// randomUUID faqat secure context'da (HTTPS/localhost) bor — IP orqali HTTP uchun zaxira.
const randomUuid = () => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Qurilma id — brauzer profiliga bog'langan, localStorage'da doimiy saqlanadi. */
export const getDeviceUuid = () => {
  let id = localStorage.getItem(useAppSetting.deviceUuidKey)
  if (!id) {
    id = randomUuid()
    localStorage.setItem(useAppSetting.deviceUuidKey, id)
  }
  return id
}

const isConfigured = () => !!firebaseConfig.projectId && !!firebaseConfig.appId && !!vapidKey

/** Brauzer web push'ni qo'llab-quvvatlaydimi. */
const isSupportedBrowser = async () => {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return false
  const { isSupported } = await import('firebase/messaging')
  return await isSupported()
}

/** Hozirgi ruxsat holati: 'granted' | 'denied' | 'default' | 'unsupported'. */
export const pushPermission = () => {
  if (!('Notification' in window)) return 'unsupported'
  return Notification.permission
}

/**
 * FCM tokenini oladi (ruxsat so'raydi). Push imkonsiz bo'lsa `null` — bu XATO EMAS,
 * login shundayam davom etadi.
 */
const fetchToken = async () => {
  if (!isConfigured()) return null
  if (!(await isSupportedBrowser())) return null
  if (Notification.permission === 'denied') return null

  const permission =
    Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (permission !== 'granted') return null

  const [{ initializeApp, getApps }, { getMessaging, getToken }] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging')
  ])
  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js')
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
  return await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: registration })
}

/**
 * Login body'siga qo'shiladigan qurilma maydonlari.
 * Ruxsat OLDIN berilgan bo'lsa token ham qo'shiladi; berilmagan bo'lsa
 * login'da ruxsat SO'RALMAYDI — u home sahifada so'raladi (`syncPushOnHome`).
 */
export const getLoginDeviceData = async () => {
  const data = {
    device_uuid: getDeviceUuid(),
    platform: 'web',
    app_version: import.meta.env.VITE_APP_VERSION || undefined
  }
  try {
    if (pushPermission() === 'granted') {
      const token = await fetchToken()
      if (token) data.fcm_token = token
    }
  } catch (e) {
    console.warn('[push] login token olinmadi:', e?.message || e)
  }
  return data
}

/** Tokenni backendga yozadi (o'zgarmagan bo'lsa so'rov yubormaydi). */
const saveToken = async (token) => {
  if (!token) return false
  if (localStorage.getItem(useAppSetting.pushTokenKey) === token) return true
  const ApiService = (await import('@/service/ApiService.js')).default
  await ApiService.pushService._updateFcm({
    data: {
      fcm_token: token,
      notification: true,
      platform: 'web',
      app_version: import.meta.env.VITE_APP_VERSION || undefined
    }
  })
  localStorage.setItem(useAppSetting.pushTokenKey, token)
  return true
}

/**
 * Banner tugmasi uchun: ruxsat so'raydi va tokenni yozadi.
 * Qaytadi: 'granted' | 'denied' | 'default' | 'unsupported'.
 *
 * `Notification.requestPermission()` HAMMA tekshiruvdan OLDIN, bosishning o'zida
 * chaqiriladi: brauzer oynasi faqat foydalanuvchi harakati (click) ichida chiqadi,
 * oldin `await import(...)` qilinsa Firefox/Safari bu "harakat"ni yo'qotib,
 * so'rovni jimgina rad etadi.
 */
export const requestPushPermission = async () => {
  if (!('Notification' in window)) return 'unsupported'

  localStorage.setItem(useAppSetting.pushAskedKey, '1')
  const permission =
    Notification.permission === 'default'
      ? await Notification.requestPermission()
      : Notification.permission
  if (permission !== 'granted') return permission

  try {
    await saveToken(await fetchToken())
  } catch (e) {
    console.warn('[push] token saqlanmadi:', e?.message || e)
  }
  return 'granted'
}

/**
 * Home sahifada chaqiriladi: ruxsat BERILGAN bo'lsa tokenni backendga yozadi.
 * Ruxsatni o'zi SO'RAMAYDI — u `PushPermissionAlert` tugmasi orqali so'raladi
 * (click'siz so'rovni brauzerlar bloklaydi yoki jim rad etadi).
 * Token o'zgarmagan bo'lsa so'rov yubormaydi.
 */
export const syncPushOnHome = async () => {
  // «User nomidan kirish»da brauzer push tokeni userga yozilmaydi.
  if (isSudo()) return
  try {
    if (pushPermission() !== 'granted') return
    await saveToken(await fetchToken())
  } catch (e) {
    console.warn('[push] sinxronlash xatosi:', e?.message || e)
  }
}
