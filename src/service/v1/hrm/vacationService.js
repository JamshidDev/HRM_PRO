import axios from '@/service/index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/hr/vacations`, { params: payload.params })
}

const _vacationCalculate = async (payload) => {
  return await axios.post(`/v1/hr/vacations/calculate`, payload.data, {
    // silent: chaqiruvchi o'z xabarini ko'rsatadi (ikki toast chiqmasin)
    silentSuccess: payload.silent,
    params: payload.params
  })
}

// Tugash va ishga chiqish sanasi — bayramlar hisobga olinadi.
const _vacationDates = async (payload) => {
  return await axios.get(`/v1/hr/vacations/dates`, { params: payload.params })
}

// Xodimning ta'tillari va foydalanilmagan kunlari (89-buyruq).
const _vacationLeftovers = async (payload) => {
  return await axios.get(`/v1/hr/vacations/leftovers`, { params: payload.params })
}

// Ta'tillar grafigidagi ish yillari, kunlar va berilgan qismlar (mehnat ta'tili buyrug'i).
const _schedulePeriods = async (payload) => {
  return await axios.post(`/v1/hr/vacations/schedule-periods`, payload.data, { silentSuccess: true })
}

// Chaqirib olish mumkin bo'lgan ta'tillar va ulardagi bayramlar (44-buyruq).
const _recallable = async (payload) => {
  return await axios.post(`/v1/hr/vacations/recallable`, payload.data, { silentSuccess: true })
}

// Uzaytirish mumkin bo'lgan ta'tillar, band davrlar va bayramlar (43-buyruq).
const _extendable = async (payload) => {
  return await axios.post(`/v1/hr/vacations/extendable`, payload.data, { silentSuccess: true })
}

const _reasonTypes = async (payload) => {
  return await axios.get(`/v1/hr/enums/reason-types`, { params: payload.params })
}

// Hujjatning «Asos:» qatori uchun select (buyruq 75).
const _baseTypes = async (payload) => {
  return await axios.get(`/v1/hr/enums/base-types`, { params: payload.params })
}

const _lastOne = async (payload) => {
  return await axios.post(`/v1/hr/vacations/create`, payload.data)
}

// Oxirgi mehnat ta'tili — faqat tasdiqlangan buyruqlar bo'yicha (41-buyruq formasi).
const _lastAnnual = async (payload) => {
  return await axios.post(`/v1/hr/vacations/last-annual`, payload.data, { silentSuccess: true })
}

export default {
  _recallable,
  _extendable,
  _schedulePeriods,
  _lastAnnual,
  _vacationCalculate,
  _vacationDates,
  _vacationLeftovers,
  _reasonTypes,
  _baseTypes,
  _index,
  _lastOne
}
