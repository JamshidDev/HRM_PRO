<script setup>
  // To'liq berish (41): davrning hamma kuni, HR faqat chiqish sanasini kiritadi.
  import { Warning16Regular } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'
  import VacationCard from './VacationCard.vue'
  import VacationDates from './VacationDates.vue'
  import VacationPeriodSelect from './VacationPeriodSelect.vue'
  import { isoDay, MIN_LEAVE, num, planMonthOf, planMonthText, SOCIAL_IDS, yearEndOf } from './vacationGrant.js'
  import { useLeaveDates } from './useLeaveDates.js'

  const props = defineProps({
    form: { type: Object, required: true },
    name: { type: String, required: true },
    // Grafikdagi davrlar: undefined — yuklanmoqda.
    periods: { type: Array, default: undefined },
    last: { type: Object, default: undefined },
    index: { type: Number, default: 0 },
    many: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false }
  })
  defineEmits(['remove'])
  const { t } = i18n.global
  const form = props.form

  const period = computed(() => form.period)
  const list = computed(() => props.periods ?? (form.period ? [form.period] : []))
  const free = computed(() => list.value.filter((p) => !p.used))
  const sum = (items) => items.reduce((acc, v) => acc + num(v.value), 0)
  // Farzandlar uchun kun faqat arizada so'ralsa qo'shiladi (MK 401) — majburlanmaydi.
  const socialDays = computed(() => sum((period.value?.additional ?? []).filter((v) => SOCIAL_IDS.includes(v.id))))
  const isLate = computed(() => Boolean(!props.readonly && period.value && form.from && form.from > yearEndOf(period.value)))
  const days = computed(() => (period.value ? period.value.all_days - (form.with_social ? 0 : socialDays.value) : 0))
  const extra = computed(() => sum(period.value?.additional ?? []) - (form.with_social ? 0 : socialDays.value))

  const canRun = () => Boolean(form.from && days.value && !props.readonly)
  const { loading, failed, calculate, schedule } = useLeaveDates(form, days, canRun)

  const selectPeriod = (id) => {
    form.period = list.value.find((p) => p.id === id) ?? null
    form.with_social = false
    schedule()
  }
  const onSocial = (v) => {
    form.with_social = v
    schedule()
  }
  // Ish yili tugagan — belgi olinadi, sanalar qayta hisoblanadi.
  watch(isLate, (v) => v && form.with_social && onSocial(false), { immediate: true })

  // Oyi tanlangan eng eski olinmagan davr, bo'lmasa — eng eskisi.
  const applyPeriods = () => {
    if (!props.periods || props.readonly) return
    const current = free.value.find((p) => p.id === form.period?.id)
    if (!current) return selectPeriod((free.value.findLast((p) => p.month) ?? free.value.at(-1))?.id)
    // Grafikda kun o'zgargan bo'lsa sanalar qayta hisoblanadi.
    const changed = current.all_days !== form.period.all_days
    form.period = current
    if (changed || (form.from && !form.to)) schedule()
  }
  watch(() => props.periods, applyPeriods, { immediate: true })

  const noPeriod = computed(() => {
    if (!props.periods || props.readonly || free.value.length) return ''
    return t(`commandPage.vacation.${list.value.length ? 'no_full_period' : 'no_period'}`)
  })
  const parts = computed(() => {
    if (!period.value) return ''
    return extra.value
      ? t('commandPage.form_46.parts', { main: days.value - extra.value, extra: extra.value })
      : t('commandPage.form_46.only_main')
  })
  // Ogohlantirishlar saqlashni to'xtatmaydi.
  const warnings = computed(() => {
    const p = period.value
    if (!p || props.readonly) return []
    const items = []
    if (!p.month && p.all_days === MIN_LEAVE && !p.additional.length)
      items.push(t('commandPage.vacation.w_default', { n: MIN_LEAVE }))
    if (p.month && form.from && isoDay(form.from).slice(0, 7) !== planMonthOf(p))
      items.push(t('commandPage.form_46.w_month', { month: planMonthText(p) }))
    return items
  })

  const ready = computed(() => Boolean(period.value && form.from && form.to && form.work_day && !loading.value))
  const touched = ref(false)
  const submit = () => {
    touched.value = true
    if (!ready.value) {
      // Xatosi ko'rinishi uchun yopiq karta ochiladi.
      form.collapsed = false
      return null
    }
    return {
      schedule_id: period.value.id,
      period_from: period.value.period_from,
      period_to: period.value.period_to,
      from: isoDay(form.from),
      to: isoDay(form.to),
      work_day: isoDay(form.work_day),
      all_day: days.value
    }
  }
  defineExpose({ submit })
</script>

<template>
  <VacationCard
    :name="name"
    :index="index"
    :many="many"
    :readonly="readonly"
    :last="last"
    :loading="loading"
    :ready="ready"
    :days="days"
    :form="form"
    @toggle="form.collapsed = !form.collapsed"
    @remove="$emit('remove')"
  >
    <div class="flex flex-wrap items-end gap-2">
      <VacationPeriodSelect
        class="min-w-[300px] flex-1"
        :value="period?.id"
        :periods="list"
        :loading="!periods && !readonly"
        full-only
        :status="touched && !period ? 'error' : undefined"
        @update:value="selectPeriod"
      />
      <div class="w-[250px]">
        <div class="mb-1 truncate text-xs text-textColor2">{{ $t('commandPage.form_46.total_leave') }}</div>
        <!-- Jami kun grafikniki — bu yerda o'zgartirilmaydi -->
        <div
          class="flex h-[34px] items-center gap-2 rounded-lg border border-surface-line px-3 text-sm"
          :title="$t('commandPage.form_46.total_locked')"
        >
          <template v-if="period">
            <span class="shrink-0 font-semibold text-textColor1">{{ $t('commandPage.form_46.days', { n: days }) }}</span>
            <span class="truncate text-xs text-textColor2">{{ parts }}</span>
          </template>
          <span v-else class="text-textColor2">—</span>
        </div>
      </div>
    </div>
    <n-checkbox v-if="socialDays && !isLate" :checked="form.with_social" size="small" @update:checked="onSocial">
      <span class="text-xs">{{ $t('commandPage.vacation.with_social', { n: socialDays }) }}</span>
    </n-checkbox>
    <VacationDates
      :form="form"
      :loading="loading"
      :failed="failed"
      :can-calculate="canRun()"
      :touched="touched"
      @from="schedule"
      @calculate="calculate"
    />
    <div
      v-for="w in warnings"
      :key="w"
      class="flex items-start gap-1.5 rounded-md bg-warning/10 px-2 py-1 text-xs text-textColor1"
    >
      <n-icon size="16" class="shrink-0 text-warning" :component="Warning16Regular" />
      <span>{{ w }}</span>
    </div>
    <div v-if="noPeriod" class="text-xs text-danger">{{ noPeriod }}</div>
  </VacationCard>
</template>
