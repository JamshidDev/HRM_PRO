// Jadval ko'rinishidagi daraxtlar uchun «tortma» animatsiyasi (Plan va Fakt, Yuklash manbasi cheklovi).
// Ochilganda: pastdagi qatorlar eski joyidan silliq pastga suriladi va ostidan yangi qatorlar ochiladi.
// Yopilganda: pastdagi qatorlar tugun qatorlari ustidan yuqoriga suriladi, so'ng tugun yopiladi.
// Surilayotgan qatorlar qattiq fonli va ustda turadi — matnlar bir-birining ustiga chiqmaydi.
// Qator chuqurligi `data-tree-depth` atributida: tugun ichidagi qatorlar = keyingi, chuqurligi kattaroq qatorlar.
// «Kamroq harakat» sozlamasida animatsiya yo'q.
import { nextTick } from 'vue'

const DURATION = 240
const EASING = 'cubic-bezier(0.2, 0, 0, 1)'
const MAX_ROWS = 120 // juda uzun ro'yxatda faqat ekrandagi qism siljiydi

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const depthOf = (el) => Number(el?.dataset?.treeDepth ?? -1)
const rowOf = (target) => target?.closest?.('tr') ?? null

// Tugun ichidagi qatorlar va undan keyingi (pastdagi) qatorlar
const splitAfter = (rowEl) => {
  const depth = depthOf(rowEl)
  const branch = []
  let n = rowEl.nextElementSibling
  for (; n && depthOf(n) > depth; n = n.nextElementSibling) branch.push(n)
  const below = []
  for (; n && below.length < MAX_ROWS; n = n.nextElementSibling) below.push(n)
  return { branch, below }
}

// Surilayotgan qator: ustda, qattiq fonli (kataklari shaffof bo'lsa ham)
const lift = (tr) => {
  tr.style.position = 'relative'
  tr.style.zIndex = '1'
  tr.style.backgroundColor = 'var(--surface-section)'
}
const drop = (tr) => {
  tr.style.position = ''
  tr.style.zIndex = ''
  tr.style.backgroundColor = ''
}

let busy = false

/** Tugunni ochish: `open()` holatni o'zgartiradi, qolganini shu funksiya animatsiya qiladi. */
export async function expandBranch(target, open) {
  const rowEl = rowOf(target)
  // Animatsiya davomida yana bosilsa — animatsiyasiz bajariladi (bosish yo'qolmasin)
  if (busy || !rowEl || reduceMotion()) return open()
  const { below } = splitAfter(rowEl)
  const tops = new Map(below.map((tr) => [tr, tr.getBoundingClientRect().top]))

  open()
  await nextTick()
  if (!rowEl.isConnected) return

  const { branch } = splitAfter(rowEl)
  busy = true
  branch.forEach((tr) => tr.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURATION, easing: 'ease-out' }))
  const anims = []
  tops.forEach((top, tr) => {
    if (!tr.isConnected) return
    const dy = top - tr.getBoundingClientRect().top
    if (Math.abs(dy) < 1) return
    lift(tr)
    const a = tr.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], {
      duration: DURATION,
      easing: EASING
    })
    a.onfinish = a.oncancel = () => drop(tr)
    anims.push(a)
  })
  setTimeout(() => (busy = false), DURATION)
}

/** Tugunni yopish: animatsiya tugagach `close()` chaqiriladi. */
export function collapseBranch(target, close) {
  const rowEl = rowOf(target)
  if (busy || !rowEl || reduceMotion()) return close()
  const { branch, below } = splitAfter(rowEl)
  if (!branch.length) return close()

  const first = branch[0].getBoundingClientRect().top
  const last = branch[branch.length - 1].getBoundingClientRect().bottom
  const h = last - first
  busy = true

  const anims = branch.map((tr) =>
    tr.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DURATION, easing: 'ease-in', fill: 'forwards' })
  )
  below.forEach((tr) => {
    lift(tr)
    anims.push(
      tr.animate([{ transform: 'none' }, { transform: `translateY(${-h}px)` }], {
        duration: DURATION,
        easing: EASING,
        fill: 'forwards'
      })
    )
  })

  setTimeout(async () => {
    close()
    await nextTick()
    // Qatorlar endi o'z joyida (surilgan joy = yangi joy) — animatsiyalarni olib tashlaymiz, sakrash bo'lmaydi
    anims.forEach((a) => a.cancel())
    below.forEach(drop)
    busy = false
  }, DURATION)
}
