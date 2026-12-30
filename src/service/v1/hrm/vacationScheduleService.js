import axios from '@/service/index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule`, { params: payload?.params })
}

const _workers = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule-workers`, { params: payload?.params })
}

const _autoGenerate = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/auto-generate`, {
    params: payload?.params
  })
}

const _notIncludes = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedules-not-included`, { params: payload?.params })
}

const _create = async (payload) => {
  return await axios.post(`/v1/hr/vacation-schedule`, payload.data)
}

const _update = async (payload) => {
  return await axios.put(`/v1/hr/vacation-schedules/${payload.id}`, payload.data)
}

// Korxona+yil grafigi: yo'q bo'lsa yaratiladi, yangi shtat xodimlari qo'shiladi.
const _ensure = async (payload) => {
  return await axios.post(`/v1/hr/vacation-schedule/ensure`, payload.data)
}

// Grafik (yil-hujjat) qatorlari bilan o'chiriladi.
const _delete = async (payload) => {
  return await axios.delete(`/v1/hr/vacation-schedule/${payload.id}`)
}

// Sarlavha + korxonaning barcha xodimlari (davr va kunlar hisoblangan).
const _createSchedule = async (payload) => {
  return await axios.post(`/v1/hr/vacation-schedule/create`, payload.data)
}

const _updateHeader = async (payload) => {
  return await axios.put(`/v1/hr/vacation-schedule/${payload.id}/header`, payload.data)
}

const _rows = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/rows`, { params: payload.params })
}

// Grafigi yo'q yil: korxona shtat xodimlari (ta'til ma'lumotlari bo'sh).
const _staff = async (payload) => {
  return await axios.get('/v1/hr/vacation-schedule/staff', { params: payload.params })
}

const _summary = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/summary`, {
    params: payload.params
  })
}

// Ishlash tabi: xodim kartasi (davrlar, kunlar, tasdiqlangan buyruqlar).
const _workerCard = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/workers/${payload.workerId}`)
}

// Xodim grafigining o'zgarishlar tarixi.
const _workerChanges = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/workers/${payload.workerId}/changes`)
}

const _savePeriod = async (payload) => {
  return await axios.put(
    `/v1/hr/vacation-schedule/${payload.id}/periods/${payload.rowId}`,
    payload.data
  )
}

const _addPeriod = async (payload) => {
  return await axios.post(
    `/v1/hr/vacation-schedule/${payload.id}/workers/${payload.workerId}/periods`,
    payload.data
  )
}

const _removePeriod = async (payload) => {
  return await axios.delete(`/v1/hr/vacation-schedule/${payload.id}/periods/${payload.rowId}`)
}

// Barcha o'zgargan qatorlar bitta so'rovda (bitta tranzaksiya).
// silentSuccess: «N ta qator saqlandi» xabarini store o'zi ko'rsatadi — backend xabari bilan ikki toast chiqmasin.
const _saveRows = async (payload) => {
  return await axios.put(`/v1/hr/vacation-schedule/${payload.id}/rows`, payload.data, {
    silentSuccess: true
  })
}

// Ro'yxat filtrlari bilan Excel fayl.
const _export = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/export`, {
    params: payload.params,
    responseType: 'blob'
  })
}

// silentSuccess: «N ta xodim qo'shildi» xabarini store o'zi ko'rsatadi.
const _sync = async (payload) => {
  return await axios.post(`/v1/hr/vacation-schedule/${payload.id}/sync`, undefined, {
    silentSuccess: true
  })
}

// Bo'linma hujjatlari (ta'tillar jadvali): ro'yxat, tayyorlik, yaratish, o'chirish.
const _documents = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/documents`, { params: payload.params })
}

// Bo'limlar yoki xodimlar ro'yxati → «1,2,3».
const targetParams = (target) =>
  Object.fromEntries(Object.entries(target).map(([k, v]) => [k, v.join(',')]))

const _documentWorkers = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/documents/workers`, {
    params: payload.params
  })
}

const _documentReadiness = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/documents/readiness`, {
    params: targetParams(payload.target)
  })
}

const _documentRows = async (payload) => {
  return await axios.get(`/v1/hr/vacation-schedule/${payload.id}/documents/rows`, {
    params: { ...payload.params, ...targetParams(payload.target) }
  })
}

const _createDocument = async (payload) => {
  return await axios.post(`/v1/hr/vacation-schedule/${payload.id}/documents`, payload.data)
}

const _previewDocument = async (payload) => {
  return await axios.post(`/v1/hr/vacation-schedule/${payload.id}/documents/preview`, payload.data, {
    responseType: 'blob'
  })
}

const _deleteDocument = async (payload) => {
  return await axios.delete(`/v1/hr/vacation-schedule/${payload.id}/documents/${payload.docId}`)
}

export default {
  _documents,
  _documentReadiness,
  _documentWorkers,
  _documentRows,
  _createDocument,
  _previewDocument,
  _deleteDocument,
  _index,
  _create,
  _update,
  _delete,
  _notIncludes,
  _workers,
  _autoGenerate,
  _createSchedule,
  _ensure,
  _updateHeader,
  _rows,
  _staff,
  _summary,
  _saveRows,
  _sync,
  _export,
  _workerCard,
  _workerChanges,
  _savePeriod,
  _addPeriod,
  _removePeriod
}
