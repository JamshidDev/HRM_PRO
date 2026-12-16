import { serverNow } from '@/service/dpop.js'

/**
 * Muddatgacha ortga sanash — har soniyada, SERVER vaqti bo'yicha (kompyuter soatiga bog'liq emas).
 * `deadline` — ISO satr yoki ms. Qaytaradi: `remaining` (ms, 0 dan kam emas), `expired`.
 */
export const useServerCountdown = (deadline) => {
  const target = new Date(deadline).getTime()
  const now = ref(serverNow())
  let timer = null

  const tick = () => {
    now.value = serverNow()
    if (now.value >= target) stop()
  }
  const stop = () => {
    if (timer) clearInterval(timer)
    timer = null
  }

  onMounted(() => {
    tick()
    if (now.value < target) timer = setInterval(tick, 1000)
  })
  onBeforeUnmount(stop)

  const remaining = computed(() => Math.max(0, target - now.value))
  const expired = computed(() => remaining.value <= 0)

  return { remaining, expired }
}
