<script>
import icons from '@/assets/icons'
import { Dismiss16Regular } from '@vicons/fluent'

// ✕ bosilsa yopiladi; sahifa yangilanganda (reload) yana chiqadi — EimzoNoticeBar bilan bir xil.
const dismissed = ref(false)
</script>

<script setup>
import dayjs from 'dayjs'
import { useServerCountdown } from '@/composables/useServerCountdown.js'
import { CAREER_EDIT_DEADLINE, CAREER_EXPIRED_NOTICE_MS } from '@/utils/careerEditDeadline.js'
import Utils from '@/utils/Utils.js'

// «Mehnat faoliyati»ni tahrirlash muddati — butun ilova tepasida, barcha foydalanuvchilarga (DAS-20909).
// Vaqt server soatidan; muddat tugagach «tugadi» deb yana CAREER_EXPIRED_NOTICE_MS turadi, keyin o'zi yo'qoladi.
const deadlineMs = new Date(CAREER_EDIT_DEADLINE).getTime()
const { remaining, expired } = useServerCountdown(CAREER_EDIT_DEADLINE)
const { remaining: noticeLeft } = useServerCountdown(deadlineMs + CAREER_EXPIRED_NOTICE_MS)

// Lokal ishlab chiqishda (localhost) banner ko'rsatilmaydi.
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
const visible = computed(() => !isLocal && !dismissed.value && noticeLeft.value > 0)

const deadlineLabel = Utils.timeOnlyDate(CAREER_EDIT_DEADLINE) + ', ' + dayjs(CAREER_EDIT_DEADLINE).format('HH:mm')

const DAY_MS = 24 * 3600 * 1000
// 3 kundan ko'p — ko'k, 3 kun va kam — sariq, 24 soatdan kam / tugagan — qizil.
const tone = computed(() => {
  if (expired.value || remaining.value < DAY_MS) return 'red'
  return remaining.value <= 3 * DAY_MS ? 'amber' : 'brand'
})
const toneClass = {
  brand: { icon: 'text-primary', box: 'bg-brand-surface text-primary' },
  amber: { icon: 'text-fig-chip-amber-text', box: 'bg-fig-chip-amber text-fig-chip-amber-text' },
  red: { icon: 'text-fig-text-red', box: 'bg-fig-red-50 text-fig-text-red' }
}

const units = computed(() => {
  const total = Math.floor(remaining.value / 1000)
  return [
    { key: 'days', value: Math.floor(total / 86400) },
    { key: 'hours', value: Math.floor((total % 86400) / 3600) },
    { key: 'minutes', value: Math.floor((total % 3600) / 60) },
    { key: 'seconds', value: total % 60 }
  ]
})

const pad = (n) => String(n).padStart(2, '0')

// Banner kontent (#mainContent) ustiga qancha tushishi `--career-bar-h` orqali beriladi — sarlavhalar uning ostiga suriladi.
const barRef = ref(null)
const setBarHeight = (h) => document.documentElement.style.setProperty('--career-bar-h', `${h}px`)
const measure = () => {
  const el = barRef.value
  if (!el) return setBarHeight(0)
  const mainTop = document.getElementById('mainContent')?.getBoundingClientRect().top ?? 0
  setBarHeight(Math.max(0, Math.round(el.offsetHeight - mainTop)))
}
let ro = null
watch(
  barRef,
  (el) => {
    ro?.disconnect()
    if (!el) return setBarHeight(0)
    ro = new ResizeObserver(measure)
    ro.observe(el)
  },
  { flush: 'post' }
)
window.addEventListener('resize', measure)
onBeforeUnmount(() => {
  ro?.disconnect()
  window.removeEventListener('resize', measure)
  setBarHeight(0)
})
</script>

<template>
  <!-- EimzoNoticeBar bilan bir xil ko'rinish: balandligi 0 bo'lgan sticky qator, karta sahifa ustida suzadi. -->
  <div v-if="visible" class="sticky top-0 z-50 h-0 w-full" role="status">
    <div ref="barRef" class="flex justify-center px-3 pt-2 pointer-events-none">
      <div
        class="pointer-events-auto max-w-full flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-3 py-1.5 rounded-xl border border-surface-line bg-surface-section shadow-md"
      >
        <div class="flex items-center gap-1.5 min-w-0 text-[13px] font-medium text-textColor1">
          <component :is="icons.figAlertCircle" class="w-4 h-4 shrink-0" :class="toneClass[tone].icon" />
          <span v-if="expired">{{ $t('oldCareerPage.deadlineOver') }}</span>
          <span v-else>{{ $t('oldCareerPage.deadlineLeft', { date: deadlineLabel }) }}</span>
        </div>

        <div v-if="!expired" class="flex items-center gap-1">
          <template v-for="(u, i) in units" :key="u.key">
            <span v-if="i" class="text-textColor3 text-xs font-semibold">:</span>
            <span class="flex items-baseline gap-0.5 rounded-md px-1.5 py-0.5" :class="toneClass[tone].box">
              <span class="text-[13px] font-bold tabular-nums">{{ pad(u.value) }}</span>
              <span class="text-[10px] font-medium opacity-80">{{ $t(`eimzoNotice.${u.key}`) }}</span>
            </span>
          </template>
        </div>

        <button
          type="button"
          class="-mr-1 w-6 h-6 shrink-0 flex items-center justify-center rounded-md text-textColor3 hover:text-textColor1 hover:bg-surface-ground transition-colors cursor-pointer"
          :aria-label="$t('content.close')"
          @click="dismissed = true"
        >
          <n-icon :size="14"><Dismiss16Regular /></n-icon>
        </button>
      </div>
    </div>
  </div>
</template>
