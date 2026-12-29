<script setup>
  import { ErrorCircle16Filled } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import { GAP_LIMIT_DAYS } from '@/utils/careerStaj.js'

  // Uzluksiz staj ogohlantirishi: belgi bosilganda uzilish hisob-kitobi ochiladi (faqat tavsiya).
  const props = defineProps({
    advice: { type: Object, required: true }
  })

  const gap = computed(() => props.advice.gap)

  // Uzilish bitta yil ichida bo'lsa sanalar yilsiz (kk.oo) yoziladi.
  const shortDate = (d) => {
    const full = Utils.timeOnlyDate(d)
    return gap.value.from.slice(0, 4) === gap.value.to.slice(0, 4) ? full.slice(0, 5) : full
  }
  // Bir xil nomli bayramlar bitta qatorda.
  const holidayGroups = computed(() => {
    const groups = new Map()
    gap.value.holidays.forEach((h) => groups.set(h.name, [...(groups.get(h.name) ?? []), shortDate(h.date)]))
    return [...groups].map(([name, dates]) => ({ name, dates: dates.join(', ') }))
  })
</script>

<template>
  <n-popover trigger="click" placement="bottom" :style="{ width: '300px', maxWidth: 'calc(100vw - 32px)', padding: '10px 12px' }">
    <template #trigger>
      <button type="button" class="flex shrink-0 cursor-pointer text-warning" :aria-label="advice.text">
        <n-icon size="16"><ErrorCircle16Filled /></n-icon>
      </button>
    </template>
    <div v-if="gap" class="flex flex-col gap-1.5 text-xs leading-4 text-fig-text-primary">
      <div>
        <div class="font-semibold">{{ $t('oldCareerPage.gapTitle') }}</div>
        <div class="text-fig-text-secondary">
          <span :title="$t(gap.fromEntered ? 'oldCareerPage.gapEnteredDate' : 'oldCareerPage.gapLastDay')">
            {{ Utils.timeOnlyDate(gap.from) }}
          </span>
          →
          <span :title="$t('oldCareerPage.gapNextStart')">{{ Utils.timeOnlyDate(gap.to) }}</span>
        </div>
      </div>
      <div class="flex flex-col gap-0.5 border-t border-surface-line pt-1.5">
        <div class="flex justify-between gap-3">
          <span>{{ $t('oldCareerPage.gapBetween') }}</span>
          <span class="shrink-0 font-medium">{{ gap.calendar }}</span>
        </div>
        <div class="flex justify-between gap-3">
          <span>{{ $t('oldCareerPage.gapSundays') }}</span>
          <span class="shrink-0 font-medium">{{ gap.sundays ? `−${gap.sundays}` : 0 }}</span>
        </div>
        <div class="flex justify-between gap-3">
          <span>{{ $t('oldCareerPage.gapHolidays') }}</span>
          <span class="shrink-0 font-medium">{{ gap.holidays.length ? `−${gap.holidays.length}` : 0 }}</span>
        </div>
        <div
          v-if="holidayGroups.length"
          class="flex max-h-24 flex-col overflow-y-auto text-[11px] text-fig-text-secondary"
        >
          <span v-for="h in holidayGroups" :key="h.name">{{ h.name }}: {{ h.dates }}</span>
        </div>
      </div>
      <div class="flex justify-between gap-3 border-t border-surface-line pt-1.5 font-semibold">
        <span>{{ $t('oldCareerPage.gapCounted') }}</span>
        <span class="shrink-0" :title="$t('oldCareerPage.gapAllowed', { n: GAP_LIMIT_DAYS })">
          {{ $t('oldCareerPage.days', { n: gap.counted }) }}
          <span class="font-normal text-fig-text-secondary">(≤ {{ GAP_LIMIT_DAYS }})</span>
        </span>
      </div>
      <div class="text-fig-text-secondary">
        {{ $t('oldCareerPage.gapSuggest', { to: Utils.timeOnlyDate(gap.to) }) }}
      </div>
    </div>
    <div v-else class="text-xs">{{ advice.text }}</div>
  </n-popover>
</template>
