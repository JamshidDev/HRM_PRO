import axios from '@/service/index.js'

// «Hujjatlar» → «Ochiq davrlar»: eski oyni korxona(lar) yoki barcha uchun ochish.
const base = `/v1/admin/document-period-unlocks`

const _list = async () => await axios.get(base)
const _create = async (payload) => await axios.post(base, payload.data)
const _update = async (payload) => await axios.put(`${base}/${payload.id}`, payload.data)
const _toggle = async (payload) =>
  await axios.patch(`${base}/${payload.id}/active`, { is_active: payload.is_active })
const _documents = async (payload) => await axios.get(`${base}/${payload.id}/documents`)
const _limits = async (payload) =>
  await axios.get(`${base}/limits`, { params: { organization_id: payload?.organizationId } })

export default { _list, _create, _update, _toggle, _documents, _limits }
