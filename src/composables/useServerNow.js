import { serverNow } from '@/service/dpop.js'

// Barcha taymerlar uchun bitta umumiy soat: server soniyasi boshida uradi, sahifa yashirin bo'lsa to'xtaydi.
const now = ref(serverNow())
let users = 0
let timer = null

const tick = () => {
  now.value = serverNow()
  timer = document.hidden ? null : setTimeout(tick, 1000 - (now.value % 1000))
}
const restart = () => {
  clearTimeout(timer)
  tick()
}

/** Har soniyada yangilanadigan SERVER vaqti (ms). */
export const useServerNow = () => {
  onMounted(() => {
    if (users++) return
    document.addEventListener('visibilitychange', restart)
    restart()
  })
  onBeforeUnmount(() => {
    if (--users) return
    document.removeEventListener('visibilitychange', restart)
    clearTimeout(timer)
  })
  return now
}
