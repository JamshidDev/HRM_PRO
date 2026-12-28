// Tashkilot daraxti ma'lumoti: korxonalar (`/structure/all`) + bo'limlar (`/hr/departments`).
// BACKEND: hammasini bitta so'rovda beradigan endpoint yo'q — bo'limlar sahifalab, ichki
// bo'limlar esa ota-bo'lim bo'yicha alohida olinadi (hozir ~65 ta kichik GET).
// `/structure/all` foydalanuvchi doirasini hisobga olishi tasdiqlanmagan: docs/api/organization-tree.md
import ApiService from '@/service/ApiService.js'

const PAGE_SIZE = 1000
const PARALLEL = 8

const loadDepartments = async () => {
  const page = (n) =>
    ApiService.departmentService
      ._index({ params: { page: n, per_page: PAGE_SIZE } })
      .then((res) => res.data.data)
  const first = await page(1)
  // Backend `per_page` ni kichikroq qilib qo'ysa ham hamma sahifa olinadi.
  const pages = Math.ceil((first.total || 0) / (first.per_page || first.data.length || 1))
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => page(i + 2)))
  return [first, ...rest].flatMap((p) => p.data)
}

// Ro'yxatdagi `worker_rate` ichki bo'limlarni o'z ichiga olmaydi, shuning uchun ular ham yuklanadi.
const loadNested = async (parents) => {
  const childrenOf = new Map()
  let queue = parents.filter((d) => d.children).map((d) => d.id)
  while (queue.length) {
    const next = []
    const ids = [...queue]
    const worker = async () => {
      while (ids.length) {
        const id = ids.pop()
        const res = await ApiService.departmentService._show({ id })
        const children = res.data.data.children || []
        childrenOf.set(id, children)
        children.forEach((c) => {
          if (c.children && !childrenOf.has(c.id)) next.push(c.id)
        })
      }
    }
    await Promise.all(Array.from({ length: PARALLEL }, worker))
    queue = next
  }
  return childrenOf
}

/**
 * Tugun: { id, kind, name, own, v, orgs, depts, p, ch }
 *   kind: root | branch (tarkibida korxona bor) | org | dept
 *   v — xodimlar soni (ichkilari bilan), `null` — bo'limlarni ko'rish ruxsati yo'q
 */
export const buildTree = (structure, departments, childrenOf, rootName) => {
  const all = []
  const used = new Set()
  const add = (id, kind, name, own) => {
    const n = { id, kind, name: (name || '').trim(), own, v: 0, orgs: 0, depts: 0, p: null, ch: [] }
    all.push(n)
    return n
  }
  const byOrg = new Map()
  ;(departments || []).forEach((d) => {
    const id = d.organization?.id
    if (!byOrg.has(id)) byOrg.set(id, [])
    byOrg.get(id).push(d)
  })

  const addDept = (d) => {
    // Bir bo'lim ikki marta kelsa (sahifalash paytida ro'yxat o'zgarsa) — bittasi qoladi.
    if (used.has(d.id)) return null
    used.add(d.id)
    const n = add(`d${d.id}`, 'dept', d.name, Number(d.worker_rate) || 0)
    n.ch = (childrenOf.get(d.id) || []).map(addDept).filter(Boolean)
    return n
  }
  const addOrg = (o) => {
    const orgs = o.children || []
    const n = add(`o${o.id}`, orgs.length ? 'branch' : 'org', o.name, 0)
    n.ch = [...orgs.map(addOrg), ...(byOrg.get(o.id) || []).map(addDept).filter(Boolean)]
    return n
  }

  const tops = (structure || []).map(addOrg)
  if (!tops.length) return null
  let root = tops[0]
  if (tops.length > 1) {
    root = add('root', 'root', rootName, 0)
    root.ch = tops
  }
  root.kind = 'root'

  const finish = (n) => {
    n.v = n.own
    n.ch.forEach((c) => {
      c.p = n
      finish(c)
      n.v += c.v
      n.orgs += c.orgs + (c.kind === 'dept' ? 0 : 1)
      n.depts += c.depts + (c.kind === 'dept' ? 1 : 0)
    })
    // Avval korxonalar, keyin bo'limlar; har biri xodimlar soni bo'yicha.
    n.ch.sort((a, b) => (a.kind === 'dept') - (b.kind === 'dept') || b.v - a.v)
  }
  finish(root)
  if (!departments) all.forEach((n) => (n.v = null))
  return { root, all }
}

export const loadOrgTree = async ({ withDepartments, rootName }) => {
  const [structure, departments] = await Promise.all([
    ApiService.componentService._allStructure().then((res) => res.data.data),
    withDepartments ? loadDepartments() : null
  ])
  const nested = departments ? await loadNested(departments) : new Map()
  return buildTree(structure, departments, nested, rootName)
}

export const formatNumber = (n) => String(n ?? '').replace(/\B(?=(\d{3})+$)/g, ' ')

export const ancestors = (n) => {
  const list = []
  for (let p = n?.p; p; p = p.p) list.unshift(p)
  return list
}

// Qidiruv uchun: katta-kichik harf va turli apostroflar farqlanmaydi.
export const normalize = (s) => s.toLowerCase().replace(/['`ʻʼ‘’"“”«»]/g, '')
