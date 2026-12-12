// Rol formasi: ruxsat → API yordamchilari (badge, qidiruv) va forma sozlamalari.
import { useLocalStorage } from '@vueuse/core'

const ORDER = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

// Ruxsatlar ro'yxati → takrorlanmaydigan endpoint'lar ({ method, path, summary }).
export const endpointsOf = (names, map) => {
  const seen = new Set()
  return (names || [])
    .flatMap((n) => map?.[n] ?? [])
    .filter((e) => !seen.has(e.method + e.path) && seen.add(e.method + e.path))
}

export const methodsOf = (list) => {
  const set = new Set(list.map((e) => e.method))
  return ORDER.filter((m) => set.has(m))
}

export const normQuery = (q) => (q || '').trim().toLowerCase()

// Qidiruv so'zi API yo'liga o'xshaydimi («/», «:» bor) — shunda faqat yo'l bo'yicha qidiriladi.
const isPathQuery = (q) => q.includes('/')

// Endpoint qidiruvga mosmi: yo'l (va so'z bo'lsa — izoh) bo'yicha.
export const endpointHit = (e, q) => {
  if (!q) return false
  const path = (e.path || '').toLowerCase()
  if (path.includes(q)) return true
  // «/v1/hr/workers» → «/api/v1/hr/workers» ham topilsin
  if (isPathQuery(q) && path.replace(/^\/api/, '').includes(q.replace(/^\/api/, ''))) return true
  return !isPathQuery(q) && (e.summary || '').toLowerCase().includes(q)
}

// «Texnik nomlarni ko'rsatish» — slug'lar ko'rinadimi (brauzerda eslab qolinadi; sir emas).
export const showSlugs = useLocalStorage('role-form-show-slugs', false)
