// Yumaloq archa chambari (wreath) shakllari — sof funksiyalar, DOM yo'q.
// Quti 100 × 122: halqa markazi (50, 50), o'rta radiusi 30, teshik radiusi ~20 (sidebar tugmasi teshikdan o'tadi),
// pastda baxmal bant va uning uchlari. Har chaqiriqda bir xil (seed) — qayta chizilganda shakl o'zgarmaydi.
export const WW = 100
export const WH = 134
export const CX = 50
export const CY = 50
export const R = 30 // halqa o'rta radiusi
export const HOLE = 20 // teshik radiusi (tebranish nuqtasi — teshikning tepasi)

const f = (n) => n.toFixed(2)

// Archa chiroqlari ranglari (chambar va chet shoxida bir xil)
export const BULB_COLORS = ['#ff4d4d', '#ffd34d', '#4da3ff', '#ff7ad9', '#fff1c2']
// Obyekt maydonlari uchun SON (satr emas — shablonda `c.y + 1.4` satrga qo'shilib ketmasin)
const num = (v) => Math.round(v * 100) / 100

// Oddiy seed'li tasodifiy son (mulberry32)
const seeded = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Uchli igna / barg — markazi (x, y), yo'nalish a, uzunlik l, eni (nisbatda) w
export const leafPath = (x, y, a, l, w) => {
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  const x0 = x - (dx * l) / 2
  const y0 = y - (dy * l) / 2
  const x1 = x + (dx * l) / 2
  const y1 = y + (dy * l) / 2
  const nx = -dy * w * l
  const ny = dx * w * l
  return `M${f(x0)} ${f(y0)}Q${f(x + nx)} ${f(y + ny)} ${f(x1)} ${f(y1)}Q${f(x - nx)} ${f(y - ny)} ${f(x0)} ${f(y0)}Z`
}

// Shamshod (holly) bargi — qirrali, uchli
const hollyPath = (x, y, a, l) => {
  const pts = []
  const n = 4
  for (let i = 0; i <= n; i++) {
    const s = i / n
    const half = Math.sin(s * Math.PI) * l * 0.28
    pts.push([s * l - l / 2, -half - (i % 2 ? l * 0.06 : 0)])
  }
  for (let i = n; i >= 0; i--) {
    const s = i / n
    const half = Math.sin(s * Math.PI) * l * 0.28
    pts.push([s * l - l / 2, half + (i % 2 ? l * 0.06 : 0)])
  }
  const c = Math.cos(a)
  const sn = Math.sin(a)
  return (
    pts.map(([px, py], i) => `${i ? 'L' : 'M'}${f(x + px * c - py * sn)} ${f(y + px * sn + py * c)}`).join('') + 'Z'
  )
}

export const buildWreath = () => {
  const rnd = seeded(2027)
  const r = (a, b) => a + rnd() * (b - a)
  const polar = (deg, dr = 0) => {
    const t = (deg * Math.PI) / 180
    return [CX + Math.cos(t) * (R + dr), CY + Math.sin(t) * (R + dr)]
  }

  // Ignalar — 3 qatlam (to'q orqa, o'rta, och uchlar). Har qatlam — bitta yo'l (tez chiziladi)
  let back = ''
  let mid = ''
  let light = ''
  for (let i = 0; i < 150; i++) {
    const t = (i / 150) * Math.PI * 2 + r(-0.03, 0.03)
    const tan = t + Math.PI / 2
    // Halqa chetlaridan tashqariga chiqib turgan «paxmoq» ignalar (tashqi va ichki)
    for (const [dr, out] of [
      [r(8, 10.5), 1],
      [r(-10.5, -8), -1]
    ]) {
      const x = CX + Math.cos(t) * (R + dr)
      const y = CY + Math.sin(t) * (R + dr)
      back += leafPath(x, y, t + (out > 0 ? 0 : Math.PI) + r(-0.9, 0.9), r(5, 7.5), 0.12)
    }
    for (let k = 0; k < 2; k++) {
      const dr = r(-8, 8)
      const x = CX + Math.cos(t) * (R + dr)
      const y = CY + Math.sin(t) * (R + dr)
      back += leafPath(x, y, tan + r(-0.7, 0.7), r(7, 10), 0.13)
    }
    const dr = r(-6, 6)
    mid += leafPath(CX + Math.cos(t) * (R + dr), CY + Math.sin(t) * (R + dr), tan + r(-0.8, 0.8), r(6, 9), 0.14)
    if (i % 2 === 0) {
      const d2 = r(-5, 5)
      light += leafPath(CX + Math.cos(t) * (R + d2), CY + Math.sin(t) * (R + d2), tan + r(-1, 1), r(4, 6), 0.14)
    }
  }

  // Evkalipt — yumaloq kulrang-yashil barglar (ellips + o'rta tomir)
  const sage = []
  for (let i = 0; i < 16; i++) {
    const deg = (i / 16) * 360 + r(-6, 6)
    const [x, y] = polar(deg, r(-6, 6))
    sage.push({ x: num(x), y: num(y), rx: num(r(2.8, 3.8)), ry: num(r(2, 2.7)), a: num(deg + r(-60, 60)) })
  }

  // Bezak guruhlari halqa bo'ylab (pastki qismi bant uchun bo'sh)
  const holly = []
  const berries = []
  const cones = []
  const baubles = []
  // Burchaklar: -90 = tepa, 90 = past (bant joyi, 60…120 bo'sh)
  const groups = [
    { deg: -150, kind: 'cone' },
    { deg: -105, kind: 'holly' },
    { deg: -40, kind: 'bauble', tone: 'gold' },
    { deg: 0, kind: 'holly' },
    { deg: 40, kind: 'cone' },
    { deg: 140, kind: 'bauble', tone: 'red' },
    { deg: 180, kind: 'holly' }
  ]
  for (const g of groups) {
    const [x, y] = polar(g.deg, r(-2, 2))
    if (g.kind === 'holly') {
      const a = ((g.deg + 90) * Math.PI) / 180
      holly.push(hollyPath(x - Math.cos(a) * 3.5, y - Math.sin(a) * 3.5, a + 0.5, 10))
      holly.push(hollyPath(x + Math.cos(a) * 3.5, y + Math.sin(a) * 3.5, a - 0.5, 10))
      for (let k = 0; k < 4; k++) berries.push({ x: num(x + r(-2.2, 2.2)), y: num(y + r(-2.2, 2.2)), r: num(r(1.5, 2)) })
    } else if (g.kind === 'cone') {
      cones.push({ x: num(x), y: num(y), a: num(g.deg + 90 + r(-20, 20)) })
      for (let k = 0; k < 3; k++) berries.push({ x: num(x + r(4, 6)), y: num(y + r(-4, 4)), r: num(r(1.3, 1.7)) })
    } else if (g.kind === 'bauble') {
      baubles.push({ x: num(x), y: num(y), r: 4.2, tone: g.tone })
    }
  }

  // Qor kukuni — halqaning yuqori yarmida mayda oq nuqtalar
  const snow = []
  for (let i = 0; i < 24; i++) {
    const deg = r(-170, -10)
    const [x, y] = polar(deg, r(-9, 9))
    snow.push({ x: num(x), y: num(y), r: num(r(0.4, 1.1)), o: num(r(0.5, 0.95)) })
  }

  // Chiroqlar (simsiz) — halqaning USTIDA, bezaklar oldida (chambarga o'ralgandek), har xil burilgan.
  // Bant joyida (60…120) yo'q
  const lights = []
  let n = 0
  for (let k = 0; k < 18; k++) {
    const deg = -180 + (k / 18) * 360 + r(-5, 5)
    if (deg > 58 && deg < 122) continue
    const [x, y] = polar(deg, k % 2 ? r(2, 6) : r(-6, -2))
    lights.push({
      x: num(x),
      y: num(y),
      // Chet shoxidagi bilan bir xil: uchi pastga, navbat bilan chapga / o'ngga og'gan
      angle: num((n % 2 ? 1 : -1) * r(20, 50)),
      color: BULB_COLORS[n % BULB_COLORS.length],
      delay: num((n % 2) * 0.9 + r(0, 0.25))
    })
    n++
  }

  return { back, mid, light, sage, holly, berries, cones, baubles, snow, lights }
}

// Baxmal bant (pastda, markazi 50, 82): ikki katta halqa (ichki soyasi bilan), o'ralgan tugun, to'lqinli uzun uchlar
export const BOW = {
  // Uchlar — to'lqinli, V kesimli
  tails:
    'M46 86C43 96 37 103 36 112C35.5 120 33 126 30 132L36 128.5L39.5 134C42 125 42.5 118 44 110C45.5 102 49 95 50 88Z' +
    ' M54 86C57 96 63 103 64 112C64.5 120 67 126 70 132L64 128.5L60.5 134C58 125 57.5 118 56 110C54.5 102 51 95 50 88Z',
  // Uchlardagi burma (yorug' chiziq)
  tailShine: 'M47.5 90C45 99 40.5 105 39.5 113 M52.5 90C55 99 59.5 105 60.5 113',
  loops:
    'M50 82C44 69 26 63 21 72C17 80 27 92 50 82Z' + ' M50 82C56 69 74 63 79 72C83 80 73 92 50 82Z',
  // Halqalar ichidagi chuqurlik (to'q)
  inner: 'M48 81C43 73 31 69 28 74C26 79 33 85 48 81Z M52 81C57 73 69 69 72 74C74 79 67 85 52 81Z',
  // Halqalar ustidagi yaltiroq
  shine: 'M24 71C28 66 37 67 44 74 M76 71C72 66 63 67 56 74',
  knot: { x: 45, y: 77, w: 10, h: 10 }
}
