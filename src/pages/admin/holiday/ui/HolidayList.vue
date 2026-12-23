<script setup>
  import i18n from '@/i18n/index.js'
  import {
    CalendarCancel20Regular,
    CalendarLtr24Regular,
    CalendarStar20Regular,
    Delete16Regular,
    Edit16Regular
  } from '@vicons/fluent'
  import { UIChip, UISegmentTabs } from '@/components/index.js'
  import { useAccountStore, useHolidayStore } from '@/store/modules/index.js'
  import { HOLIDAY_PUBLIC } from '@/store/modules/admin/holidayStore.js'
  import Utils from '@/utils/Utils.js'

  const emit = defineEmits(['edit', 'delete'])
  const { t } = i18n.global
  const store = useHolidayStore()
  const accStore = useAccountStore()

  const isPublic = (v) => v.type?.id === HOLIDAY_PUBLIC
  // Filtr faqat o'ng panelga ta'sir qiladi, kalendar to'liq qoladi.
  const filter = ref('all')
  const items = computed(() =>
    filter.value === 'all'
      ? store.list
      : store.list.filter((v) => isPublic(v) === (filter.value === 'public'))
  )
  const publicCount = computed(() => store.list.filter(isPublic).length)
  const tabs = computed(() => [
    { id: 'all', name: t('content.all'), badge: store.list.length },
    { id: 'public', name: t('holidayPage.legendPublic'), badge: publicCount.value },
    { id: 'off', name: t('holidayPage.filterOff'), badge: store.list.length - publicCount.value }
  ])
  // Har tur bo'yicha soni va ta'til hisobiga ta'siri.
  const summary = computed(() => {
    return [
      {
        id: 'public',
        label: 'holidayPage.legendPublic',
        hint: 'holidayPage.hintPublic',
        count: publicCount.value,
        icon: CalendarStar20Regular,
        tone: 'red',
        iconColor: 'bg-fig-red-50 text-fig-text-red'
      },
      {
        id: 'off',
        label: 'holidayPage.legendOff',
        hint: 'holidayPage.hintOff',
        count: store.list.length - publicCount.value,
        icon: CalendarCancel20Regular,
        tone: 'amber',
        iconColor: 'bg-fig-chip-amber text-fig-chip-amber-text'
      }
    ].filter((v) => filter.value === 'all' || v.id === filter.value)
  })
  const day = (v) => Number(v.date.slice(8, 10))
  const month = (v) => Utils.getMonthNameById(Number(v.date.slice(5, 7)))
  const weekday = (v) => new Date(`${v.date}T00:00:00`).getDay() || 7
</script>

<template>
  <section class="flex max-h-[70vh] flex-col rounded-2xl bg-surface-ground py-4 xl:max-h-none">
    <div class="mb-3 flex shrink-0 flex-col gap-3 px-4">
      <h3 class="text-sm font-semibold leading-6 text-textColor1">{{ $t('holidayPage.list') }}</h3>
      <UISegmentTabs v-model="filter" :tabs="tabs" size="sm" variant="elevated" />
    </div>

    <div class="mb-3 flex shrink-0 flex-col gap-1.5 px-4">
      <div
        v-for="s in summary"
        :key="s.label"
        class="flex items-center gap-2.5 rounded-xl bg-surface-section px-2.5 py-2"
      >
        <div
          class="flex size-9 shrink-0 items-center justify-center rounded-md"
          :class="s.iconColor"
        >
          <n-icon size="16" :component="s.icon" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[13px] font-semibold leading-4 text-textColor1">{{
              $t(s.label)
            }}</span>
            <UIChip
              compact
              class="shrink-0"
              :tone="s.tone"
              :label="$t('holidayPage.days', { n: s.count })"
            />
          </div>
          <p class="mt-0.5 text-[11px] leading-[14px] text-fig-text-secondary">{{ $t(s.hint) }}</p>
        </div>
      </div>
    </div>

    <div v-if="items.length" class="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-4">
      <div
        v-for="v in items"
        :key="v.id"
        class="flex shrink-0 items-center gap-2.5 rounded-xl bg-surface-section px-2.5 py-1.5"
      >
        <div
          class="flex size-9 shrink-0 flex-col items-center justify-center rounded-md bg-surface-section"
          :class="isPublic(v) ? 'text-fig-text-red' : 'text-fig-chip-amber-text'"
        >
          <span class="text-sm font-semibold leading-4 tabular-nums">{{ day(v) }}</span>
          <span class="text-[10px] leading-3">{{ $t(`holidayPage.week.${weekday(v)}`) }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="truncate text-[13px] font-medium leading-4 text-textColor1" :title="v.name">
            {{ v.name }}
          </div>
          <div class="truncate text-[11px] leading-4 text-fig-text-secondary">
            {{ month(v) }} ·
            {{ $t(isPublic(v) ? 'holidayPage.legendPublic' : 'holidayPage.legendOff') }}
          </div>
        </div>
        <div class="flex shrink-0 gap-1.5">
          <button
            type="button"
            class="flex size-7 cursor-pointer items-center justify-center rounded-md bg-surface-ground transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 text-primary enabled:hover:bg-primary enabled:hover:text-white"
            :disabled="!accStore.checkPermission(accStore.pn.holidaysWrite)"
            :title="$t('content.edit')"
            :aria-label="$t('content.edit')"
            @click="emit('edit', v)"
          >
            <n-icon size="16" :component="Edit16Regular" />
          </button>
          <button
            type="button"
            class="flex size-7 cursor-pointer items-center justify-center rounded-md bg-surface-ground transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 text-fig-text-red enabled:hover:bg-fig-bg-red enabled:hover:text-white"
            :disabled="!accStore.checkPermission(accStore.pn.holidaysDelete)"
            :title="$t('content.delete')"
            :aria-label="$t('content.delete')"
            @click="emit('delete', v)"
          >
            <n-icon size="16" :component="Delete16Regular" />
          </button>
        </div>
      </div>
    </div>
    <div
      v-else-if="!store.loading"
      class="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-fig-text-secondary"
    >
      <n-icon size="32" class="text-fig-text-muted" :component="CalendarLtr24Regular" />
      {{ $t('holidayPage.empty', { year: store.year }) }}
    </div>
  </section>
</template>
