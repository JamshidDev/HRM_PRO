// Ta'til formalari uchun umumiy so'rovlar: bir xil so'rov takrorlanmaydi, parallel ketgani ham bittaga birlashadi.
const MAX = 300
const cache = new Map()

const memo = (key, request) => {
  if (cache.has(key)) return cache.get(key)
  const promise = Promise.resolve(request()).then((res) => res.data.data)
  // Xato javob saqlanmaydi — qayta urinish mumkin.
  promise.catch(() => cache.delete(key))
  if (cache.size >= MAX) cache.delete(cache.keys().next().value)
  cache.set(key, promise)
  return promise
}

const api = () => window.$ApiService.vacationService
// Faqat hali so'ralmagan xodimlar bitta so'rovda ketadi.
const byIds = (name, request) => async (ids) => {
  const key = (id) => `${name}:${id}`
  const need = ids.filter((id) => !cache.has(key(id)))
  if (need.length) {
    const batch = Promise.resolve(request({ data: { worker_positions: need } }))
    need.forEach((id) =>
      memo(key(id), () =>
        batch.then((res) => ({
          data: { data: res.data.data.find((v) => v.worker_position_id === id) ?? null }
        }))
      )
    )
  }
  return (await Promise.all(ids.map((id) => memo(key(id), () => Promise.reject(new Error('lost')))))).filter(Boolean)
}
export const lastAnnual = byIds('last', (p) => api()._lastAnnual(p))
export const schedulePeriods = byIds('periods', (p) => api()._schedulePeriods(p))
export const vacationDates = (params) =>
  memo(`dates:${JSON.stringify(params)}`, () => api()._vacationDates({ params }))
// Forma yopilganda tozalanadi — keyingi ochilishda yangi ma'lumot olinadi.
export const clearVacationRequests = () => cache.clear()
