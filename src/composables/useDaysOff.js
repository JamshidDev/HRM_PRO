import { ref } from 'vue'

/** Bayram va dam olish kunlari `[{ date, type, name }]`; null — hali yuklanmagan, xato bo'lsa — bo'sh ro'yxat. */
export const useDaysOff = () => {
  const daysOff = ref(null)
  $ApiService.holidayService
    ._days()
    .then((res) => (daysOff.value = res.data.data ?? []))
    .catch(() => (daysOff.value = []))
  return daysOff
}
