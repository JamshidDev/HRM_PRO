import axios from '../../index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/hr/commands`, { params: payload.params })
}

// 81 — bir nechta lavozimning temir yo'l staji bitta so'rovda.
const _railwayExperience = async (payload) => {
  return await axios.get(`/v1/hr/worker-railway-experience`, {
    params: { ids: payload.ids.join(',') }
  })
}

const _additionalData = async (payload) => {
  return await axios.get(`/v1/hr/worker-additional/${payload?.id}`, { params: payload.params })
}

const _create = async (payload) => {
  return await axios.post(`/v1/hr/commands`, payload?.data)
}

// Eski (qog'oz) buyruqni ro'yxatga olish — multipart: file (PDF), organization_id, command_type, command_number, command_date, workers[].
const _createLegacy = async (payload) => {
  return await axios.post(`/v1/hr/commands/legacy`, payload.data)
}

const _legacyAwards = async () => {
  return await axios.get(`/v1/hr/commands/legacy/awards`)
}

const _viewFile = async (payload) => {
  return await axios.post(`/v1/hr/commands`, payload.data, { responseType: 'blob' })
}
// Bekor qilish buyrug'i (75) formasi uchun — tasdiqlangan buyruqlar select'i.
const _selectable = async (payload) => {
  return await axios.get(`/v1/hr/commands/selectable`, { params: payload.params })
}

// 76 formasi — o'quv markazi, kursi (markaz bo'yicha) va kasb tanlovlari.
const _trainingOptions = async (payload) => {
  return await axios.get(`/v1/hr/commands/training-options`, { params: payload.params })
}

// 8 formasi — xodimning oxirgi bo'shatish buyrug'i va yopilgan lavozimi.
const _reinstatementCandidates = async (payload) => {
  return await axios.get(`/v1/hr/commands/reinstatement-candidates`, { params: payload.params })
}

const _reinstatementTarget = async (payload) => {
  return await axios.get(`/v1/hr/commands/reinstatement-target`, {
    params: payload.params,
    silentError: true
  })
}

// Kelishuv asosidagi 21/25/31 buyruq — «Asos» standart matni.
const _agreementBase = async (payload) => {
  return await axios.get(`/v1/hr/commands/agreement-base`, { params: payload.params, silentError: true })
}

// Buyruq turi shablonida buxgalterga vazifa bo'lsa — kelishuvchilarda buxgalter shart.
const _accountantRequired = async (payload) => {
  return await axios.get(`/v1/hr/commands/accountant-required`, { params: payload.params, silentError: true })
}

// 80 formasi — xodimning FXSH shartnomasi raqami va sanasi (yo'q bo'lsa null).
const _civilContract = async (payload) => {
  return await axios.get(`/v1/hr/commands/civil-contract`, { params: payload.params, silentError: true })
}

// «Ma'lumotlar» tabi — saqlangan forma holati va tahrirlash imkoniyati.
const _form = async (payload) => {
  return await axios.get(`/v1/hr/commands/${payload.id}/form`)
}

// Saqlashdan oldin yakuniy imzolovchilar va joriy holati (qayta yuborish modali).
const _signersPreview = async (payload) => {
  return await axios.post(`/v1/hr/commands/${payload.id}/signers-preview`, payload.data)
}

// Tasdiqlanmagan buyruqni qayta rasmiylashtirish (barchaga yoki tanlanganlarga qayta yuborish).
const _update = async (payload) => {
  // Muvaffaqiyat xabarini `CommandDataTab` o'zi ko'rsatadi (qayta imzolashga yuborilgani bilan).
  return await axios.put(`/v1/hr/commands/${payload.id}`, payload.data, { silentSuccess: true })
}

const _delete = async (payload) => {
  return await axios.delete(`/v1/hr/commands/${payload.id}`)
}

// 26: tanlangan xodimlar o'tkazish sanasida ta'til/kasallik/tasdiqlanmagan buyruqdami.
const _orgTransferAvailability = async (payload) => {
  return await axios.get(`/v1/hr/commands/org-transfer/availability`, { params: payload.params })
}

// «Asos» — shablondagi standart matn (to'liq forma ma'lumoti bilan).
const _basisDefault = async (payload) => {
  return await axios.post(`/v1/hr/commands/basis-default`, payload.data, { silentError: true })
}

// «Asos» — foydalanuvchining shu tur uchun saqlagan matnlari.
const _bases = async (payload) => {
  return await axios.get(`/v1/hr/commands/bases`, { params: payload.params })
}

const _basisCreate = async (payload) => {
  return await axios.post(`/v1/hr/commands/bases`, payload.data)
}

const _basisRemove = async (payload) => {
  return await axios.delete(`/v1/hr/commands/bases/${payload.id}`)
}

export default {
  _orgTransferAvailability,
  _index,
  _create,
  _createLegacy,
  _legacyAwards,
  _delete,
  _viewFile,
  _additionalData,
  _railwayExperience,
  _selectable,
  _trainingOptions,
  _reinstatementTarget,
  _reinstatementCandidates,
  _civilContract,
  _agreementBase,
  _accountantRequired,
  _form,
  _update,
  _signersPreview,
  _basisDefault,
  _bases,
  _basisCreate,
  _basisRemove
}
