import axios from '@/service/index.js'

const _types = async () => {
  return await axios.get(`/v1/hr/notification-recipients/types`)
}

const _index = async (payload) => {
  return await axios.get(`/v1/hr/notification-recipients`, { params: payload.params })
}

const _create = async (payload) => {
  return await axios.post(`/v1/hr/notification-recipients`, payload.data)
}

const _update = async (payload) => {
  return await axios.put(`/v1/hr/notification-recipients/${payload.id}`, payload.data)
}

const _delete = async (payload) => {
  return await axios.delete(`/v1/hr/notification-recipients/${payload.id}`)
}

export default {
  _types,
  _index,
  _create,
  _update,
  _delete
}
