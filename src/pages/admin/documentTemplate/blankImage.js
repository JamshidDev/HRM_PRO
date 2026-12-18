// Tayyor blanka rasmi: foydalanuvchi yuklagan rasmni standart blanka o'lchamiga moslaydi.
// 1) Shaffof joylar oq bilan to'ldiriladi.
// 2) Atrofdagi bo'sh (oq) chekka kesiladi.
// 3) Blanka nisbatiga (654×87) markazda, `contain` bilan joylanadi → PNG (hujjatda tiniq bo'lishi uchun 3x).
import { BLANK_LAYOUT } from './blankLayouts.js'

const SCALE = 3
const OUT_W = BLANK_LAYOUT.width * SCALE
const OUT_H = BLANK_LAYOUT.height * SCALE
const RATIO = BLANK_LAYOUT.width / BLANK_LAYOUT.height
// Oqqa yaqin piksel — kesishda bo'sh joy hisoblanadi.
const WHITE_MIN = 245
// Fon tekshiruvi uchun — biroz kul rang (skaner, JPG) ham oq hisoblanadi.
const BG_WHITE_MIN = 230
// Oq piksellar ulushi shundan kam bo'lmasa — fon oq (blankada matn / chiziq odatda 20–35% joy oladi).
const BG_WHITE_SHARE = 0.5
// Nisbat shuncha (ulush) farq qilsa — chetlari oq bilan to'ldiriladi, foydalanuvchiga aytiladi.
const RATIO_TOLERANCE = 0.2

export const BLANK_IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp'
// Blanka — tekis ranglar: 1962 px enli PNG odatda 100–400 KB. 1 MB yetarli (tayyor PNG baribir qayta chiziladi).
export const BLANK_IMAGE_MAX_MB = 1
export const BLANK_IMAGE_OUT = { width: OUT_W, height: OUT_H }
// Saqlanadigan fayl shundan oshmaydi (yuklangan rasm 1 MB bo'lsa ham). Toza blanka PNG'da odatda 50–150 KB.
export const BLANK_SAVE_MAX_KB = 200
const SAVE_MAX = BLANK_SAVE_MAX_KB * 1024

/* Tayyor blanka (canvas) → saqlanadigan fayl ≤ 200 KB. Avval PNG (tiniq, yo'qotishsiz); kattaroq chiqsa
   (shovqinli JPG / skaner) — oq fonli JPG, sifat 0.92 dan pasaytirib boriladi. Fon oq bo'lgani uchun farq ko'rinmaydi. */
export const encodeBlank = async (canvas) => {
  const toBlob = (type, q) => new Promise((r) => canvas.toBlob(r, type, q))
  const png = await toBlob('image/png')
  if (png && png.size <= SAVE_MAX) return png
  let jpg = null
  for (const q of [0.92, 0.86, 0.8, 0.72, 0.64, 0.56]) {
    jpg = await toBlob('image/jpeg', q)
    if (jpg && jpg.size <= SAVE_MAX) return jpg
  }
  // Juda kam uchraydi: eng past sifatdagisi ham katta bo'lsa — shuni qaytaramiz (baribir eng kichigi)
  if (!jpg && !png) throw new Error('image')
  return jpg ?? png
}

/** Saqlanadigan fayl nomi turiga qarab (blank.png / blank.jpg). */
export const blankFile = (blob) =>
  new File([blob], blob.type === 'image/jpeg' ? 'blank.jpg' : 'blank.png', { type: blob.type || 'image/png' })

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ img, url })
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image'))
    }
    img.src = url
  })

export const prepareBlankImage = async (file) => {
  const { img, url } = await loadImage(file)
  try {
    const nw = img.naturalWidth
    const nh = img.naturalHeight
    if (!nw || !nh) throw new Error('image')
    // Juda katta rasmni avval kichraytiramiz — ishlov tez bo'lsin.
    const k = Math.min(1, 4000 / Math.max(nw, nh))
    const w = Math.max(1, Math.round(nw * k))
    const h = Math.max(1, Math.round(nh * k))

    const src = document.createElement('canvas')
    src.width = w
    src.height = h
    const ctx = src.getContext('2d', { willReadFrequently: true })
    // 1) shaffof joy → oq
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, 0, 0, w, h)
    const d = ctx.getImageData(0, 0, w, h).data

    // Fon oqmi: rasmning ko'p qismi oqqa yaqin bo'lsa — fon oq. Chekkalarga qaralmaydi: blankaning
    // ko'k chizig'i o'ng va pastki chekkagacha boradi, chekka bo'yicha tekshiruv oq fonni ham «rangli» derdi.
    // Shaffof joylar allaqachon oq qilingan, shuning uchun shaffof fon ham «oq» hisoblanadi.
    let white = 0
    let total = 0
    for (let i = 0; i < d.length; i += 16) {
      total++
      if (d[i] >= BG_WHITE_MIN && d[i + 1] >= BG_WHITE_MIN && d[i + 2] >= BG_WHITE_MIN) white++
    }
    const bgWhite = white / total >= BG_WHITE_SHARE

    // 2) atrofdagi oq joyni kesish
    let minX = w
    let minY = h
    let maxX = -1
    let maxY = -1
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        if (d[i] < WHITE_MIN || d[i + 1] < WHITE_MIN || d[i + 2] < WHITE_MIN) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    // Rasm butunlay oq — bo'sh blanka
    if (maxX < 0) throw new Error('empty')
    const cw = maxX - minX + 1
    const ch = maxY - minY + 1

    // 3) blanka nisbatiga joylash (contain, markaz)
    const out = document.createElement('canvas')
    out.width = OUT_W
    out.height = OUT_H
    const o = out.getContext('2d')
    o.fillStyle = '#fff'
    o.fillRect(0, 0, OUT_W, OUT_H)
    const s = Math.min(OUT_W / cw, OUT_H / ch)
    const dw = cw * s
    const dh = ch * s
    o.imageSmoothingQuality = 'high'
    o.drawImage(src, minX, minY, cw, ch, (OUT_W - dw) / 2, (OUT_H - dh) / 2, dw, dh)

    const blob = await encodeBlank(out)
    const srcWidth = Math.round(cw / k)
    return {
      blob,
      url: URL.createObjectURL(blob),
      name: file.name,
      size: file.size,
      // Kesilgandan keyingi asl o'lcham (px)
      width: srcWidth,
      height: Math.round(ch / k),
      trimmed: cw < w || ch < h,
      type: file.type,
      // Nisbat (eni / bo'yi): asl yoki kesilganidan standartga yaqinrog'i — foydalanuvchiga shu ko'rsatiladi
      ratio: [cw / ch, w / h].sort((a, b) => Math.abs(a - RATIO) - Math.abs(b - RATIO))[0],
      bgWhite,
      // Asl rasm yoki chekkasi kesilgani blanka nisbatiga yaqin bo'lsa — to'g'ri (oq chekka blanka dizaynining
      // bir qismi bo'lishi mumkin: kesilgach nisbat cho'ziladi, lekin rasm baribir to'g'ri).
      ratioOff: [cw / ch, w / h].every((r) => Math.abs(r - RATIO) / RATIO > RATIO_TOLERANCE)
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
