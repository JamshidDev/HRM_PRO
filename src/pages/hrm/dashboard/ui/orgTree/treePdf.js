// Butun daraxtning (kartalar yoki doiralar) vektor PDF'i: bitta katta varaq (eni A0), istalgancha kattalashtirsa ham aniq,
// nomlar qidiriladi. pdf-lib'ning standart shriftlarida kirill va «ʻ» yo'q, `fontkit` esa loyihada
// yo'q — shuning uchun kichik Noto Sans fayli to'g'ridan-to'g'ri (Identity-H) joylanadi.
import { PDFDocument, PDFName, PDFHexString } from 'pdf-lib'
import regularUrl from '@/assets/fonts/NotoSans-Regular-subset.ttf?url'
import boldUrl from '@/assets/fonts/NotoSans-Bold-subset.ttf?url'
import { createCircleLayout } from './circleLayout.js'
import { createLayout, fitText } from './fullLayout.js'
import { ICONS, statsOf } from './treeIcons.js'
import { formatNumber } from './treeData.js'
import { clamp } from './stage.js'

const PAGE_LONG = 3370 // A0 uzun tomoni, pt
const MARGIN = 60
const HEADER = 150
const FOOTER = 60

const COLOR = {
  ink: '#030712', sub: '#4b5563', wire: '#aab6c5', core: '#0b3b82', white: '#ffffff',
  branch: '#5550e5', branchSoft: '#e7e6fb', branchLine: '#b3b0f3', org: '#1570ef', orgSoft: '#deebfd', orgLine: '#96bff8', dept: '#0e9384', deptSoft: '#dcf1ef', deptLine: '#93cfc8'
}

const f2 = (n) => String(Math.round(n * 100) / 100)
const rgb = (hex) => [1, 3, 5].map((i) => f2(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ')

// TrueType'dan kerakli joylar: belgi → glif (cmap 4) va glif kengligi (hmtx).
const parseFont = (buffer) => {
  const v = new DataView(buffer)
  const table = {}
  for (let i = 0; i < v.getUint16(4); i++) {
    const p = 12 + i * 16
    const tag = String.fromCharCode(...new Uint8Array(buffer, p, 4))
    table[tag] = v.getUint32(p + 8)
  }
  const units = v.getUint16(table.head + 18)
  const metrics = v.getUint16(table.hhea + 34)
  const bbox = [36, 38, 40, 42].map((o) => Math.round((v.getInt16(table.head + o) * 1000) / units))
  const vertical = [4, 6].map((o) => Math.round((v.getInt16(table.hhea + o) * 1000) / units))
  const width = (gid) => (v.getUint16(table.hmtx + Math.min(gid, metrics - 1) * 4) * 1000) / units
  const gids = new Map()
  for (let i = 0; i < v.getUint16(table.cmap + 2); i++) {
    const sub = table.cmap + v.getUint32(table.cmap + 8 + i * 8)
    if (v.getUint16(sub) !== 4) continue
    const seg = v.getUint16(sub + 6)
    for (let s = 0; s < seg; s += 2) {
      const end = v.getUint16(sub + 14 + s)
      const start = v.getUint16(sub + 16 + seg + s)
      const delta = v.getUint16(sub + 16 + seg * 2 + s)
      const rangeAt = sub + 16 + seg * 3 + s
      const range = v.getUint16(rangeAt)
      for (let c = start; c <= end && c !== 0xffff; c++) {
        const raw = range ? v.getUint16(rangeAt + range + (c - start) * 2) : c
        if (raw || !range) gids.set(c, (raw + delta) & 0xffff)
      }
    }
    break
  }
  return { bytes: new Uint8Array(buffer), width, gids, bbox, vertical }
}

const loadFont = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('font')
  const font = parseFont(await res.arrayBuffer())
  // Shriftda yo'q belgi o'rniga «?» chiqadi.
  const gid = (ch) => font.gids.get(ch.codePointAt(0)) ?? font.gids.get(63) ?? 0
  const used = new Map()
  const cache = new Map()
  return {
    ...font,
    used,
    measure(s) {
      if (!cache.has(s)) cache.set(s, [...s].reduce((w, ch) => w + font.width(gid(ch)), 0) / 1000)
      return cache.get(s)
    },
    encode: (s) =>
      [...s]
        .map((ch) => {
          used.set(gid(ch), ch)
          return gid(ch).toString(16).padStart(4, '0')
        })
        .join('')
  }
}

const embedFont = (doc, font, name) => {
  const { context } = doc
  const file = context.register(context.flateStream(font.bytes, { Length1: font.bytes.length }))
  const descriptor = context.register(
    context.obj({
      Type: 'FontDescriptor', FontName: name, Flags: 4, FontBBox: font.bbox, ItalicAngle: 0,
      Ascent: font.vertical[0], Descent: font.vertical[1], CapHeight: 714, StemV: 80, FontFile2: file
    })
  )
  const widths = [...font.used.keys()].flatMap((g) => [g, [Math.round(font.width(g))]])
  const child = context.register(
    context.obj({
      Type: 'Font', Subtype: 'CIDFontType2', BaseFont: name, CIDToGIDMap: 'Identity', FontDescriptor: descriptor, W: widths,
      CIDSystemInfo: { Registry: PDFHexString.fromText('Adobe'), Ordering: PDFHexString.fromText('Identity'), Supplement: 0 }
    })
  )
  // Nusxa olish va qidiruv ishlashi uchun glif → belgi jadvali.
  const hex = (n) => n.toString(16).padStart(4, '0')
  const rows = [...font.used].map(([g, ch]) => `<${hex(g)}> <${hex(ch.charCodeAt(0))}>`)
  let map = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def\n1 begincodespacerange <0000> <ffff> endcodespacerange\n'
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100)
    map += `${part.length} beginbfchar\n${part.join('\n')}\nendbfchar\n`
  }
  map += 'endcmap CMapName currentdict /CMap defineresource pop end end'
  return context.register(
    context.obj({
      Type: 'Font', Subtype: 'Type0', BaseFont: name, Encoding: 'Identity-H',
      DescendantFonts: [child], ToUnicode: context.register(context.flateStream(map))
    })
  )
}

// SVG yo'li → PDF operatorlari (ikonkalarda faqat absolyut M L H V C Z ishlatilgan).
const iconOps = ({ paths, dx, dy }) =>
  paths
    .map((d) => {
      let x = 0
      let y = 0
      return [...d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)]
        .map(([, cmd, args]) => {
          const a = (args.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number)
          let out = ''
          if (cmd === 'Z') return 'h'
          if (cmd === 'H') a.forEach((v) => (out += `${f2((x = v) + dx)} ${f2(y + dy)} l `))
          else if (cmd === 'V') a.forEach((v) => (out += `${f2(x + dx)} ${f2((y = v) + dy)} l `))
          else {
            const step = cmd === 'C' ? 6 : 2
            for (let i = 0; i < a.length; i += step) {
              const p = a.slice(i, i + step)
              x = p[step - 2]
              y = p[step - 1]
              out += `${p.map((v, j) => f2(v + (j % 2 ? dy : dx))).join(' ')} ${cmd === 'C' ? 'c' : cmd === 'M' && !i ? 'm' : 'l'} `
            }
          }
          return out
        })
        .join(' ')
    })
    .join(' ')

const planBoxes = (root) => {
  const { box, lay } = createLayout(root, 1.75)
  return { box, geo: lay(null, false) }
}
// Doiralarda hamma bo'lim nomi tashqariga qarab yoziladi: varaq eng uzun nomga qarab kengayadi.
const planCircles = (root, font) => {
  const plan = createCircleLayout(root)
  const size = Math.min(14, plan.stepLen * 0.8)
  const label = (n) => (n.v === null ? n.name : `${n.name} · ${formatNumber(n.v)}`)
  const longest = Math.max(0, ...plan.base.filter((n) => n.kind === 'dept' && !n.ch.length).map((n) => font.measure(label(n))))
  const room = Math.min(longest, 46) * size + size
  const half = Math.max(plan.outer + plan.leafR + room, 300)
  return { ...plan, size, label, room, box: [-half, -half, half, half] }
}

export const createTreePdf = async ({ root, title, legend, date, circles = false }) => {
  const [regular, bold] = await Promise.all([loadFont(regularUrl), loadFont(boldUrl)])
  const plan = circles ? planCircles(root, bold) : planBoxes(root)
  const { box, geo } = plan
  const k = (PAGE_LONG - MARGIN * 2) / (box[2] - box[0])
  const treeH = (box[3] - box[1]) * k
  const pageW = PAGE_LONG
  const pageH = treeH + MARGIN * 2 + HEADER + FOOTER
  const ops = []
  const icons = Object.fromEntries(Object.entries(ICONS).map(([key, i]) => [key, iconOps(i)]))

  // Koordinatalar yuqori chapdan (ekrandagidek); matn yozilganda o'q qayta ag'dariladi.
  ops.push(`1 0 0 -1 0 ${f2(pageH)} cm 1 J 1 j`)
  const text = (font, s, x, y, size, color) =>
    ops.push(`BT ${rgb(color)} rg /${font === bold ? 'FB' : 'FR'} ${f2(size)} Tf 1 0 0 -1 ${f2(x)} ${f2(y + size * 0.35)} Tm <${font.encode(s)}> Tj ET`)
  // Aylana bo'ylab tashqariga qaragan yozuv; chap tomonda teskari bo'lib qolmaydi.
  const radialText = (s, x, y, gap, size, angle, color) => {
    const left = Math.cos(angle) < 0
    const a = left ? angle + Math.PI : angle
    const from = left ? gap + bold.measure(s) * size : gap
    const [cos, sin] = [Math.cos(a), Math.sin(a)]
    const tx = x + Math.cos(angle) * from - sin * size * 0.35
    const ty = y + Math.sin(angle) * from + cos * size * 0.35
    const m = [cos, sin, sin, -cos].map((v) => v.toFixed(4)).join(' ')
    ops.push(`BT ${rgb(color)} rg /FB ${f2(size)} Tf ${m} ${f2(tx)} ${f2(ty)} Tm <${bold.encode(s)}> Tj ET`)
  }
  const icon = (name, x, y, size, color) =>
    ops.push(`q ${rgb(color)} rg ${(size / 18).toFixed(4)} 0 0 ${(size / 18).toFixed(4)} ${f2(x)} ${f2(y - size / 2)} cm ${icons[name]} f Q`)
  const rect = (x, y, w, h, r, fill, stroke, line) => {
    const c = r * 0.4477
    const p = (...a) => a.map(f2).join(' ')
    ops.push(
      `${rgb(fill)} rg ${stroke ? `${rgb(stroke)} RG ${f2(line)} w` : ''} ${p(x + r, y)} m ${p(x + w - r, y)} l ${p(x + w - c, y, x + w, y + c, x + w, y + r)} c ${p(x + w, y + h - r)} l ${p(x + w, y + h - c, x + w - c, y + h, x + w - r, y + h)} c ${p(x + r, y + h)} l ${p(x + c, y + h, x, y + h - c, x, y + h - r)} c ${p(x, y + r)} l ${p(x, y + c, x + c, y, x + r, y)} c h ${stroke ? 'B' : 'f'}`
    )
  }
  const name = (n, x, y, w, h, max, center, color) => {
    const r = fitText(n.name, w, h, max, bold.measure, 'pdf|')
    if (!r) return
    const lh = r.size * 1.14
    const y0 = y + (h - r.lines.length * lh) / 2 + lh / 2
    r.lines.forEach((s, i) =>
      text(bold, s, center ? x + (w - bold.measure(s) * r.size) / 2 : x, y0 + i * lh, r.size, color)
    )
  }
  const stats = (n, x, y, size, maxW, center, color, iconColor) => {
    const parts = statsOf(n).map(([key, v]) => [key, formatNumber(v)])
    if (!parts.length) return
    const w = parts.reduce((s, [, v]) => s + 1.35 + bold.measure(v), 0) + (parts.length - 1) * 0.9
    const f = Math.min(size, maxW / w)
    let cx = center ? x - (w * f) / 2 : x
    parts.forEach(([key, v]) => {
      icon(key, cx, y, f * 1.12, iconColor)
      text(bold, v, cx + f * 1.35, y, f, color)
      cx += (1.35 + bold.measure(v) + 0.9) * f
    })
  }

  text(bold, title, MARGIN, MARGIN + 34, 58, COLOR.ink)
  text(regular, date, MARGIN, MARGIN + 92, 28, COLOR.sub)
  let lx = MARGIN
  legend.forEach(({ color, icon: key, label }) => {
    const y = pageH - MARGIN + 4
    if (color) rect(lx, y - 13, 26, 26, 6, COLOR[color])
    else icon(key, lx, y, 30, COLOR.sub)
    text(regular, label, lx + 40, y, 26, COLOR.sub)
    lx += 40 + regular.measure(label) * 26 + 54
  })

  const X = (v) => MARGIN + (v - box[0]) * k
  const Y = (v) => MARGIN + HEADER + (v - box[1]) * k
  const drawBoxes = () => {
    ops.push(`${rgb(COLOR.wire)} RG`)
    geo.forEach((o, n) => {
      if (!o.path) return
      const p = o.path
      let d = `${f2((n.kind === 'dept' ? 1.4 : 2.6) * k)} w ${f2(X(p[0]))} ${f2(Y(p[1]))} m`
      for (let i = 2; i < p.length; i += 2) {
        if (p[i] !== p[i - 2] || p[i + 1] !== p[i - 1]) d += ` ${f2(X(p[i]))} ${f2(Y(p[i + 1]))} l`
      }
      ops.push(`${d} S`)
    })
    geo.forEach((o, n) => {
      const w = o.w * k
      const h = o.h * k
      const x = X(o.x) - w / 2
      const y = Y(o.y) - h / 2
      if (n.kind === 'dept') {
        rect(x, y, w, h, 6 * k, COLOR.deptSoft, COLOR.deptLine, 0.9 * k)
        const num = n.v === null ? '' : formatNumber(n.v)
        const f = 11.5 * k
        const nw = num ? (bold.measure(num) + 1.3) * f : 0
        name(n, x + 8 * k, y + k, w - nw - 20 * k, h - 2 * k, 12.5 * k, false, COLOR.ink)
        if (num) {
          text(bold, num, x + w - 8 * k - bold.measure(num) * f, y + h / 2, f, COLOR.ink)
          icon('workers', x + w - 8 * k - nw, y + h / 2, f * 1.05, COLOR.dept)
        }
        return
      }
      const isRoot = n === root
      const head = isRoot || n.kind === 'branch'
      const pad = (head ? 16 : 11) * k
      const ink = isRoot ? COLOR.white : COLOR.ink
      if (isRoot) rect(x, y, w, h, 16 * k, COLOR.core)
      else rect(x, y, w, h, 13 * k, COLOR[`${n.kind}Soft`], COLOR[n.kind], 1.8 * k)
      name(n, x + pad, y + 6 * k, w - pad * 2, h * 0.56, (isRoot ? 38 : head ? 25 : 14.5) * k, head, ink)
      stats(n, head ? x + w / 2 : x + pad, y + h * (head ? 0.79 : 0.8), (isRoot ? 27 : head ? 19 : 13) * k, w - pad * 2, head, ink, isRoot ? COLOR.white : COLOR[n.kind])
    })
  }
  const disc = (n, r, fill, stroke, line) => rect(X(n.x) - r, Y(n.y) - r, r * 2, r * 2, r, fill, stroke, line)
  const drawCircles = () => {
    const { base, orgs, wires, stepLen, nest, leafR, small, size, room, label } = plan
    wires.forEach((n) => {
      const { path: p, lw } = geo.get(n)
      let d = `${rgb(COLOR[`${n.kind}Line`])} RG ${f2((n.kind === 'dept' ? Math.min(lw, stepLen * 0.45) : lw) * k)} w ${f2(X(p[0]))} ${f2(Y(p[1]))} m`
      // Nuqtalar orasi silliq egri chiziq: kattalashtirilganda burchaklar ko'rinmaydi.
      const at = (i, axis) => p[clamp(i, 0, p.length / 2 - 1) * 2 + axis]
      for (let i = 1; i < p.length / 2; i++) {
        const c = [0, 1].flatMap((axis) => [
          at(i - 1, axis) + (at(i, axis) - at(i - 2, axis)) / 6,
          at(i, axis) - (at(i + 1, axis) - at(i - 1, axis)) / 6
        ])
        d += ` ${[X(c[0]), Y(c[2]), X(c[1]), Y(c[3]), X(at(i, 0)), Y(at(i, 1))].map(f2).join(' ')} c`
      }
      ops.push(`${d} S`)
    })
    base.forEach((n) => {
      if (n.kind !== 'dept') return
      const o = geo.get(n)
      // Qo'shni nuqtalar ustma-ust tushmasin.
      const r = Math.min(leafR, stepLen * 0.42)
      disc(o, r * k, COLOR.dept)
      const s = label(n)
      const long = bold.measure(s)
      if (n.ch.length && small) {
        text(bold, s, X(o.x) + (r + size * 0.6) * k, Y(o.y), size * k, COLOR.ink)
        return
      }
      // Nom kesilmaydi: joyi tor bo'lsa, harfi kichrayadi.
      const fit = Math.min(size, (n.ch.length ? nest - leafR * 2.4 : room - size) / long)
      radialText(s, X(o.x), Y(o.y), (r + size * 0.45) * k, fit * k, o.A, COLOR.ink)
    })
    // Korxona nomi va sonlari doiraning ichida.
    orgs.forEach((n) => {
      const o = geo.get(n)
      const r = o.r * k
      const isRoot = n === root
      if (isRoot) disc(o, r, COLOR.core)
      else disc(o, r, COLOR[`${n.kind}Soft`], COLOR[n.kind], Math.min(4, r * 0.07))
      const ink = isRoot ? COLOR.white : COLOR.ink
      name(n, X(o.x) - r * 0.78, Y(o.y) - r * 0.6, r * 1.56, r * 0.82, r * 0.24, true, ink)
      stats(n, X(o.x), Y(o.y) + r * 0.44, r * 0.17, r * 1.4, true, ink, isRoot ? COLOR.white : COLOR[n.kind])
    })
  }
  if (circles) drawCircles()
  else drawBoxes()

  const doc = await PDFDocument.create()
  doc.setTitle(title)
  const page = doc.addPage([pageW, pageH])
  const { context } = doc
  page.node.set(PDFName.of('Contents'), context.register(context.flateStream(ops.join('\n'))))
  page.node.set(
    PDFName.of('Resources'),
    context.obj({ Font: { FR: embedFont(doc, regular, 'NotoSansSub'), FB: embedFont(doc, bold, 'NotoSansSub-Bold') } })
  )
  return doc.save()
}
