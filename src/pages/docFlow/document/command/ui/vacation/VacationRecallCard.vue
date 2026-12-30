<script setup>
  // 44 — bitta xodim: ishga chiqish sanasi tanlanadi, dam olgan va qolgan kunlarni tizim hisoblaydi.
  import { UIDayPicker } from '@/components/index.js'
  import { Dismiss16Regular, Warning16Regular } from '@vicons/fluent'
  import { NIcon } from 'naive-ui'
  import i18n from '@/i18n/index.js'
  import VacationCard from './VacationCard.vue'
  import VacationNote from './VacationNote.vue'
  import VacationSection from './VacationSection.vue'
  import { addDays, dmy, isLabour, isoDay, toMs } from './vacationGrant.js'
  import {
    isBackOff,
    isSplit,
    isWeekend,
    NEXT,
    recallItem,
    recallMonths,
    recallState,
    THIS,
    workYear,
    workYearText
  } from './vacationRecall.js'

  const props = defineProps({
    id: { type: Number, required: true },
    form: { type: Object, required: true },
    name: { type: String, required: true },
    // Chaqirib olish mumkin bo'lgan ta'tillar: undefined — yuklanmoqda.
    source: { type: Object, default: undefined },
    index: { type: Number, default: 0 },
    many: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false }
  })
  defineEmits(['remove', 'apply'])
  const { t } = i18n.global
  const tr = (key, args) => t(`commandPage.vacation_recall.${key}`, args ?? {})
  const form = props.form
  const touched = ref(false)

  const leave = computed(() => form.leave)
  const leaves = computed(() => props.source?.leaves ?? (form.leave ? [form.leave] : []))
  const noLeave = computed(() => Boolean(props.source) && !leaves.value.length && !form.leave)
  const today = new Date().setHours(0, 0, 0, 0)
  const pickLeave = (id) => {
    form.leave = leaves.value.find((v) => v.id === id) ?? null
    Object.assign(form, { back: null, rest: null, month: null, socialMonth: null, consent: null })
  }
  // Yagona ta'til o'zi tanlanadi; tahrirda saqlangani yangilanadi.
  watch(
    () => props.source,
    (v) => {
      if (!v || props.readonly) return
      const current = v.leaves.find((l) => l.id === form.leave?.id)
      if (current) form.leave = current
      else if (!form.leave && v.leaves.length === 1) pickLeave(v.leaves[0].id)
    },
    { immediate: true }
  )
  const leaveOptions = computed(() =>
    leaves.value.map((v) => ({
      value: v.id,
      label: `${dmy(v.from)} – ${dmy(v.to)} · ${t('commandPage.form_46.days', { n: v.all_day })} · № ${v.order.number ?? '—'}`
    }))
  )

  const state = computed(() => recallState(form))
  const split = computed(() => isSplit(state.value, form.rest))
  const months = computed(() => recallMonths(state.value, form))
  const consentOff = (ts) => ts > today || Boolean(form.back && ts > form.back)
  const setBack = (v) => {
    form.back = v
    if (form.consent && consentOff(form.consent)) form.consent = null
    // Faqat bittasi qoidaga mos bo'lsa, o'shani tanlab qo'yamiz.
    const ok = state.value ? [THIS, NEXT].filter((k) => !state.value.warnings[k].length) : []
    setRest(ok.length === 1 ? ok[0] : null)
  }
  // Bitta oy qolsa tanlash shart emas.
  const keep = (list, v) => (list.includes(v) ? v : list.length === 1 ? list[0] : null)
  const setRest = (v) => {
    form.rest = v
    form.month = keep(months.value.main, form.month)
    form.socialMonth = keep(months.value.social, form.socialMonth)
  }

  const yearOptions = computed(() => {
    if (!state.value) return []
    const end = dmy(isoDay(state.value.yearEnd))
    const start = dmy(isoDay(addDays(state.value.yearEnd, 1)))
    return [
      {
        value: THIS,
        label: tr('this_year', { date: end }),
        warn: state.value.warnings[THIS].length > 0
      },
      {
        value: NEXT,
        label: tr('next_year', { date: start }),
        warn: state.value.warnings[NEXT].length > 0
      }
    ]
  })
  // Tavsiya etilmaydigan variant yonida belgi turadi, lekin tanlanadi.
  const renderYear = (o) =>
    h('span', { class: 'flex items-center gap-1.5' }, [
      o.label,
      o.warn &&
        h(NIcon, { size: 16, class: 'shrink-0 text-fig-chip-amber-text' }, () =>
          h(Warning16Regular)
        )
    ])
  const monthOptions = (list, note) =>
    list.map((m) => {
      const name = t(`commandPage.form_46.months.m${Number(m.slice(5))}`)
      return {
        value: m,
        label: `${name.charAt(0).toUpperCase()}${name.slice(1)} ${m.slice(0, 4)}${note ? ` · ${note}` : ''}`
      }
    })

  const text = (w) => tr(w.key, { ...w.args, kind: state.value ? tr(state.value.kind) : '' })
  const backWarnings = computed(() => {
    if (!form.back || props.readonly) return []
    return [isWeekend(form.back) && tr('w_weekend'), state.value?.social && tr('w_social')].filter(
      Boolean
    )
  })
  const topWarnings = computed(() => {
    if (props.readonly) return []
    return [
      props.source?.caution && tr(`c_${props.source.caution}`),
      leave.value && toMs(leave.value.to) < today && tr('w_ended', { date: dmy(leave.value.to) })
    ].filter(Boolean)
  })
  const restWarnings = computed(() =>
    form.rest && state.value && !props.readonly ? state.value.warnings[form.rest].map(text) : []
  )
  const warnCount = computed(
    () => topWarnings.value.length + backWarnings.value.length + restWarnings.value.length
  )

  const restReady = computed(() =>
    Boolean(form.rest && form.month && (!split.value || form.socialMonth))
  )
  const ready = computed(() => Boolean(leave.value && form.back && restReady.value))
  const backError = computed(() => (touched.value && !form.back ? tr('back_required') : ''))
  const restError = computed(() => {
    if (!touched.value || restReady.value) return ''
    return tr(form.rest ? 'month_required' : 'year_required')
  })

  const dayFields = computed(() => {
    const s = state.value
    const days = (n) => t('commandPage.form_46.days', { n })
    const parts =
      s?.stayDays && s.labour
        ? ` (${tr('rest_parts', { labour: s.labour, stay: s.stayDays, kind: tr(s.kind) })})`
        : ''
    return [
      { key: 'taken', value: s ? days(s.taken) : '' },
      { key: 'left', value: s ? `${days(s.rest)}${parts}` : '' }
    ]
  })
  const kindOrder = (v) => (v.id === 'main' ? 0 : isLabour(v.id) ? 1 : 2)
  const dayNote = computed(() => {
    const { days, before, left } = leave.value
    const parts = [...(days ?? [])].sort((a, b) => kindOrder(a) - kindOrder(b))
    return [
      !days && tr('days_unknown'),
      parts.length > 1 && parts.map((v) => `${v.value} ${tr(`kinds.k${v.id}`)}`).join(' + '),
      before > 0 && tr('before', { n: before }),
      left > 0 && tr('not_given', { n: left })
    ]
      .filter(Boolean)
      .join(', ')
  })
  const info = computed(() => [
    { key: 'dates', value: `${dmy(leave.value.from)} – ${dmy(leave.value.to)}` },
    { key: 'all_day', value: t('commandPage.form_46.days', { n: leave.value.all_day }) },
    {
      key: state.value?.overdue ? 'work_year_past' : 'work_year',
      value: workYearText(leave.value)
    },
    {
      key: 'order',
      value: `№ ${leave.value.order.number ?? '—'}`,
      note: dmy(leave.value.order.date)
    }
  ])
  const card = computed(() => ({
    collapsed: form.collapsed,
    period: leave.value && workYear(leave.value),
    from: leave.value?.from,
    to: form.back && addDays(form.back, -1),
    work_day: form.back
  }))

  // Boshqa kartadagi tanlov shu xodimga mos kelganicha ko'chadi; rozilik sanasi har kimniki alohida.
  const apply = (src) => {
    if (!leave.value || isBackOff(leave.value, src.back)) return false
    setBack(src.back)
    setRest(src.rest)
    if (months.value.main.includes(src.month)) form.month = src.month
    if (months.value.social.includes(src.socialMonth)) form.socialMonth = src.socialMonth
    return ready.value
  }
  const submit = () => {
    touched.value = true
    if (ready.value) return recallItem(props.id, form)
    // Xatosi ko'rinishi uchun yopiq karta ochiladi.
    form.collapsed = false
    return null
  }
  defineExpose({ submit, apply })
</script>

<template>
  <VacationCard
    :name="name"
    :form="card"
    :ready="ready"
    :days="state?.taken ?? 0"
    :index="index"
    :many="many"
    :off-days="false"
    readonly
    @toggle="form.collapsed = !form.collapsed"
  >
    <template #status>
      <n-spin v-if="!source && !readonly" :size="14" />
      <span
        v-if="noLeave"
        class="rounded-full bg-fig-red-50 px-2 py-0.5 text-xs font-semibold text-fig-text-red"
        >{{ tr('not_on_leave') }}</span
      >
      <span
        v-if="warnCount"
        class="rounded-full bg-fig-chip-amber px-2 py-0.5 text-xs font-semibold text-fig-chip-amber-text"
      >
        {{ tr('warnings', { n: warnCount }) }}
      </span>
      <template v-if="many && !readonly">
        <n-button
          v-if="ready && !form.collapsed"
          size="tiny"
          secondary
          type="primary"
          @click="$emit('apply', { ...form })"
        >
          {{ tr('apply_all') }}
        </n-button>
        <n-button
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
    </template>

    <VacationNote v-if="noLeave" :text="tr('no_leave')" />
    <div v-else class="flex flex-col gap-2 pt-1">
      <n-select
        v-if="leaves.length > 1"
        :value="form.leave?.id ?? null"
        :options="leaveOptions"
        :placeholder="tr('leave_ph')"
        :status="touched && !leave ? 'error' : undefined"
        @update:value="pickLeave"
      />
      <VacationNote v-for="w in topWarnings" :key="w" :text="w" />
      <section
        v-if="leave"
        class="overflow-hidden rounded-lg border border-surface-line bg-surface-section"
      >
        <!-- gap-px va fon — katakchalar orasidagi chiziq -->
        <dl class="grid grid-cols-2 gap-px bg-surface-line md:grid-cols-4">
          <div v-for="v in info" :key="v.key" class="bg-surface-section px-3 py-1.5">
            <dt class="text-xs text-textColor2">{{ tr(v.key) }}</dt>
            <dd class="text-sm font-semibold text-textColor1">
              {{ v.value
              }}<span v-if="v.note" class="ml-1 text-xs font-normal text-textColor2">{{
                v.note
              }}</span>
            </dd>
          </div>
        </dl>
        <p v-if="dayNote" class="border-t border-surface-line px-3 py-1 text-xs text-textColor2">
          {{ dayNote }}
        </p>
      </section>

      <VacationSection :title="tr('s_back')" :error="backError">
        <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
          <label class="block">
            <span class="mb-0.5 block text-xs text-textColor2">{{ tr('back') }}</span>
            <UIDayPicker
              :value="form.back"
              class="w-full"
              mode="day"
              :quick="false"
              :disabled="readonly || !leave"
              :is-date-disabled="(ts) => isBackOff(leave, ts)"
              :default-calendar-start-time="leave ? toMs(leave.from) : undefined"
              :status="backError ? 'error' : undefined"
              @update:value="setBack"
            />
          </label>
          <label v-for="d in dayFields" :key="d.key" class="block">
            <span class="mb-0.5 block text-xs text-textColor2">{{ tr(d.key) }}</span>
            <n-input :value="d.value" disabled placeholder="—" />
          </label>
        </div>
        <VacationNote v-for="w in backWarnings" :key="w" :text="w" />
      </VacationSection>

      <template v-if="form.back">
        <VacationSection :title="tr('s_rest')" :error="restError">
          <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ tr('year') }}</span>
              <n-select
                :value="form.rest"
                :options="yearOptions"
                :render-label="renderYear"
                :render-tag="({ option }) => option.label"
                :consistent-menu-width="false"
                :placeholder="tr('year_ph')"
                :status="touched && !form.rest ? 'error' : undefined"
                @update:value="setRest"
              />
            </label>
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{
                tr(split ? 'month_labour' : 'month')
              }}</span>
              <n-select
                v-model:value="form.month"
                :options="
                  monthOptions(months.main, split ? tr('n_labour', { n: state.labour }) : '')
                "
                :disabled="!form.rest"
                :placeholder="tr('month_ph')"
                :status="touched && !form.month ? 'error' : undefined"
              />
            </label>
            <label v-if="split" class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{
                tr('month_stay', { kind: tr(state.kind) })
              }}</span>
              <n-select
                v-model:value="form.socialMonth"
                :options="
                  monthOptions(
                    months.social,
                    tr('n_stay', { n: state.stayDays, kind: tr(state.kind) })
                  )
                "
                :placeholder="tr('month_ph')"
                :status="touched && !form.socialMonth ? 'error' : undefined"
              />
            </label>
          </div>
          <VacationNote v-for="w in restWarnings" :key="w" :text="w" />
        </VacationSection>

        <VacationSection :title="tr('s_consent')">
          <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
            <UIDayPicker
              v-model:value="form.consent"
              class="w-full"
              mode="day"
              :quick="false"
              :is-date-disabled="consentOff"
            />
          </div>
        </VacationSection>
      </template>
    </div>
  </VacationCard>
</template>
