import axios from '@/service/index.js'

// Mavsumiy bezaklar (utils/seasonalThemes.js) rejimlari.
// BACKEND: endpointlar hali yo'q — so'rov: docs/api/seasonal-themes.md (DAS-19171).
// GET — OCHIQ (login sahifasi ham o'qiydi, token shart emas); javob `data: [{ key: 'new_year', mode: 'on' | 'off' }]` (kalit yo'q = 'off').
const _index = async () => {
  return await axios.get(`/v1/seasonal-themes`, { silentError: true })
}

// PUT — faqat admin (`seasonal-themes-write`), body `{ mode: 'on' | 'off' }`
const _update = async (payload) => {
  return await axios.put(`/v1/admin/seasonal-themes/${payload.key}`, payload.data, { silentSuccess: true })
}

export default {
  _index,
  _update
}
