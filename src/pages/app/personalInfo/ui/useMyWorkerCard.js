// Kabinet «Shaxsiy kartochka»: xodimning o'z kartochkasini yuklaydi va uni HR ko'rish oynasi
// (UIWorkerView) bo'limlari o'qiydigan joyga — `componentStore.workerPreview` ga qo'yadi.
// Shu tufayli kabinet oynadagi AYNAN o'sha komponentlarni ishlatadi (bir xil ko'rinish).
//
// Manba — faqat mavjud API: `hr-workers-read` bor rollar uchun HR ro'yxatidan o'z qatorini F.I.Sh bo'yicha
// topib, oynadagi `GET /v1/hr/worker-positions/{uuid}` ni chaqiradi. Ruxsatsiz rolda kartochka guruhi chiqmaydi.
import { useAccountStore, useComponentStore } from '@/store/modules/index.js'

const loading = ref(false)
// true — kartochka yuklandi; false — topilmadi / ruxsat yo'q
const ready = ref(false)

export const useMyWorkerCard = () => {
  const accStore = useAccountStore()
  const compStore = useComponentStore()

  const findOwnPositionUuid = async (worker) => {
    const search = [worker.last_name, worker.first_name, worker.middle_name].filter(Boolean).join(' ')
    const res = await $ApiService.workerService._index({ params: { search, page: 1, per_page: 20 } })
    const rows = res.data?.data?.data ?? res.data?.data ?? []
    return rows.find((r) => r.worker?.id === worker.id)?.uuid ?? null
  }

  const load = async () => {
    const worker = accStore.account?.worker
    if (!worker?.id || loading.value) return
    loading.value = true
    // Oldin HR oynasida boshqa xodim ochilgan bo'lsa, uning ma'lumoti bir lahza ham ko'rinmasin
    ready.value = false
    try {
      if (!accStore.checkPermission(accStore.pn.hrWorkersRead)) {
        ready.value = false
        return
      }
      const uuid = await findOwnPositionUuid(worker)
      if (!uuid) {
        ready.value = false
        return
      }
      // O'z ma'lumoti: JSHSHIR / pasport yashirilmagan holda so'raladi; ruxsat bo'lmasa oddiy (yashirilgan) holda
      await compStore._workerPreview(uuid, true).catch(() => compStore._workerPreview(uuid))
      // Preview'da `worker.id` kelmaydi, Turniket bo'limi esa xodimni shu id bilan topadi (aks holda
      // `hr-check-worker` ruxsati kerak bo'ladi). Bu o'z xodimimiz: id ni profil'dan qo'yamiz.
      const previewWorker = compStore.workerPreview?.worker
      if (previewWorker && !previewWorker.id) previewWorker.id = worker.id
      ready.value = !!compStore.workerPreview
    } catch {
      ready.value = false
    } finally {
      loading.value = false
    }
  }

  return { loading, ready, load }
}
