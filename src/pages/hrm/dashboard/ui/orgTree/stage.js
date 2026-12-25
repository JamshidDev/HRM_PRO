// Canvas sahnasi: «To'liq» va «Doiralar» uchun umumiy kamera, surish / zoom, ranglar va yorug'liklar.
import { clearFit, fitText } from './fullLayout.js'
import { ICONS, statsOf } from './treeIcons.js'
import { formatNumber } from './treeData.js'

export const GROW_MS = 1900
const GLIDE_MS = 650
const COLORS = ['bg', 'card', 'ink', 'sub', 'line', 'wire', 'soft', 'core']
const KINDS = ['branch', 'org', 'dept']

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const easeOut = (t) => 1 - (1 - t) ** 3
export const kindOf = (n) => (n.kind === 'root' ? 'branch' : n.kind)
export const isIn = (n, top) => {
  for (let x = n; x; x = x.p) if (x === top) return true
  return false
}

/**
 * Sahna funksiyalari (`scene`):
 *   whole()      — hammasi sig'adigan kamera
 *   step(now)    — ochilish harakati; draw(T, grow) — chizish
 *   hit([x, y])  — shu nuqtadagi tuzilma; spot(n) — uning ekrandagi o'rni
 *   isOpen(), isMoving(), reopen(), maxK; keep — bo'sh joy bosilsa yopilmaydi
 *   behind()     — orqada oldingi ko'rinish turibdi: bo'sh joy ham bosiladi
 *   routes(), covers(x, y) — yorug'lik yo'llari va ularni to'sadigan shakllar
 */
export const createStage = ({ el, canvas, lights, root, scene, onPick, onClose, onHover }) => {
  const g = canvas.getContext('2d')
  const gl = lights.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const C = {}
  const icons = Object.fromEntries(
    Object.entries(ICONS).map(([k, i]) => {
      const p = new Path2D()
      i.paths.forEach((d) => p.addPath(new Path2D(d), new DOMMatrix([1, 0, 0, 1, i.dx, i.dy])))
      return [k, p]
    })
  )
  const S = { g, C, calm, W: 0, H: 0, font: 'sans-serif', cam: null, glide: null, hovered: null, marks: null, dirty: true, startAt: 0 }
  let running = false
  let raf = 0

  // ── O'lchamlar va ranglar ──────────────────────────────────────────────────
  S.textWidth = (s) => {
    g.font = `600 20px ${S.font}`
    return g.measureText(s).width / 20
  }
  const readColors = () => {
    const probe = document.createElement('i')
    el.append(probe)
    const get = (v) => {
      probe.style.color = v
      return getComputedStyle(probe).color
    }
    COLORS.forEach((k) => (C[k] = get(`var(--ot-${k})`)))
    KINDS.forEach((k) => {
      C[k] = get(`var(--ot-${k})`)
      C[`${k}Soft`] = get(`color-mix(in srgb, var(--ot-${k}) 14%, var(--ot-card))`)
      C[`${k}Line`] = get(`color-mix(in srgb, var(--ot-${k}) 45%, var(--ot-card))`)
    })
    probe.remove()
    const family = getComputedStyle(el).fontFamily
    if (family !== S.font) {
      S.font = family
      clearFit()
    }
    S.dirty = true
  }
  const resize = () => {
    const w = el.clientWidth
    const h = el.clientHeight
    if (!w || !h || (w === S.W && h === S.H)) return
    S.W = w
    S.H = h
    const d = Math.min(2, devicePixelRatio || 1)
    ;[canvas, lights].forEach((c) => {
      c.width = w * d
      c.height = h * d
      c.getContext('2d').setTransform(d, 0, 0, d, 0, 0)
    })
    S.glide = null
    S.cam = scene.whole()
    S.dirty = true
    if (scene.isOpen()) scene.reopen()
  }

  // ── Kamera ─────────────────────────────────────────────────────────────────
  S.glideTo = (to) => {
    if (scene.isMoving()) return
    if (calm) S.cam = to
    else S.glide = { at: performance.now(), from: S.cam, to }
    S.dirty = true
  }
  const stepGlide = (now) => {
    const t = clamp((now - S.glide.at) / GLIDE_MS)
    const e = ease(t)
    const { from: a, to: b } = S.glide
    const k = a.k * (b.k / a.k) ** e
    const u = Math.abs(b.k - a.k) < 1e-6 ? e : (((k - a.k) / (b.k - a.k)) * b.k) / k
    const mid = (c, size, axis) => (size / 2 - c[axis]) / c.k
    S.cam = {
      k,
      x: S.W / 2 - lerp(mid(a, S.W, 'x'), mid(b, S.W, 'x'), u) * k,
      y: S.H / 2 - lerp(mid(a, S.H, 'y'), mid(b, S.H, 'y'), u) * k
    }
    if (t >= 1) {
      S.cam = b
      S.glide = null
    }
    S.dirty = true
  }

  // ── Chizish yordamchilari ──────────────────────────────────────────────────
  S.icon = (name, x, y, size, color) => {
    g.save()
    g.translate(x, y - size / 2)
    g.scale(size / 18, size / 18)
    g.fillStyle = color
    g.fill(icons[name])
    g.restore()
  }
  // Ikonka + son qatori. `align`: 0 — chapdan, 0.5 — markazdan, 1 — o'ngdan.
  S.drawStats = (n, x, y, size, maxW, color, iconColor, align = 0) => {
    const list = statsOf(n)
    if (!list.length) return
    const parts = list.map(([k, v]) => [k, formatNumber(v)])
    const w = parts.reduce((s, [, v]) => s + 1.35 + S.textWidth(v), 0) + (parts.length - 1) * 0.9
    const f = Math.min(size, maxW / w)
    let cx = x - w * f * align
    g.textAlign = 'left'
    parts.forEach(([k, v]) => {
      S.icon(k, cx, y, f * 1.12, iconColor)
      g.fillStyle = color
      g.font = `600 ${f.toFixed(2)}px ${S.font}`
      g.fillText(v, cx + f * 1.35, y)
      cx += (1.35 + S.textWidth(v) + 0.9) * f
    })
  }
  S.drawName = (n, x, y, w, h, max, align, valign = 0.5) => {
    const r = fitText(n.name, w, h, max, S.textWidth)
    if (!r || r.size < 1.2) return
    g.font = `600 ${r.size.toFixed(2)}px ${S.font}`
    g.textAlign = align
    const lh = r.size * 1.14
    const y0 = y + (h - r.lines.length * lh) * valign + lh / 2
    const tx = align === 'center' ? x + w / 2 : x
    r.lines.forEach((s, i) => g.fillText(s, tx, y0 + i * lh))
  }

  // Shoxlar bo'ylab yuradigan yorug'lik — faqat yopiq holatda, matn ustidan o'tmaydi.
  let routes = null
  let lit = false
  const drawLights = (now) => {
    routes ??= scene.routes().map((p) => {
      const s = [0]
      for (let i = 2; i < p.length; i += 2) s.push(s.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]))
      return { p, s }
    })
    const busy = scene.isOpen() || scene.isMoving() || S.hovered || S.marks
    const show = !calm && !busy && routes.length && now - S.startAt > GROW_MS * 1.2
    if (!show && !lit) return
    gl.clearRect(0, 0, S.W, S.H)
    lit = show
    if (!show) return
    for (let i = 0; i < 12; i++) {
      const u = now / 3800 + i / 12
      const c = routes[(Math.floor(u) * 5 + i * 7) % routes.length]
      const t = u % 1
      const d = ease(t) * c.s.at(-1)
      let j = 1
      while (j < c.s.length - 1 && c.s[j] < d) j++
      const f = clamp((d - c.s[j - 1]) / (c.s[j] - c.s[j - 1] || 1))
      const x = lerp(c.p[j * 2 - 2], c.p[j * 2], f)
      const y = lerp(c.p[j * 2 - 1], c.p[j * 2 + 1], f)
      if (scene.covers(x, y)) continue
      gl.globalAlpha = Math.sin(t * Math.PI) * 0.9
      gl.fillStyle = C.org
      gl.beginPath()
      gl.arc(x * S.cam.k + S.cam.x, y * S.cam.k + S.cam.y, clamp(8 * S.cam.k, 2, 5), 0, 7)
      gl.fill()
    }
  }
  const frame = (now) => {
    if (!running) return
    raf = requestAnimationFrame(frame)
    if (!S.cam) return
    scene.step(now)
    if (S.glide) stepGlide(now)
    const T = calm ? 9 : (now - S.startAt) / GROW_MS
    const grow = T < 1.25
    if (S.dirty || grow) {
      S.dirty = grow
      g.clearRect(0, 0, S.W, S.H)
      scene.draw(T, grow)
    }
    drawLights(now)
  }

  // ── Boshqaruv: surish, kattalashtirish, bosish ─────────────────────────────
  const limit = (k) => clamp(k, scene.whole().k * 0.8, scene.maxK)
  const zoomAt = (a, b, f) => {
    if (scene.isMoving() || !S.cam) return
    S.glide = null
    const k = limit(S.cam.k * f)
    const z = k / S.cam.k
    S.cam = { k, x: a - (a - S.cam.x) * z, y: b - (b - S.cam.y) * z }
    onHover(null)
    S.dirty = true
  }
  const zoomBy = (f) => {
    const c = S.glide?.to || S.cam
    const k = limit(c.k * f)
    const z = k / c.k
    S.glideTo({ k, x: S.W / 2 - (S.W / 2 - c.x) * z, y: S.H / 2 - (S.H / 2 - c.y) * z })
  }
  const at = (e) => {
    const b = el.getBoundingClientRect()
    return [e.clientX - b.left, e.clientY - b.top]
  }
  const points = new Map()
  let moved = 0
  const onWheel = (e) => {
    e.preventDefault()
    const d = clamp(e.deltaMode ? e.deltaY * 30 : e.deltaY, -120, 120)
    zoomAt(...at(e), Math.exp(-d * 0.0022))
  }
  const onDown = (e) => {
    if (e.button) return
    if (!points.size) moved = 0
    points.set(e.pointerId, at(e))
    lights.setPointerCapture(e.pointerId)
  }
  const onUp = (e) => {
    if (!points.delete(e.pointerId)) return
    lights.style.cursor = ''
    if (e.type !== 'pointerup' || points.size || moved >= 6) return
    const n = scene.hit(at(e))
    if (n && (n !== root || scene.keep)) onPick(n)
    else if (scene.isOpen() && !scene.keep) onClose()
  }
  const onMove = (e) => {
    const p = at(e)
    const old = points.get(e.pointerId)
    if (old) {
      const other = [...points].find(([id]) => id !== e.pointerId)?.[1]
      if (other) {
        const dist = (q) => Math.hypot(q[0] - other[0], q[1] - other[1]) || 1
        zoomAt((p[0] + other[0]) / 2, (p[1] + other[1]) / 2, dist(p) / dist(old))
        moved = 99
      } else {
        moved += Math.hypot(p[0] - old[0], p[1] - old[1])
        if (moved >= 6 && !scene.isMoving()) {
          lights.style.cursor = 'grabbing'
          S.glide = null
          S.cam = { k: S.cam.k, x: S.cam.x + p[0] - old[0], y: S.cam.y + p[1] - old[1] }
          onHover(null)
          S.dirty = true
        }
      }
      points.set(e.pointerId, p)
      if (moved >= 6) return
    }
    if (e.pointerType === 'touch') return
    const n = scene.isMoving() ? null : scene.hit(p)
    const next = (n === root && !scene.keep) || n === scene.isOpen() ? null : n
    lights.style.cursor = next || (!n && scene.behind?.()) ? 'pointer' : ''
    if (next === S.hovered) return
    S.hovered = next
    S.dirty = true
    onHover(next ? { node: next, ...scene.spot(next), stageW: S.W } : null)
  }
  const onLeave = () => {
    if (!S.hovered) return
    S.hovered = null
    S.dirty = true
    onHover(null)
  }
  const events = { wheel: onWheel, pointerdown: onDown, pointerup: onUp, pointercancel: onUp, pointermove: onMove, pointerleave: onLeave }
  Object.entries(events).forEach(([k, f]) => lights.addEventListener(k, f, { passive: false }))

  const theme = new MutationObserver(readColors)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] })
  const observer = new ResizeObserver(resize)
  observer.observe(el)

  S.start = () => {
    if (running) return
    running = true
    S.dirty = true
    readColors()
    resize()
    raf = requestAnimationFrame(frame)
  }
  S.stop = () => {
    running = false
    cancelAnimationFrame(raf)
  }
  S.api = {
    zoomIn: () => zoomBy(1.6),
    zoomOut: () => zoomBy(1 / 1.6),
    fit: () => S.glideTo(scene.whole()),
    // Qidiruvda topilganlar yorqin qoladi, qolgani xiralashadi.
    mark: (list) => {
      S.marks = list?.size ? list : null
      S.dirty = true
    },
    start: S.start,
    stop: S.stop,
    destroy() {
      S.stop()
      theme.disconnect()
      observer.disconnect()
      Object.entries(events).forEach(([k, f]) => lights.removeEventListener(k, f))
      clearFit()
    }
  }
  return S
}
