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

export default {
  _vacationCalculate,
  _vacationDates,
  _vacationLeftovers,
  _reasonTypes,
  _baseTypes,
  _index,
  _lastOne
}
