// Yoyilgan va Oqim: tanlangan tuzilma, uning ichidagilari va ulardagi tuzilmalar (nuqtalar).
// Boshqasi bosilsa yoki ko'rinish almashsa, doiralar yangi o'rniga silliq o'tadi.
import { fitText } from './fullLayout.js'
import { formatNumber } from './treeData.js'
import { clamp, createStage, ease, kindOf, lerp } from './stage.js'

const MOVE_MS = 950
const LABEL_W = 180
const TURN = 2 * Math.PI

const weight = (n) => (n.v === null ? n.orgs + n.depts * 0.05 + 1 : n.v)

export const createSpreadCanvas = ({ el, canvas, lights, root, flow = false, onPick, onClose, onHover }) => {
  const shown = new Map()
  let cur = root
  // `host` — ichi joylashtirilgan tuzilma: ichi bo'sh tuzilma ochilsa, bu uning otasi.
  let host = root
  let focus = root
  let plan = null
  let move = null
  let mix = flow ? 1 : 0
  let labelsAt = 0

  // ── Joylashuv ──────────────────────────────────────────────────────────────
  // Kichik doiraga son sig'maydi — u nom yonida yoziladi.
  const SMALL = 19
  const labelOf = (n, r) => (r < SMALL && n.v !== null ? `${n.name} · ${formatNumber(n.v)}` : n.name)
  const makeLabel = (n, r, width, height = 38) => {
    const fit = fitText(labelOf(n, r), width, height, 14, S.textWidth, r < SMALL ? 'n' : '')
    return { n, fit, h: fit.lines.length * fit.size * 1.14 + 3 }
  }

  const radial = () => {
    const P = new Map()
    const kids = host.ch
    const thin = S.W < 620
    const labelW = thin ? 120 : LABEL_W
    const side = labelW + 34
    const top = Math.max(1, ...kids.map(weight))
    const wt = kids.map((k, i) => (k.ch.length ? 9 + Math.min(9, k.ch.length * 0.35) + (i ? 0 : 4) : 4))
    const sum = wt.reduce((a, b) => a + b, 0) || 1
    let R = Math.max(thin ? 190 : 230, Math.min(S.W / 2 - side, S.H / 2 - 26))
    let labels = []
    let R0 = 0
    // Yozuvlar bir yon tomonga sig'masa, doira kattalashadi (kamera hammasini sig'diradi).
    for (let pass = 0; pass < 3; pass++) {
      R0 = Math.max(70, R * 0.27)
      const R1 = R * 0.63
      P.clear()
      labels = []
      P.set(host, { x: 0, y: 0, r: R0 })
      let a = -Math.PI / 2 - ((wt[0] || 0) / sum) * Math.PI
      kids.forEach((k, i) => {
        const s = (wt[i] / sum) * TURN
        const m = a + s / 2
        a += s
        const lone = !k.ch.length
        const at = lone ? R * 0.86 : R1
        const r = Math.max(5, Math.min(at - R0 - 26, s * at * 0.43, 19 + 31 * Math.sqrt(weight(k) / top)))
        P.set(k, { x: Math.cos(m) * at, y: Math.sin(m) * at, r: lone ? Math.min(r, 22) : r })
        const n = k.ch.length
        const outer = R * 0.95
        const room = Math.min(s * 0.86, 1.7)
        // Nuqtalar yoy bo'ylab bir necha qatorda; ko'p bo'lsa maydaroq.
        let pitch = 11.5
        let rows = 1
        while (pitch > 3) {
          rows = Math.max(1, Math.ceil((n * pitch) / (room * outer)))
          if (rows * pitch <= R * 0.2) break
          pitch -= 0.5
        }
        const span = Math.min(room, (n * 26) / rows / outer)
        const cols = Math.ceil(n / rows)
        k.ch.forEach((c, j) => {
          const w = j % rows
          const q = cols > 1 ? (Math.floor(j / rows) + w / rows) / (cols - 1 + (rows - 1) / rows) - 0.5 : 0
          const z = outer - (rows - 1 - w) * pitch
          P.set(c, { x: Math.cos(m + q * span) * z, y: Math.sin(m + q * span) * z, r: pitch * 0.38 })
        })
        const arc = n ? [m - span / 2 - 0.012, m + span / 2 + 0.012, R] : null
        labels.push({ ...makeLabel(k, r, labelW), m, arc, right: Math.cos(m) >= -1e-6 })
      })
      const need = Math.max(...[true, false].map((d) => labels.filter((l) => l.right === d).reduce((t, l) => t + l.h + 2, 0)))
      if (need / 2 <= R + 20) break
      R = need / 2 + 4
    }
    const edge = R + 24
    ;[true, false].forEach((right) => {
      const list = labels.filter((l) => l.right === right)
      list.forEach((l) => (l.y = Math.sin(l.m) * (R + 22)))
      list.sort((p, q) => p.y - q.y)
      const gap = (i) => (list[i].h + list[i - 1].h) / 2 + 2
      list.forEach((l, i) => (l.y = Math.max(l.y, i ? list[i - 1].y + gap(i) : l.h / 2 - edge)))
      for (let i = list.length - 1; i >= 0; i--) {
        list[i].y = Math.min(list[i].y, i === list.length - 1 ? edge - list[i].h / 2 : list[i + 1].y - gap(i + 1))
      }
      list.forEach((l) => {
        const from = l.arc ? R : R * 0.86 + P.get(l.n).r
        const sign = right ? 1 : -1
        l.a = [Math.cos(l.m) * from, Math.sin(l.m) * from]
        l.b = [Math.cos(l.m) * (R + 9), Math.sin(l.m) * (R + 9)]
        const x = Math.sqrt(Math.max(0, (R + 20) ** 2 - l.y ** 2)) + 14
        l.x = sign * Math.max(x, Math.abs(l.b[0]) + 7)
        l.align = right ? 'left' : 'right'
      })
    })
    const w = kids.length ? (R + side) * 2 : R0 * 3
    const h = kids.length ? edge * 2 + 8 : R0 * 3
    const k = Math.min(1.2, S.W / w, S.H / h)
    return { P, labels, cam: { k, x: S.W / 2, y: S.H / 2 } }
  }

  const stream = () => {
    const P = new Map()
    const kids = host.ch
    const thin = S.W < 620
    const W = S.W
    const row = thin ? 40 : 27
    const h = Math.max(S.H, kids.length * row + 16)
    // Ro'yxat juda uzun bo'lsa, boshidan ko'rsatiladi va surib ko'riladi.
    const k = Math.min(1, Math.max(S.H / h, thin ? 0.85 : 0.62))
    const wide = W / k
    const R0 = thin ? 44 : Math.min(80, wide * 0.09)
    const X1 = thin ? 132 : wide * 0.3
    const lw = thin ? wide - X1 - 34 : Math.min(260, wide * 0.3)
    const X2 = X1 + 34 + lw
    P.set(host, { x: kids.length ? R0 + 10 : wide / 2, y: 0, r: R0 })
    const top = Math.max(1, ...kids.map(weight))
    const wt = kids.map((c) => 1 + Math.min(4, c.ch.length * 0.12))
    const sum = wt.reduce((a, b) => a + b, 0) || 1
    const spare = h - 16 - kids.length * row
    let y = 8
    const labels = kids.map((c, i) => {
      const rh = row + (wt[i] / sum) * spare
      const my = y + rh / 2
      y += rh
      const r = Math.max(5, Math.min(rh * 0.45, (c.ch.length ? 17 : 11) + 13 * Math.sqrt(weight(c) / top)))
      P.set(c, { x: X1, y: my, r })
      if (!thin && c.ch.length) {
        const x0 = X2 + 40
        let pitch = 13
        let per = 1
        while (pitch > 3) {
          per = Math.max(1, Math.floor((rh - 4) / pitch))
          if (Math.ceil(c.ch.length / per) * pitch <= wide - x0 - 14) break
          pitch -= 0.5
        }
        c.ch.forEach((d, j) => {
          const col = Math.floor(j / per)
          const count = Math.min(per, c.ch.length - col * per)
          P.set(d, { x: x0 + col * pitch, y: my + ((j % per) - (count - 1) / 2) * pitch, r: pitch * 0.36 })
        })
      }
      return { ...makeLabel(c, r, lw - 14, Math.min(38, rh)), x: X1 + 38, y: my, align: 'left' }
    })
    // Uzun ro'yxatda ochilgan (yoki hozirgina yopilgan) tuzilma ko'rinib turadi.
    const at = P.get(focus)
    const y0 = at && focus !== host ? clamp(S.H / 2 - at.y * k, Math.min(0, S.H - h * k), 0) : 0
    P.get(host).y = (S.H / 2 - y0) / k
    return { P, labels, cam: { k, x: 0, y: y0 }, bend: thin ? 0 : X2 }
  }

  // Oldingi ko'rinish yo'qolib ketmaydi: ichi bo'sh tuzilma ota tuzilma ko'rinishi ustida, o'z joyida
  // kattalashadi; boshqalarida ota tuzilma burchakda xira doira bo'lib turadi. Ikkalasi ham bosilsa orqaga.
  const withParent = (p) => {
    const { k, x, y } = p.cam
    const thin = S.W < 620
    if (host !== cur) {
      const o = p.P.get(cur)
      const r = thin ? 62 : 80
      const inside = (v, size) => clamp(v, r + 10, size - r - 10)
      p.P.set(cur, { x: (inside(o.x * k + x, S.W) - x) / k, y: (inside(o.y * k + y, S.H) - y) / k, r: r / k })
    } else if (cur.p) {
      const r = thin ? 22 : 28
      p.P.set(cur.p, { x: (r + 16 - x) / k, y: (r + 16 - y) / k, r: r / k })
    }
    return p
  }

  // ── O'tish harakati ────────────────────────────────────────────────────────
  const visibleTop = (n, map) => {
    for (let p = n.p; p; p = p.p) if (map.has(p)) return p
    return null
  }
  const arrange = (instant = false) => {
    if (!S.cam) return
    const was = S.cam
    host = cur.ch.length || !cur.p ? cur : cur.p
    plan = withParent(flow ? stream() : radial())
    S.hovered = null
    S.glide = null
    onHover(null)
    const now = performance.now()
    const old = new Map(shown)
    let i = 0
    // Eski o'rinlar yangi kamera hisobiga o'tkaziladi: ekranda hech narsa sakramaydi.
    const c = plan.cam
    const z = was.k / c.k
    shown.forEach((o) => {
      Object.assign(o, { x: (o.x * was.k + was.x - c.x) / c.k, y: (o.y * was.k + was.y - c.y) / c.k, r: o.r * z })
      o.from = { x: o.x, y: o.y, r: o.r, a: o.a }
    })
    S.cam = c
    plan.P.forEach((p, n) => {
      let o = shown.get(n)
      if (!o) {
        const near = visibleTop(n, old)
        const s = near ? old.get(near) : (old.get(cur) ?? { x: 0, y: 0 })
        o = { from: { x: s.x, y: s.y, r: 0, a: 0 } }
        shown.set(n, o)
      }
      Object.assign(o, { to: { ...p, a: 1 }, out: false, wait: n === cur || n === host ? 0 : Math.min(260, i++ * 3) })
    })
    old.forEach((o, n) => {
      if (plan.P.has(n)) return
      const near = visibleTop(n, plan.P)
      const p = near ? plan.P.get(near) : o
      Object.assign(o, { to: { x: p.x, y: p.y, r: near ? 0 : o.r * 1.4, a: 0 }, out: true, wait: 0 })
    })
    const ms = S.calm || instant ? 1 : MOVE_MS
    move = { at: now, ms, mix, mixTo: flow ? 1 : 0 }
    labelsAt = now + (ms > 1 ? ms * 0.75 : 0)
    if (ms === 1) step(now + 1e4)
    S.dirty = true
  }
  const step = (now) => {
    if (!move) {
      if (now < labelsAt + 350) S.dirty = true
      return
    }
    const m = move
    const e = now - m.at
    const t = ease(clamp(e / m.ms))
    mix = lerp(m.mix, m.mixTo, t)
    shown.forEach((o, n) => {
      const q = ease(clamp((e - o.wait) / Math.max(1, m.ms - (o.out ? 350 : 0))))
      for (const key of ['x', 'y', 'r', 'a']) o[key] = lerp(o.from[key], o.to[key], q)
      if (o.out && q >= 1) shown.delete(n)
    })
    if (e >= m.ms + 260) move = null
    S.dirty = true
  }

  // ── Chizish ────────────────────────────────────────────────────────────────
  const shine = (n) => {
    if (n === cur) return 1
    if (S.marks) return S.marks.has(n) ? 1 : 0.15
    if (host !== cur) return 0.2
    if (n === cur.p || S.hovered === cur.p) return S.hovered && S.hovered !== cur.p ? 0.3 : 1
    return !S.hovered || n === S.hovered || n.p === S.hovered || S.hovered.p === n ? 1 : 0.18
  }
  const px = (x, y) => [x * S.cam.k + S.cam.x, y * S.cam.k + S.cam.y]
  // `shift` — Oqim'da nuqtalarga chiziq nomdan keyin boshlanadi, matn ustidan o'tmaydi.
  const curve = (o, b, shift) => {
    const a = { x: o.x + shift, y: o.y }
    const dx = b.x - a.x
    const dy = b.y - a.y
    const c1 = px(lerp(a.x + dx * 0.35 - dy * 0.16, a.x + dx * 0.5, mix), lerp(a.y + dy * 0.35 + dx * 0.16, a.y, mix))
    const c2 = px(lerp(a.x + dx * 0.7 - dy * 0.05, a.x + dx * 0.5, mix), lerp(a.y + dy * 0.7 + dx * 0.05, b.y, mix))
    g.beginPath()
    g.moveTo(...px(a.x, a.y))
    g.bezierCurveTo(...c1, ...c2, ...px(b.x, b.y))
    g.stroke()
  }
  const drawWires = () => {
    const { k } = S.cam
    const top = Math.max(1, ...host.ch.map(weight))
    g.lineCap = 'round'
    g.lineJoin = 'round'
    ;[false, true].forEach((main) => {
      shown.forEach((o, n) => {
        const p = n.p && shown.get(n.p)
        if (!p || o.a < 0.02 || (n.p === host) !== main || (n === cur && host === cur)) return
        g.globalAlpha = o.a * (n === host ? 0.6 : host === cur ? shine(n) : 0.2)
        g.strokeStyle = C[`${kindOf(n)}Line`]
        g.lineWidth = Math.max(0.6, (main && n.ch.length ? 3 + 14 * Math.sqrt(weight(n) / top) : 1.4) * k)
        curve(p, o, !main && n !== host && plan.bend ? Math.max(0, plan.bend - p.x) * mix : 0)
      })
    })
  }
  const short = (v, r) => (v >= (r < 24 ? 1000 : 10000) ? `${(v / 1000).toFixed(1).replace('.', ',')}k` : formatNumber(v))
  const circle = (x, y, r) => {
    g.beginPath()
    g.arc(x, y, Math.max(0, r), 0, 7)
  }
  const drawCircles = () => {
    const { k } = S.cam
    g.textBaseline = 'middle'
    shown.forEach((o, n) => {
      if (n === cur || n === host || n === cur.p) return
      const [x, y] = px(o.x, o.y)
      const r = o.r * k
      if (r < 0.4 || x < -r || x > S.W + r || y < -r || y > S.H + r) return
      const kind = kindOf(n)
      g.globalAlpha = o.a * shine(n)
      if (r < 7) {
        circle(x, y, r)
        g.fillStyle = C[kind]
        g.fill()
        return
      }
      const alpha = g.globalAlpha
      g.globalAlpha = o.a
      circle(x, y, r)
      g.fillStyle = C.bg
      g.fill()
      g.globalAlpha = alpha
      g.fillStyle = C[`${kind}Soft`]
      g.fill()
      g.lineWidth = clamp(r * 0.1, 1.5, 4)
      g.strokeStyle = C[kind]
      g.stroke()
      if (r >= 9 && o.r >= SMALL - 0.5 && n.v !== null && !o.out) {
        g.fillStyle = C.ink
        g.textAlign = 'center'
        const text = short(n.v, r)
        g.font = `700 ${Math.min(r * 0.52, 17, (r * 1.6) / S.textWidth(text)).toFixed(1)}px ${S.font}`
        g.fillText(text, x, y + 0.5)
      }
    })
    if (S.hovered && S.hovered !== cur.p) {
      const s = spot(S.hovered)
      g.globalAlpha = 1
      g.lineWidth = 2
      g.strokeStyle = C.ink
      circle(s.x + s.w / 2, s.y + s.h / 2, s.w / 2 + 3)
      g.stroke()
    }
  }
  // Asosiy (to'q) doira: ochilgan tuzilma yoki orqadagi xira otasi.
  const drawCore = (n, alpha) => {
    const o = shown.get(n)
    if (!o) return
    const [x, y] = px(o.x, o.y)
    const r = o.r * S.cam.k
    g.globalAlpha = o.a
    circle(x, y, r)
    g.fillStyle = C.bg
    g.fill()
    g.globalAlpha = o.a * alpha
    circle(x, y, r)
    g.fillStyle = C.core
    g.fill()
    g.lineWidth = Math.max(2, r * 0.05)
    g.strokeStyle = C[kindOf(n)]
    g.stroke()
    g.fillStyle = '#fff'
    S.drawName(n, x - r * 0.78, y - r * 0.56, r * 1.56, r * 0.72, Math.min(17, r * 0.19), 'center')
    S.drawStats(n, x, y + r * 0.42, Math.min(16, r * 0.17), r * 1.5, '#fff', '#fff', 0.5)
  }
  const backText = () => (S.W < 620 ? 0 : Math.min(170, S.W * 0.15))
  const drawBack = () => {
    const o = shown.get(cur.p)
    if (!o) return
    const [x, y] = px(o.x, o.y)
    const r = o.r * S.cam.k
    const hot = S.hovered === cur.p
    g.globalAlpha = o.a
    circle(x, y, r)
    g.fillStyle = C.bg
    g.fill()
    g.globalAlpha = o.a * (hot ? 1 : 0.5)
    g.fillStyle = C.core
    g.fill()
    g.lineWidth = 2
    g.strokeStyle = C[kindOf(cur.p)]
    g.stroke()
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.lineWidth = Math.max(1, r * 0.09)
    g.strokeStyle = '#fff'
    g.beginPath()
    g.moveTo(x + r * 0.14, y - r * 0.32)
    g.lineTo(x - r * 0.18, y)
    g.lineTo(x + r * 0.14, y + r * 0.32)
    g.stroke()
    if (move || !backText()) return
    g.globalAlpha = hot ? 1 : 0.65
    g.fillStyle = C.ink
    S.drawName(cur.p, x + r + 10, y - r, backText(), r * 2, 14 * Math.min(1, r / 28), 'left')
  }
  const drawLabels = (now) => {
    const alpha = clamp((now - labelsAt) / 300)
    if (!alpha) return
    const { k } = S.cam
    plan.labels.forEach((l) => {
      if (l.n === cur) return
      const size = l.fit.size * k
      g.globalAlpha = alpha * shine(l.n)
      if (l.b) {
        g.strokeStyle = C[kindOf(l.n)]
        if (l.arc) {
          g.lineWidth = Math.max(1, 2.5 * k)
          g.beginPath()
          g.arc(S.cam.x, S.cam.y, l.arc[2] * k, l.arc[0], l.arc[1])
          g.stroke()
        }
        g.lineWidth = Math.max(0.6, 1.3 * k)
        g.beginPath()
        g.moveTo(...px(...l.a))
        g.lineTo(...px(...l.b))
        g.lineTo(...px(l.x, l.y))
        g.stroke()
      }
      if (size < 1.2) return
      g.fillStyle = C.ink
      g.textAlign = l.align
      g.font = `600 ${size.toFixed(2)}px ${S.font}`
      const [x, y] = px(l.x + (l.b ? (l.align === 'left' ? 5 : -5) : 0), l.y)
      const lh = size * 1.14
      l.fit.lines.forEach((s, i) => g.fillText(s, x, y + (i - (l.fit.lines.length - 1) / 2) * lh))
    })
  }

  // ── Bosish va hover ────────────────────────────────────────────────────────
  const spot = (n) => {
    const o = shown.get(n)
    const r = Math.max(3, o.r * S.cam.k)
    const [x, y] = px(o.x, o.y)
    return { x: x - r, y: y - r, w: r * 2, h: r * 2 }
  }
  const hit = ([a, b]) => {
    if (host !== cur) {
      const s = spot(cur)
      return Math.hypot(s.x + s.w / 2 - a, s.y + s.h / 2 - b) < s.w / 2 ? cur : null
    }
    if (cur.p && shown.has(cur.p)) {
      const s = spot(cur.p)
      if (a > s.x && a < s.x + s.w + 10 + backText() && b > s.y && b < s.y + s.h) return cur.p
    }
    let found = null
    let best = 6
    shown.forEach((o, n) => {
      const [x, y] = px(o.x, o.y)
      const d = Math.hypot(x - a, y - b) - o.r * S.cam.k
      if (!o.out && d < best) {
        best = d
        found = n
      }
    })
    if (found) return found
    // Nomi ham bosiladi.
    const { k } = S.cam
    const label = plan?.labels.find((l) => {
      const [x, y] = px(l.x, l.y)
      const w = Math.max(...l.fit.lines.map(S.textWidth)) * l.fit.size * k + 10
      return Math.abs(b - y) < (l.h * k) / 2 && (l.align === 'left' ? a > x && a < x + w : a < x && a > x - w)
    })
    return label?.n ?? null
  }

  const scene = {
    maxK: 4,
    // Orqada oldingi ko'rinish tursa, bo'sh joy bosilganda unga qaytiladi.
    get keep() {
      return host === cur
    },
    behind: () => host !== cur,
    whole: () => plan?.cam ?? { k: 1, x: 0, y: 0 },
    step,
    draw() {
      if (!shown.size) return
      drawWires()
      drawCircles()
      if (!move || performance.now() > labelsAt) drawLabels(performance.now())
      if (host !== cur) drawCore(host, 0.25)
      else if (cur.p) drawBack()
      drawCore(cur, 1)
    },
    hit,
    spot,
    isOpen: () => cur,
    isMoving: () => !!move,
    reopen: () => arrange(true),
    routes: () => [],
    covers: () => false
  }
  const S = createStage({ el, canvas, lights, root, scene, onPick: (n) => (n === cur.p ? onClose() : onPick(n)), onClose, onHover })
  const { g, C } = S
  S.start()
  // Birinchi ochilish: hammasi markazdan yoyilib chiqadi.
  shown.clear()
  arrange()

  return {
    ...S.api,
    open(n) {
      if (n === cur) return
      focus = n.ch.includes(cur) ? cur : n
      cur = n
      arrange()
    },
    setFlow(v) {
      if (v === flow) return
      flow = v
      arrange()
    }
  }
}
