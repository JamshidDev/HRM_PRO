<script setup>
  // 43 — bitta xodim: sabab va uning davri kiritiladi, kunlar va yangi muddatni tizim hisoblaydi.
  import { UIDayPicker } from '@/components/index.js'
  import { Dismiss16Regular } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'
  import VacationCard from './VacationCard.vue'
  import VacationNote from './VacationNote.vue'
  import VacationSection from './VacationSection.vue'
  import { addDays, dmy, isoDay, periodLabel, toMs } from './vacationGrant.js'
  import {
    extendItem,
    extendPlan,
    isDayOff,
    MAX_BACK_SHIFT,
    MAX_CAUSE_DAYS,
    overlapDays,
    overlaps,
    plus,
    REASONS
  } from './vacationExtend.js'

  const props = defineProps({
    id: { type: Number, required: true },
    form: { type: Object, required: true },
    name: { type: String, required: true },
    // Uzaytirish mumkin bo'lgan ta'tillar va band davrlar: undefined — yuklanmoqda.
    source: { type: Object, default: undefined },
    index: { type: Number, default: 0 },
    many: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false }
  })
  defineEmits(['remove'])
  const { t } = i18n.global
  const tr = (key, args) => t(`commandPage.vacation_extend.${key}`, args ?? {})
  const form = props.form
  const touched = ref(false)

  const leave = computed(() => form.leave)
  const leaves = computed(() => props.source?.leaves ?? (form.leave ? [form.leave] : []))
  const noLeave = computed(() => Boolean(props.source) && !leaves.value.length)
  const pickLeave = (id) => {
    form.leave = leaves.value.find((v) => v.id === id) ?? null
    Object.assign(form, { from: null, to: null, back: null, autoBack: null })
  }
  // Yagona ta'til o'zi tanlanadi; tahrirda saqlangani yangilanadi.
  watch(
    () => props.source,
    (v) => {
      if (!v || props.readonly) return
      const current = v.leaves.find((l) => l.id === form.leave?.id)
      if (current) form.leave = current
      else pickLeave(v.leaves.length === 1 ? v.leaves[0].id : null)
    },
    { immediate: true }
  )
  const leaveOptions = computed(() =>
    leaves.value.map((v) => ({
      value: v.id,
      label: `${dmy(v.from)} – ${dmy(v.to)} · ${t('commandPage.form_46.days', { n: v.all_day })} · № ${v.order.number ?? '—'}`
    }))
  )
  const reasonOptions = computed(() =>
    REASONS.filter((v) => v !== 'maternity' || props.source?.female || form.reason === v).map((v) => ({
      value: v,
      label: tr(`reasons.${v}`)
    }))
  )
  const label = (key) => tr(`${key}.${form.reason ?? 'none'}`)
  // Boshqa sababga oldingi hujjat raqami to'g'ri kelmaydi.
  const setReason = (v) => Object.assign(form, { reason: v, doc: '' })

  // Tasdiqlangan buyruqda kalendar yuklanmaydi — saqlangan hisob ko'rsatiladi.
  const plan = computed(() => {
    if (props.readonly || !props.source) return form.plan
    return extendPlan({
      leave: form.leave,
      from: isoDay(form.from),
      to: isoDay(form.to),
      holidays: props.source.holidays
    })
  })
  watch(
    plan,
    (v) => {
      if (props.readonly || !props.source) return
      form.plan = v
      // Smenali xodimda HR o'zgartirgan kun hisob o'zgarmaguncha saqlanadi.
      if (v?.back === form.autoBack) return
      Object.assign(form, { autoBack: v?.back ?? null, back: toMs(v?.back) })
    },
    { immediate: true }
  )

  const setFrom = (v) => {
    form.from = v
    if (v && form.to && (form.to < v || form.to > addDays(v, MAX_CAUSE_DAYS))) form.to = null
  }
  // Ta'tildan tashqarida boshlangan yoki tugagan davrni ham kiritish mumkin, lekin ta'tilga tegishi shart.
  const fromOff = (ts) => !leave.value || ts > toMs(leave.value.to)
  const toOff = (ts) =>
    !leave.value ||
    ts < Math.max(form.from ?? 0, toMs(leave.value.from)) ||
    Boolean(form.from && ts > addDays(form.from, MAX_CAUSE_DAYS))
  const backOff = (ts) => {
    const d = isoDay(ts)
    const p = plan.value
    return !p || d <= p.end || d > plus(p.back, MAX_BACK_SHIFT) || isDayOff(d, props.source?.holidays ?? [])
  }
  const letterOff = (ts) => ts > Date.now()

  // Buyruq chiqmaydigan holatlar.
  const blocks = computed(() => {
    const p = plan.value
    if (!p || props.readonly || !props.source) return []
    const cause = { from: isoDay(form.from), to: isoDay(form.to) }
    const span = { from: p.start, to: p.end }
    const used = leave.value.causes.find((c) => overlaps(c, cause))
    const busy = props.source.busy.filter((b) => b.vacation_id !== leave.value.id && overlaps(b, span))
    return [
      cause.from < leave.value.from && tr('b_early', { from: dmy(cause.from), start: dmy(leave.value.from) }),
      used && tr('b_used', { from: dmy(used.from), to: dmy(used.to) }),
      ...busy.map((b) =>
        tr(b.vacation_id ? 'b_leave' : 'b_trip', {
          from: dmy(b.from),
          to: dmy(b.to),
          number: b.number ?? '—',
          n: overlapDays(b, span)
        })
      )
    ].filter(Boolean)
  })
  const warnings = computed(() =>
    plan.value && leave.value?.social && !props.readonly ? [tr('w_social', { n: leave.value.social })] : []
  )

  const causeReady = computed(() => Boolean(form.reason && form.from && form.to && plan.value))
  const ready = computed(() => Boolean(leave.value && causeReady.value && form.back && !blocks.value.length))
  const causeError = computed(() => {
    if (props.readonly || !leave.value) return ''
    if (props.source && form.from && form.to && !plan.value) return tr('no_days')
    if (!touched.value || causeReady.value) return ''
    return tr(form.reason ? 'dates_required' : 'reason_required')
  })
  const backError = computed(() => (touched.value && plan.value && !form.back ? tr('back_required') : ''))

  const info = computed(() => [
    { key: 'dates', value: `${dmy(leave.value.from)} – ${dmy(leave.value.to)}` },
    { key: 'all_day', value: t('commandPage.form_46.days', { n: leave.value.all_day }) },
    { key: 'work_year', value: periodLabel(leave.value) },
    { key: 'order', value: `№ ${leave.value.order.number ?? '—'}`, note: dmy(leave.value.order.date) }
  ])
  const totals = computed(() => [
    { key: 'unused', value: t('commandPage.form_46.days', { n: plan.value.days }) },
    { key: 'term', value: `${dmy(plan.value.start)} – ${dmy(plan.value.end)}` }
  ])
  const card = computed(() => ({
    collapsed: form.collapsed,
    period: leave.value,
    from: plan.value?.start,
    to: plan.value?.end,
    work_day: form.back
  }))

  const submit = () => {
    touched.value = true
    if (ready.value) return { data: extendItem(props.id, form) }
    // Xatosi ko'rinishi uchun yopiq karta ochiladi.
    form.collapsed = false
    return { block: noLeave.value || blocks.value.length > 0 }
  }
  defineExpose({ submit })
</script>

<template>
  <VacationCard
    :name="name"
    :form="card"
    :ready="ready"
    :days="plan?.days ?? 0"
    :index="index"
    :many="many"
    :off-days="false"
    readonly
    @toggle="form.collapsed = !form.collapsed"
  >
    <template #status>
      <n-spin v-if="!source && !readonly" :size="14" />
      <span
        v-if="noLeave || blocks.length"
        class="rounded-full bg-fig-red-50 px-2 py-0.5 text-xs font-semibold text-fig-text-red"
        >{{ tr('not_allowed') }}</span
      >
      <span
        v-else-if="warnings.length"
        class="rounded-full bg-fig-chip-amber px-2 py-0.5 text-xs font-semibold text-fig-chip-amber-text"
      >
        {{ $t('commandPage.vacation_recall.warnings', { n: warnings.length }) }}
      </span>
      <n-button
        v-if="many && !readonly"
        size="tiny"
        type="error"
        secondary
        circle
        :title="$t('documentPage.command.form.removeWorker')"
        :aria-label="$t('documentPage.command.form.removeWorker')"
        @click="$emit('remove')"
      >
        <template #icon><Dismiss16Regular /></template>
      </n-button>
    </template>

    <VacationNote v-if="noLeave" :text="tr('no_leave')" danger small />
    <div v-else class="flex flex-col gap-2 pt-1">
      <n-select
        v-if="leaves.length > 1"
        :value="form.leave?.id ?? null"
        :options="leaveOptions"
        :placeholder="tr('leave_ph')"
        :status="touched && !leave ? 'error' : undefined"
        @update:value="pickLeave"
      />
      <template v-if="leave">
        <!-- gap-px va fon — katakchalar orasidagi chiziq -->
        <dl
          class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-surface-line bg-surface-line md:grid-cols-4"
        >
          <div v-for="v in info" :key="v.key" class="bg-surface-section px-3 py-1.5">
            <dt class="text-xs text-textColor2">{{ $t(`commandPage.vacation_recall.${v.key}`) }}</dt>
            <dd class="text-sm font-semibold text-textColor1">
              {{ v.value
              }}<span v-if="v.note" class="ml-1 text-xs font-normal text-textColor2">{{ v.note }}</span>
            </dd>
          </div>
        </dl>

        <VacationSection :title="tr('s_cause')" :error="causeError">
          <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ tr('reason') }}</span>
              <n-select
                :value="form.reason"
                :options="reasonOptions"
                :placeholder="tr('reason_ph')"
                :status="touched && !form.reason ? 'error' : undefined"
                @update:value="setReason"
              />
            </label>
            <div class="grid grid-cols-2 gap-2">
              <label class="block">
                <span class="mb-0.5 block text-xs text-textColor2">{{ tr('from', { period: label('periods') }) }}</span>
                <UIDayPicker
                  :value="form.from"
                  class="w-full"
                  mode="day"
                  :quick="false"
                  :is-date-disabled="fromOff"
                  :default-calendar-start-time="toMs(leave.from)"
                  :status="touched && !form.from ? 'error' : undefined"
                  @update:value="setFrom"
                />
              </label>
              <label class="block">
                <span class="mb-0.5 block text-xs text-textColor2">{{ tr('to') }}</span>
                <UIDayPicker
                  v-model:value="form.to"
                  class="w-full"
                  mode="day"
                  :quick="false"
                  :is-date-disabled="toOff"
                  :default-calendar-start-time="form.from ?? toMs(leave.from)"
                  :status="touched && !form.to ? 'error' : undefined"
                />
              </label>
            </div>
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ label('docs') }}</span>
              <n-input v-model:value="form.doc" :maxlength="50" :placeholder="tr('doc_ph')" />
            </label>
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ tr('letter') }}</span>
              <UIDayPicker
                v-model:value="form.letter"
                class="w-full"
                mode="day"
                :quick="false"
                :is-date-disabled="letterOff"
              />
            </label>
          </div>
        </VacationSection>

        <VacationSection v-if="plan" :title="tr('s_term')" :error="backError">
          <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
            <label v-for="d in totals" :key="d.key" class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ tr(d.key) }}</span>
              <n-input :value="d.value" disabled />
            </label>
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ $t('commandPage.vacation_recall.back') }}</span>
              <UIDayPicker
                v-model:value="form.back"
                class="w-full"
                mode="day"
                :quick="false"
                :is-date-disabled="backOff"
                :status="backError ? 'error' : undefined"
              />
            </label>
          </div>
          <VacationNote v-for="b in blocks" :key="b" :text="b" danger small />
          <VacationNote v-for="w in warnings" :key="w" :text="w" small />
        </VacationSection>
      </template>
    </div>
  </VacationCard>
</template>
