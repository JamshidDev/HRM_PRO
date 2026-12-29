import axios from '@/service/index.js'

const URL = '/v1/admin/support-requests'
// Yozishma = bitta xodimning barcha murojaatlari (kalit — user_id).
const THREADS_URL = `${URL}/threads`
const TEMPLATES_URL = '/v1/admin/support-reply-templates'

// silentError: fon rejimidagi yangilash xatosi foydalanuvchiga alert bo'lib chiqmasin.
const _organizations = ({ silentError } = {}) => 
  axios.get(`${URL}/organizations`, { params: { by: 'threads' }, silentError })
const _index = ({ params, silentError }) => axios.get(THREADS_URL, { params, silentError })
const _show = ({ id, silentError }) => axios.get(`${THREADS_URL}/${id}`, { silentError })
const _reply = ({ id, data }) => axios.post(`${THREADS_URL}/${id}/replies`, data)

const _templates = () => axios.get(TEMPLATES_URL)
const _createTemplate = ({ data }) => axios.post(TEMPLATES_URL, data)
const _updateTemplate = ({ id, data }) => axios.put(`${TEMPLATES_URL}/${id}`, data)
const _deleteTemplate = ({ id }) => axios.delete(`${TEMPLATES_URL}/${id}`)

export default {
  _organizations,
  _index,
  _show,
  _reply,
  _templates,
  _createTemplate,
  _updateTemplate,
  _deleteTemplate
}
