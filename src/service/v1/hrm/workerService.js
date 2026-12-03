import axios from '@/service/index.js'

const _checkWorker = async (payload) => {
  return await axios.get(`/v1/hr/check-worker`, {
    params: payload.params,
    silentError: payload.silentError
  })
}
const _index = async (payload) => {
  return await axios.get(`/v1/hr/worker-positions`, { params: payload.params })
}
// Nomzodlar — lavozimsiz, foydalanuvchi korxonasidan kiritilgan xodimlar.
const _candidates = async (payload) => {
  return await axios.get(`/v1/hr/worker-candidates`, { params: payload.params })
}
// Nomzod kichik tahriri: F.I.Sh., JSHSHIR, asosiy telefon.
const _updateCandidate = async (payload) => {
  return await axios.patch(`/v1/hr/worker-candidates/${payload.id}`, payload.data)
}
const _search = async (payload) => {
  return await axios.get(`/v1/hr/search-workers`, { params: payload.params })
}

// Profil «Hujjatlar» tabi — xodimning tasdiqlangan hujjatlari (kind bo'yicha).
const _documents = async (payload) => {
  return await axios.get(`/v1/hr/worker-positions/${payload.id}/documents`, {
    params: payload.params
  })
}

const _show = async (payload) => {
  return await axios.get(`/v1/hr/worker-positions/${payload.id}/edit`, { params: payload.params })
}

const _preview = async (payload) => {
  return await axios.get(`/v1/hr/worker-positions/${payload.id}`, {
    params: payload.params,
    headers: payload.headers
  })
}

// Shaxsiy ma'lumotni ochish (parol bilan, joriy sessiyaga 15 daqiqa).
const _piiRevealStatus = async () => axios.get(`/v1/security/pii-reveal`)
const _piiRevealUnlock = async (payload) => axios.post(`/v1/security/pii-reveal`, payload.data)
const _piiRevealLock = async () => axios.delete(`/v1/security/pii-reveal`)
const _create = async (payload) => {
  return await axios.post(`/v1/hr/workers`, payload.data)
}

const _update = async (payload) => {
  return await axios.put(`/v1/hr/workers/${payload.id}`, payload.data)
}
// «Xodimlar» menyusidagi «Rollar» modali — xodim rollari ro'yxati (yassi).
const _workerRoles = async (payload) => {
  return await axios.get(`/v1/hr/worker-positions/${payload.uuid}/roles`)
}

// «Xodimlar» menyusidagi «Parolni yangilash». {uuid} — WORKER uuid.
// password bo'lmasa backend tasodifiy kuchli parol qo'yadi.
const _updateWorkerPassword = async (payload) => {
  return await axios.post(`/v1/hr/worker-positions/${payload.uuid}/update-password`, payload.data)
}

const _resume = async (payload) => {
  return await axios.get(
    `/v1/hr/worker-positions/${payload.id}/resume-download`,
    { responseType: 'blob' },
    { params: payload.params }
  )
}
const _t2 = async (payload) => {
  return await axios.get(`/v1/hr/worker-positions/${payload.id}/t2-download`, {
    responseType: 'blob',
    params: payload.params
  })
}

const _deleteRole = async (payload) => {
  return await axios.put(`/v1/hr/worker-positions/${payload.id}/edit/detach-role`, payload.data)
}

const _storeRole = async (payload) => {
  return await axios.post(`/v1/hr/worker-positions/${payload.id}/edit/attach-role`, payload.data)
}

const _setActiveRole = async (payload) => {
  return await axios.post(
    `/v1/hr/worker-positions/${payload.id}/edit/set-active-role`,
    payload.data
  )
}

// Filtrlar va tanlangan qatorlar BODY da (`{ query: {...} }`) — boshqa eksportlar
// bilan bir xil shakl. Ilgari query string'da ketardi va massiv (`worker_ids`)
// uzatib bo'lmasdi.
const _downloadRelative = async (payload) => {
  return await axios.post(`/v1/hr/export/relatives`, payload.data)
}

const _userRole = async (payload) => {
  return await axios.get(`/v1/extra/users`, { params: payload.params })
}

// Hisobi yo'q ishlayotgan xodimga tizim hisobi (backend: POST /extra/users).
const _createUser = async (payload) => {
  return await axios.post(`/v1/extra/users`, payload.data)
}

const _detachUserRole = async (payload) => {
  return await axios.post(`/v1/extra/users/detach-role`, payload.data)
}

const _attachUserRole = async (payload) => {
  return await axios.post(`/v1/extra/users/attach-role`, payload.data)
}

// HR yordamchisi / tabelchi bo'limlarini rolni qayta bermasdan almashtirish.
const _userRoleDepartments = async (payload) => {
  return await axios.post(`/v1/extra/users/role-departments`, payload.data)
}

// Korxona bo'limlarining joriy tabelchilari (band bo'lim ogohlantirishi).
const _timekeepers = async (payload) => {
  return await axios.get(`/v1/extra/users/timekeepers`, { params: payload.params })
}

const _updateUserPassword = async (payload) => {
  return await axios.post(`/v1/extra/users/update-password`, payload.data, { silentSuccess: true })
}

export default {
  _piiRevealStatus,
  _piiRevealUnlock,
  _piiRevealLock,
  _checkWorker,
  _index,
  _candidates,
  _updateCandidate,
  _show,
  _documents,
  _create,
  _update,
  _updateWorkerPassword,
  _workerRoles,
  _preview,
  _search,
  _resume,
  _t2,
  _deleteRole,
  _storeRole,
  _setActiveRole,
  _userRole,
  _attachUserRole,
  _userRoleDepartments,
  _timekeepers,
  _createUser,
  _detachUserRole,
  _updateUserPassword,
  _downloadRelative
}
