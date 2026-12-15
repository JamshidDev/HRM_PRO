import { ref } from 'vue'
import { useDocumentSettingsStore } from '@/store/modules/index.js'
import { onScopeReset } from '@/utils/scopeReset.js'

// Korxona chegaralari (ochiq davr bilan) — sahifa davomida bitta so'rov.
const limits = ref(null)
let pending = null
// Hisob almashganda yangi korxona chegaralari qayta olinsin.
onScopeReset(() => {
  limits.value = null
})
const loadLimits = () => {
  if (limits.value || pending) return
  pending = $ApiService.documentPeriodUnlockService
    ._limits()
    .then((res) => (limits.value = res.data.data))
    .catch(() => {})
    .finally(() => (pending = null))
}

const startOf = (v) => {
  const d = new Date(v)
  d.setHours(0, 0, 0, 0)
  return d
}
const fromIso = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Hujjat sanasi chegarasi; model: commands | contracts | contract_additional (ochiq davr shu turga qarab).
export function useDocumentDateLimit(model = 'commands') {
  const store = useDocumentSettingsStore()
  if (!store.loaded && !store.loading) store._show().catch(() => {})
  loadLimits()

  // Shartnoma/QK sanasi: bugundan keyin emas, `backdate_days` yoki ochiq davrdan eski emas.
  const isDateDisabled = (ts) => {
    const day = startOf(ts)
    const today = startOf(Date.now())
    if (day > today) return true
    const backendMin = limits.value?.[model]?.contract_date_min
    if (limits.value) return backendMin ? day < fromIso(backendMin) : false
    const days = store.loaded?.backdate_days ?? 7
    if (days <= 0) return false
    const min = new Date(today)
    min.setDate(min.getDate() - days)
    return day < min
  }

  // Buyruq sanasi: bugundan keyin emas, joriy oyning 1-kuni yoki ochiq davrdan eski emas.
  const isCommandDateDisabled = (ts) => {
    const day = startOf(ts)
    const today = startOf(Date.now())
    if (day > today) return true
    const backendMin = limits.value?.[model]?.command_date_min
    if (limits.value) return backendMin ? day < fromIso(backendMin) : false
    return day < new Date(today.getFullYear(), today.getMonth(), 1)
  }

  return { isDateDisabled, isCommandDateDisabled }
}
