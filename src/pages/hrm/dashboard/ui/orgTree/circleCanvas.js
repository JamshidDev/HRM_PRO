// Doiralar: butun tuzilma markazdan tarqalgan shoxlarda. Bosilgan doira o'z joyida kattalashadi,
// ichidagilar atrofida halqa bo'lib ochiladi; tashqarisi bosilsa hammasi joyiga qaytadi.
import { createCircleLayout } from './circleLayout.js'
import { fitText } from './fullLayout.js'
import { formatNumber } from './treeData.js'
import { clamp, createStage, ease, easeOut, isIn, kindOf, lerp } from './stage.js'

const OPEN_MS = 900
const CORE_R = 150

export const createCircleCanvas = ({ el, canvas, lights, root, onPick, onClose, onHover }) => {
  const { base, orgs, geo, wires, weight, stepLen, leafR, small, margin, reach, nest } = createCircleLayout(root)
  let morph = null
  let op = null
  let kids = new Set()
  const labels = orgs.filter((n) => n !== root).sort((a, b) => geo.get(b).br - geo.get(a).br)

  // ── Ochilgan tuzilma: o'zi markazda, ichidagilari atrofida ─────────────────
  let ring = null
  const ringOf = (n) => {
    const { bx, by } = geo.get(n)
    const list = n.ch
    const slots = new Map()
    const max = Math.max(1, ...list.map(weight))
    if (!list.length) return { slots, w: CORE_R * 3.2, h: CORE_R * 2.6 }
    if (list.length <= (S.W < 620 ? 8 : 16)) {
      // Kam bo'lsa: katta doiralar, nomi ostida; halqa sahnaga qarab cho'ziladi.
      const ratio = clamp(S.W / S.H, 0.75, 1.9)
      const ry = Math.max(CORE_R + 95, (list.length * 150) / (2 * Math.PI) / Math.sqrt((ratio * ratio + 1) / 2))
      const rx = Math.max(ry * ratio, CORE_R + 120)
      const points = Array.from({ length: 721 }, (_, i) => {
        const t = (i / 720) * 2 * Math.PI - Math.PI / 2
        return [Math.cos(t) * rx, Math.sin(t) * ry]
      })
      const len = [0]
      for (let i = 1; i < points.length; i++) {
        len.push(len[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
      }
      list.forEach((c, i) => {
        const at = points[len.findIndex((l) => l >= (len.at(-1) * i) / list.length)]
        slots.set(c, { x: bx + at[0], y: by + at[1], r: 24 + 16 * Math.sqrt(weight(c) / max), flat: true })
      })
      return { slots, w: rx * 2 + 170, h: ry * 2 + 170 }
    }
    // Ko'p bo'lsa: aylana bo'ylab zich, nomlari tashqariga qarab yoziladi.
    const size = (c) => (c.kind === 'dept' ? 20 : 46)
    const total = list.reduce((s, c) => s + size(c), 0)
    const R = Math.max(CORE_R + 90, total / (2 * Math.PI))
    let at = 0
    list.forEach((c) => {
      const A = ((at + size(c) / 2) / total) * 2 * Math.PI - Math.PI / 2
      at += size(c)
      const r = c.kind === 'dept' ? 7.5 : 19
      slots.set(c, { x: bx + Math.cos(A) * R, y: by + Math.sin(A) * R, r, A })
    })
    return { slots, w: (R + 250) * 2, h: (R + 250) * 2, core: Math.max(CORE_R, R * 0.4) }
  }

  const whole = () => {
    const k = Math.min(S.W - 28, S.H - 28) / (reach * 2)
    return { k, x: S.W / 2, y: S.H / 2 }
  }
  const open = (n, instant = false) => {
    if (n === root) n = null
    if (!n && !op) return
    const target = n || op
    const before = new Set([op, ...kids].filter(Boolean))
    op = n
    kids = new Set(n?.ch)
    S.hovered = null
    onHover(null)
    S.startAt = -1e6
    S.glide = null
    const to = new Map()
    before.forEach((m) => {
      const o = geo.get(m)
      to.set(m, { x: o.bx, y: o.by, r: o.br, q: 0 })
    })
    let next = whole()
    if (n) {
      ring = ringOf(n)
      const { bx, by } = geo.get(n)
      to.set(n, { x: bx, y: by, r: ring.core ?? CORE_R, q: 1 })
      ring.slots.forEach((s, c) => to.set(c, { x: s.x, y: s.y, r: s.r, q: 1 }))
      const k = Math.min(1.25, (S.W - 16) / ring.w, (S.H - 16) / ring.h)
      next = { k, x: S.W / 2 - bx * k, y: S.H / 2 - by * k }
    }
    const a = geo.get(target)
    const b = to.get(target)
    morph = {
      at: performance.now(),
      ms: S.calm || instant ? 1 : OPEN_MS,
      target,
      to,
      from: new Map([...to.keys()].map((m) => [m, { ...geo.get(m) }])),
      dim0: dim,
      k0: S.cam.k,
      next,
      s0: [a.x * S.cam.k + S.cam.x, a.y * S.cam.k + S.cam.y],
      s1: [b.x * next.k + next.x, b.y * next.k + next.y]
    }
    S.dirty = true
  }
  let dim = 0
  const step = (now) => {
    if (!morph) return
    const m = morph
    const t = clamp((now - m.at) / m.ms)
    const e = ease(t)
    m.to.forEach((b, n) => {
      const a = m.from.get(n)
      const o = geo.get(n)
      for (const key of ['x', 'y', 'r', 'q']) o[key] = lerp(a[key], b[key], e)
    })
    dim = lerp(m.dim0, op ? 1 : 0, e)
    const k = m.k0 * (m.next.k / m.k0) ** e
    const o = geo.get(m.target)
    S.cam = { k, x: lerp(m.s0[0], m.s1[0], e) - o.x * k, y: lerp(m.s0[1], m.s1[1], e) - o.y * k }
    if (t >= 1) {
      S.cam = m.next
      morph = null
      if (!op) ring = null
    }
    S.dirty = true
  }

  // ── Chizish ────────────────────────────────────────────────────────────────
  // Hover'da: o'zi, yuqorisi va ichidagilari yorqin; qidiruvda — faqat topilganlari.
  const shine = (n) => {
    if (S.marks) return S.marks.has(n) ? 1 : 0.13
    if (op || !S.hovered) return 1
    return isIn(n, S.hovered) || isIn(S.hovered, n) ? 1 : 0.15
  }
  const drawWires = (T, grow) => {
    const { k, x, y } = S.cam
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (const n of wires) {
      const o = geo.get(n)
      const part = grow ? easeOut(clamp((T - o.s * 0.9) / 0.24)) : 1
      const m = o.lw * k + 6
      const b = o.bounds
      if (!part || b[2] * k + x < -m || b[0] * k + x > S.W + m || b[3] * k + y < -m || b[1] * k + y > S.H + m) continue
      g.globalAlpha = shine(n) * lerp(1, 0.07, dim)
      g.strokeStyle = C[`${kindOf(n)}Line`]
      g.lineWidth = Math.max(o.lw * k, n.kind === 'dept' ? 0.55 : 1.2)
      const p = o.path
      g.beginPath()
      g.moveTo(p[0] * k + x, p[1] * k + y)
      const end = part * o.len.at(-1)
      for (let i = 1; i < o.len.length; i++) {
        if (o.len[i] <= end || part >= 1) g.lineTo(p[i * 2] * k + x, p[i * 2 + 1] * k + y)
        else {
          const t = (end - o.len[i - 1]) / (o.len[i] - o.len[i - 1] || 1)
          g.lineTo(lerp(p[i * 2 - 2], p[i * 2], t) * k + x, lerp(p[i * 2 - 1], p[i * 2 + 1], t) * k + y)
          break
        }
      }
      g.stroke()
    }
    if (!op) return
    const c = geo.get(op)
    kids.forEach((n) => {
      const o = geo.get(n)
      g.globalAlpha = o.q * (S.marks ? shine(n) : 1)
      g.strokeStyle = C[`${kindOf(n)}Line`]
      g.lineWidth = Math.max(1, (o.r > 15 ? 5 : 2) * k)
      g.beginPath()
      g.moveTo(c.x * k + x, c.y * k + y)
      g.lineTo(o.x * k + x, o.y * k + y)
      g.stroke()
    })
  }
  const short = (v, r) => (v >= (r < 22 ? 1000 : 10000) ? `${(v / 1000).toFixed(1).replace('.', ',')}k` : formatNumber(v))

  const drawCircle = (n, T, grow, visible) => {
    const { k, x, y } = S.cam
    const o = geo.get(n)
    const wait = n === root ? -0.05 : 0.17
    const born = grow ? clamp((T - o.s * 0.9 - wait) / 0.18) : 1
    if (born <= 0) return
    const sx = o.x * k + x
    const sy = o.y * k + y
    const floor = n === S.hovered ? 6 : n.kind === 'dept' ? 1.4 : 2.8
    const r = Math.max(floor, o.r * k) * (grow ? lerp(0.4, 1, easeOut(born)) : 1)
    if (sx < -r - 160 || sx > S.W + r + 160 || sy < -r - 160 || sy > S.H + r + 160) return
    const kind = kindOf(n)
    const alpha = Math.min(shine(n), lerp(1, 0.08, dim * (1 - o.q))) * born
    const circle = () => {
      g.beginPath()
      g.arc(sx, sy, r, 0, 7)
    }
    circle()
    // Ostidagi shoxlar ko'rinib qolmasin.
    if (r >= 6) {
      g.globalAlpha = Math.max(alpha, 1 - dim)
      g.fillStyle = C.bg
      g.fill()
    }
    g.globalAlpha = alpha
    if (n === root) {
      g.fillStyle = C.core
      g.fill()
    } else if (r < 6) {
      g.fillStyle = C[kind]
      g.fill()
    } else {
      g.fillStyle = C[`${kind}Soft`]
      g.fill()
      g.lineWidth = clamp(r * 0.1, 1.5, 4)
      g.strokeStyle = C[kind]
      g.stroke()
    }
    const opened = n === op ? clamp(o.q * 3 - 2) : 0
    if (r >= 13 && n.v !== null && !opened && alpha > 0.3) {
      const ink = n === root ? '#fff' : C.ink
      const size = clamp(r * 0.44, 8.5, n === root ? 28 : 18)
      const stacked = r > 21
      g.fillStyle = ink
      g.textAlign = 'center'
      g.font = `700 ${size.toFixed(1)}px ${S.font}`
      g.fillText(short(n.v, r), sx, sy + (stacked ? size * 0.55 : 0.5))
      if (stacked) S.icon('workers', sx - size * 0.5, sy - size * 0.55, size, n === root ? '#fff' : C[kind])
    }
    if (opened) {
      g.globalAlpha = opened
      g.fillStyle = C.ink
      S.drawName(n, sx - r * 0.76, sy - r * 0.62, r * 1.52, r * 0.8, r * 0.14, 'center')
      S.drawStats(n, sx, sy + r * 0.42, r * 0.115, r * 1.5, C.ink, C[kind], 0.5)
    }
    if (n === S.hovered) {
      g.globalAlpha = 1
      g.lineWidth = 2
      g.strokeStyle = C.ink
      g.beginPath()
      g.arc(sx, sy, r + 3, 0, 7)
      g.stroke()
    }
    if (alpha > 0.9 && n.kind !== 'dept') visible.set(n, { sx, sy, r })
  }

  // Aylana bo'ylab tashqariga qaragan yozuv; chap tomonda teskari bo'lib qolmaydi.
  const radial = (n, A, size, maxW) => {
    const { k, x, y } = S.cam
    const o = geo.get(n)
    const left = Math.cos(A) < 0
    const gap = o.r * k + size * 0.45
    let text = n.v === null ? n.name : `${n.name} · ${formatNumber(n.v)}`
    const limit = maxW / size
    if (S.textWidth(text) > limit) {
      const tail = n.v === null ? '…' : `… · ${formatNumber(n.v)}`
      let name = n.name
      while (name.length > 3 && S.textWidth(name + tail) > limit) name = name.slice(0, -2).trimEnd()
      text = name + tail
    }
    g.save()
    g.translate(o.x * k + x, o.y * k + y)
    g.rotate(left ? A + Math.PI : A)
    g.font = `600 ${size.toFixed(2)}px ${S.font}`
    g.textAlign = left ? 'right' : 'left'
    g.fillText(text, left ? -gap : gap, 0)
    g.restore()
  }

  const drawLabels = (alpha, visible) => {
    const { k, x, y } = S.cam
    g.fillStyle = C.ink
    // Bo'limlar: yozuv o'qiladigan darajada yaqinlashganda.
    const size = Math.min(14, stepLen * k * 0.8)
    if (size >= 7 && dim < 0.5) {
      for (const n of base) {
        if (n.kind !== 'dept') continue
        const o = geo.get(n)
        const sx = o.x * k + x
        const sy = o.y * k + y
        const room = n.ch.length ? (nest - leafR * 2.4) * k : small ? (margin - leafR - 12) * k : 420
        if (sx < -420 || sx > S.W + 420 || sy < -420 || sy > S.H + 420 || room < size * 4) continue
        g.globalAlpha = alpha * shine(n) * (1 - dim * 2)
        radial(n, o.A, size, room)
      }
    }
    if (op) {
      ring.slots.forEach((s, n) => {
        const o = geo.get(n)
        g.globalAlpha = clamp(o.q * 3 - 2) * shine(n)
        if (!g.globalAlpha) return
        g.fillStyle = C.ink
        if (s.flat) S.drawName(n, o.x * k + x - 68 * k, (o.y + o.r + 5) * k + y, 136 * k, 44 * k, 14 * k, 'center', 0)
        else if (k > 0.2) radial(n, s.A, (n.kind === 'dept' ? 13.5 : 16) * k, (240 - o.r) * k)
      })
      return
    }
    // Korxona nomlari: kattasidan boshlab, bir-birining ustiga tushmasdan.
    if (dim) return
    g.textAlign = 'center'
    g.lineJoin = 'round'
    g.strokeStyle = C.bg
    g.lineWidth = 4
    g.globalAlpha = alpha
    const used = []
    const circles = [...visible.values()].filter((c) => c.r > 6)
    const overlaps = (b) => used.some((u) => b[0] < u[2] && u[0] < b[2] && b[1] < u[3] && u[1] < b[3])
    for (const n of labels) {
      const c = visible.get(n)
      // Uzoqdan faqat yirik tuzilmalar nomi; korxonalarniki yaqinlashganda yoki qidiruvda.
      if (n.kind === 'org' && k < 0.26 && !small && !S.marks && !(S.hovered && isIn(n, S.hovered))) continue
      if (!c || c.sx < 0 || c.sx > S.W || c.sy < 0) continue
      const max = n.kind === 'branch' ? 14 : 12.5
      const fit = fitText(n.name, 150, max * 2.3, max, S.textWidth)
      const lh = fit.size * 1.14
      const w = Math.max(...fit.lines.map(S.textWidth)) * fit.size
      const h = lh * fit.lines.length
      const cx = clamp(c.sx, w / 2 + 6, S.W - w / 2 - 6)
      // Avval ostiga, sig'masa ustiga.
      const y0 = [c.sy + c.r + 4, c.sy - c.r - 4 - h].find((top) => {
        const b = [cx - w / 2 - 4, top - 1, cx + w / 2 + 4, top + h + 1]
        if (b[1] < 4 || b[3] > S.H - 4 || overlaps(b)) return false
        if (circles.some((o) => o !== c && o.sx + o.r > b[0] && o.sx - o.r < b[2] && o.sy + o.r > b[1] && o.sy - o.r < b[3])) return false
        used.push(b)
        return true
      })
      if (y0 === undefined) continue
      g.font = `600 ${fit.size}px ${S.font}`
      fit.lines.forEach((s, i) => {
        g.strokeText(s, cx, y0 + lh * (i + 0.5))
        g.fillText(s, cx, y0 + lh * (i + 0.5))
      })
    }
  }

  const draw = (T, grow) => {
    g.textBaseline = 'middle'
    drawWires(T, grow)
    const visible = new Map()
    const front = morph ? [...morph.to.keys()] : [op, ...kids].filter(Boolean)
    const skip = new Set(front)
    // Kichik nuqtalar ostda, katta doiralar ustda.
    base.forEach((n) => n.kind === 'dept' && !skip.has(n) && drawCircle(n, T, grow, visible))
    orgs.forEach((n) => !skip.has(n) && drawCircle(n, T, grow, visible))
    front.sort((a, b) => (a === op) - (b === op)).forEach((n) => drawCircle(n, T, grow, visible))
    const alpha = clamp(T * 6 - 5.2)
    if (alpha) drawLabels(alpha, visible)
    g.globalAlpha = 1
  }

  // ── Bosish va hover ────────────────────────────────────────────────────────
  const spot = (n) => {
    const o = geo.get(n)
    const r = Math.max(3, o.r * S.cam.k)
    return { x: o.x * S.cam.k + S.cam.x - r, y: o.y * S.cam.k + S.cam.y - r, w: r * 2, h: r * 2 }
  }
  const hit = ([a, b]) => {
    let found = null
    let best = 7
    for (const n of op ? [op, ...kids] : base) {
      const o = geo.get(n)
      const d = Math.hypot(o.x * S.cam.k + S.cam.x - a, o.y * S.cam.k + S.cam.y - b) - Math.max(1.4, o.r * S.cam.k)
      if (d < best) {
        best = d
        found = n
      }
    }
    return found
  }
  const scene = {
    maxK: 4,
    whole,
    step,
    draw,
    hit,
    spot,
    isOpen: () => op,
    isMoving: () => !!morph,
    reopen: () => open(op, true),
    routes: () =>
      orgs
        .filter((n) => n.kind === 'org')
        .map((n) => {
          let p = []
          for (let q = n; q.p; q = q.p) p = [...geo.get(q).path, ...p]
          return p
        }),
    covers: (x, y) =>
      orgs.some((n) => {
        const o = geo.get(n)
        return Math.hypot(o.x - x, o.y - y) < o.r + 6
      })
  }
  const S = createStage({ el, canvas, lights, root, scene, onPick, onClose, onHover })
  const { g, C } = S
  S.startAt = performance.now()
  S.start()

  return { ...S.api, open: (n) => S.cam && open(n) }
}
