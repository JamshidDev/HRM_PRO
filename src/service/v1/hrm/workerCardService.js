import axios from '@/service/index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/hr/worker-cards`, { params: payload.params })
}

const _create = async (payload) => {
  return await axios.post(`/v1/hr/worker-cards`, payload.data)
}

const _revoke = async (payload) => {
  return await axios.put(`/v1/hr/worker-cards/${payload.id}/revoke`, payload.data)
}

export default { _index, _create, _revoke }
