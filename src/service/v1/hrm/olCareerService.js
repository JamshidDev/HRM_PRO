import axios from '@/service/index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/hr/worker-old-careers`, { params: payload.params })
}

const _create = async (payload) => {
  return await axios.post(`/v1/hr/worker-old-careers`, payload.data)
}

const _update = async (payload) => {
  return await axios.put(`/v1/hr/worker-old-careers/${payload.id}`, payload.data)
}

const _delete = async (payload) => {
  return await axios.delete(`/v1/hr/worker-old-careers/${payload.id}`)
}

const _delete_new_career = async (payload) => {
  return await axios.delete(`/v1/hr/worker-new-careers/${payload.id}`)
}


const _sortable = async (payload) => {
  return await axios.put(`/v1/hr/worker-old-careers-sortable`, payload.data)
}

const _unified = async (payload) => {
  return await axios.get(`/v1/hr/worker-old-careers/unified`, { params: payload.params })
}

const _newCareer = async (payload) => {
  return await axios.get(`/v1/hr/worker-new-careers/${payload.id}`)
}

export default {
  _index,
  _create,
  _update,
  _delete,
  _sortable,
  _newCareer,
  _unified,
  _delete_new_career
}
