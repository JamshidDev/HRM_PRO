// Doiralar joylashuvi: ekrandagi sahna va PDF bir xil chiqishi uchun bitta joyda hisoblanadi.
import { clamp, lerp } from './stage.js'

const OUTER = 1960

export const createCircleLayout = (root) => {
  const base = []
  const walk = (n) => {
    base.push(n)
    n.ch.forEach(walk)
  }
  walk(root)
  const orgs = base.filter((n) => n.kind !== 'dept')
  const geo = new Map()

  // ── Joylashuv: burchak — barglar soni bo'yicha, radius — daraja bo'yicha ───
  const depthOf = (n) => (n.p ? depthOf(n.p) + 1 : 0)
  const heightOf = (n) => (n.ch.length ? 1 + Math.max(...n.ch.map(heightOf)) : 0)
  const weight = (n) => (n.v === null ? n.orgs + 1 : n.v)
  const top = Math.max(1, ...root.ch.map(weight))
  const branches = base.filter((n) => n.kind === 'branch')
  const levels = 1 + Math.max(0, ...branches.map(depthOf))
  const GAP = { dept: 0, org: 0.9, branch: 2, root: 0 }

  let cursor = 0
  const place = (n) => {
    const o = { from: cursor }
    geo.set(n, o)
    if (n.ch.length) n.ch.forEach(place)
    else cursor += 1
    o.A = (o.from + cursor) / 2
    o.span = cursor - o.from
    cursor += GAP[n.kind]
  }
  place(root)
  const unit = (2 * Math.PI) / cursor
  // Kichik korxonada tashqi halqa ham kichik: doiralar siyrak qolmaydi.
  const outer = clamp((cursor * 30) / (2 * Math.PI), 300, OUTER)
  const f = outer / OUTER
  const stepLen = unit * outer
  const leafR = clamp(stepLen * 0.36, 5, 24)
  const small = cursor < 120
  // Kichik daraxtda bo'lim nomlari birinchi ko'rinishdayoq sig'adi.
  const margin = small ? Math.max(330, outer * 0.8) : 10
  const reach = outer + margin
  const nest = Math.max(110 * f, leafR * 4)
  const heaviest = geo.get([...root.ch].sort((a, b) => weight(b) - weight(a))[0] ?? root)

  const radius = (n) => {
    if (n === root) return 0
    if (n.kind === 'branch') return (330 + (1150 * depthOf(n)) / levels) * f
    if (n.kind === 'org') return 1480 * f
    return outer - Math.min(2, heightOf(n)) * nest
  }
  base.forEach((n) => {
    const o = geo.get(n)
    o.A = (o.A - heaviest.A) * unit - Math.PI / 2
    o.R = radius(n)
    o.bx = o.x = Math.cos(o.A) * o.R
    o.by = o.y = Math.sin(o.A) * o.R
    const share = Math.sqrt(Math.min(1, weight(n) / top))
    if (n === root) o.br = 235 * Math.sqrt(f)
    else if (n.kind === 'dept') o.br = leafR
    else {
      const want = n.kind === 'branch' ? 46 + 88 * share : 20 + 26 * Math.sqrt(share)
      // Yonidagi doiraga tegmasin.
      o.br = Math.max(Math.min(want * Math.sqrt(f), o.span * unit * o.R * 0.48 || want), 14)
    }
    o.r = o.br
    o.q = 0
    o.s = (o.R / outer) * 0.62
  })
  base.forEach((n) => {
    if (!n.p) return
    const o = geo.get(n)
    const p = geo.get(n.p)
    const from = n.p === root ? o.A : p.A
    const d = o.A - from
    const count = Math.abs(d) < 0.04 ? 4 : Math.max(10, Math.ceil(Math.abs(d) * 16))
    const w = Math.min(1, Math.abs(d) / 0.6)
    const path = [p.x, p.y]
    for (let i = 1; i <= count; i++) {
      const t = i / count
      const q = lerp(t * t * (3 - 2 * t), 1 - (1 - t) ** 2.4, w)
      const r = lerp(p.R, o.R, lerp(t, t ** 2.3, w))
      path.push(Math.cos(from + d * q) * r, Math.sin(from + d * q) * r)
    }
    o.path = path
    o.len = [0]
    for (let i = 2; i < path.length; i += 2) {
      o.len.push(o.len.at(-1) + Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]))
    }
    const xs = path.filter((_, i) => i % 2 === 0)
    const ys = path.filter((_, i) => i % 2)
    o.bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    o.lw = n.kind === 'dept' ? 2.4 : (5 + Math.sqrt(Math.min(1, weight(n) / top)) * 62) * Math.sqrt(f)
  })
  // Yo'g'on shoxlar ingichkalari ustidan chiziladi.
  const wires = base.filter((n) => n.p).sort((a, b) => geo.get(a).lw - geo.get(b).lw)

  return { base, orgs, geo, wires, weight, outer, stepLen, leafR, small, margin, reach, nest }
}
