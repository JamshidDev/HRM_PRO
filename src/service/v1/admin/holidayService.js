import axios from '@/service/index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/structure/holidays`, { params: payload.params })
}

const _days = async () => {
  return await axios.get(`/v1/structure/holidays/days`)
}

const _create = async (payload) => {
  return await axios.post(`/v1/structure/holidays`, payload.data)
}

const _update = async (payload) => {
  return await axios.put(`/v1/structure/holidays/${payload.id}`, payload.data)
}

const _delete = async (payload) => {
  return await axios.delete(`/v1/structure/holidays/${payload.id}`)
}

export default {
  _index,
  _days,
  _create,
  _update,
  _delete
}
