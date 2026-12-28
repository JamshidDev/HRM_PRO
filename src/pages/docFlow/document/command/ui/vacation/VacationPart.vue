<script setup>
  // Qisman berish (46): davr olinmagan bo'lsa birinchi qism, olingan bo'lsa — keyingi qism.
  import { UIDayPicker } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import VacationCard from './VacationCard.vue'
  import VacationDates from './VacationDates.vue'
  import VacationPeriodSelect from './VacationPeriodSelect.vue'
  import { useLeaveDates } from './useLeaveDates.js'
  import {
    addDays, allowedRanges, basisText, DAY_IDS, dmy, GROUPS, isAllowed, isLabour, isoDay, MAIN, MIN_LEAVE, MIN_PART,
    num, REASON_ARTICLES, SECOND_DAY, SOCIAL_IDS, SOCIAL_MIN, toMs, totalOf, valueOf
  } from './vacationGrant.js'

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
  const tv = (key, args) => t(`commandPage.vacation.${key}`, args ?? {})
  const componentStore = useComponentStore()
  const form = props.form
  const MOVE = 'move'
  const PAY = 'pay'
  const COLS = { gridTemplateColumns: 'minmax(0, 1fr) 132px' }

  const period = computed(() => form.period)
  const list = computed(() => props.periods ?? (form.period ? [form.period] : []))
  const open = computed(() => list.value.filter((p) => p.left))
  const touched = ref(false)

  const typeName = (id) => {
    if (id === MAIN) return t('vacationSchedule.grid.mainDay')
    if (id === SECOND_DAY) return t('documentPage.command.form.second_day')
    return componentStore.vacationAdditional.find((v) => v.id === id)?.name ?? ''
  }
  const reasonOptions = computed(() =>
    Object.entries(REASON_ARTICLES).map(([id, n]) => ({
      value: Number(id),
      label: `${tv(`reasons.r${id}`)} (${t('commandPage.form_89.article', { n })})`
    }))
  )

  const items = computed(() => period.value?.items ?? [])
  // Eski buyruqda kunlar turi yozilmagan: faqat jami qoldiq aniq, uni HR turlarga erkin bo'ladi.
  const unknown = computed(() => items.value.some((v) => !v.split))
  const yearEnd = computed(() => {
    const d = new Date(toMs(period.value?.period_from))
    return new Date(d.getFullYear() + 1, d.getMonth(), d.getDate() - 1).getTime()
  })
  const isLate = computed(() => Boolean(period.value && form.from && form.from > yearEnd.value))
  const left = computed(() => (period.value ? Math.max(0, period.value.all_days - period.value.used) : 0))
  // Hamma tur doim ko'rinadi; grafikda kuni yo'q tur o'chiq turadi.
  const rows = computed(() =>
    DAY_IDS.map((id) => {
      const total = period.value ? totalOf(period.value, id) : 0
      const prior = items.value.reduce((acc, v) => acc + valueOf(v.split, id) + valueOf(v.comp, id), 0)
      // Ish yili tugagan — farzandlar uchun kun kuygan.
      const burnt = isLate.value && SOCIAL_IDS.includes(id)
      const max = burnt ? 0 : unknown.value ? (total ? left.value : 0) : Math.max(0, total - prior)
      return { id, total, prior, max, now: num(form.now[id]) }
    })
  )
  const rowOf = (id) => rows.value.find((r) => r.id === id)
  const groups = computed(() => GROUPS.map((g) => ({ ...g, rows: g.ids.map(rowOf) })))
  const sumOf = (list, key) => list.reduce((acc, r) => acc + r[key], 0)
  const labour = computed(() => rows.value.filter((r) => isLabour(r.id)))
  // Beriladigan kun alohida kiritilmaydi — turlar yig'indisi.
  const days = computed(() => sumOf(rows.value, 'now'))
  const labourDays = computed(() => sumOf(labour.value, 'now'))
  const labourLeft = computed(() => Math.min(left.value, sumOf(labour.value, 'max')))
  const labourOf = (split) => split.reduce((acc, v) => acc + (isLabour(v.id) ? num(v.value) : 0), 0)
  // Turi noma'lum qism 14 kundan kam bo'lmasa — 14 kunlik qism olingan sanaladi.
  const closed = computed(() => items.value.some((v) => (v.split ? labourOf(v.split) : v.days) >= MIN_PART))
  const socialError = computed(() =>
    rows.value.some((r) => SOCIAL_IDS.includes(r.id) && r.total > 0 && r.total < SOCIAL_MIN)
      ? tv('e_social', { n: SOCIAL_MIN })
      : ''
  )
  const active = computed(() => Boolean(left.value && !socialError.value))
  const broken = computed(() => active.value && !closed.value && labourLeft.value < MIN_PART)
  // Davrdan hali olinmagan — birinchi qism: hammasini berish «To'liq berish»da.
  const isFirst = computed(() => !period.value?.used)
  const error = computed(() => {
    if (!days.value || !active.value) return ''
    const over = rows.value.find((r) => r.now > r.max)
    if (over) return tv('e_type', { name: typeName(over.id), n: over.max })
    if (days.value > left.value) return tv('e_left', { left: left.value, n: days.value })
    if (isFirst.value && labourDays.value && labourDays.value === labourLeft.value)
      return tv('e_full', { n: labourLeft.value })
    return !labourDays.value || isAllowed(labourDays.value, labourLeft.value, closed.value)
      ? ''
      : tv('e_reserve', { n: labourDays.value, left: labourLeft.value - labourDays.value, min: MIN_PART })
  })
  const valid = computed(() => Boolean(days.value && active.value && !error.value))

  const canRun = () => Boolean(form.from && valid.value && !props.readonly)
  const { loading, failed, calculate, schedule } = useLeaveDates(form, days, canRun)
  // Qayta hisobda qolgan kun qatori miltillamaydi — kiritish noto'g'ri bo'lsagina yashiriladi.
  const calculated = ref(Boolean(form.to))
  watch(
    () => form.to,
    (v) => v && (calculated.value = true)
  )
  const onInput = () => {
    schedule()
    if (!canRun()) calculated.value = false
  }
  const onDays = (id, v) => {
    form.now[id] = v
    onInput()
  }

  const selectPeriod = (id) => {
    Object.assign(form, {
      period: list.value.find((p) => p.id === id) ?? null,
      now: {},
      rest: MOVE,
      comp: null,
      month: null
    })
    calculated.value = false
    schedule()
  }
  // Avval bir qismi olingan davr, bo'lmasa eng eski olinmagani.
  watch(
    () => props.periods,
    () => {
      if (!props.periods || props.readonly) return
      const current = open.value.find((p) => p.id === form.period?.id)
      if (!current) return selectPeriod((open.value.find((p) => p.used) ?? open.value.at(-1))?.id)
      form.period = current
      if (form.from && !form.to) onInput()
    },
    { immediate: true }
  )

  // 14 kunlik qism hali olinmagan va shu buyruqda ham berilmayapti.
  const reserveAfter = computed(() => valid.value && !closed.value && !broken.value && labourDays.value < MIN_PART)
  // Zaxiradagi 14 kun shu ish yilida to'liq tugashi kerak (MK 230) — eng kech boshlanish kuni.
  const reserveStart = computed(() => addDays(yearEnd.value, 1 - MIN_PART))
  const reserveError = computed(() =>
    reserveAfter.value && !isLate.value && form.to && form.to >= reserveStart.value
      ? tv('e_reserve_late', { n: MIN_PART, date: dmy(reserveStart.value) })
      : ''
  )

  // Qolgan kun: faqat mehnat ta'tili kunlari; farzandlar uchun va donor kunlari ariza bilan olinadi.
  const rest = computed(() => {
    if (!valid.value) return 0
    return unknown.value ? left.value - days.value : Math.max(0, labourLeft.value - labourDays.value)
  })
  // Pulga: avval jamoa kelishuvi, keyin ish staji; 21 kun va 14 kun zaxira saqlanadi (MK 234).
  const payable = computed(() =>
    [SECOND_DAY, 1].reduce((acc, id) => acc + Math.max(0, Math.min(rowOf(id).total, rowOf(id).max) - rowOf(id).now), 0)
  )
  const compMax = computed(() =>
    Math.max(
      0,
      Math.min(
        payable.value,
        sumOf(labour.value, 'total') - MIN_LEAVE,
        labourLeft.value - labourDays.value - (reserveAfter.value ? MIN_PART : 0)
      )
    )
  )
  const canPay = computed(() => rest.value > 0 && compMax.value > 0)
  const isPay = computed(() => form.rest === PAY && canPay.value)
  const comp = computed(() => (isPay.value ? num(form.comp) : 0))
  const later = computed(() => Math.max(0, rest.value - comp.value))
  const restOptions = computed(() => [
    { value: MOVE, label: tv('rest_move') },
    { value: PAY, label: tv('rest_pay'), disabled: !canPay.value, title: canPay.value ? '' : tv('rest_pay_hint') }
  ])

  // 14 kun zaxirada bo'lsa — faqat shu ish yili, aks holda keyingi ish yili oxirigacha.
  const nextYearEnd = computed(() => {
    const d = new Date(yearEnd.value)
    return new Date(d.getFullYear() + 1, d.getMonth(), d.getDate()).getTime()
  })
  const monthRange = computed(() => {
    if (!form.from || !period.value) return null
    const end = isLate.value
      ? Math.max(nextYearEnd.value, addDays(form.from, 365))
      : reserveAfter.value
        ? reserveStart.value
        : nextYearEnd.value
    return [isoDay(form.to ?? form.from).slice(0, 7), isoDay(end).slice(0, 7)]
  })
  const inRange = (key) => Boolean(monthRange.value && key >= monthRange.value[0] && key <= monthRange.value[1])
  const isMonthOff = (ts) => !inRange(isoDay(ts).slice(0, 7))
  const firstMonth = computed(() => (monthRange.value ? toMs(`${monthRange.value[0]}-01`) : undefined))
  const monthStart = computed(() => (form.month ? toMs(`${form.month}-01`) : null))
  const isNextYear = computed(() => Boolean(!isLate.value && monthStart.value && monthStart.value > yearEnd.value))
  const laterLabel = computed(() => {
    const text = tv('later', { n: later.value })
    if (!monthStart.value || isLate.value) return text
    return `${text} – ${tv(isNextYear.value ? 'next_year' : 'this_year')}`
  })
  // Ro'yxatdan chiqib qolgan oy tozalanadi.
  watch(monthRange, () => {
    if (!props.readonly && valid.value && form.to && form.month && !inRange(form.month)) form.month = null
  })
  const restError = computed(() => {
    if (!rest.value) return ''
    if (comp.value > compMax.value) return tv('e_comp', { n: compMax.value })
    if (!later.value || !monthStart.value || isLate.value || isNextYear.value || reserveAfter.value) return ''
    const start = Math.max(monthStart.value, form.to ? addDays(form.to, 1) : 0)
    const room = Math.round((yearEnd.value - start) / 86400000) + 1
    return later.value > room ? tv('e_month_room', { room: Math.max(0, room), n: later.value }) : ''
  })
  const restReady = computed(
    () =>
      !rest.value ||
      (!restError.value && (!isPay.value || comp.value > 0) && (!later.value || Boolean(form.month)))
  )
  // Farzandlar uchun olinmagan kun: ish yili tugagach kuyadi (MK 239, 401).
  const socialLeft = computed(() =>
    unknown.value || !days.value || isLate.value
      ? 0
      : rows.value.filter((r) => SOCIAL_IDS.includes(r.id)).reduce((acc, r) => acc + Math.max(0, r.max - r.now), 0)
  )

  // Zaxira holati: sarlavhadagi tugma.
  const reserveState = computed(() => {
    const state = (type, key) => ({ type, text: tv(`${key}_text`, { n: MIN_PART }), title: tv(`${key}_title`, { n: MIN_PART }) })
    if (!active.value) return { type: 'default', text: tv('days_n', { n: MIN_PART }), title: socialError.value || tv('r_empty_title') }
    if (closed.value) return state('success', 'r_closed')
    if (broken.value) return state('error', 'r_broken')
    return labourDays.value >= MIN_PART ? state('success', 'r_giving') : state('default', 'r_kept')
  })
  const reserveRows = computed(() => {
    if (!active.value) return []
    const ranges = allowedRanges(labourLeft.value, closed.value)
    // Birinchi qismda hamma kun berilmaydi — u «To'liq berish».
    if (isFirst.value && ranges.length) ranges.at(-1)[1] -= 1
    const text = ranges
      .filter(([a, b]) => a <= b)
      .map(([a, b]) => (a === b ? a : `${a}–${b}`))
      .join(` ${tv('or')} `)
    return [
      { key: 'r_left', value: tv('days_n', { n: labourLeft.value }) },
      { key: 'r_allowed', value: text ? tv('days_n', { n: text }) : '—' },
      ...(!closed.value && !broken.value && labourDays.value < MIN_PART
        ? [{ key: 'r_latest', value: dmy(reserveStart.value) }]
        : [])
    ]
  })

  // Asos: sababga qarab tayyor matn, HR tahrirlaydi. Hujjatga aynan shu matn tushadi.
  const defaultBasis = computed(() =>
    basisText({
      reason: form.reason,
      social: rows.value.some((r) => SOCIAL_IDS.includes(r.id) && r.now),
      order: items.value.at(-1)
    })
  )
  const resetBasis = () => {
    form.basis = defaultBasis.value
    form.basis_edited = false
  }
  const onBasis = (v) => {
    form.basis = v
    form.basis_edited = v !== defaultBasis.value
  }
  // HR tahrirlamagan bo'lsa matn o'zi yangilanadi; sabab yoki davr almashsa — doim.
  watch(defaultBasis, () => !form.basis_edited && !props.readonly && resetBasis(), { immediate: true })
  watch([() => form.reason, () => form.period?.id], () => !props.readonly && resetBasis())

  const noPeriod = computed(() => {
    if (!props.periods || props.readonly || open.value.length) return ''
    return tv(list.value.length ? 'no_left' : 'no_period')
  })
  const required = (v) => (touched.value && !v ? 'error' : undefined)
  const ready = computed(
    () =>
      valid.value &&
      Boolean(form.reason && form.basis.trim() && form.from && form.to && form.work_day && !loading.value) &&
      !reserveError.value &&
      restReady.value
  )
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
      all_day: days.value,
      days: rows.value.filter((r) => r.now).map((r) => ({ id: r.id, value: r.now })),
      reason: form.reason,
      basis: form.basis.trim(),
      rest: rest.value
        ? { type: isPay.value ? PAY : MOVE, comp_day: comp.value, month: later.value ? form.month : null }
        : null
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
    <template #status>
      <!-- 14 kunlik qism holati -->
      <n-popover v-if="period" trigger="click" placement="bottom-end" :show-arrow="false">
        <template #trigger>
          <n-button secondary round size="tiny" :type="reserveState.type" :title="reserveState.title">
            {{ reserveState.text }}
          </n-button>
        </template>
        <div class="w-[290px] text-xs">
          <div class="font-semibold text-textColor1">{{ reserveState.title }}</div>
          <div v-if="reserveRows.length" class="mt-1 rounded-md bg-surface-ground px-2 py-1">
            <div v-for="r in reserveRows" :key="r.key" class="flex justify-between gap-3 leading-5">
              <span class="text-textColor2">{{ $t(`commandPage.vacation.${r.key}`) }}</span>
              <span class="text-right font-semibold text-textColor1">{{ r.value }}</span>
            </div>
          </div>
          <div class="mt-1 px-2 text-textColor2">{{ $t('commandPage.vacation.r_note') }}</div>
        </div>
      </n-popover>
    </template>

    <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
      <VacationPeriodSelect
        :value="period?.id"
        :periods="list"
        :loading="!periods && !readonly"
        :status="required(period)"
        @update:value="selectPeriod"
      />
      <div class="min-w-0">
        <div class="mb-1 text-xs text-textColor2">{{ $t('commandPage.vacation.reason') }}</div>
        <n-select
          v-model:value="form.reason"
          filterable
          :options="reasonOptions"
          :consistent-menu-width="false"
          :status="required(form.reason)"
        />
      </div>
    </div>
    <div>
      <div class="mb-1 flex items-center justify-between gap-2 text-xs text-textColor2">
        <span>{{ $t('commandPage.vacation.basis') }}</span>
        <n-button v-if="form.basis_edited && !readonly" text size="tiny" type="primary" @click="resetBasis">
          {{ $t('commandPage.vacation.basis_reset') }}
        </n-button>
      </div>
      <n-input
        :value="form.basis"
        type="textarea"
        :autosize="{ minRows: 1, maxRows: 5 }"
        :maxlength="500"
        placeholder=""
        :status="required(form.basis.trim())"
        @update:value="onBasis"
      />
    </div>
    <div v-if="noPeriod" class="text-xs text-danger">{{ noPeriod }}</div>
    <div v-if="period" class="overflow-x-auto rounded-lg border border-surface-line">
      <div class="min-w-[420px] text-xs">
        <template v-for="(g, gi) in groups" :key="g.key">
          <div v-if="g.title" class="border-t border-surface-line px-3 py-1 text-xs font-normal text-textColor2">
            {{ $t(g.title, { n: SOCIAL_MIN }) }}
          </div>
          <div
            v-for="row in g.rows"
            :key="row.id"
            :style="COLS"
            class="grid items-center gap-2 border-surface-line px-3 py-1"
            :class="[!row.total && 'opacity-50', gi && 'border-t']"
          >
            <span class="text-xs font-semibold leading-4 text-textColor1">{{ typeName(row.id) }}</span>
            <!-- Bitta maydon: olingan | olinadigan | maksimal -->
            <div
              class="ml-auto grid h-[30px] w-[132px] grid-cols-3 items-center overflow-hidden rounded-lg border text-center text-sm"
              :class="row.now > row.max || (touched && !days) ? 'border-danger' : 'border-surface-line'"
            >
              <span
                class="text-textColor2"
                :title="$t(`commandPage.vacation.${unknown ? 'cell_unknown' : 'cell_taken'}`)"
              >
                {{ unknown && row.total ? '—' : row.prior }}
              </span>
              <n-input-number
                :value="form.now[row.id] ?? null"
                class="border-x border-surface-line text-center font-semibold"
                size="small"
                :title="$t('commandPage.vacation.cell_now')"
                :bordered="false"
                :show-button="false"
                :min="0"
                :max="99"
                placeholder="0"
                :disabled="readonly || (!row.max && !row.now)"
                :validator="Number.isInteger"
                @update:value="(v) => onDays(row.id, v)"
              />
              <span class="text-textColor2" :title="$t('commandPage.vacation.cell_max')">{{ row.max }}</span>
            </div>
          </div>
        </template>
      </div>
    </div>
    <div v-if="socialError" class="text-xs text-danger">{{ socialError }}</div>
    <VacationDates
      :form="form"
      :loading="loading"
      :failed="failed"
      :can-calculate="canRun()"
      :touched="touched"
      @from="onInput"
      @calculate="calculate"
    >
      <div class="w-[110px]">
        <div class="mb-1 truncate text-xs text-textColor2">{{ $t('commandPage.vacation.leave_days') }}</div>
        <div class="flex h-[34px] items-center rounded-lg border border-surface-line px-3 text-sm font-semibold text-textColor1">
          {{ $t('commandPage.form_46.days', { n: days }) }}
        </div>
      </div>
    </VacationDates>
    <div v-if="error || reserveError" class="text-xs text-danger">{{ error || reserveError }}</div>
    <!-- Qolgan kun: hisoblangandan keyin, kun qolgan bo'lsa -->
    <div v-if="calculated && rest" class="flex flex-wrap items-end gap-2">
      <div class="w-[110px]">
        <div class="mb-1 truncate text-xs text-textColor2">{{ $t('commandPage.vacation.rest_days') }}</div>
        <div class="flex h-[34px] items-center rounded-lg border border-surface-line px-3 text-sm font-semibold text-textColor1">
          {{ $t('commandPage.form_46.days', { n: rest }) }}
        </div>
      </div>
      <div class="min-w-[240px] flex-1">
        <div class="mb-1 truncate text-xs text-textColor2">{{ $t('commandPage.vacation.rest_decision') }}</div>
        <n-select :value="isPay ? PAY : MOVE" :options="restOptions" @update:value="(v) => (form.rest = v)" />
      </div>
      <div v-if="isPay" class="w-[132px]">
        <div class="mb-1 truncate text-xs text-textColor2">{{ $t('commandPage.vacation.comp_days') }}</div>
        <!-- kiritiladigan | maksimal -->
        <div
          class="grid h-[34px] grid-cols-2 items-center overflow-hidden rounded-lg border text-center text-sm"
          :class="comp > compMax || (touched && !comp) ? 'border-danger' : 'border-surface-line'"
        >
          <n-input-number
            v-model:value="form.comp"
            class="border-r border-surface-line text-center font-semibold"
            :bordered="false"
            :show-button="false"
            :min="0"
            :max="99"
            placeholder="0"
            :disabled="readonly"
            :validator="Number.isInteger"
          />
          <span class="text-textColor2" :title="$t('commandPage.vacation.cell_max')">{{ compMax }}</span>
        </div>
      </div>
      <div v-if="later" class="min-w-[240px] flex-1">
        <div class="mb-1 truncate text-xs text-textColor2">{{ laterLabel }}</div>
        <UIDayPicker
          v-model:formatted-value="form.month"
          class="w-full"
          mode="month"
          :quick="false"
          :placeholder="$t('commandPage.vacation.month_ph')"
          :is-date-disabled="isMonthOff"
          :default-calendar-start-time="firstMonth"
          :status="required(form.month)"
        />
      </div>
    </div>
    <div v-if="calculated && socialLeft" class="text-xs text-textColor2">
      {{ $t('commandPage.vacation.social_left', { n: socialLeft, date: dmy(yearEnd) }) }}
    </div>
    <div v-if="restError && !reserveError" class="text-xs text-danger">{{ restError }}</div>
  </VacationCard>
</template>
