// SnowCap uchun shakllar (sof funksiyalar — DOM yo'q): karta ustidagi qor qatlami va archa shoxchasi.

export const rand = (a, b) => a + Math.random() * (b - a)

// ---------- Qor qatlami ----------
// Qor ustining notekisligi — past chastotali yumshoq do'ngliklar. Fazalar bir marta tanlanadi.
export const createCapProfile = () => {
  const ph = [rand(0, 6.28), rand(0, 6.28), rand(0, 6.28)]
  const noise = (x) =>
    Math.sin(x * 0.021 + ph[0]) * 0.55 + Math.sin(x * 0.053 + ph[1]) * 0.3 + Math.sin(x * 0.12 + ph[2]) * 0.15
  const sparkles = Array.from({ length: 5 }, () => ({ u: rand(0.05, 0.75), k: rand(0.55, 0.85), d: rand(0, 3) }))
  return { noise, sparkles }
}

// Qor qalinligi x nuqtada (0…W). Chapda qalinroq, o'ng uchida yupqalashib tugaydi.
export const capHeight = (profile, x, W, g, maxH) => {
  const u = x / (W || 1)
  // O'ng uchida (shox yotgan joyda ham) qor bor — faqat eng chetida yupqalashadi
  const right = u > 0.94 ? Math.max(0, 1 - (u - 0.94) / 0.06) ** 1.2 : 1
  const weight = (1 - 0.35 * u) * right
  return g * maxH * weight * (0.78 + 0.22 * profile.noise(x))
}

const f = (n) => n.toFixed(1)

// Qatlam yo'li. Koordinatalar: karta chap cheti = pad, karta yuqori cheti = T.
export const buildCapPath = ({ profile, W, g, maxH, T, pad, r }) => {
  if (g < 0.02 || W < 40) return ''
  const step = 6
  const drip = Math.min(r - 2, 13 * g)
  const arcX = pad + r - Math.sqrt(r * r - (r - drip) ** 2)
  const h0 = capHeight(profile, 0, W, g, maxH)

  const pts = []
  for (let x = 0; x <= W; x += step) pts.push([pad + x, T - capHeight(profile, x, W, g, maxH)])
  pts.push([pad + W, T])

  // Yuqori chiziq: chap burchakdan o'ngga
  let d = `M ${f(arcX)} ${f(T + drip)}`
  d += ` C ${f(pad - 3 * g)} ${f(T + drip + 2 * g)}, ${f(pad - 4 * g)} ${f(T - h0 * 0.3)}, ${f(pts[0][0] + 2)} ${f(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2
    const my = (pts[i][1] + pts[i + 1][1]) / 2
    d += ` Q ${f(pts[i][0])} ${f(pts[i][1])}, ${f(mx)} ${f(my)}`
  }
  d += ` L ${f(pad + W)} ${f(T)}`

  // Pastki chiziq: karta yuqori cheti bo'ylab o'ngdan chapga
  d += ` L ${f(pad + r)} ${f(T)}`
  d += ` A ${r} ${r} 0 0 0 ${f(arcX)} ${f(T + drip)} Z`
  return d
}

// Qor ustidagi yorug' chiziq (hajm beradi) — faqat yuqori chiziqning chap ~75% qismi
export const buildCapHighlight = ({ profile, W, g, maxH, T, pad }) => {
  if (g < 0.08 || W < 40) return ''
  let d = ''
  for (let x = 4; x <= W * 0.78; x += 6) {
    const y = T - capHeight(profile, x, W, g, maxH) + 1.1
    d += `${d ? ' L' : 'M'} ${f(pad + x)} ${f(y)}`
  }
  return d
}

// ---------- Archa (qarag'ay) shoxchasi ----------
// Quti 136 × 60. Shox chapga qarab yotadi; asosi o'ngda (124, 40).
export const JW = 136
export const JH = 60
// Ekrandagi masshtab (quti koordinatalari o'zgarmaydi)
export const JSCALE = 1.2

const quad = (p0, c, p1, s) => [
  (1 - s) ** 2 * p0[0] + 2 * (1 - s) * s * c[0] + s * s * p1[0],
  (1 - s) ** 2 * p0[1] + 2 * (1 - s) * s * c[1] + s * s * p1[1]
]
const quadTan = (p0, c, p1, s) => {
  const x = 2 * (1 - s) * (c[0] - p0[0]) + 2 * s * (p1[0] - c[0])
  const y = 2 * (1 - s) * (c[1] - p0[1]) + 2 * s * (p1[1] - c[1])
  const l = Math.hypot(x, y) || 1
  return [x / l, y / l]
}

// Bitta igna — ingichka uchli barg shakli (to'ldirilgan)
const needlePath = (x, y, dx, dy, len, w) => {
  const ex = x + dx * len
  const ey = y + dy * len
  const nx = -dy * w * len
  const ny = dx * w * len
  const mx = x + dx * len * 0.45
  const my = y + dy * len * 0.45
  return `M ${f(x)} ${f(y)} Q ${f(mx + nx)} ${f(my + ny)} ${f(ex)} ${f(ey)} Q ${f(mx - nx)} ${f(my - ny)} ${f(x)} ${f(y)} Z`
}

export const buildJuniper = () => {
  // Asosiy shox o'ngda pastga egilib, karta ORTIGA kiradi (sindirilgan uchi ko'rinmaydi) — `tail`.
  // Karta ortidagi qism SnowCap'da clipPath bilan kesiladi (buildJuniperClip).
  const twigs = [
    { p0: [118, 41], c: [76, 29], p1: [24, 36], len: 13, main: true },
    { p0: [125, 58], c: [123, 45], p1: [118, 41], len: 11, main: true },
    { p0: [100, 37], c: [90, 22], p1: [72, 14], len: 10 },
    { p0: [72, 33.5], c: [58, 22], p1: [42, 19], len: 9.5 },
    { p0: [112, 39.5], c: [107, 28], p1: [96, 21], len: 8 },
    { p0: [56, 34.5], c: [44, 39], p1: [30, 41.5], len: 8 }
  ]
  const back = [] // orqa (to'q) ignalar
  const front = [] // o'rta ignalar
  const light = [] // ustki och ignalar (oz)
  const pick = () => {
    const r = Math.random()
    return r < 0.4 ? back : r < 0.85 ? front : light
  }
  for (const tw of twigs) {
    const ds = tw.main ? 0.022 : 0.045
    for (let s = 0.04; s <= 1.0001; s += ds) {
      const p = quad(tw.p0, tw.c, tw.p1, s)
      const [tx, ty] = quadTan(tw.p0, tw.c, tw.p1, s)
      const nx = -ty
      const ny = tx
      const taper = 1 - 0.45 * s ** 1.4
      for (const side of [1, -1]) {
        // Ikki qator: oldinga yotiqroq va yon tomonga ochiqroq
        for (const [a0, a1, k] of [
          [0.5, 0.7, 0.85],
          [0.85, 1.05, 1]
        ]) {
          const a = rand(a0, a1)
          const dx = Math.cos(a) * tx + Math.sin(a) * nx * side
          const dy = Math.cos(a) * ty + Math.sin(a) * ny * side
          const len = tw.len * taper * k * rand(0.85, 1.12)
          pick().push(needlePath(p[0], p[1], dx, dy, len, 0.1))
        }
      }
    }
    // Uchidagi ignalar — oldinga
    const pe = tw.p1
    const [tx, ty] = quadTan(tw.p0, tw.c, tw.p1, 1)
    front.push(needlePath(pe[0], pe[1], tx, ty, tw.len * 0.55, 0.14))
  }
  // Shox — asosida yo'g'on, uchiga qarab ingichkalashadi (bo'laklar bilan)
  const twigPaths = []
  for (const tw of twigs) {
    const w0 = tw.main ? 2.8 : 1.6
    const n = 5
    for (let i = 0; i < n; i++) {
      const a = quad(tw.p0, tw.c, tw.p1, i / n)
      const m = quad(tw.p0, tw.c, tw.p1, (i + 0.5) / n)
      const e = quad(tw.p0, tw.c, tw.p1, (i + 1) / n)
      twigPaths.push({
        d: `M ${f(a[0])} ${f(a[1])} Q ${f(2 * m[0] - (a[0] + e[0]) / 2)} ${f(2 * m[1] - (a[1] + e[1]) / 2)} ${f(e[0])} ${f(e[1])}`,
        w: f(w0 * (1 - 0.6 * (i / n)))
      })
    }
  }
  // Osilib turgan archa o'yinchoqlari (o'ng tomonda): ip osilgan nuqta (x, y), ip uzunligi, radius, rang.
  // Har birining gradienti SnowCap'da `snowOrn-<tone>` id bilan.
  // Uzunliklar aralash (qisqa / uzun / o'rta) — zinapoya bo'lib ko'rinmasin. Hammasi tilni / til tugmasini
  // to'smaydi: pastki uchlari karta yuqorisidan ~20px dan oshmaydi; qizil to'liq karta ustida.
  const ornaments = [
    { x: 83, y: 34.5, len: 3, r: 4.5, tone: 'blue', dur: 2.7, delay: -1.3 },
    { x: 95, y: 36, len: 12, r: 5.5, tone: 'gold', dur: 3.4, delay: -0.8 },
    { x: 110, y: 38.8, len: 6, r: 7.5, tone: 'red', dur: 3.1, delay: -2.1 }
  ]
  // Shox ustidagi qor bo'lakchalari — gumbaz shakli (pasti tekisroq), ignalar ustida yotadi
  const dome = (x, y, rx, ry) =>
    `M ${f(x - rx)} ${f(y + 1)} C ${f(x - rx * 0.75)} ${f(y - ry * 1.5)}, ${f(x + rx * 0.55)} ${f(y - ry * 1.7)}, ${f(x + rx)} ${f(y + 1)} Q ${f(x)} ${f(y + ry * 0.7)} ${f(x - rx)} ${f(y + 1)} Z`
  const snowBits = [
    { x: 108, y: 33, rx: 9, ry: 3.2 },
    { x: 84, y: 29.5, rx: 10, ry: 3.4 },
    { x: 60, y: 30, rx: 8, ry: 3 },
    { x: 38, y: 32.5, rx: 6, ry: 2.4 },
    { x: 76, y: 17, rx: 5, ry: 2 }
  ]
  // Har bo'lak: { x, y, rx, ry, d(g) } — d qor qalinligiga (g) qarab yasaladi
  const snow = snowBits.map((b) => ({ ...b, d: (g) => (g < 0.05 ? '' : dome(b.x, b.y, b.rx * Math.min(1, 0.4 + g), b.ry * g)) }))
  return { back, front, light, twigPaths, snow, ornaments }
}

// Karta maydoni (yumaloq o'ng-yuqori burchagi bilan) — shu joydagi shox qismlari «karta ortida» bo'lib ko'rinmaydi.
// R — karta o'ng cheti, T — yuqori cheti, r — burchak radiusi (hammasi shoxcha qutisi koordinatalarida).
export const buildJuniperClip = (R, T, r) =>
  `M -400 -400 H 600 V 600 H -400 Z M -400 ${f(T)} H ${f(R - r)} A ${f(r)} ${f(r)} 0 0 1 ${f(R)} ${f(T + r)} V 600 H -400 Z`
