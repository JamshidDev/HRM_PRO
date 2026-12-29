<script setup>
  // Hisobdan chiqarilgan kunlar tugmasi — doim ko'rinadi. days: null — hali hisoblanmagan.
  import { CalendarLtr16Regular } from '@vicons/fluent'
  import { dmy } from './vacationGrant.js'

  const props = defineProps({
    days: { type: Array, default: null },
    loading: { type: Boolean, default: false }
  })
  // Ta'til ichidagi bayram va ta'tildan keyingi dam (ichidagi shanba-yakshanba sanaladi).
  const list = computed(() => (props.days ?? []).filter((d) => d.after || d.type === 1))
</script>

<template>
  <n-popover trigger="click" placement="bottom-end" :show-arrow="false">
    <template #trigger>
      <n-button
        secondary
        size="tiny"
        class="pointer-events-auto"
        :round="Boolean(days)"
        :circle="!days"
        :loading="loading"
        :title="$t('commandPage.form_41.off_title')"
        :aria-label="$t('commandPage.form_41.off_title')"
      >
        <template #icon><CalendarLtr16Regular /></template>
        <template v-if="days">{{ $t('commandPage.form_41.off_count', { n: list.length }) }}</template>
      </n-button>
    </template>
    <div class="w-[250px] text-xs">
      <div class="font-semibold text-textColor1">{{ $t('commandPage.form_41.off_title') }}</div>
      <div class="mt-1 max-h-[180px] overflow-y-auto rounded-md bg-surface-ground px-2 py-1">
        <div v-for="d in list" :key="d.date" class="flex justify-between gap-3 leading-5">
          <span class="shrink-0 font-semibold text-textColor1">{{ dmy(d.date) }}</span>
          <span class="text-right text-textColor2">{{ d.name || $t('commandPage.form_41.off_weekend') }}</span>
        </div>
        <div v-if="!list.length" class="leading-5 text-textColor2">
          {{ $t(days ? 'commandPage.vacation.off_none' : 'commandPage.vacation.off_wait') }}
        </div>
      </div>
    </div>
  </n-popover>
</template>
