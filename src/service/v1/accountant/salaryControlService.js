import axios from '@/service/index.js'

// Oylik nazorati (salary-control) — umumiy ko'rsatkichlar (KPI) xulosasi.
const _salaryControlLatestPeriod = () => {
  return axios.get('/v1/economist/salary-control/latest-period')
}

const _salaryControlSummary = (payload) => {
  return axios.get('/v1/economist/salary-control/summary', { params: payload?.params })
}

// Oylik nazorati — 14 ta risk (xavf-xatar) xaritasi.
const _salaryControlRisks = (payload) => {
  return axios.get('/v1/economist/salary-control/risks', { params: payload?.params })
}

// Oylik nazorati — 9 bo'limli dashboard uchun yagona payload
// (kpi + emps + vids + F + rc). Butun analitika shu massivlardan quriladi.
const _salaryControlDashboard = (payload) => {
  return axios.get('/v1/economist/salary-control/dashboard', { params: payload?.params })
}

// Oylik nazorati — SERVER-SIDE tahlil (Umumiy+Xavflar): stats+findings+risks+charts.
// Frontend 77K xodimni yuklamaydi (engine backend'да hisoblanadi).
const _salaryControlAnalytics = (payload) => {
  return axios.get('/v1/economist/salary-control/analytics', { params: payload?.params })
}

// Oylik nazorati — «Xodimlar» jadvali (JSHSHIR bo'yicha birlashtirilgan) SERVER-SIDE, bitta
// so'rov (33-sahifa fan-out o'rniga). cumulative=1 → yil boshidan.
const _salaryControlPeople = (payload) => {
  return axios.get('/v1/economist/salary-control/people', { params: payload?.params })
}

// Oylik nazorati — Tölov turlari + Mezonlar uchun tanlangan oy per-xodim (to'liq v/ded + pk/age/sex)
// + vids agregat, SERVER-SIDE bitta so'rov (33-sahifa fan-out o'rniga).
const _salaryControlAuditEmps = (payload) => {
  return axios.get('/v1/economist/salary-control/audit-emps', { params: payload?.params })
}

// Oylik nazorati — reestrlarni haqiqiy .xlsx fayl qilib yuklab olish
// (type: rules | findings | employees | all). Blob sifatida qaytadi.
const _salaryControlExport = (payload) => {
  return axios.get('/v1/economist/salary-control/export', {
    params: payload?.params,
    responseType: 'blob'
  })
}

// Kiritilgan JSHSHIR ro'yxati → opaque kalitlar (pk), tartib saqlanadi.
const _salaryControlPinKeys = (payload) => {
  return axios.post('/v1/economist/salary-control/pin-keys', payload?.data, { silentSuccess: true })
}

export default {
  _salaryControlPinKeys,
  _salaryControlLatestPeriod,
  _salaryControlSummary,
  _salaryControlRisks,
  _salaryControlAnalytics,
  _salaryControlPeople,
  _salaryControlAuditEmps,
  _salaryControlDashboard,
  _salaryControlExport
}
