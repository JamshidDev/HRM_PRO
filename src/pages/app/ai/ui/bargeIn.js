// Aida gapirayotganda foydalanuvchi gapira boshlasa — aniqlash (ovozli rejim).
// Karnaydan qaytgan tovush mikrofonga ham tushadi (aks-sado bostirilgan bo'lsa ham qoldiq qoladi):
// shuning uchun chegara qat'iy emas, gapirish davomidagi odatdagi darajadan sezilarli baland bo'lishi kerak.
export const MIN_RMS = 0.035
export const RATIO = 2.2 // odatdagi qoldiqdan necha marta baland
export const HOLD_MS = 220 // qisqa "tiq" yoki yo'tal emas, gap bo'lsin
export const WARMUP_MS = 350 // boshida qoldiq darajasi o'rganiladi

export const createBargeIn = () => {
  let start = 0
  let floor = 0
  let loudSince = 0
  let lastLoud = 0
  return {
    reset() {
      start = 0
      floor = 0
      loudSince = 0
      lastLoud = 0
    },
    // Har kadrda chaqiriladi; foydalanuvchi gapira boshlagan bo'lsa true.
    push(level, now) {
      if (!start) start = now
      if (now - start < WARMUP_MS) {
        floor = Math.max(floor, level)
        return false
      }
      const loud = level > Math.max(MIN_RMS, floor * RATIO)
      if (loud) {
        if (!loudSince) loudSince = now
        lastLoud = now
        return now - loudSince >= HOLD_MS
      }
      if (loudSince && now - lastLoud > 120) loudSince = 0
      if (!loudSince) floor = floor * 0.98 + level * 0.02
      return false
    }
  }
}
