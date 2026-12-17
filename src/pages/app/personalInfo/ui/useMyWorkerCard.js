// Kabinet «Shaxsiy kartochka»: o'z kartochkasi `GET /v1/user/worker-card` dan olinib `componentStore.workerPreview` ga qo'yiladi.
import { useAccountStore, useComponentStore } from '@/store/modules/index.js'

const loading = ref(false)
// true — kartochka yuklandi; false — topilmadi
const ready = ref(false)

export const useMyWorkerCard = () => {
  const accStore = useAccountStore()
  const compStore = useComponentStore()

  // Qaytadi: true — kartochka olindi. Yangilashda eski ma'lumot joyida qoladi (sahifa sakramaydi).
  const load = async () => {
    const ownId = accStore.account?.worker?.id
    if (!ownId || loading.value) return false
    // HR oynasida boshqa xodim ochilgan bo'lsa, uning ma'lumoti bir lahza ham ko'rinmasin
    if (compStore.workerPreview?.worker?.id !== ownId) ready.value = false
    loading.value = true
    try {
      const res = await $ApiService.accountService._workerCard()
      compStore.workerPreview = res.data?.data ?? null
      compStore.previewRevealed = true
      ready.value = !!compStore.workerPreview
      return ready.value
    } catch {
      return false
    } finally {
      loading.value = false
    }
  }

  return { loading, ready, load }
}
