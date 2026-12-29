// Gapirayotganda yozilib boradigan matn: yozilgan ovoz qisqa oraliqda matnga aylantiriladi.
// Bu faqat ko'rsatish uchun — savol gap tugagach butun yozuvdan qayta tanilib yuboriladi.
export const MIN_GAP_MS = 700 // ikki so'rov orasi (javob sekin bo'lsa — uzayadi)
export const MIN_S = 0.5 // bundan qisqa bo'lakda so'z bo'lmaydi
export const CUT_S = 8 // uzun gap: jimlikda tanilgan qismi muzlatiladi, qayta yuborilmaydi
export const FORCE_S = 16
export const MAX_FAILS = 2 // server bu yo'lni bilmasa — jonli matnsiz davom etiladi

export const createLiveText = ({ send, onText, clock = () => performance.now() }) => {
  let session = 0
  let done = ''
  let from = 0
  let busy = false
  let nextAt = 0
  let fails = 0
  const join = (a, b) => [a, b].filter(Boolean).join(' ')

  return {
    reset() {
      session++
      done = ''
      from = 0
      busy = false
      nextAt = 0
      onText('')
    },
    // Har kadrda chaqiriladi. chunks — shu gapning hamma bo'laklari, chunkS — bitta bo'lak uzunligi (s).
    async tick(chunks, chunkS, now, quiet) {
      if (busy || fails >= MAX_FAILS || now < nextAt) return
      const to = chunks.length
      const len = (to - from) * chunkS
      if (len < MIN_S) return
      busy = true
      const mine = session
      let text = null
      try {
        text = await send(chunks.slice(from, to))
        fails = 0
      } catch {
        fails++
      }
      if (mine !== session) return // gap tugagan yoki yangisi boshlangan
      busy = false
      const end = clock()
      nextAt = end + Math.max(MIN_GAP_MS, end - now)
      if (text === null) return
      const all = join(done, text.trim())
      if (all) onText(all)
      if ((len > CUT_S && quiet) || len > FORCE_S) {
        done = all
        from = to
      }
    }
  }
}
