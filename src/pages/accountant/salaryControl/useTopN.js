import { ref, computed } from 'vue'

// Top / reyting ro'yxatlari uchun umumiy "nechta ko'rsatish" (top N) tanlovi.
// Qat'iy CHEGARA (cap) bilan — cheksiz «Barchasi» YO'Q: butun ro'yxatni (minglab
// xodim) render qilish sahifani sekinlashtiradi. Shuning uchun eng katta variant
// TOP_MAX bilan cheklangan. Default 15 (avvalgi xulq saqlanadi).
export const TOP_MAX = 100
const TOP_VALUES = [10, 15, 20, 50, TOP_MAX]

export function useTopN(def = 15) {
  const topN = ref(def)
  const topOptions = TOP_VALUES.map((v) => ({ label: String(v), value: v }))
  // Amaldagi chegara — doim son (cap ichida), hech qachon butun ro'yxat emas.
  const topLimit = computed(() => {
    const n = Number(topN.value) || def
    return Math.min(n, TOP_MAX)
  })
  return { topN, topOptions, topLimit }
}
