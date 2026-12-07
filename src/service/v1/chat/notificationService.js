import axios from '@/service/index.js'

const _index = async (payload) => {
  return await axios.get(`/v1/notifications`, { params: payload.params })
}

const _send = async (payload) => {
  return await axios.post(`/v1/notifications/send`, payload.data)
}

const _send_batch = async (payload) => {
  return await axios.post(`/v1/notifications/send-batch`, payload.data)
}

const _send_topic = async (payload) => {
  return await axios.post(`/v1/notifications/send-topic`, payload.data)
}

// Tayyor hisobot (matnsiz) — har qabul qiluvchi o'z korxonasi hisobotini oladi.
const _send_report = async (payload) => {
  return await axios.post(`/v1/notifications/send-report`, payload.data)
}

// Admin o'z rasmini qo'shsa — avval shu yerga yuklanadi, qaytgan URL `image_url` bo'lib yuboriladi.
// multipart `image` (png / jpeg / webp, ≤ 2 MB) → 201 { data: { url } }; dev'da ishlaydi (2026-12-04 tekshirildi).
const _upload_image = async (payload) => {
  return await axios.post(`/v1/notifications/image`, payload.data, { silentSuccess: true })
}

const _push_logs = async (payload) => {
  return await axios.get(`/v1/notifications/push-logs`, { params: payload.params })
}

const _cancel_push = async (payload) => {
  return await axios.post(`/v1/notifications/push-logs/${payload.id}/cancel`)
}

const _user_index = async (payload) => {
  return await axios.get(`/v1/user/notifications`, {
    params: payload.params
  })
}

const _user_read = async (payload) => {
  return await axios.post(`/v1/user/notifications/mark-read`, payload.data)
}

// Push detali ochilganda ko'rish hisobi (web/mobil alohida).
const _user_view = async (payload) => {
  return await axios.post(`/v1/user/notifications/${payload.id}/view`)
}

// Bildirishnomaga biriktirilgan fayl — faqat egasiga (blob).
const _user_file = async (payload) => {
  return await axios.get(`/v1/user/notifications/${payload.id}/files/${payload.fileId}`, {
    responseType: 'blob'
  })
}

export default {
  _user_file,
  _index,
  _send,
  _send_batch,
  _send_topic,
  _send_report,
  _upload_image,
  _push_logs,
  _cancel_push,
  _user_index,
  _user_read,
  _user_view
}
