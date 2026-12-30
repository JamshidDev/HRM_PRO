<script setup>
  // Xodim grafigining o'zgarishlar tarixi: oldin → keyin, kim va qachon.
  import { useComponentStore } from '@stores'
  import { History20Regular } from '@vicons/fluent'
  import SchedulePanel from './SchedulePanel.vue'
  import { dmy, periodText, planMonthLabel } from './vacationScheduleUtils.js'
  import i18n from '@/i18n/index.js'

  const props = defineProps({
    yearId: { type: Number, default: null },
    card: { type: Object, default: null }
  })
  const { t } = i18n.global
  const componentStore = useComponentStore()
  const list = ref([])
  const loading = ref(false)

  // Karta har saqlashdan keyin yangilanadi — tarix ham shunda qayta olinadi.
  let request = 0
  watch(
    () => props.card,
    async (card) => {
      const id = ++request
      const workerId = card?.worker?.id
      if (!props.yearId || !workerId) return (list.value = [])
      loading.value = true
      try {
        const res = await $ApiService.vacationScheduleService._workerChanges({ id: props.yearId, workerId })
        if (id === request) list.value = res.data.data
      } finally {
        if (id === request) loading.value = false
      }
    },
    { immediate: true }
  )

  const NONE = '—'
  const addName = (id) =>
    String(id) === 'second_day'
      ? t('documentPage.command.form.second_day')
      : (componentStore.vacationAdditional.find((a) => String(a.id) === String(id))?.name ?? id)
  const format = {
    plan_month: (v) => planMonthLabel(v) || NONE,
    period_from: (v) => dmy(v) || NONE,
    period_to: (v) => dmy(v) || NONE,
    additional: (v) => v?.map((a) => `${addName(a.id)}: ${a.value}`).join(', ') || NONE
  }
  const text = (field, v) => (format[field] ? format[field](v) : (v ?? NONE))
  // Jami kun asosiy va qo'shimcha kunlardan chiqadi — alohida o'zgarsa takrorlanmaydi.
  const rows = computed(() =>
    list.value.map((v) => ({
      ...v,
      time: `${dmy(v.at)} ${v.at.slice(11, 16)}`,
      title: v.command
        ? t('vacationSchedule.changes.byCommand', { number: v.command.number || NONE })
        : t(`vacationSchedule.changes.${v.status}`),
      changes: v.changes
        .filter((c) => c.field !== 'all_days' || !v.changes.some((x) => ['main_day', 'additional'].includes(x.field)))
        .map((c) => ({ ...c, before: text(c.field, c.old), after: text(c.field, c.new) }))
        .filter((c) => c.before !== c.after)
    }))
  )
</script>

<template>
  <SchedulePanel :title="$t('vacationSchedule.changes.title')" :icon="History20Regular" inner-class="gap-2 p-3">
    <n-spin :show="loading" size="small">
      <span v-if="!rows.length" class="text-xs text-fig-text-secondary">{{ $t('vacationSchedule.changes.empty') }}</span>
      <ol v-else class="nk-scroll flex max-h-[360px] flex-col divide-y divide-fig-br-disable overflow-y-auto">
        <li v-for="v in rows" :key="v.id" class="flex flex-col gap-1 py-2 first:pt-0 last:pb-0">
          <span class="flex items-center justify-between gap-2 text-xs">
            <span class="font-semibold text-fig-text-primary">{{ v.title }}</span>
            <span class="shrink-0 text-fig-text-tertiary tabular-nums">{{ v.time }}</span>
          </span>
          <span v-for="c in v.changes" :key="c.field" class="text-xs text-fig-text-secondary">
            {{ $t(`vacationSchedule.changes.${c.field}`) }}:
            <template v-if="v.status === 'update'"><s class="text-fig-text-tertiary">{{ c.before }}</s> → </template>
            <b class="font-semibold text-fig-text-primary">{{ v.status === 'delete' ? c.before : c.after }}</b>
          </span>
          <span class="text-xs text-fig-text-tertiary">
            {{ periodText(v.period_from, v.period_to) }}<template v-if="v.user"> · {{ v.user.name }}</template>
          </span>
        </li>
      </ol>
    </n-spin>
  </SchedulePanel>
</template>
