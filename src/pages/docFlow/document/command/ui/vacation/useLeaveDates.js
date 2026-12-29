// Tugash va ishga chiqish sanasi: kiritish to'xtagach bitta so'rov, eskirgan javob e'tiborsiz.
import { onBeforeUnmount, ref } from 'vue'
import { isoDay, toMs } from './vacationGrant.js'
import { vacationDates } from './vacationRequests.js'

const CALC_DELAY = 600

export const useLeaveDates = (form, days, canRun) => {
  const loading = ref(false)
  const failed = ref(false)
  let timer = null
  let request = 0

  const cancel = () => {
    clearTimeout(timer)
    request++
    loading.value = false
    failed.value = false
  }
  const clear = () => {
    cancel()
    Object.assign(form, { to: null, work_day: null, days_off: null })
  }
  const calculate = () => {
    cancel()
    if (!canRun()) return
    const current = request
    loading.value = true
    vacationDates({ from: isoDay(form.from), days: days.value })
      .then((v) => {
        if (current !== request) return
        Object.assign(form, { to: toMs(v.to), work_day: toMs(v.work_day), days_off: v.days_off })
      })
      .catch(() => {
        if (current === request) failed.value = true
      })
      .finally(() => {
        if (current === request) loading.value = false
      })
  }
  const schedule = () => {
    clear()
    if (canRun()) timer = setTimeout(calculate, CALC_DELAY)
  }
  onBeforeUnmount(cancel)
  return { loading, failed, calculate, schedule, clear }
}
