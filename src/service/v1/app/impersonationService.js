import axios from '@/service/index.js'

// «User nomidan kirish» (sudo) — faqat egasi; sessiya 30 daqiqa, faqat o'qish.
const _can = async () => {
  return await axios.get(`/v1/impersonation/can`, { silentError: true })
}

const _start = async (payload) => {
  return await axios.post(`/v1/impersonation/users/${payload.uuid}`)
}

const _end = async () => {
  return await axios.post(`/v1/impersonation/end`, null, { silentError: true, silentSuccess: true })
}

export default {
  _can,
  _start,
  _end
}
