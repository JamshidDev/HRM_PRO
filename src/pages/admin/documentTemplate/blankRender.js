// Matnli blankani tayyor PNG ga chizadi (DAS-20328): backend shrift bilan ishlamaydi, buyruqdagi `${photo}` ga
// aynan shu PNG qo'yiladi. O'lcham va joylashuv `BlankPreview.vue` bilan bir xil manbadan (`BLANK_LAYOUT`), 3x:
// 654×87 → 1962×261. Matn CSS'dagidek: katta harf, markazda, Poppins 800/700, #2F72B9, satr balandligi ichida
// vertikal markazda (half-leading), sarlavha 1 qator, korxona nomi ko'pi bilan 2 qator (so'z bo'yicha ko'chadi).
import logoUrl from '@/assets/images/blank/logo.png'
import lineUrl from '@/assets/images/blank/lineSmall.svg?url'
import shapeUrl from '@/assets/images/blank/shapeSmall.svg?url'
import { encodeBlank } from './blankImage.js'
import { BLANK_LAYOUT as spec } from './blankLayouts.js'

export const BLANK_PNG_SCALE = 3
export const BLANK_PNG_SIZE = { width: spec.width * BLANK_PNG_SCALE, height: spec.height * BLANK_PNG_SCALE }

const TEXT_COLOR = '#2f72b9'
const FONT_FAMILY = "'BlankPoppins', 'Poppins', sans-serif"

const loadImg = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`blank asset: ${src}`))
    img.src = src
  })

const fontOf = (box) => `${box.weight} ${box.fontSize}px ${FONT_FAMILY}`

// CSS `word-break: break-word` ga yaqin: so'z bo'yicha ko'chiradi, sig'magan uzun so'zni harf bo'yicha bo'ladi.
const wrapLines = (ctx, text, maxWidth) => {
  const words = text.split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  const pushLongWord = (word) => {
    let part = ''
    for (const ch of word) {
      if (ctx.measureText(part + ch).width > maxWidth && part) {
        lines.push(part)
        part = ch
      } else part += ch
    }
    return part
  }
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ctx.measureText(word).width > maxWidth ? pushLongWord(word) : word
  }
  if (line) lines.push(line)
  return lines
}

const drawText = (ctx, text, box) => {
  const value = (text ?? '').trim().toUpperCase()
  if (!value) return
  ctx.font = fontOf(box)
  ctx.fillStyle = TEXT_COLOR
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  // Bir qatorli — CSS'dagi `nowrap`; ko'p qatorli — so'z bo'yicha, `lines` dan oshgani kesiladi (overflow: hidden).
  const lines = box.lines === 1 ? [value] : wrapLines(ctx, value, box.width).slice(0, box.lines)
  const m = ctx.measureText('ÁŌgyÜ')
  const ascent = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent
  const descent = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent
  // Satr balandligi ichida yuqori/pastki bo'sh joy teng (CSS half-leading). Chrome yarim farqni pastga yaxlitlaydi —
  // brauzerda o'lchab tekshirildi (14/15: baseline 12, 20/29: 21), aks holda matn oynadagidan ~0,5px pastda chiqadi.
  const baselineOffset = Math.floor((box.lineHeight - (ascent + descent)) / 2) + ascent
  const left = box.center - box.width / 2
  ctx.save()
  ctx.beginPath()
  ctx.rect(left, box.top, box.width, box.lineHeight * box.lines)
  ctx.clip()
  lines.forEach((line, i) => ctx.fillText(line, box.center, box.top + i * box.lineHeight + baselineOffset))
  ctx.restore()
}

// `object-fit: cover` — logo qutini to'ldiradi, ortiqchasi markazdan kesiladi.
const drawCover = (ctx, img, box) => {
  const s = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight)
  const sw = box.width / s
  const sh = box.height / s
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, box.left, box.top, box.width, box.height)
}

/** `{ title, subtitle }` → PNG Blob (1962×261, oq fon). */
export async function renderBlankPng({ title, subtitle }) {
  // Shrift yuklanmasdan chizilsa — zaxira shrift bilan chiqadi.
  await Promise.all([
    document.fonts?.load(fontOf(spec.title), title || 'A'),
    document.fonts?.load(fontOf(spec.subtitle), subtitle || 'A')
  ])
  const [logo, line, shape] = await Promise.all([loadImg(logoUrl), loadImg(lineUrl), loadImg(shapeUrl)])

  const canvas = document.createElement('canvas')
  canvas.width = BLANK_PNG_SIZE.width
  canvas.height = BLANK_PNG_SIZE.height
  const ctx = canvas.getContext('2d')
  ctx.scale(BLANK_PNG_SCALE, BLANK_PNG_SCALE)
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, spec.width, spec.height)

  // Tartib `BlankPreview.vue` dagidek: chiziq, shakl, logo, matnlar.
  ctx.drawImage(line, spec.line.left, spec.line.top, spec.line.width, spec.line.height)
  ctx.drawImage(shape, spec.shape.left, spec.shape.top, spec.shape.width, spec.shape.height)
  drawCover(ctx, logo, spec.logo)
  drawText(ctx, title, spec.title)
  drawText(ctx, subtitle, spec.subtitle)

  // ≤ 200 KB (matnli blanka PNG'da ~100 KB — odatda PNG qoladi)
  return encodeBlank(canvas)
}
