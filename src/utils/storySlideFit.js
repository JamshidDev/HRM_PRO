// Story slaydi vebda qanday joylashadi — backend maydonisiz, rasmning O'Z O'LCHAMI orqali (DAS-20579).
//
// Admin yuklashda tanlaydi, frontend rasmni aniq o'lchamga keltirib yuboradi:
//   'design' — Figma «Stories Mobile» foni → aniq 804×1748 (402×874 ning 2x). Vebda telefon maketdagi joyga suriladi.
//   'full'   — oddiy rasm → eni aniq 1080 px (nisbati saqlanadi). Vebda kartani chetdan-chetga to'ldiradi.
// Mobil ilovaga ta'siri yo'q (u rasmni har doim to'liq ekranda ko'rsatadi).

export const STORY_DESIGN_SIZE = { w: 804, h: 1748 }
export const STORY_FULL_WIDTH = 1080

const DESIGN_RATIO = 402 / 874
const CARD_RATIO = 450 / 663

/** Figma eksporti: 402×874 ning aniq 1x / 2x / 3x. */
export const isFigmaSize = (w, h) => [1, 2, 3].some((k) => w === 402 * k && h === 874 * k)

/**
 * O'lchamdan joylashuv: 'design' | 'full' | 'cover' | 'wide'.
 * 'cover' / 'wide' — tanlovsiz yuklangan eski rasmlar (qirqilgan telefon, kvadrat banner) avvalgidek.
 */
export const detectStoryFit = (w, h) => {
  if (!w || !h) return 'cover'
  if (isFigmaSize(w, h)) return 'design'
  if (w === STORY_FULL_WIDTH) return 'full'
  const r = w / h
  // Maket shakliga yaqin, lekin Figma o'lchami emas — telefon ekranidagi oddiy rasm (9:19.5) → to'liq.
  if (Math.abs(r - DESIGN_RATIO) / DESIGN_RATIO < 0.03) return 'full'
  return r > CARD_RATIO ? 'wide' : 'cover'
}

/** Yangi rasm uchun boshlang'ich tanlov: aniq Figma o'lchami → 'design', qolgani → 'full'. Video → null. */
export async function guessUploadFit(file) {
  if (!file?.type?.startsWith('image/')) return null
  try {
    const { img, url } = await loadImage(file)
    URL.revokeObjectURL(url)
    return isFigmaSize(img.naturalWidth, img.naturalHeight) ? 'design' : 'full'
  } catch {
    return 'full'
  }
}

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ img, url })
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image load failed'))
    }
    img.src = url
  })

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality))

/**
 * Rasmni tanlangan joylashuv o'lchamiga keltiradi (WEBP, sig'masa sifat pasayadi). Video / rasm bo'lmasa — o'zi.
 * `design` da shakli boshqacha rasm markazdan qirqiladi (cover), `full` da nisbati saqlanadi.
 */
export async function prepareStorySlide(file, fit, maxBytes) {
  if (!file?.type?.startsWith('image/')) return file
  const { img, url } = await loadImage(file)
  try {
    const sw = img.naturalWidth
    const sh = img.naturalHeight
    let w, h, sx, sy, cw, ch
    if (fit === 'design') {
      ;({ w, h } = STORY_DESIGN_SIZE)
      const scale = Math.max(w / sw, h / sh)
      cw = w / scale
      ch = h / scale
      sx = (sw - cw) / 2
      sy = (sh - ch) / 2
    } else {
      w = STORY_FULL_WIDTH
      h = Math.round((sh * w) / sw)
      sx = 0
      sy = 0
      cw = sw
      ch = sh
    }
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, sx, sy, cw, ch, 0, 0, w, h)

    let blob = null
    for (const q of [0.9, 0.8, 0.7, 0.6, 0.5]) {
      blob = await toBlob(canvas, 'image/webp', q)
      // Brauzer WEBP yasay olmasa — JPEG (o'lcham baribir saqlanadi).
      if (blob && blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', q)
      if (!maxBytes || (blob && blob.size <= maxBytes)) break
    }
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
    const name = `${(file.name || 'story').replace(/\.[^.]+$/, '')}.${ext}`
    return new File([blob], name, { type: blob.type, lastModified: Date.now() })
  } finally {
    URL.revokeObjectURL(url)
  }
}
