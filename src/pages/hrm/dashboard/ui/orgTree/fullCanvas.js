// To'liq daraxt: hamma tuzilma bitta canvas'da, xarita kabi suriladi va kattalashadi.
// Bosilgan tuzilma daraxt ichida o'z joyida ochiladi (popup emas), tashqarisi bosilsa yopiladi.
import { createLayout, PANEL_HEAD } from './fullLayout.js'
import { formatNumber } from './treeData.js'
import { clamp, createStage, ease, easeOut, isIn, kindOf, lerp } from './stage.js'

const OPEN_MS = 850

export const createFullCanvas = ({ el, canvas, lights, root, onPick, onClose, onHover }) => {
  const box0 = el.getBoundingClientRect()
  const layout = createLayout(root, clamp((box0.width || 1400) / (box0.height || 700), 1.3, 2.6))
  const box = layout.box
  const geo = new Map()
  let morph = null
  let op = null
  let order = []

  // ── Joylashuv ──────────────────────────────────────────────────────────────
  const depthOf = (n) => {
    let d = 0
    for (let p = n.p; p; p = p.p) d++
    return d
  }
  layout.lay(null, false).forEach((o, n) => {
    // `s` — daraxt o'sib chiqayotganda shu tuzilmaning navbati (0..1).
    o.s = Math.min(0.8, depthOf(n) * 0.14 + (n.kind === 'dept' ? 0.12 : 0) + o.y / 26000)
    geo.set(n, o)
  })
  // Oddiy tartib: avval otasi, keyin bolalari (bola otasining ustida chiziladi).
  const base = []
  const walk = (n) => {
    base.push(n)
    n.ch.forEach(walk)
  }
  walk(root)
  order = base
  const orgs = base.filter((n) => n.kind !== 'dept')

  const whole = () => {
    const p = 20
    const k = Math.min((S.W - p * 2) / (box[2] - box[0]), (S.H - p * 2) / (box[3] - box[1]))
    return { k, x: S.W / 2 - ((box[0] + box[2]) / 2) * k, y: S.H / 2 - ((box[1] + box[3]) / 2) * k }
  }
  const thin = () => S.W < 620
  const focusOn = (o) => {
    const fitW = Math.min(1.25, (S.W - 32) / o.w)
    const k = Math.max(Math.min(fitW, (S.H - 40) / o.h), Math.min(fitW, 0.75))
    const top = o.y - o.h / 2
    return { k, x: S.W / 2 - o.x * k, y: o.h * k > S.H - 24 ? 16 - top * k : S.H / 2 - o.y * k }
  }
  // ── Ochish / yopish ────────────────────────────────────────────────────────
  const open = (n, instant = false) => {
    if (n === root) n = null
    if (!n && !op) return
    const target = n || op
    op = n
    S.hovered = null
    onHover(null)
    S.startAt = -1e6
    const to = layout.lay(n, thin())
    const from = new Map(base.map((m) => [m, { ...geo.get(m), path: geo.get(m).path?.slice() }]))
    const next = n ? focusOn(to.get(n)) : whole()
    const a = geo.get(target)
    const b = to.get(target)
    S.glide = null
    morph = {
      at: performance.now(),
      ms: S.calm || instant ? 1 : OPEN_MS,
      target,
      from,
      to,
      k0: S.cam.k,
      next,
      // Bosilgan karta ekranda silliq yuradi: kamera shu nuqtaga bog'lanadi.
      s0: [a.x * S.cam.k + S.cam.x, a.y * S.cam.k + S.cam.y],
      s1: [b.x * next.k + next.x, b.y * next.k + next.y]
    }
    const front = new Set([target, ...target.ch])
    order = [...base.filter((m) => !front.has(m)), target, ...target.ch]
    S.dirty = true
  }
  const stepMorph = (now) => {
    const m = morph
    const t = clamp((now - m.at) / m.ms)
    const e = ease(t)
    base.forEach((n) => {
      const o = geo.get(n)
      const a = m.from.get(n)
      const b = m.to.get(n)
      for (const f of ['x', 'y', 'w', 'h', 'a', 'l', 'q', 't']) o[f] = lerp(a[f], b[f], e)
      if (o.path) for (let i = 0; i < o.path.length; i++) o.path[i] = lerp(a.path[i], b.path[i], e)
    })
    const k = m.k0 * (m.next.k / m.k0) ** e
    const o = geo.get(m.target)
    S.cam = { k, x: lerp(m.s0[0], m.s1[0], e) - o.x * k, y: lerp(m.s0[1], m.s1[1], e) - o.y * k }
    if (t >= 1) {
      S.cam = m.next
      morph = null
    }
    S.dirty = true
  }
  // ── Chizish ────────────────────────────────────────────────────────────────
  const rect = (x, y, w, h, r) => {
    g.beginPath()
    g.roundRect(x, y, w, h, Math.max(0, r))
  }
  const drawWires = (T, grow) => {
    const { k, x, y } = S.cam
    g.lineJoin = 'round'
    base.forEach((n) => {
      const o = geo.get(n)
      const p = o.path
      if (!p || o.l < 0.03) return
      const part = grow ? easeOut(clamp((T - o.s * 0.9) / 0.24)) : 1
      if (!part) return
      const minX = Math.min(p[0], p[4], p[8]) * k + x
      const maxX = Math.max(p[0], p[4], p[8]) * k + x
      if (maxX < 0 || minX > S.W || p[9] * k + y < 0 || p[1] * k + y > S.H) return
      const active = S.hovered && isIn(S.hovered, n)
      g.globalAlpha = o.l * fade(n)
      g.strokeStyle = active ? C[kindOf(S.hovered)] : C.wire
      g.lineWidth = n.kind === 'dept' ? clamp(1.5 * k, 0.4, 2) : clamp(3 * k, 0.8, 3)
      g.beginPath()
      g.moveTo(p[0] * k + x, p[1] * k + y)
      if (part >= 1) {
        for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] * k + x, p[i + 1] * k + y)
      } else {
        let total = 0
        for (let i = 2; i < p.length; i += 2) total += Math.abs(p[i] - p[i - 2]) + Math.abs(p[i + 1] - p[i - 1])
        let left = total * part
        for (let i = 2; i < p.length && left > 0; i += 2) {
          const d = Math.abs(p[i] - p[i - 2]) + Math.abs(p[i + 1] - p[i - 1])
          const t = d ? Math.min(1, left / d) : 1
          g.lineTo(lerp(p[i - 2], p[i], t) * k + x, lerp(p[i - 1], p[i + 1], t) * k + y)
          left -= d
        }
      }
      g.stroke()
    })
  }
  // Tuzilma ochiq bo'lsa, unga aloqasi yo'q shoxlar xira turadi.
  const fade = (n) => {
    if (S.marks) return S.marks.has(n) ? 1 : 0.18
    return op && !isIn(n, op) && !isIn(op, n) ? 0.5 : 1
  }

  const drawBoxes = (T, grow) => {
    const { k } = S.cam
    g.textBaseline = 'middle'
    for (const n of order) {
      const o = geo.get(n)
      if (o.a < 0.03) continue
      const born = grow ? clamp((T - o.s * 0.9 - (n === root ? -0.05 : 0.14)) / 0.18) : 1
      if (born <= 0) continue
      const pop = grow ? lerp(0.6, 1, easeOut(born)) : 1
      const w = o.w * k * pop
      const h = o.h * k * pop
      const X = o.x * k + S.cam.x - w / 2
      const Y = o.y * k + S.cam.y - h / 2
      if (X + w < 0 || X > S.W || Y + h < 0 || Y > S.H) continue
      const kind = kindOf(n)
      const dept = n.kind === 'dept'
      const row = dept && o.t < 0.5 && o.q < 0.02
      const tiny = h < 9
      const alpha = o.a * fade(n) * born
      const r = Math.min(h * 0.3, (row ? 7 : 14) * k + 1)
      rect(X, Y, w, h, r)
      if (alpha < 1) {
        // Ostidagi chiziqlar ko'rinib qolmasin.
        g.globalAlpha = o.a
        g.fillStyle = C.bg
        g.fill()
      }
      g.globalAlpha = alpha
      if (n === root) {
        g.fillStyle = C.core
        g.fill()
      } else {
        const plain = o.q > 0.02 || o.t > 0.5
        g.fillStyle = plain ? C.card : C[`${kind}Soft`]
        g.fill()
        if (!row || !tiny) {
          g.lineWidth = o.q > 0.02 ? 2 : clamp(k * (row ? 1 : 1.8), 0.7, 2)
          g.strokeStyle = row || o.t > 0.5 ? C[`${kind}Line`] : C[kind]
          g.stroke()
        }
      }
      const ink = n === root ? '#fff' : C.ink
      const iconColor = n === root ? '#fff' : C[kind]
      const closed = clamp(1 - o.q * 3)
      if (closed > 0.02) {
        g.globalAlpha = alpha * closed
        g.fillStyle = ink
        if (row) {
          if (tiny) S.drawName(n, X + 1.5, Y, w - 3, h, h * 0.66, 'left')
          else {
            const num = n.v === null ? '' : formatNumber(n.v)
            const f = 11.5 * k
            const nw = num ? (S.textWidth(num) + 1.3) * f : 0
            S.drawName(n, X + 8 * k, Y + 1, w - nw - 20 * k, h - 2, 12.5 * k, 'left')
            if (num) {
              g.textAlign = 'right'
              g.font = `600 ${f.toFixed(2)}px ${S.font}`
              g.fillText(num, X + w - 8 * k, Y + h / 2 + 0.5)
              S.icon('workers', X + w - 8 * k - nw, Y + h / 2, f * 1.05, iconColor)
            }
          }
        } else if (h < 13) {
          S.drawName(n, X + 2, Y + 1, w - 4, h - 2, n.kind === 'org' ? h * 0.45 : h, 'center')
        } else {
          const head = n === root || (n.kind === 'branch' && o.t < 0.5)
          const pad = (head ? 16 : 11) * k
          const size = head ? (n === root ? 38 : 25) : 14.5
          S.drawName(n, X + pad, Y + 6 * k, w - pad * 2, h * 0.56, size * k, head ? 'center' : 'left')
          const sf = (head ? (n === root ? 27 : 19) : 13) * k
          if (sf >= 3) {
            const sy = Y + h * (head ? 0.79 : 0.8)
            S.drawStats(n, head ? X + w / 2 : X + pad, sy, sf, w - pad * 2, ink, iconColor, head ? 0.5 : 0)
          }
        }
      }
      const opened = o.a * clamp(o.q * 2 - 1)
      if (opened > 0.02) {
        g.save()
        g.globalAlpha = opened
        rect(X, Y, w, h, r)
        g.clip()
        g.fillStyle = C.ink
        S.drawName(n, X + 18 * k, Y + 9 * k, w - 36 * k, 44 * k, 20 * k, 'left')
        S.drawStats(n, X + 18 * k, Y + (PANEL_HEAD - 21) * k, 17 * k, w - 36 * k, C.ink, C[kind])
        g.restore()
      }
    }
    if (S.hovered && S.hovered !== op) {
      const s = spot(S.hovered)
      g.globalAlpha = 1
      g.strokeStyle = C[kindOf(S.hovered)]
      g.lineWidth = 2
      rect(s.x - 2, s.y - 2, Math.max(14, s.w + 4), Math.max(8, s.h + 4), Math.min(8, s.h / 2 + 2))
      g.stroke()
    }
    g.globalAlpha = 1
  }

  const spot = (n) => {
    const o = geo.get(n)
    return { x: o.x * S.cam.k + S.cam.x - (o.w * S.cam.k) / 2, y: o.y * S.cam.k + S.cam.y - (o.h * S.cam.k) / 2, w: o.w * S.cam.k, h: o.h * S.cam.k }
  }
  const hit = ([a, b]) => {
    let found = null
    let best = 1e9
    base.forEach((n) => {
      const o = geo.get(n)
      if (o.a < 0.5) return
      const s = spot(n)
      const dx = Math.max(0, s.x - a, a - s.x - s.w)
      const dy = Math.max(0, s.y - b, b - s.y - s.h)
      const d = Math.hypot(dx, dy) + o.w * o.h * 1e-7
      if (d < 3 && d < best) {
        best = d
        found = n
      }
    })
    return found
  }
  const scene = {
    maxK: 2.4,
    whole,
    hit,
    spot,
    step: (now) => morph && stepMorph(now),
    draw(T, grow) {
      drawWires(T, grow)
      drawBoxes(T, grow)
    },
    isOpen: () => op,
    isMoving: () => !!morph,
    reopen: () => open(op, true),
    routes: () =>
      orgs
        .filter((n) => n !== root && n.kind === 'org')
        .map((n) => {
          let p = []
          for (let q = n; q.p; q = q.p) p = [...geo.get(q).path, ...p]
          return p
        }),
    covers: (x, y) =>
      orgs.some((n) => {
        const o = geo.get(n)
        return Math.abs(o.x - x) < o.w / 2 + 4 && Math.abs(o.y - y) < o.h / 2 + 4
      })
  }
  const S = createStage({ el, canvas, lights, root, scene, onPick, onClose, onHover })
  const { g, C } = S
  S.startAt = performance.now()
  S.start()

  return { ...S.api, open: (n) => S.cam && open(n) }
}
