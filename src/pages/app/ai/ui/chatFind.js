// Ochiq suhbat ichida qidirish. Topilgan joylar CSS Custom Highlight bilan bo'yaladi: xabar HTML'iga
// tegilmaydi. Eski brauzerda bo'yoq bo'lmaydi, sanoq va o'tish baribir ishlaydi.
const ALL = 'ai-find'
const CURRENT = 'ai-find-current'

// Aida eski lotinda yozadi (o', sh), interfeys yangi alifboda (ö, ş): ikkalasi bir xil topilsin.
// Apostrof hisobga olinmaydi: «yoq» deb yozilsa ham «yo'q» topiladi.
const LETTERS = { ş: 'sh', ç: 'ch', ö: 'o', ğ: 'g' }
const APOSTROPHES = /['ʻʼ‘’`´]/
const BLOCKS = 'p, li, td, th, dt, dd, h1, h2, h3, h4, h5, h6, pre, blockquote, button, div'

const foldChar = (char) => {
  if (APOSTROPHES.test(char)) return ''
  const lower = char.toLowerCase()
  return LETTERS[lower] || lower
}
export const fold = (text) => [...text].map(foldChar).join('').replace(/\s+/g, ' ')

// Matnni bitta qatorga yig'adi va har belgining qaysi tugundan kelganini eslab qoladi:
// so'z qalin yoki alohida bo'lak ichida bo'linib qolsa ham topiladi.
const readText = (root) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let text = ''
  const map = []
  let block = null
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (node.nodeType === Node.ELEMENT_NODE) {
      // Yangi qator so'zlarni ajratadi.
      if (node.tagName === 'BR' && !text.endsWith(' ')) {
        text += ' '
        map.push([node.parentNode, [...node.parentNode.childNodes].indexOf(node)])
      }
      continue
    }
    const parent = node.parentElement?.closest(BLOCKS)
    // Boshqa katak yoki qator: oradan so'z o'tib ketmasin.
    if (block && parent !== block) {
      text += '\n'
      map.push(null)
    }
    block = parent
    for (let i = 0; i < node.data.length; i++) {
      const isSpace = /\s/.test(node.data[i])
      if (isSpace && text.endsWith(' ')) continue
      const folded = isSpace ? ' ' : foldChar(node.data[i])
      for (const char of folded) {
        text += char
        map.push([node, i])
      }
    }
  }
  return { text, map }
}

export const findRanges = (container, query) => {
  const needle = fold(query.trim())
  if (!container || !needle) return []
  const ranges = []
  container.querySelectorAll('[data-find]').forEach((root) => {
    const { text, map } = readText(root)
    let from = text.indexOf(needle)
    while (from !== -1) {
      const start = map[from]
      const end = map[from + needle.length - 1]
      const range = document.createRange()
      range.setStart(start[0], start[1])
      range.setEnd(end[0], end[1] + 1)
      // Ekranda yo'q (yashirilgan) matn sanalmaydi.
      if (range.getClientRects().length) ranges.push(range)
      from = text.indexOf(needle, from + needle.length)
    }
  })
  return ranges
}

export const paint = (ranges, index) => {
  if (!window.CSS?.highlights || !window.Highlight) return
  CSS.highlights.set(ALL, new Highlight(...ranges.filter((_, i) => i !== index)))
  CSS.highlights.set(CURRENT, new Highlight(...(ranges[index] ? [ranges[index]] : [])))
}

export const clearPaint = () => {
  window.CSS?.highlights?.delete(ALL)
  window.CSS?.highlights?.delete(CURRENT)
}
