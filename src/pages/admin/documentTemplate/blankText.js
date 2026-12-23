// Blanka matnlarining joylashuvi — BITTA hisob: oynadagi ko'rinish (`BlankPreview.vue`) ham, saqlanadigan PNG
// (`blankRender.js`) ham shundan oladi, shuning uchun qatorlar doim bir xil bo'linadi.
// Qisqa matn eng katta o'lchamda; uzun matn sig'maguncha keyingi (kichikroq / ko'proq qatorli) bosqich olinadi.
import { BLANK_LAYOUT as spec } from './blankLayouts.js'

export const BLANK_FONT = "'BlankPoppins', 'Poppins', sans-serif"

// Bosqichlar: [shrift, satr balandligi, ko'pi bilan qator]. Sarlavha 20px dan (Figma), korxona nomi 17px dan
// boshlanadi (maketdagi 14px A4 varaqda juda mayda ko'rindi).
const STEPS = {
  title: [
    [20, 29, 1],
    [18, 26, 1],
    [16, 23, 1],
    [14, 16, 2],
    [12, 14, 2],
    [10, 12, 2]
  ],
  subtitle: [
    [17, 20, 1],
    [16, 17, 2],
    [15, 16, 2],
    [14, 15, 2],
    [13, 14, 3],
    [12, 13, 3],
    [11, 12, 3],
    [10, 11, 4],
    [9, 10, 4]
  ]
}

// Pastki matn tubi: bir qatorli — maketdagi joyida, ko'p qatorli — chiziqqa (y = 80) tegmaydigan qilib yuqoriga o'sadi.
const SUBTITLE_BOTTOM = { one: 72, many: 78 }
// Bir qatorli sarlavha satri ichida bo'sh joy ko'p — maketda pastki matn ustiga 2px kiradi.
const TITLE_OVERLAP = 2

let ctx = null
const measurer = () => (ctx ??= document.createElement('canvas').getContext('2d'))

export const blankFontOf = (weight, size) => `${weight} ${size}px ${BLANK_FONT}`

// So'z bo'yicha ko'chiradi; `fits: false` — bitta so'zning o'zi eniga sig'madi (harf bo'yicha bo'linadi).
const wrap = (text, maxWidth) => {
  const c = measurer()
  const wide = (s) => c.measureText(s).width > maxWidth
  const lines = []
  let line = ''
  let fits = true
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (!wide(next)) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const ch of word) {
      if (line && wide(line + ch)) {
        lines.push(line)
        line = ch
        fits = false
      } else line += ch
    }
  }
  if (line) lines.push(line)
  return { lines, fits }
}

// Qatorlarni tenglashtiradi: oxirgi qatorda bitta so'z yolg'iz qolmasin (qatorlar soni o'zgarmaydi).
const balance = (text, best, maxWidth) => {
  if (best.lines.length < 2 || !best.fits) return best.lines
  let lines = best.lines
  for (let w = maxWidth - 6; w > maxWidth / 2; w -= 6) {
    const next = wrap(text, w)
    if (!next.fits || next.lines.length !== lines.length) break
    lines = next.lines
  }
  return lines
}

const fitPart = (part, raw) => {
  const text = (raw ?? '').trim().toUpperCase()
  const { width, weight, center } = spec[part]
  let result = null
  for (const [fontSize, lineHeight, max] of STEPS[part]) {
    measurer().font = blankFontOf(weight, fontSize)
    const res = wrap(text, width)
    const fits = res.fits && res.lines.length <= max
    result = {
      center,
      width,
      weight,
      fontSize,
      lineHeight,
      fits,
      lines: fits ? balance(text, res, width) : res.lines.slice(0, max)
    }
    if (fits) break
  }
  return { ...result, height: result.lineHeight * Math.max(1, result.lines.length) }
}

/** Shrift yuklanmasdan o'lchansa natija noto'g'ri bo'ladi — hisobdan oldin kutiladi. */
export const loadBlankFonts = () =>
  Promise.all(
    ['title', 'subtitle'].map((p) => document.fonts?.load(blankFontOf(spec[p].weight, STEPS[p][0][0]), 'Aʻ‘’“”'))
  )

/** `{ title, subtitle }` → har biri uchun `{ top, height, center, width, weight, fontSize, lineHeight, lines[], fits }`. */
export const layoutBlankText = ({ title, subtitle }) => {
  const s = fitPart('subtitle', subtitle)
  const h = fitPart('title', title)
  s.top = (s.lines.length > 1 ? SUBTITLE_BOTTOM.many : SUBTITLE_BOTTOM.one) - s.height
  h.top = s.top - h.height + (h.lines.length > 1 ? 0 : TITLE_OVERLAP)
  return { title: h, subtitle: s }
}
