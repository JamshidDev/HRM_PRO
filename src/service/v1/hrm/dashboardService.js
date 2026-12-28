import axios from '@/service/index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/hr/dashboard`, { params: payload.params })
}

// «Umumiy» tab — yangi tuzilma (dashboard-api.md §3). To'liq doc-shakl javob.
const _overview = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/overview`, { params: payload?.params })
}

const _indexTwo = async (payload) => {
  return await axios.get(`/v1/hr/dashboard-two`, { params: payload?.params })
}

const _indexThree = async (payload) => {
  return await axios.get(`/v1/hr/dashboard-three`, { params: payload?.params })
}

const _workerDisabilityDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/worker-disabilities/preview`, {
    params: payload?.params
  })
}

const _relativeDisabilityDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/worker-relative-disabilities/preview`, {
    params: payload?.params
  })
}

const _birthdayDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/birthdays`, { params: payload.params })
}

const _ageDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/age`, { params: payload.params })
}

const _educationDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/educations`, { params: payload.params })
}

const _passportDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/passport`, { params: payload.params })
}

const _medDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/meds`, { params: payload?.params })
}

const _pensionDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/pension`, { params: payload?.params })
}

const _disciplinaryDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/disciplinary-actions`, { params: payload?.params })
}

const _incentiveDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/incentive-actions`, { params: payload?.params })
}

const _contractDetail = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/contracts`, { params: payload?.params })
}

const _auditCounts = async (payload) => {
  return await axios.get(`/v1/hr/dashboard-audit-personal`, { params: payload?.params })
}

const _auditPreview = async (payload) => {
  return await axios.get(`/v1/hr/dashboard-audit-preview`, { params: payload?.params })
}

// Audit jadvalini Excel'ga eksport — ASYNC job. Javob darhol qaytadi, fayl
// «Topshiriqlar» ro'yxatidan olinadi. `columns` — ekranda ko'rinib turgan
// ustunlar (kalit + sarlavha), fayl xuddi shu tartibda quriladi.
const _auditExport = async (payload) => {
  return await axios.post(`/v1/hr/dashboard-audit-export`, payload?.data)
}

// Korxonalar faolligi reytingi: period=7|30|all, all=1 — barcha korxonalar.
// «Hozirda ta'tildagi xodimlar» 2-tabi: joriy yil BS ta'til kunlari, eng ko'pi tepada.
const _unpaidLeaveUsage = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/unpaid-leave-usage`, { params: payload?.params })
}

// Ochiq kasallik varaqalari: status=open|expiring|overdue, search, page.
const _sickLeaves = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/sick-leaves`, { params: payload?.params })
}

const _orgRating = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/org-rating`, { params: payload?.params })
}

// Oyda ta'tilga chiqqanlar: month=YYYY-MM, type=1..8, search, page.
const _vacationMonth = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/vacations`, { params: payload?.params })
}

// Korxonalar faolligi (oy): month=YYYY-MM + organizations.
const _activity = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/activity`, { params: payload?.params })
}

// Hujjatlar holati: organizations filtri.
// Arizalar 15 kunlik muddati nazorati.
const _applicationReview = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/applications/review`, { params: payload?.params })
}

const _documents = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/documents`, { params: payload?.params })
}

// Top korxonalar reytingi: period=7|30|all + organizations.
const _activityOrganizations = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/activity/organizations`, { params: payload?.params })
}

// Top korxonalar reytingini Excel'ga eksport (fon topshirig'i).
const _activityOrganizationsExport = async (payload) => {
  return await axios.post(`/v1/hr/dashboard/activity/organizations-export`, payload?.data)
}

// Bitta korxona: so'nggi 30 kun va oxirgi amallar.
const _activityOrganization = async (payload) => {
  return await axios.get(`/v1/hr/dashboard/activity/organizations/${payload.id}`)
}

// «Tashkilot daraxti» tabi: doira serverda, faol rol bo'yicha.
const _organizationTree = async () => {
  return await axios.get(`/v1/hr/dashboard/organization-tree`)
}

export default {
  _organizationTree,
  _overview,
  _unpaidLeaveUsage,
  _orgRating,
  _activity,
  _documents,
  _applicationReview,
  _activityOrganizations,
  _activityOrganizationsExport,
  _activityOrganization,
  _auditCounts,
  _auditPreview,
  _auditExport,
  _disciplinaryDetail,
  _incentiveDetail,
  _contractDetail,
  _index,
  _birthdayDetail,
  _ageDetail,
  _educationDetail,
  _passportDetail,
  _pensionDetail,
  _medDetail,
  _indexTwo,
  _indexThree,
  _workerDisabilityDetail,
  _relativeDisabilityDetail,
  _vacationMonth,
  _sickLeaves
}
