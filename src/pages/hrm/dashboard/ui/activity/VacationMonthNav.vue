<script setup>
  // Oy almashtirgich: strelka — qo'shni oy, oy nomi — yil va oylar paneli.
  import { ChevronDown16Regular, ChevronLeft16Regular, ChevronRight16Regular } from '@vicons/fluent'
  import { monthName } from './utils.js'
  import { currentMonth, monthLabel, shiftMonth } from './vacationMonth.js'

  const month = defineModel('month', { type: String, required: true })
  const show = ref(false)
  const year = ref(0)
  const today = ref(currentMonth())

  // Panel har ochilganda tanlangan oyning yilidan boshlanadi.
  watch(show, (v) => {
    if (!v) return
    year.value = Number(month.value.slice(0, 4))
    today.value = currentMonth()
  })

  const months = computed(() =>
    Array.from({ length: 12 }, (_, i) => ({
      key: `${year.value}-${String(i + 1).padStart(2, '0')}`,
      name: monthName(i)
    }))
  )
  const pick = (key) => {
    show.value = false
    if (key !== month.value) month.value = key
  }

  const btn =
    'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-fig-text-secondary transition-colors hover:bg-fig-bg-tertiary'
  const yearBtn =
    'flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fig-text-secondary transition-colors hover:bg-fig-bg-tertiary'
</script>

<template>
  <div class="flex shrink-0 items-center rounded-[10px] bg-fig-bg-secondary">
    <button
      type="button"
      :class="btn"
      :aria-label="$t('dashboardPage.vacationMonth.prevMonth')"
      @click="month = shiftMonth(month, -1)"
    >
      <n-icon size="16"><ChevronLeft16Regular /></n-icon>
    </button>
    <n-popover v-model:show="show" trigger="click" placement="bottom" :show-arrow="false" raw>
      <template #trigger>
        <button
          type="button"
          aria-haspopup="dialog"
          :aria-expanded="show"
          class="flex h-8 min-w-[128px] cursor-pointer items-center justify-center gap-1 rounded-[10px] px-2 text-[13px] leading-[18px] font-medium text-fig-text-primary transition-colors hover:bg-fig-bg-tertiary"
          :class="show && 'bg-fig-bg-tertiary'"
        >
          <span aria-live="polite">{{ monthLabel(month) }}</span>
          <n-icon
            size="14"
            class="text-fig-text-tertiary transition-transform"
            :class="show && 'rotate-180'"
          >
            <ChevronDown16Regular />
          </n-icon>
        </button>
      </template>
      <div
        class="w-[208px] rounded-xl border border-fig-br-disable bg-fig-block p-1.5"
        @keydown.esc.stop="show = false"
      >
        <div class="mb-0.5 flex items-center justify-between">
          <button
            type="button"
            :class="yearBtn"
            :aria-label="$t('dashboardPage.vacationMonth.prevYear')"
            @click="year -= 1"
          >
            <n-icon size="16"><ChevronLeft16Regular /></n-icon>
          </button>
          <span class="text-[13px] font-semibold tabular-nums text-fig-text-primary">{{
            year
          }}</span>
          <button
            type="button"
            :class="yearBtn"
            :aria-label="$t('dashboardPage.vacationMonth.nextYear')"
            @click="year += 1"
          >
            <n-icon size="16"><ChevronRight16Regular /></n-icon>
          </button>
        </div>
        <div class="grid grid-cols-3 gap-0.5">
          <button
            v-for="m in months"
            :key="m.key"
            type="button"
            :aria-pressed="m.key === month"
            :aria-current="m.key === today ? 'date' : undefined"
            class="h-7 cursor-pointer rounded-lg text-[12px] transition-colors"
            :class="
              m.key === month
                ? 'bg-fig-brand font-medium text-white'
                : m.key === today
                  ? 'font-medium text-fig-text-brand hover:bg-fig-bg-tertiary'
                  : 'text-fig-text-primary hover:bg-fig-bg-tertiary'
            "
            @click="pick(m.key)"
          >
            {{ m.name }}
          </button>
        </div>
        <button
          v-if="month !== today"
          type="button"
          class="mt-0.5 h-7 w-full cursor-pointer rounded-lg text-[12px] text-fig-text-brand transition-colors hover:bg-fig-bg-tertiary"
          @click="pick(today)"
        >
          {{ $t('dashboardPage.vacationMonth.thisMonth') }}
        </button>
      </div>
    </n-popover>
    <button
      type="button"
      :class="btn"
      :aria-label="$t('dashboardPage.vacationMonth.nextMonth')"
      @click="month = shiftMonth(month, 1)"
    >
      <n-icon size="16"><ChevronRight16Regular /></n-icon>
    </button>
  </div>
</template>
