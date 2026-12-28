// To'liq daraxtning joylashuvi. Bosh korxona tepada; uning ichidagi yirik tuzilmalar yonma-yon,
// oddiy korxonalar ustunlarga teriladi, bo'limlar korxona kartasi ostida qator bo'lib turadi.
// Tuzilma ochilganda (`op`) uning kartasi shu joyning o'zida panelga aylanadi, qo'shnilari suriladi.

export const CARD_W = 206
export const CARD_H = 74
export const ROW_H = 24
const ROW_STEP = 27
const COL_GAP = 34
const ITEM_GAP = 26
const BRANCH_GAP = 64
const TILE_H = 64
export const PANEL_HEAD = 92

const headSize = (n) => (n.kind === 'root' ? [740, 120] : n.p?.kind === 'root' ? [480, 92] : [400, 80])
const sum = (a) => a.reduce((s, x) => s + x, 0)

// Bo'lim va uning ichki bo'limlari ketma-ket qatorlarda: [tugun, chuqurlik].
const flatRows = (list, depth = 0) => list.flatMap((d) => [[d, depth], ...flatRows(d.ch, depth + 1)])

const itemHeight = (it) => (it.org ? CARD_H + 6 : 0) + it.rows.length * ROW_STEP

// Ustunlarga taqsimlash bir marta hisoblanadi: tuzilma ochilganda kartalar ustundan ustunga sakramaydi.
const plan = (n, y, bottom) => {
  const [hw, hh] = headSize(n)
  const top = y + hh + 74
  const free = Math.max(560, bottom - top)
  const maxRows = Math.max(12, Math.floor(free / ROW_STEP))
  const branches = n.ch.filter((c) => c.kind === 'branch').map((c) => plan(c, top, bottom))
  const items = n.ch.filter((c) => c.kind === 'org').map((org) => ({ org, rows: flatRows(org.ch) }))
  const own = flatRows(n.ch.filter((c) => c.kind === 'dept'))
  const parts = Math.ceil(own.length / maxRows)
  const size = Math.ceil(own.length / (parts || 1))
  for (let i = 0; i < parts; i++) items.push({ org: null, rows: own.slice(i * size, (i + 1) * size) })

  items.sort((a, b) => itemHeight(b) - itemHeight(a))
  const total = sum(items.map((i) => itemHeight(i) + ITEM_GAP))
  const count = Math.min(items.length, Math.max(1, Math.ceil(total / (free * 1.04))))
  const cols = Array.from({ length: count }, () => ({ h: 0, items: [] }))
  items.forEach((it) => {
    const col = cols.reduce((a, b) => (b.h < a.h - 1 ? b : a))
    col.items.push(it)
    col.h += itemHeight(it) + ITEM_GAP
  })
  return { n, hw, hh, branches, cols: cols.map((c) => c.items) }
}

const panelCols = (n, thin) =>
  thin ? 2 : n.ch.length > 60 ? 5 : n.ch.length > 24 ? 4 : Math.min(3, Math.max(1, n.ch.length))
const panelSize = (n, thin) => {
  const cols = panelCols(n, thin)
  const w = thin ? 400 : Math.max(n.ch.length ? 520 : 340, cols * 236 + 18)
  return [w, PANEL_HEAD + Math.ceil(n.ch.length / cols) * (TILE_H + 10) + (n.ch.length ? 8 : 0)]
}

const measure = (tree, op, thin, put) => {
  const isOp = (n) => n === op
  const itemSize = (it) => {
    if (it.org && isOp(it.org)) return panelSize(op, thin)
    const h = itemHeight(it)
    if (op && it.rows.some(([d]) => isOp(d))) {
      const [w, ph] = panelSize(op, thin)
      return [w + 20, h + ph - ROW_H]
    }
    return [CARD_W, h]
  }
  const colWidth = (col) => Math.max(...col.map((it) => itemSize(it)[0]))
  const colsWidth = (cols) => sum(cols.map((c) => colWidth(c) + COL_GAP))
  const width = (b) => {
    if (isOp(b.n)) return panelSize(op, thin)[0]
    const kids = b.branches.map((c) => width(c) + BRANCH_GAP)
    return Math.max(b.hw, sum(kids) + colsWidth(b.cols))
  }

  // Ko'rinmaydigan avlodlar: otasining markaziga yig'iladi (ochilish animatsiyasi shu yerdan boshlanadi).
  const fold = (n, x, y) =>
    n.ch.forEach((c) => {
      put(c, x - 80, y - 2, 160, 4, [x, y], { a: 0, l: 0 })
      fold(c, x, y)
    })
  const panel = (n, x, y, path) => {
    const [w, h] = panelSize(n, thin)
    put(n, x, y, w, h, path, { q: 1 })
    const cols = panelCols(n, thin)
    const tw = (w - 28 - (cols - 1) * 10) / cols
    n.ch.forEach((c, i) => {
      const cx = x + 14 + (i % cols) * (tw + 10)
      const cy = y + PANEL_HEAD + Math.floor(i / cols) * (TILE_H + 10)
      put(c, cx, cy, tw, TILE_H, [cx, cy], { l: 0, t: 1 })
      fold(c, cx + tw / 2, cy + TILE_H / 2)
    })
    return h
  }
  const rows = (it, x, y0, first) => {
    let y = y0
    let hidden = null
    it.rows.forEach(([d, depth], i) => {
      if (hidden !== null && depth > hidden) return
      hidden = null
      const dx = x + (it.org ? 20 : 0) + depth * 14
      const railX = it.org ? x + 9 : x - 14
      const from = !it.org && !i ? first : [railX, it.org ? it.top : y0]
      const path = [...from, railX, y + 12, dx, y + 12]
      if (isOp(d)) {
        const h = panel(d, dx, y, path)
        y += h + ROW_STEP - ROW_H
        hidden = depth
      } else {
        put(d, dx, y, x + CARD_W - dx, ROW_H, path)
        y += ROW_STEP
      }
    })
  }

  const place = (b, x, y, path) => {
    const w = width(b)
    if (isOp(b.n)) return void panel(b.n, x, y, path)
    const cx = x + w / 2
    put(b.n, cx - b.hw / 2, y, b.hw, b.hh, path)
    const fy = y + b.hh
    const bus = fy + 38
    const top = fy + 74
    let left = x + (w - sum(b.branches.map((c) => width(c) + BRANCH_GAP)) - colsWidth(b.cols)) / 2
    b.branches.forEach((c) => {
      const cw = width(c)
      place(c, left, top, [cx, fy, cx, bus, left + cw / 2, bus, left + cw / 2, top])
      left += cw + BRANCH_GAP
    })
    b.cols.forEach((col) => {
      const kx = left + 24
      let ky = top
      col.forEach((it) => {
        const h = itemSize(it)[1]
        const link = [cx, fy, cx, bus, kx - 14, bus]
        if (it.org && isOp(it.org)) {
          panel(it.org, kx, ky, [...link, kx - 14, ky + CARD_H / 2, kx, ky + CARD_H / 2])
        } else {
          if (it.org) {
            put(it.org, kx, ky, CARD_W, CARD_H, [...link, kx - 14, ky + CARD_H / 2, kx, ky + CARD_H / 2])
          }
          it.top = ky + CARD_H
          rows(it, kx, ky + (it.org ? CARD_H + 6 : 0), link)
        }
        ky += h + ITEM_GAP
      })
      left += colWidth(col) + COL_GAP
    })
  }
  place(tree, 0, 0, null)
}

// Yo'l nuqtalari soni doim bir xil (5 ta) — ikki joylashuv orasida silliq o'tishi uchun.
const PATH = 10
const pad = (path) => {
  const p = [...path]
  while (p.length < PATH) p.unshift(p[0], p[1])
  return p
}

export const createLayout = (root, ratio = 2) => {
  // Balandlik shunday tanlanadiki, daraxt ekran nisbatiga eng yaqin bo'lsin.
  const run = (tree, op, thin) => {
    const map = new Map()
    measure(tree, op, thin, (n, x, y, w, h, path, extra) =>
      map.set(n, { x: x + w / 2, y: y + h / 2, w, h, a: 1, l: 1, q: 0, t: 0, path: path && pad(path), ...extra })
    )
    return map
  }
  const bounds = (map) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    map.forEach((o) => {
      if (!o.a) return
      x0 = Math.min(x0, o.x - o.w / 2)
      x1 = Math.max(x1, o.x + o.w / 2)
      y0 = Math.min(y0, o.y - o.h / 2)
      y1 = Math.max(y1, o.y + o.h / 2)
    })
    return [x0, y0, x1, y1]
  }
  let best = null
  for (let bottom = 900; bottom <= 9000; bottom *= 1.12) {
    const tree = plan(root, 0, bottom)
    const box = bounds(run(tree, null, false))
    const diff = Math.abs(Math.log((box[2] - box[0]) / (box[3] - box[1]) / ratio))
    if (!best || diff < best.diff) best = { tree, box, diff }
  }
  return { box: best.box, lay: (op, thin) => run(best.tree, op, thin) }
}

// Matnni katakka sig'dirish: 1–3 qator, eng katta shrift chiqadigan bo'linish tanlanadi.
// `width(text)` — matnning 1px shriftdagi kengligi.
const splits = new Map()
export const clearFit = () => splits.clear()
export const fitText = (name, w, h, max, width, key = '') => {
  const id = key + name
  let options = splits.get(id)
  if (!options) {
    const words = name.split(/\s+/)
    options = [1, 2, 3]
      .filter((c) => c <= words.length)
      .map((count) => {
        let best = null
        const walk = (i, left, lines) => {
          if (left === 1) {
            const all = [...lines, words.slice(i).join(' ')]
            const m = Math.max(...all.map(width))
            if (!best || m < best.m) best = { lines: all, m }
            return
          }
          for (let j = i + 1; j <= words.length - left + 1; j++) {
            walk(j, left - 1, [...lines, words.slice(i, j).join(' ')])
          }
        }
        walk(0, count, [])
        return best
      })
    splits.set(id, options)
  }
  let result = null
  options.forEach((o) => {
    const size = Math.min(max, w / (o.m || 1), h / (o.lines.length * 1.14))
    if (!result || size > result.size + 0.01) result = { size, lines: o.lines }
  })
  return result
}
