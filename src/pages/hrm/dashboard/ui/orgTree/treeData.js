// Tashkilot daraxti ma'lumoti: korxonalar va bo'limlar bitta so'rovda, doira serverda (faol rol bo'yicha).
import ApiService from '@/service/ApiService.js'

/**
 * Tugun: { id, kind, name, own, v, orgs, depts, p, ch }
 *   kind: root | branch (tarkibida korxona bor) | org | dept
 *   own — o'zidagi xodimlar (korxonada — bo'limi ko'rsatilmaganlar), v — ichkilari bilan
 */
export const buildTree = ({ organizations, departments }, rootName) => {
  const all = []
  const add = (id, kind, name, own) => {
    const n = { id, kind, name: (name || '').trim(), own, v: 0, orgs: 0, depts: 0, p: null, ch: [] }
    all.push(n)
    return n
  }
  const groupBy = (list, key) => {
    const map = new Map()
    list.forEach((x) => map.set(x[key], [...(map.get(x[key]) || []), x]))
    return map
  }
  const orgsOf = groupBy(organizations, 'parent_id')
  const nestedOf = groupBy(departments.filter((d) => d.parent_id), 'parent_id')
  const deptsOf = groupBy(departments.filter((d) => !d.parent_id), 'organization_id')

  const addDept = (d) => {
    const n = add(`d${d.id}`, 'dept', d.name, d.workers_count)
    n.ch = (nestedOf.get(d.id) || []).map(addDept)
    return n
  }
  const addOrg = (o) => {
    const orgs = orgsOf.get(o.id) || []
    const n = add(`o${o.id}`, orgs.length ? 'branch' : 'org', o.name, o.workers_without_department)
    n.ch = [...orgs.map(addOrg), ...(deptsOf.get(o.id) || []).map(addDept)]
    return n
  }

  const tops = (orgsOf.get(null) || []).map(addOrg)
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
  return { root, all }
}

export const loadOrgTree = ({ rootName }) =>
  ApiService.dashboardService._organizationTree().then((res) => buildTree(res.data.data, rootName))

export const formatNumber = (n) => String(n ?? '').replace(/\B(?=(\d{3})+$)/g, ' ')

export const ancestors = (n) => {
  const list = []
  for (let p = n?.p; p; p = p.p) list.unshift(p)
  return list
}

// Qidiruv uchun: katta-kichik harf va turli apostroflar farqlanmaydi.
export const normalize = (s) => s.toLowerCase().replace(/['`ʻʼ‘’"“”«»]/g, '')
