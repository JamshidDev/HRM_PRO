<script setup>
  import dayjs from 'dayjs'
  import { UIChip } from '@/components/index.js'
  import { useHolidayStore } from '@/store/modules/index.js'
  import { HOLIDAY_PUBLIC } from '@/store/modules/admin/holidayStore.js'
  import Utils from '@/utils/Utils.js'
  import HolidayCard from './HolidayCard.vue'

  const emit = defineEmits(['add', 'edit'])
  const store = useHolidayStore()
  const today = dayjs().format('YYYY-MM-DD')

  const pad = (n) => String(n).padStart(2, '0')
  const months = computed(() =>
    Array.from({ length: 12 }, (_, i) => {
      const first = new Date(store.year, i, 1)
      const count = new Date(store.year, i + 1, 0).getDate()
      return {
        id: i + 1,
        // Hafta dushanbadan boshlanadi.
        offset: (first.getDay() + 6) % 7,
        days: Array.from({ length: count }, (_, d) => {
          const date = `${store.year}-${pad(i + 1)}-${pad(d + 1)}`
          const dow = new Date(store.year, i, d + 1).getDay()
          return { day: d + 1, date, weekend: dow === 0 || dow === 6 }
        })
      }
    })
  )

  const isPublic = (h) => h.type?.id === HOLIDAY_PUBLIC
  // Bayram — och qizil fon, qo'shimcha dam olish kuni — och sariq fon, shanba-yakshanba — och qizil matn.
  const dayClass = (d) => {
    const h = store.byDate.get(d.date)
    const tone = h
      ? isPublic(h)
        ? 'bg-fig-bg-red/15 text-fig-text-red hover:bg-fig-bg-red/25'
        : 'bg-fig-amber/20 text-fig-chip-amber-text hover:bg-fig-amber/30'
      : d.weekend
        ? 'text-fig-text-red/70 hover:bg-surface-ground'
        : 'text-textColor1 hover:bg-surface-ground'
    return [tone, d.date === today && 'ring-2 ring-primary']
  }
  const monthCount = (m) => m.days.filter((d) => store.byDate.has(d.date)).length
  const isCurrent = (m) => today.startsWith(`${store.year}-${pad(m.id)}`)
  const onDay = (d) => {
    const h = store.byDate.get(d.date)
    if (h) emit('edit', h)
    else emit('add', d.date)
  }
</script>

<template>
  <section class="rounded-2xl bg-surface-section p-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      <div
        v-for="m in months"
        :key="m.id"
        class="rounded-xl border p-3"
        :class="isCurrent(m) ? 'border-primary' : 'border-surface-line'"
      >
        <div class="mb-2 flex h-6 items-center justify-between">
          <span
            class="text-sm font-semibold"
            :class="isCurrent(m) ? 'text-primary' : 'text-textColor1'"
          >
            {{ Utils.getMonthNameById(m.id) }}
          </span>
          <UIChip
            v-if="monthCount(m)"
            compact
            tone="neutral"
            :label="$t('holidayPage.days', { n: monthCount(m) })"
          />
        </div>
        <div class="grid grid-cols-7 gap-1 text-center">
          <span
            v-for="w in 7"
            :key="`w${w}`"
            class="pb-1 text-[11px] font-medium text-fig-text-muted"
          >
            {{ $t(`holidayPage.week.${w}`) }}
          </span>
          <span v-for="o in m.offset" :key="`o${o}`" />
          <n-popover
            v-for="d in m.days"
            :key="d.date"
            trigger="hover"
            placement="top"
            :show-arrow="false"
            :disabled="!store.byDate.has(d.date)"
            :keep-alive-on-hover="false"
            style="padding: 12px; border-radius: 16px; width: 280px"
          >
            <template #trigger>
              <button
                type="button"
                class="h-8 cursor-pointer rounded-lg text-xs font-bold tabular-nums transition focus-visible:outline-2 focus-visible:outline-primary"
                :class="dayClass(d)"
                :aria-label="[d.date, store.byDate.get(d.date)?.name].filter(Boolean).join(' ')"
                @click="onDay(d)"
              >
                {{ d.day }}
              </button>
            </template>
            <HolidayCard v-if="store.byDate.has(d.date)" :item="store.byDate.get(d.date)" />
          </n-popover>
        </div>
      </div>
    </div>
  </section>
</template>
