<script setup>
  import { ErrorCircle16Filled } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import { GAP_LIMIT_DAYS } from '@/utils/careerStaj.js'

  // Uzluksiz staj ogohlantirishi: belgi bosilganda uzilish hisob-kitobi ochiladi (faqat tavsiya).
  const props = defineProps({
    advice: { type: Object, required: true }
  })

  // Uzoq uzilishda yakshanbalar faqat soni bilan ko'rsatiladi.
  const MAX_SUNDAY_DATES = 6
  const gap = computed(() => props.advice.gap)
  const sundayDates = computed(() =>
    gap.value.sundayDates.length > MAX_SUNDAY_DATES ? '' : gap.value.sundayDates.map(Utils.timeOnlyDate).join(', ')
  )
</script>

<template>
  <n-popover trigger="click" placement="bottom" :style="{ width: '340px', maxWidth: 'calc(100vw - 32px)' }">
    <template #trigger>
      <button type="button" class="flex shrink-0 cursor-pointer text-warning" :aria-label="advice.text">
        <n-icon size="16"><ErrorCircle16Filled /></n-icon>
      </button>
    </template>
    <div v-if="gap" class="flex flex-col gap-2 text-xs text-fig-text-primary">
      <div class="flex items-center gap-1.5 text-sm font-semibold">
        <n-icon size="16" class="shrink-0 text-warning"><ErrorCircle16Filled /></n-icon>
        {{ $t('oldCareerPage.gapTitle') }}
      </div>
      <div class="flex flex-col gap-1">
        <div class="flex justify-between gap-3">
          <span class="text-fig-text-secondary">
            {{ $t(gap.fromEntered ? 'oldCareerPage.gapEnteredDate' : 'oldCareerPage.gapLastDay') }}
          </span>
          <span class="shrink-0 font-medium">{{ Utils.timeOnlyDate(gap.from) }}</span>
        </div>
        <div class="flex justify-between gap-3">
          <span class="text-fig-text-secondary">{{ $t('oldCareerPage.gapNextStart') }}</span>
          <span class="shrink-0 font-medium">{{ Utils.timeOnlyDate(gap.to) }}</span>
        </div>
      </div>
      <div class="flex flex-col gap-1 border-t border-surface-line pt-2">
        <div class="flex justify-between gap-3">
          <span class="text-fig-text-secondary">{{ $t('oldCareerPage.gapBetween') }}</span>
          <span class="shrink-0 font-medium">{{ gap.calendar }}</span>
        </div>
        <div class="flex justify-between gap-3">
          <span class="text-fig-text-secondary">{{ $t('oldCareerPage.gapSundays') }}</span>
          <span class="shrink-0 font-medium">{{ gap.sundays ? `−${gap.sundays}` : 0 }}</span>
        </div>
        <div v-if="sundayDates" class="text-fig-text-secondary">{{ sundayDates }}</div>
        <div class="flex justify-between gap-3">
          <span class="text-fig-text-secondary">{{ $t('oldCareerPage.gapHolidays') }}</span>
          <span class="shrink-0 font-medium">{{ gap.holidays.length ? `−${gap.holidays.length}` : 0 }}</span>
        </div>
        <ul v-if="gap.holidays.length" class="flex max-h-48 flex-col gap-0.5 overflow-y-auto text-fig-text-secondary">
          <li v-for="h in gap.holidays" :key="h.date">{{ Utils.timeOnlyDate(h.date) }} — {{ h.name }}</li>
        </ul>
      </div>
      <div class="flex items-baseline justify-between gap-3 border-t border-surface-line pt-2">
        <span class="font-semibold">{{ $t('oldCareerPage.gapCounted') }}</span>
        <span class="shrink-0 text-sm font-semibold">
          {{ $t('oldCareerPage.days', { n: gap.counted }) }}
        </span>
      </div>
      <div class="text-fig-text-secondary">{{ $t('oldCareerPage.gapAllowed', { n: GAP_LIMIT_DAYS }) }}</div>
      <div class="rounded-lg bg-surface-section p-2">
        {{ $t('oldCareerPage.gapSuggest', { to: Utils.timeOnlyDate(gap.to) }) }}
      </div>
      <div class="text-fig-text-secondary">{{ $t('oldCareerPage.gapNote') }}</div>
    </div>
    <div v-else class="text-xs">{{ advice.text }}</div>
  </n-popover>
</template>
