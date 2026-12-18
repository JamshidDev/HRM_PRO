<script setup>
  // Ta'til davri qo'shish: eski (foydalanilmay qolgan) yoki yangi davr.
  import { useVacationScheduleStore } from '@stores'
  import { UIModal, UISegmentTabs } from '@components'
  import i18n from '@/i18n/index.js'
  import { MONTH_KEYS, addYears, periodText } from './vacationScheduleUtils.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const visible = defineModel('visible', { type: Boolean, default: false })

  const kind = ref(2)
  const from = ref(null)
  const plan = ref(null)
  const rest = ref(null)
  const saving = ref(false)

  const card = computed(() => store.work.card)
  const current = computed(() => card.value?.periods.find((p) => p.kind === 1))
  const taken = computed(() => new Set(card.value?.periods.map((p) => p.period_from)))

  // Eski: joriy davrdan orqaga, ishga kirgan sanagacha (ko'pi bilan 5 yil); yangi: joriydan keyingi 3 ta.
  const options = computed(() => {
    const cur = current.value
    if (!cur?.period_from) return []
    const hire = card.value.worker?.hire_date
    const list = []
    if (kind.value === 2) {
      for (let k = 1; k <= 5; k++) {
        const f = addYears(cur.period_from, -k)
        if (hire && f < hire.slice(0, 10)) break
        list.push(f)
      }
    } else {
      for (let k = 1; k <= 3; k++) list.push(addYears(cur.period_from, k))
    }
    return list
      .filter((f) => !taken.value.has(f))
      .map((f) => ({ label: periodText(f, addYears(f, 1)), value: f }))
  })

  // Eski davr ichidagi oylar: «Yanvar 2025».
  const planOptions = computed(() => {
    if (!from.value) return []
    const [y, m] = from.value.split('-').map(Number)
    return Array.from({ length: 12 }, (_, i) => {
      const mm = ((m - 1 + i) % 12) + 1
      const yy = y + Math.floor((m - 1 + i) / 12)
      return {
        label: `${t(`month.${MONTH_KEYS[mm - 1]}`)} ${yy}`,
        value: `${yy}-${String(mm).padStart(2, '0')}-01`
      }
    })
  })

  watch(visible, (v) => {
    if (!v) return
    kind.value = 2
    reset()
  })
  watch(kind, reset)
  function reset() {
    from.value = options.value[0]?.value ?? null
    plan.value = null
    rest.value = null
  }

  const tabs = computed(() => [
    { id: 2, name: t('vacationSchedule.work.kindOld') },
    { id: 3, name: t('vacationSchedule.work.kindNew') }
  ])
  const canSave = computed(() => from.value && (kind.value === 3 || Number(rest.value) > 0))

  const onSave = async () => {
    if (!canSave.value) return
    saving.value = true
    try {
      await store._addPeriod({
        kind: kind.value,
        period_from: from.value,
        ...(kind.value === 2
          ? { rest_day: Number(rest.value), orig_plan_date: plan.value ?? undefined }
          : {})
      })
      visible.value = false
    } finally {
      saving.value = false
    }
  }
</script>

<template>
  <UIModal v-model:visible="visible" width="720px" :title="$t('vacationSchedule.work.addPeriod')">
    <div class="flex flex-col gap-4">
      <UISegmentTabs v-model="kind" :tabs="tabs" variant="surface" size="sm" class="self-start" />
      <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div class="flex flex-col gap-1" :class="kind === 3 && 'md:col-span-3'">
          <label class="text-xs text-fig-text-secondary">{{
            $t('vacationSchedule.work.periodCol')
          }}</label>
          <n-select v-model:value="from" :options="options" @update:value="plan = null" />
        </div>
        <template v-if="kind === 2">
          <div class="flex flex-col gap-1">
            <label class="text-xs text-fig-text-secondary">{{
              $t('vacationSchedule.work.plannedMonth')
            }}</label>
            <n-select v-model:value="plan" clearable :options="planOptions" />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs text-fig-text-secondary">{{
              $t('vacationSchedule.work.unused')
            }}</label>
            <n-input-number v-model:value="rest" :min="1" :max="56" :show-button="false" />
          </div>
        </template>
      </div>
      <span v-if="!options.length" class="text-xs text-fig-text-secondary">
        {{ $t('vacationSchedule.work.noPeriods') }}
      </span>
      <div class="flex justify-end gap-2">
        <n-button @click="visible = false">{{ $t('content.cancel') }}</n-button>
        <n-button type="primary" :disabled="!canSave" :loading="saving" @click="onSave">
          {{ $t('content.add') }}
        </n-button>
      </div>
    </div>
  </UIModal>
</template>
