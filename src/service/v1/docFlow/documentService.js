import axios from '@/service/index.js'

const _confirmationDocument = async (payload) => {
  return await axios.post(`/v1/confirmation/document/signature`, payload.data, {
    silentError: payload.silentError,
    silentSuccess: payload.silentSuccess
  })
}
// Buyruq: rahbar imzolaguncha o'z imzosi/radini bekor qilish.
const _cancelDecision = async (payload) => {
  return await axios.post(`/v1/confirmation/document/cancel-decision`, payload.data, {
    silentSuccess: payload.silentSuccess
  })
}
// Rad etish sabablari (so'rov tilida) — web va mobil uchun umumiy ro'yxat.
// kind: 'notice' — bildirgi rad etish sabablari.
const _rejectReasons = async (kind) => {
  return await axios.get(`/v1/confirmation/reject-reasons`, { params: kind ? { kind } : undefined })
}
const _documentBase64 = async (payload) => {
  return await axios.get(`/v1/confirmation/document/base64`, { params: payload.params })
}
const _confirmationContract = async (payload) => {
  return await axios.get(`/v1/confirmation/contracts`, { params: payload.params })
}
const _confirmationCommand = async (payload) => {
  return await axios.get(`/v1/confirmation/commands`, { params: payload.params })
}
const _confirmationAdContract = async (payload) => {
  return await axios.get(`/v1/confirmation/contract-additional`, { params: payload.params })
}

const _confirmationEmployeeDocuments = async (payload) => {
  return await axios.get(`/v1/confirmation/documents`, { params: payload.params })
}
const _addQRCode = async (payload) => {
  return await axios.get(`/v1/confirmation/document/base64`, { params: payload.params })
}
const _openDocument = async (payload) => {
  return await axios.get(`/v1/document/show`, { params: payload.params })
}
// Yuklab olish havolasi har bosishda olinadi (attachment + o'qiladigan nom).
const _downloadUrl = async (payload) => {
  return await axios.get(`/v1/document/download-url`, { params: payload.params })
}
// Buyruqning QR'siz chop etish nusxasi (Word) — server har safar yasaydi.
const _printDocx = async (payload) => {
  return await axios.get(`/v1/document/print`, { params: payload.params, responseType: 'blob' })
}
// Qoralamani imzolashga yuborish / tasdiqlanmagan hujjatni qoralamaga olish.
const _draftSend = async (payload) => {
  return await axios.post(`/v1/document-route/send`, payload.data)
}
const _toDraft = async (payload) => {
  return await axios.post(`/v1/document-route/to-draft`, payload.data)
}
const _history = async (payload) => {
  return await axios.get(`/v1/document/history`, { params: payload.params })
}
// OnlyOffice tahrirlovchi sozlamasini backend imzolaydi (sir brauzerda saqlanmaydi).
const _officeConfigToken = async (payload) => {
  return await axios.post(`/v1/document/office-config-token`, payload.data)
}
const _generateLink = async (payload) => {
  return await axios.get(`/v1/document/generate-url`, { params: payload.params })
}

const _signature = async (payload) => {
  return await axios.post(`/v1/document/signature`, payload.data, {
    params: payload.params,
    silentError: payload.silentError
  })
}
// Imzolovchi linki (token) — E-IMZO: kompyuter (PKCS7) va telefon (E-IMZO ilovasi).
const _linkBase64 = async (payload) => {
  return await axios.get(`/v1/document/signature/base64`, {
    params: payload.params,
    silentError: payload.silentError
  })
}
const _linkReject = async (payload) => {
  return await axios.post(`/v1/document/signature/reject`, payload.data, {
    params: payload.params,
    silentError: true
  })
}
const _linkEimzo = async (payload) => {
  return await axios.post(`/v1/document/signature/eimzo`, payload.data, {
    params: payload.params,
    silentError: true
  })
}
const _linkMobileInit = async (payload) => {
  return await axios.post(
    `/v1/document/signature/mobile/init`,
    {},
    { params: payload.params, silentError: true }
  )
}
const _linkMobileStatus = async (payload) => {
  return await axios.post(`/v1/document/signature/mobile/status`, payload.data, {
    params: payload.params
  })
}
const _linkMobileVerify = async (payload) => {
  return await axios.post(`/v1/document/signature/mobile/verify`, payload.data, {
    params: payload.params,
    silentError: true
  })
}
const _confirmationTimesheet = async (payload) => {
  return await axios.get(`/v1/confirmation/timesheet`, { params: payload.params })
}

/**
 * Tahrirlash v2 (docx-editor) — xom DOCX baytlari.
 * `silentError`: xato javobi ham arraybuffer bo'lib keladi, interceptor undan
 * xabarni o'qiy olmaydi — matnni store'ning o'zi dekod qilib ko'rsatadi.
 * Versiya tokeni javob header'ida: `x-document-version`.
 */
const _editorContent = async (payload) => {
  return await axios.get(`/v1/document/editor/content`, {
    params: payload.params,
    responseType: 'arraybuffer',
    silentError: true
  })
}

// Tahrirlash v2 — muharrir bergan DOCX'ni saqlash (multipart: file, model, document_id, version).
const _editorSave = async (payload) => {
  return await axios.post(`/v1/document/editor/save`, payload.data, {
    silentSuccess: true,
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

// Shartnoma / qo'shimcha kelishuv kelishuvchilar marshruti (parallel / ketma-ket).
const _documentRoute = async (payload) => {
  return await axios.get(`/v1/document-route`, { params: payload.params })
}
const _documentRouteApprovers = async (payload) => {
  return await axios.get(`/v1/document-route/approvers`, { params: payload.params })
}
const _updateDocumentRoute = async (payload) => {
  return await axios.put(`/v1/document-route`, payload.data)
}

export default {
  _confirmationDocument,
  _cancelDecision,
  _rejectReasons,
  _documentBase64,
  _addQRCode,
  _openDocument,
  _history,
  _downloadUrl,
  _printDocx,
  _draftSend,
  _toDraft,
  _confirmationContract,
  _confirmationCommand,
  _confirmationAdContract,
  _confirmationEmployeeDocuments,
  _generateLink,
  _officeConfigToken,
  _signature,
  _linkBase64,
  _linkEimzo,
  _linkReject,
  _linkMobileInit,
  _linkMobileStatus,
  _linkMobileVerify,
  _confirmationTimesheet,
  _editorContent,
  _editorSave,
  _documentRoute,
  _documentRouteApprovers,
  _updateDocumentRoute
}
