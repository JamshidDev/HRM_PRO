<script setup>
  // Xodim kartasi: yig'ish tugmasi, ism, hisobdan chiqqan kunlar, oldingi ta'tillar va qisqa xulosa.
  import { UIChip } from '@/components/index.js'
  import { ChevronDown16Regular, Dismiss16Regular, Info16Regular } from '@vicons/fluent'
  import VacationOffDays from './VacationOffDays.vue'
  import { dmy, num } from './vacationGrant.js'

  const props = defineProps({
    name: { type: String, required: true },
    index: { type: Number, default: 0 },
    // Bir nechta xodim: tartib raqami va olib tashlash tugmasi.
    many: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    // Oxirgi mehnat ta'tili: undefined — yuklanmoqda, null — yo'q.
    last: { type: Object, default: undefined },
    loading: { type: Boolean, default: false },
    ready: { type: Boolean, default: false },
    days: { type: Number, default: 0 },
    // Hisobdan chiqarilgan kunlar belgisi.
    offDays: { type: Boolean, default: true },
    // Forma holati: period, from, to, work_day, days_off, collapsed.
    form: { type: Object, required: true }
  })
  defineEmits(['remove', 'toggle'])

  // Joriy yilda olingan ta'tillar, bo'lmasa — eng oxirgisi.
  const year = new Date().getFullYear()
  const yearItems = computed(() => props.last?.year_items ?? [])
  const yearDays = computed(() => yearItems.value.reduce((acc, v) => acc + num(v.all_day), 0))
  const lastItems = computed(() =>
    yearItems.value.length ? yearItems.value : props.last ? [props.last] : []
  )
  const lastKey = computed(() => `commandPage.form_41.${yearItems.value.length ? 'year_list' : 'last'}`)

  const summary = computed(() => {
    const { period, from, to, work_day } = props.form
    return [
      { key: 'period', value: period && `${dmy(period.period_from)} – ${dmy(period.period_to)}` },
      { key: 'leave', value: props.ready && `${dmy(from)} – ${dmy(to)}` },
      { key: 'days', value: props.ready && props.days },
      { key: 'back', value: props.ready && dmy(work_day) }
    ].filter((v) => v.value)
  })
</script>

<template>
  <div class="flex flex-col gap-1.5 rounded-lg border border-surface-line bg-surface-ground px-3 py-2">
    <div class="flex items-center gap-2">
      <n-button
        secondary
        round
        size="tiny"
        class="pointer-events-auto min-w-[78px] shrink-0"
        icon-placement="right"
        :aria-expanded="!form.collapsed"
        @click="$emit('toggle')"
      >
        <template #icon>
          <ChevronDown16Regular class="transition-transform" :class="{ 'rotate-180': !form.collapsed }" />
        </template>
        {{ $t(form.collapsed ? 'commandPage.vacation.expand' : 'commandPage.vacation.collapse') }}
      </n-button>
      <button
        type="button"
        class="pointer-events-auto flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
        :aria-expanded="!form.collapsed"
        @click="$emit('toggle')"
      >
        <UIChip tone="brand" tooltip>
          <template v-if="many">{{ index + 1 }}. </template>
          {{ name }}
        </UIChip>
      </button>
      <slot name="status" />
      <VacationOffDays v-if="offDays" :days="form.days_off" :loading="loading" />
      <!-- Ko'k — ta'til bor (joriy yil kunlari soni bilan), kulrang — yo'q -->
      <template v-if="!readonly">
        <n-popover v-if="last !== undefined" trigger="click" placement="bottom-end" :show-arrow="false">
          <template #trigger>
            <n-button
              secondary
              size="tiny"
              :type="last ? 'primary' : 'default'"
              :circle="!yearDays"
              :round="yearDays > 0"
              :title="$t(lastKey, { year })"
              :aria-label="$t(lastKey, { year })"
            >
              <template #icon><Info16Regular /></template>
              <template v-if="yearDays">{{ $t('commandPage.form_41.total', { n: yearDays }) }}</template>
            </n-button>
          </template>
          <div class="w-[230px] text-xs">
            <div class="font-semibold text-textColor1">{{ $t(lastKey, { year }) }}</div>
            <div v-if="last" class="mt-1 max-h-[140px] overflow-y-auto rounded-md bg-surface-ground px-2 py-1">
              <div v-for="v in lastItems" :key="v.from" class="flex justify-between gap-3 leading-5">
                <span class="text-textColor2">{{ dmy(v.from) }} – {{ dmy(v.to) }}</span>
                <span class="font-semibold text-textColor1">{{ $t('commandPage.form_41.total', { n: v.all_day }) }}</span>
              </div>
            </div>
            <div v-else class="mt-1 rounded-md bg-surface-ground px-2 py-1.5 font-semibold text-textColor1">
              {{ $t('commandPage.form_41.last_none') }}
            </div>
          </div>
        </n-popover>
        <n-button v-else secondary circle size="tiny" loading />
        <n-button
          v-if="many"
          type="error"
          secondary
          circle
          size="tiny"
          :title="$t('documentPage.command.form.removeWorker')"
          :aria-label="$t('documentPage.command.form.removeWorker')"
          @click="$emit('remove')"
        >
          <template #icon><Dismiss16Regular /></template>
        </n-button>
      </template>
    </div>
    <div v-if="form.collapsed" class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <n-tag size="small" round :bordered="false" :type="ready ? 'success' : 'warning'">
        {{ $t(`commandPage.vacation.${ready ? 'ready' : loading ? 'calculating' : 'not_filled'}`) }}
      </n-tag>
      <span v-for="v in summary" :key="v.key" class="text-textColor2">
        <span v-if="v.key !== 'days'" class="mr-1">{{ $t(`commandPage.vacation.sum_${v.key}`) }}</span>
        <b class="font-semibold text-textColor1">
          {{ v.key === 'days' ? $t('commandPage.form_46.days', { n: v.value }) : v.value }}
        </b>
      </span>
    </div>
    <n-collapse-transition :show="!form.collapsed">
      <div class="flex flex-col gap-1.5"><slot /></div>
    </n-collapse-transition>
  </div>
</template>
