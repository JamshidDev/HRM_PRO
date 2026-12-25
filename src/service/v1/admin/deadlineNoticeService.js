import { BUILTIN_NOTICES } from '@/utils/deadlineNotices.js'

// BACKEND: endpointlar hali yo'q. Lokalda yozuvlar brauzer xotirasida, prodda faqat amaldagi taymer qaytadi.
const KEY = 'dev-deadline-notices'

const sample = (id, days, uz, extra = {}) => ({
  id,
  text: { uz },
  start_at: null,
  end_at: new Date(Date.now() + days * 24 * 3600 * 1000).toISOString(),
  expired_days: 3,
  lock: null,
  is_active: true,
  ...extra
})

const seed = () => [
  ...BUILTIN_NOTICES,
  sample(2, 2.4, "Namuna: yillik ta'tillar grafigini tasdiqlash"),
  sample(3, 9.2, 'Namuna: dekabr oyi tabelini topshirish')
]

const read = () => {
  if (!import.meta.env.DEV) return BUILTIN_NOTICES
  try {
    return JSON.parse(localStorage.getItem(KEY)) || write(seed())
  } catch {
    return write(seed())
  }
}

const write = (list) => {
  if (!import.meta.env.DEV) throw new Error('deadline notices API is not connected')
  localStorage.setItem(KEY, JSON.stringify(list))
  return list
}

const _index = async () => read()

const _create = async ({ data }) => {
  const list = read()
  write([...list, { ...data, id: Math.max(0, ...list.map((v) => v.id)) + 1 }])
}

const _update = async ({ id, data }) =>
  write(read().map((v) => (v.id === id ? { ...v, ...data } : v)))

const _delete = async ({ id }) => write(read().filter((v) => v.id !== id))

export default { _index, _create, _update, _delete }
