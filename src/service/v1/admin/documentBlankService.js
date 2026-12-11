import axios from '@/service/index.js'

// BACKEND: endpointlar hali yo'q — kontrakt: docs/api/document-blanks.md (DAS-20328, Jamshid'ga yuborilgan).

// Korxonalar blankalari: search, organizations[], status (filled|empty), page, per_page.
const _index = async (payload) => {
  return await axios.get(`/v1/admin/document-blanks`, { params: payload?.params })
}

// Tayyor blanka rasmini yuklash (multipart: file) → { data: { url } }. Fayl frontendda 1962×261 PNG ga moslangan.
const _uploadImage = async (payload) => {
  return await axios.post(`/v1/admin/document-blanks/image`, payload.data, { silentSuccess: true })
}

// Bitta korxona blankasini saqlash: { mode: 'text' | 'image', title, subtitle, image_url } — shu korxonaning keyingi hujjatlariga qo'llanadi.
const _update = async (payload) => {
  // silentSuccess: muvaffaqiyat xabarini store o'zi ko'rsatadi — ikki toast chiqmasin.
  return await axios.put(`/v1/admin/document-blanks/${payload.organizationId}`, payload.data, {
    silentSuccess: true
  })
}

export default {
  _index,
  _uploadImage,
  _update
}
