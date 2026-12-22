import axios from '@/service/index.js'

const URL = '/v1/admin/support-requests'
const TEMPLATES_URL = '/v1/admin/support-reply-templates'

const _organizations = () => axios.get(`${URL}/organizations`)
const _index = ({ params }) => axios.get(URL, { params })
const _show = ({ id }) => axios.get(`${URL}/${id}`)
const _reply = ({ id, data }) => axios.post(`${URL}/${id}/replies`, data)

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
