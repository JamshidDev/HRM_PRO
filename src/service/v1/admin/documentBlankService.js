import axios from '@/service/index.js'

// Korxona blankalari (buyruq `${photo}`). Kontrakt: docs/api/document-blanks.md (DAS-20328, Jamshid bilan DM 14.12).
// BACKEND: dev / prod'da hali yo'q (14.12 da 404) — yo'llar yoki maydonlar boshqacha chiqsa, faqat shu fayl va store o'zgaradi.

// Korxonalar ro'yxati + har birining blankasi: page, per_page, search, organizations (vergul bilan), status (filled | empty).
const _index = async (payload) => {
  return await axios.get(`/v1/admin/document-blanks`, { params: payload?.params })
}

// Blankani saqlash — multipart: mode (text | image), title, subtitle, file (frontend chizgan PNG 1962×261).
// silentSuccess: muvaffaqiyat xabarini store o'zi ko'rsatadi — ikki toast chiqmasin.
const _save = async (payload) => {
  return await axios.post(`/v1/admin/document-blanks/${payload.organizationId}`, payload.data, {
    silentSuccess: true
  })
}

// Standart blankaga qaytarish (legacy PNG'ga ham qaytmaydi).
const _reset = async (payload) => {
  return await axios.delete(`/v1/admin/document-blanks/${payload.organizationId}`, { silentSuccess: true })
}

export default {
  _index,
  _save,
  _reset
}
