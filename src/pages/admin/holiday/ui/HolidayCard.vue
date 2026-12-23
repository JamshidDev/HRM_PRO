<script setup>
  import { UIChip } from '@/components/index.js'
  import { HOLIDAY_PUBLIC } from '@/store/modules/admin/holidayStore.js'
  import Utils from '@/utils/Utils.js'

  // Kalendarda bayram ustiga borilganda chiqadigan karta.
  const props = defineProps({ item: { type: Object, required: true } })
  const isPublic = computed(() => props.item.type?.id === HOLIDAY_PUBLIC)
  const weekday = computed(() => new Date(`${props.item.date}T00:00:00`).getDay() || 7)
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-center gap-3">
      <div
        class="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl"
        :class="
          isPublic
            ? 'bg-fig-bg-red/15 text-fig-text-red'
            : 'bg-fig-amber/20 text-fig-chip-amber-text'
        "
      >
        <span class="text-lg font-semibold leading-5 tabular-nums">{{
          Number(item.date.slice(8, 10))
        }}</span>
        <span class="text-[11px] leading-3">{{ $t(`holidayPage.week.${weekday}`) }}</span>
      </div>
      <div class="min-w-0">
        <div class="text-sm font-semibold leading-5 text-textColor1">{{ item.name }}</div>
        <div class="text-xs text-fig-text-secondary">
          {{ Utils.getMonthNameById(Number(item.date.slice(5, 7))) }} {{ item.date.slice(0, 4) }}
        </div>
      </div>
    </div>
    <div class="flex flex-col items-start gap-1.5 border-t border-surface-line pt-3">
      <UIChip
        compact
        :tone="isPublic ? 'red' : 'amber'"
        :label="$t(isPublic ? 'holidayPage.legendPublic' : 'holidayPage.legendOff')"
      />
      <p class="text-xs leading-4 text-fig-text-secondary">
        {{ $t(isPublic ? 'holidayPage.hintPublic' : 'holidayPage.hintOff') }}
      </p>
    </div>
  </div>
</template>
