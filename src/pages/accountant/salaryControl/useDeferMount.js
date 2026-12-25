import { ref, onMounted } from 'vue'

// Tab almashishda "qotish"ni kamaytirish: og'ir tab (grafiklar + katta jadvallar +
// naive-ui tooltip o'lchovi) BIRINCHI ochilganда butun render click→paint yo'lида
// sinxron bajarilib, interaksiyani ~120ms bloklaydi. Bu composable birinchi mount'da
// `ready`ни bir-ikki kadr kechiktiradi: tab DARHOL skeleton bilan ochiladi, og'ir render
// keyingi kadrда (interaksiyadan tashqarida) bo'ladi → almashish "darhol" seziladi.
//
// keep-alive bilan: faqat BIRINCHI tashrifда qisqa skeleton; qayta tashrifда komponent
// allaqachon mount bo'lgan (`ready` true) — flash yo'q, darhol ko'rinadi.
//
// Ishlatish:
//   const { ready } = useDeferMount()
//   <ScSkeleton v-if="store.dashboardLoading || !ready" ... />
//   <template v-else> ...og'ir kontent... </template>
export function useDeferMount() {
  const ready = ref(false)
  onMounted(() => {
    // Ikki rAF — orada bitta paint kafolatlanadi (skeleton ko'rinadi), so'ng og'ir render.
    requestAnimationFrame(() => requestAnimationFrame(() => (ready.value = true)))
  })
  return { ready }
}
