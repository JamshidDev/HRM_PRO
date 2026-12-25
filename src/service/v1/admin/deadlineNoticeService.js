import axios from '@/service/index.js'

// Panel uchun — barcha foydalanuvchilarga ochiq (faqat amaldagi muddatlar).
const _visible = async () => {
  return await axios.get(`/v1/deadline-notices`, { silentError: true })
}

const _index = async () => {
  return await axios.get(`/v1/admin/deadline-notices`)
}

const _create = async (payload) => {
  return await axios.post(`/v1/admin/deadline-notices`, payload.data)
}

const _update = async (payload) => {
  return await axios.put(`/v1/admin/deadline-notices/${payload.id}`, payload.data)
}

const _delete = async (payload) => {
  return await axios.delete(`/v1/admin/deadline-notices/${payload.id}`)
}

export default { _visible, _index, _create, _update, _delete }
