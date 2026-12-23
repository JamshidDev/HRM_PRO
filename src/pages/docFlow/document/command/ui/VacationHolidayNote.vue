<script setup>
  import { Info16Regular } from '@vicons/fluent'

  const props = defineProps({
    holidays: { type: Array, default: () => [] }
  })
  const text = computed(() =>
    (props.holidays ?? [])
      .map((h) => `${h.date.split('-').reverse().join('.')} ${h.name ?? ''}`.trim())
      .join(', ')
  )
</script>

<template>
  <div
    v-if="holidays?.length"
    class="flex items-start gap-1.5 rounded-lg bg-fig-bg-brand-surface px-3 py-2 text-xs text-fig-text-brand"
  >
    <n-icon size="16" class="shrink-0" :component="Info16Regular" />
    <span>{{ $t('holidayPage.vacationExtended', { n: holidays.length, list: text }) }}</span>
  </div>
</template>
