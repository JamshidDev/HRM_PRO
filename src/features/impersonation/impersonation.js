// «User nomidan kirish»: tugma ko'rinishi, kirish va chiqish (sahifa to'liq qayta yuklanadi).
import { ref } from 'vue'
import impersonationService from '@/service/v1/app/impersonationService.js'
import { AppPaths } from '@/utils/index.js'
import { enterSudo, isSudo, restoreAdmin } from '@/features/impersonation/sudoState.js'

export const canImpersonate = ref(false)
export const impersonationLoading = ref(false)
let canLoaded = false

export const loadCanImpersonate = () => {
  if (canLoaded || isSudo()) return
  canLoaded = true
  impersonationService
    ._can()
    .then((res) => {
      canImpersonate.value = !!res.data?.data?.can_impersonate
    })
    .catch(() => {})
}

export const startImpersonation = (uuid, name) => {
  if (impersonationLoading.value) return
  impersonationLoading.value = true
  impersonationService
    ._start({ uuid })
    .then((res) => {
      const d = res.data?.data
      if (!d?.access_token) return
      enterSudo({ token: d.access_token, expiresAt: d.expires_at, name })
      window.location.assign(AppPaths.Home)
    })
    .finally(() => {
      impersonationLoading.value = false
    })
}

export const endImpersonation = () => {
  impersonationService
    ._end()
    .catch(() => {})
    .finally(() => restoreAdmin())
}
