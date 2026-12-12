import axios from '../../index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/admin/roles`, { params: payload.params })
}

// Har ruxsat ochadigan API'lar (method, yo'l, vazifa).
const _permissionEndpoints = async () => {
  return await axios.get(`/v1/admin/permissions/endpoints`)
}

// Rollarning ko'rinadigan nomlari (har qanday kirgan foydalanuvchiga).
const _titles = async () => {
  return await axios.get(`/v1/roles/titles`)
}

const _create = async (payload) => {
  return await axios.post(`/v1/admin/roles`, payload.data)
}

const _update = async (payload) => {
  return await axios.put(`/v1/admin/roles/${payload.id}`, payload.data)
}

const _delete = async (payload) => {
  return await axios.delete(`/v1/admin/roles/${payload.id}`)
}

export default {
  _permissionEndpoints,
  _titles,
  _index,
  _create,
  _update,
  _delete
}
