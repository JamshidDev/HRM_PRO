// «User nomidan kirish» (sudo) holati — faqat localStorage, axios'siz (service/index.js ham ishlatadi).
import { AppPaths } from '@/utils/AppPaths.js'
import { useAppSetting } from '@/utils/AppSetting.js'

const ADMIN_TOKEN_KEY = 'sudo-admin-token'
const ADMIN_USER_ID_KEY = 'sudo-admin-user-id'
const INFO_KEY = 'sudo-info'

export const isSudo = () => !!localStorage.getItem(ADMIN_TOKEN_KEY)

export const sudoInfo = () => {
  try {
    return JSON.parse(localStorage.getItem(INFO_KEY) || 'null')
  } catch {
    return null
  }
}

// Admin tokenini saqlab, sudo tokenga o'tadi (keyin sahifa to'liq qayta yuklanadi).
export const enterSudo = ({ token, expiresAt, name }) => {
  localStorage.setItem(ADMIN_TOKEN_KEY, localStorage.getItem(useAppSetting.tokenKey) || '')
  localStorage.setItem(ADMIN_USER_ID_KEY, localStorage.getItem(useAppSetting.accountUserId) || '')
  localStorage.setItem(INFO_KEY, JSON.stringify({ expiresAt, name }))
  localStorage.setItem(useAppSetting.tokenKey, token)
  localStorage.removeItem(useAppSetting.accountUserId)
}

// Admin tokenini qaytaradi va bosh sahifani noldan yuklaydi (store/filtrlar tozalanadi).
export const restoreAdmin = () => {
  const adminToken = localStorage.getItem(ADMIN_TOKEN_KEY)
  const adminUserId = localStorage.getItem(ADMIN_USER_ID_KEY)
  if (adminToken) localStorage.setItem(useAppSetting.tokenKey, adminToken)
  else localStorage.removeItem(useAppSetting.tokenKey)
  if (adminUserId) localStorage.setItem(useAppSetting.accountUserId, adminUserId)
  localStorage.removeItem(ADMIN_TOKEN_KEY)
  localStorage.removeItem(ADMIN_USER_ID_KEY)
  localStorage.removeItem(INFO_KEY)
  window.location.assign(AppPaths.Home)
}
