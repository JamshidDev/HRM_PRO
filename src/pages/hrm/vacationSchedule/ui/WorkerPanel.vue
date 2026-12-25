<script setup>
  import { confirmDelete } from '@/components/notify/alertDialog.js'
  // Ishlash tabi o'ng qismi: davr tanlash, ta'til ma'lumotlari, kunlar hisobi va kompensatsiya.
  import { h } from 'vue'
  import { NIcon } from 'naive-ui'
  import dayjs from 'dayjs'
  import { useAccountStore, useComponentStore, useVacationScheduleStore } from '@stores'
  import { UIBadge, UIFigField, UIUser } from '@components'
  import {
    Add20Regular,
    CalendarLtr20Regular,
    ChevronLeft20Regular,
    ChevronRight20Regular,
    Delete20Regular,
    DocumentText20Regular,
    Money20Regular,
    Person20Regular,
    TextBulletListSquare20Regular
  } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import SchedulePanel from './SchedulePanel.vue'
  import i18n from '@/i18n/index.js'
  import {
    LEGAL_CAP,
    MONTH_KEYS,
    NON_LEGAL,
    PAYABLE,
    SOCIAL,
    SOCIAL_MIN,
    addYears,
    dmy,
    periodText
  } from './vacationScheduleUtils.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const accStore = useAccountStore()
  const componentStore = useComponentStore()
  const work = computed(() => store.work)
  const card = computed(() => work.value.card)
  const form = computed(() => work.value.form)

  onMounted(() => {
    if (!componentStore.vacationAdditional?.length && !componentStore.enumLoading)
      componentStore._enums()
  })

  const histSel = ref(null)
  const period = computed(
    () =>
      card.value?.periods.find((p) => p.id === work.value.periodId) ||
      (histSel.value && work.value.periodId === histSel.value.id ? histPeriod(histSel.value) : null)
  )
  // Buyruqlar bo'yicha o'tgan davr ham oddiy davr formasida ochiladi; saqlanganda grafikka qo'shiladi.
  function histPeriod(h) {
    return {
      id: h.id,
      kind: 2,
      period_from: h.period_from,
      period_to: h.period_to,
      month: null,
      main_day: 21,
      rest_day: 0,
      additional: [],
      used: h.entitled,
      locked: false,
      virtual: true
    }
  }
  // «2026-03-01» → «2026–27» (davr qaysi ish yiliga tegishli).
  const workYear = (d) => (d ? `${String(d).slice(0, 4)}–${String(Number(String(d).slice(0, 4)) + 1).slice(2)}` : '')
  const canWrite = computed(
    () => accStore.checkPermission?.(accStore.pn.hrVacationScheduleWrite) ?? true
  )
  // Bir grafik yiliga bitta davr: oyi qo'yilgan davr bo'lsa, boshqasi biriktirilmaydi.
  const planned = computed(() => card.value?.periods.find((p) => p.period_from && p.month) ?? null)
  const yearTaken = computed(
    () => Boolean(planned.value && period.value && period.value.id !== planned.value.id && !period.value.month)
  )
  const locked = computed(
    () => !period.value || period.value.locked || !canWrite.value || yearTaken.value
  )

  // Davrlar: grafik qatorlari + oxirgi 2 ta o'tgan (buyruqlar bo'yicha) davr; qolganlari yashiriladi.
  const HISTORY_SHOWN = 2
  const rows = computed(() => {
    if (!card.value) return []
    const own = card.value.periods.map((p) => ({ ...p, history: false }))
    const hist = card.value.history.slice(0, HISTORY_SHOWN).map((h) => ({
      id: `h-${h.period_from}`,
      period_from: h.period_from,
      period_to: h.period_to,
      entitled: h.used,
      left: 0,
      history: true
    }))
    return [...own, ...hist].sort((a, b) => (a.period_from < b.period_from ? 1 : -1))
  })


  // Birinchi ish yili davri uchun 6 oy to'ladigan sana (MK 227); boshqa davrlarda — null.
  const sixMonthDate = (periodFrom) => {
    const hire = card.value?.worker?.hire_date?.slice(0, 10)
    if (!hire || !periodFrom || periodFrom.slice(0, 10) >= addYears(hire, 1)) return null
    return dayjs(hire).add(6, 'month').format('YYYY-MM-DD')
  }
  // Oy 6 oy to'lguncha tugaydi — faqat tavsiya, tanlash va saqlash to'silmaydi.
  const isEarlyMonth = (six, y, m) =>
    Boolean(six && dayjs(`${y}-${String(m).padStart(2, '0')}-01`).endOf('month').format('YYYY-MM-DD') < six)
  // Tavsiya grafik yilida erta oy bo'lsagina ko'rsatiladi; erta oy tanlansa ajralib turadi.
  const sixMonthTip = (periodFrom, month) => {
    const y = card.value?.year
    const six = sixMonthDate(periodFrom)
    if (!y || !isEarlyMonth(six, y, 1)) return null
    return { date: dmy(six), early: Boolean(month) && isEarlyMonth(six, y, month) }
  }

  // Oylar: grafik yilining istalgan oyi (davrdan tashqarida ham).
  const monthOptions = computed(() => {
    const y = card.value?.year
    if (!y || !period.value) return []
    return MONTH_KEYS.map((k, i) => ({ label: t(`month.${k}`), value: i + 1 }))
  })
  const periodTip = computed(() => sixMonthTip(period.value?.period_from, form.value?.month))

  const SECOND = 'second_day'
  const nameOf = (id) =>
    id === SECOND
      ? t('documentPage.command.form.second_day')
      : (componentStore.vacationAdditional.find((a) => String(a.id) === id)?.name ?? id)
  const hintOf = (id) => {
    if (PAYABLE.includes(id)) return t('vacationSchedule.work.hintPayable')
    if (id === '6') return t('vacationSchedule.work.hintDonor')
    if (SOCIAL.includes(id)) return t('vacationSchedule.work.hintSocial')
    return t('vacationSchedule.work.hintThisYear')
  }
  const addIds = ['second_day', '1', '4', '5', '6']
  const val = (id) => Number(form.value?.additional[id]) || 0
  const setVal = (id, v) => {
    form.value.additional[id] = v == null ? 0 : Math.max(0, Math.trunc(v))
  }
  // Maydonga kirilganda «0» belgilanadi — ustidan darhol yoziladi.
  const selectAll = (e) => e?.target?.select?.()
  const socialErr = (id) => val(id) > 0 && val(id) < SOCIAL_MIN

  const sumAdds = computed(() =>
    Object.keys(form.value?.additional || {}).reduce((s, id) => s + val(id), 0)
  )
  const legal = computed(
    () =>
      (Number(form.value?.main_day) || 0) +
      Object.keys(form.value?.additional || {})
        .filter((id) => !NON_LEGAL.includes(id))
        .reduce((s, id) => s + val(id), 0)
  )
  const total = computed(() => (Number(form.value?.main_day) || 0) + sumAdds.value)
  // Asosiy ta'til 21 kundan kam — ogohlantirish (saqlashni to'xtatmaydi).
  const mainShort = computed(() => (Number(form.value?.main_day) || 0) < 21)
  const used = computed(() => period.value?.used ?? 0)
  const left = computed(() => Math.max(0, total.value - used.value))
  const legalPct = computed(() => Math.min(100, Math.round((legal.value / LEGAL_CAP) * 100)))
  const legalStatus = computed(() =>
    legal.value > LEGAL_CAP ? 'error' : legal.value > 50 ? 'warning' : 'info'
  )
  // Ishlayotganda pulga faqat tarmoq kelishuvi va staj qo'shimchasi; bo'shatilganda — barcha qolgan kunlar.
  const payable = computed(() => Math.min(left.value, PAYABLE.reduce((s, id) => s + val(id), 0)))
  // Ta'til oyi majburiy; xato «Saqlash» bosilgandan keyin ko'rsatiladi.
  const tried = ref(false)
  const monthMissing = computed(() => !form.value?.month)
  const onSave = (next) => {
    tried.value = true
    if (monthMissing.value) return
    tried.value = false
    savingNext.value = next
    store._savePeriod({ next })
  }
  const savingNext = ref(false)
  watch(
    () => work.value.periodId,
    (id) => {
      tried.value = false
      // Saqlangach davr grafikka qo'shiladi — tanlov oddiy davrga o'tadi.
      if (histSel.value && id !== histSel.value.id) histSel.value = null
    }
  )
  const invalid = computed(
    () =>
      legal.value > LEGAL_CAP ||
      SOCIAL.some((id) => socialErr(id)) ||
      total.value <= 0
  )
  watchEffect(() => {
    work.value.canSave = !locked.value && !invalid.value && !monthMissing.value
  })


  // Oldingi / keyingi xodim — sahifalar orasida ham o'tadi.
  const pos = computed(() => (store.workIdx >= 0 ? store.workIdx : work.value.lastIdx))
  const canPrev = computed(() => pos.value > 0 || work.value.params.page > 1)
  const canNext = computed(() => {
    const { page, per_page } = work.value.params
    const last = work.value.workers.length - (store.workIdx >= 0 ? 1 : 0)
    return pos.value < last || page * per_page < work.value.total
  })
  const step = async (d) => {
    if (await store.leaveWorker()) store.stepWorker(d)
  }
  // Shu oyga (tanlangan bo'lim bo'yicha) rejalashtirilgan xodimlar soni.
  const monthLoad = (m) => work.value.summary?.months?.[m - 1] ?? 0
  const pickMonth = (m) => {
    form.value.month = form.value.month === m ? null : m
  }

  const person = computed(() => ({
    photo: card.value?.worker?.photo,
    firstName: card.value?.worker?.first_name ?? '',
    middleName: card.value?.worker?.middle_name ?? '',
    lastName: card.value?.worker?.last_name ?? '',
    position: card.value?.worker?.position
  }))
  // «2026-06-01» → «Iyun 2026».
  const monthLabel = (d) =>
    `${t(`month.${MONTH_KEYS[Number(d.slice(5, 7)) - 1]}`)} ${d.slice(0, 4)}`
  // Davr o'chirilishidan oldin tasdiq so'raladi.
  const onRemove = (r) =>
    confirmDelete({ message: t('content.confirmDelete'), onConfirm: () => store._removePeriod(r.id) })

  // Davr select'i: grafik davrlari, buyruqlar bo'yicha o'tganlar (o'chirilgan) va «Boshqa davr».
  const CUSTOM = '__custom'
  const custom = ref(false)
  const newFrom = ref(null)
  const newTo = ref(null)
  const newMonth = ref(null)
  // Qo'shiladigan davr uchun ta'til oyi — grafik yilining oylari.
  const addMonthOptions = computed(() => {
    const y = card.value?.year
    return y ? MONTH_KEYS.map((k, i) => ({ label: `${t(`month.${k}`)} ${y}`, value: i + 1 })) : []
  })
  // Davr hali tanlanmagan bo'lsa — ishga kirgan sanadan boshlanadigan davr deb olinadi.
  const addTip = computed(() =>
    sixMonthTip(newFrom.value ?? card.value?.worker?.hire_date, newMonth.value)
  )
  const adding = ref(false)
  const periodOptions = computed(() => [
    // «Boshqa davr» — birinchi.
    { value: CUSTOM, label: t('vacationSchedule.work.customPeriod'), disabled: card.value?.locked || !canWrite.value || Boolean(planned.value) },
    // Davri o'chirilgan joriy qator tanlovda ko'rsatilmaydi.
    ...rows.value.filter((r) => r.period_from).map((r) => ({
      value: r.id,
      label: periodText(r.period_from, r.period_to),
      // Grafikda yo'q o'tgan davr yil band bo'lsa qo'shilmaydi.
      disabled: r.history && Boolean(planned.value),
      row: r
    }))
  ])
  // Ro'yxatda yo'q qiymat (masalan, davri o'chirilgan qator) — bo'sh yozuv.
  const renderPeriod = (o) =>
    !o.row && o.value !== CUSTOM
      ? h('span', {}, '')
      : o.value === CUSTOM
      ? h('span', { class: ['flex items-center gap-1.5', o.disabled ? 'opacity-50' : 'text-primary'] }, [
          h(NIcon, { size: 16 }, () => h(Add20Regular)),
          o.label
        ])
      : h('span', { class: 'flex w-full items-center gap-2 whitespace-nowrap' }, [
          h('span', { class: 'tabular-nums' }, o.label),
          h(
            'span',
            { class: 'text-xs text-fig-text-tertiary tabular-nums' },
            `(${workYear(o.row.period_from)})`
          ),
          h(
            'span',
            { class: 'ml-auto pl-4 text-xs text-fig-text-tertiary tabular-nums' },
            `${o.row.left} ${t('vacationSchedule.grid.dayUnit')}`
          )
        ])
  // Tasdiqlanmaguncha istalgan davr o'chiriladi (joriy davr — davri tozalanadi).
  const removable = computed(
    () => Boolean(period.value?.period_from) && !period.value.locked && canWrite.value
  )
  const onPickPeriod = async (v) => {
    if (!(await store.leaveWorker())) return
    if (v === CUSTOM) {
      custom.value = true
      newFrom.value = null
      newTo.value = null
      newMonth.value = null
      return
    }
    custom.value = false
    const row = rows.value.find((r) => r.id === v)
    // Buyruqlar bo'yicha o'tgan davr — xuddi shu forma, saqlanganda grafikka qo'shiladi.
    if (row?.history) {
      histSel.value = row
      store.pickPeriod(histPeriod(row))
      return
    }
    histSel.value = null
    store.pickPeriod(row)
  }
  // Band davrlar (grafik + buyruqlar bo'yicha o'tganlar): yangi davr ular bilan kesishmasin.
  const taken = computed(() =>
    [...(card.value?.periods ?? []), ...(card.value?.history ?? [])]
      .filter((p) => p.period_from)
      .map((p) => ({
        from: p.period_from.slice(0, 10),
        to: (p.period_to ?? addYears(p.period_from, 1)).slice(0, 10)
      }))
  )
  const ymd = (ts) => dayjs(ts).format('YYYY-MM-DD')
  const hireDate = computed(() => card.value?.worker?.hire_date?.slice(0, 10) ?? null)
  const beforeHire = computed(() => Boolean(hireDate.value && newFrom.value && newFrom.value < hireDate.value))
  // Ishga kirgan sanadan oldin va band davr ichida boshlanmaydi.
  const fromDisabled = (ts) => {
    const d = ymd(ts)
    if (hireDate.value && d < hireDate.value) return true
    return taken.value.some((r) => d >= r.from && d < r.to)
  }
  // Boshlanish tanlansa — oxiri +1 yil; foydalanuvchi uzaytira oladi (MK 225).
  const onFromChange = (v) => {
    newTo.value = v ? addYears(v, 1) : null
  }
  const toDisabled = (ts) => {
    if (!newFrom.value) return false
    const d = ymd(ts)
    if (d < addYears(newFrom.value, 1)) return true
    return taken.value.some((r) => r.from < d && newFrom.value < r.to)
  }
  const overlaps = computed(
    () =>
      Boolean(newFrom.value && newTo.value) &&
      taken.value.some((r) => r.from < newTo.value && newFrom.value < r.to)
  )
  const canAdd = computed(
    () => Boolean(newFrom.value && newTo.value && newTo.value >= addYears(newFrom.value, 1)) &&
      Boolean(newMonth.value) &&
      !overlaps.value &&
      !beforeHire.value
  )
  const onAdd = async () => {
    if (!canAdd.value) return
    adding.value = true
    try {
      await store._addPeriod({ period_from: newFrom.value, period_to: newTo.value, month: newMonth.value })
      custom.value = false
    } finally {
      adding.value = false
    }
  }
  // Boshqa xodim yoki yilga o'tilsa — qo'shish formasi yopiladi.
  watch(
    () => [work.value.workerId, store.activeId],
    () => {
      custom.value = false
      histSel.value = null
    }
  )
  // Joriy davri yo'q xodimda darhol yangi davr kiritish ochiladi.
  watch(
    () => card.value,
    (c) => {
      const cur = c?.periods?.find((p) => p.kind === 1)
      if (cur && !cur.period_from && !planned.value && !c.locked && canWrite.value) {
        custom.value = true
        newFrom.value = null
        newTo.value = null
        newMonth.value = null
      }
    }
  )
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4">
    <n-spin :show="work.cardLoading">
      <SchedulePanel v-if="!card" :title="$t('vacationSchedule.work.title')" :icon="DocumentText20Regular">
        <span class="py-16 text-center text-sm text-fig-text-secondary">
          {{ $t('vacationSchedule.work.pickWorker') }}
        </span>
      </SchedulePanel>

      <div v-else class="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div class="flex min-w-0 flex-col gap-4">
          <!-- Ta'til ma'lumotlari: davr tanlovi sarlavhada -->
          <SchedulePanel
            :title="$t('vacationSchedule.work.details')"
            :icon="TextBulletListSquare20Regular"
            tint="indigo"
            inner-class="gap-3 p-3"
          >
            <template #header-extra>
              <div class="flex items-center gap-1">
                <n-select
                  class="w-[380px]! max-w-full"
                  :value="custom ? CUSTOM : (histSel?.id ?? work.periodId)"
                  :options="periodOptions"
                  :render-label="renderPeriod"
                  @update:value="onPickPeriod"
                />
                <n-button
                  v-if="!custom && removable"
                  quaternary
                  circle
                  type="error"
                  @click="onRemove(period)"
                >
                  <template #icon><n-icon><Delete20Regular /></n-icon></template>
                </n-button>
              </div>
            </template>

            <div v-if="custom" class="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <UIFigField :label="$t('vacationSchedule.work.periodFrom')" editing required>
                <n-date-picker
                  v-model:formatted-value="newFrom"
                  class="w-full"
                  type="date"
                  value-format="yyyy-MM-dd"
                  format="dd.MM.yyyy"
                  :is-date-disabled="fromDisabled"
                  @update:formatted-value="onFromChange"
                />
              </UIFigField>
              <UIFigField :label="$t('vacationSchedule.work.periodTo')" editing required>
                <n-date-picker
                  v-model:formatted-value="newTo"
                  class="w-full"
                  type="date"
                  value-format="yyyy-MM-dd"
                  format="dd.MM.yyyy"
                  :is-date-disabled="toDisabled"
                />
              </UIFigField>
              <UIFigField :label="$t('vacationSchedule.grid.vacationMonth')" editing required>
                <n-select v-model:value="newMonth" :options="addMonthOptions" :placeholder="$t('vacationSchedule.grid.month')" />
              </UIFigField>
              <div class="flex gap-2">
                <n-button @click="custom = false">{{ $t('content.cancel') }}</n-button>
                <n-button type="primary" :disabled="!canAdd" :loading="adding" @click="onAdd">
                  {{ $t('content.save') }}
                </n-button>
              </div>
            </div>
            <span
              v-if="custom && hireDate"
              class="text-xs"
              :class="beforeHire ? 'text-fig-text-red' : 'text-fig-text-tertiary'"
            >
              {{ $t('vacationSchedule.work.hireHint', { date: dmy(hireDate) }) }}
            </span>
            <span
              v-if="custom && addTip"
              class="text-xs"
              :class="addTip.early ? 'text-fig-chip-amber-text' : 'text-fig-text-tertiary'"
            >
              {{ $t('vacationSchedule.work.firstYearHint', { date: addTip.date }) }}
            </span>
            <span v-if="custom" class="text-xs text-fig-text-tertiary">{{ $t('vacationSchedule.work.addHint') }}</span>
            <span v-if="custom && newFrom && newMonth" class="text-sm font-medium text-primary">
              {{ $t('vacationSchedule.work.addSummary', { workYear: workYear(newFrom), month: addMonthOptions.find((o) => o.value === newMonth)?.label }) }}
            </span>
            <span v-if="custom && overlaps" class="text-xs text-fig-text-red">
              {{ $t('vacationSchedule.work.overlap') }}
            </span>


            <span v-if="!custom && yearTaken" class="text-xs text-fig-chip-amber-text">
              {{
                $t('vacationSchedule.work.yearTaken', {
                  year: card.year,
                  period: periodText(planned.period_from, planned.period_to),
                  month: $t(`month.${MONTH_KEYS[planned.month - 1]}`)
                })
              }}
            </span>

            <!-- Kunlar yig'indisi: keng ekranda o'ng ustunda bor, bu yerda faqat torroq ekranda -->
            <div v-if="!custom && period" class="flex flex-wrap items-center gap-2 2xl:hidden">
              <UIBadge
                :show-icon="false"
                :type="Utils.colorTypes.secondary"
                :label="`${$t('vacationSchedule.work.entitled')}: ${total} ${$t('vacationSchedule.grid.dayUnit')}`"
              />
              <UIBadge
                :show-icon="false"
                :type="Utils.colorTypes.info"
                :label="`${$t('vacationSchedule.work.left')}: ${left} ${$t('vacationSchedule.grid.dayUnit')}`"
              />
            </div>

            <template v-if="!custom && period && form">
              <!-- Asosiy maydonlar: yorliq tepada, maydon to'liq kenglikda (UIFigField) -->
              <div class="grid grid-cols-1 gap-3">
                <UIFigField :label="`${$t('vacationSchedule.grid.vacationMonth')} · ${card.year}`" editing required>
                  <!-- Oy bir bosishda tanlanadi; o'ngdagi son — shu oyga rejalashtirilgan xodimlar -->
                  <div class="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
                    <button
                      v-for="m in monthOptions"
                      :key="m.value"
                      type="button"
                      :disabled="locked"
                      :aria-pressed="form.month === m.value"
                      :title="$t('vacationSchedule.work.monthLoad', { n: monthLoad(m.value) })"
                      class="flex h-9 items-center justify-between gap-1 rounded-lg border px-2.5 text-sm transition-colors disabled:cursor-not-allowed"
                      :class="[
                        form.month === m.value
                          ? 'border-fig-text-brand bg-fig-bg-brand-surface font-semibold text-fig-text-brand'
                          : tried && monthMissing
                            ? 'border-fig-br-error bg-fig-block text-fig-text-primary'
                            : 'border-fig-br-disable bg-fig-block text-fig-text-primary enabled:hover:bg-fig-bg-tertiary',
                        locked && form.month !== m.value ? 'opacity-50' : ''
                      ]"
                      @click="pickMonth(m.value)"
                    >
                      <span class="truncate">{{ m.label }}</span>
                      <span v-if="monthLoad(m.value)" class="text-xs text-fig-text-tertiary tabular-nums">
                        {{ monthLoad(m.value) }}
                      </span>
                    </button>
                  </div>
                  <span v-if="tried && monthMissing" class="pl-1 text-xs text-fig-text-red">
                    {{ $t('vacationSchedule.work.monthRequired') }}
                  </span>
                  <span
                    v-if="periodTip"
                    class="pl-1 text-xs"
                    :class="periodTip.early ? 'text-fig-chip-amber-text' : 'text-fig-text-tertiary'"
                  >
                    {{ $t('vacationSchedule.work.firstYearHint', { date: periodTip.date }) }}
                  </span>
                </UIFigField>

                <div class="flex items-center gap-3 rounded-xl border border-fig-br-disable bg-fig-block px-3 py-2">
                  <span class="flex min-w-0 flex-1 flex-col">
                    <span class="text-sm leading-5 font-medium text-fig-text-primary">
                      {{ $t('vacationSchedule.grid.mainDay') }}
                    </span>
                    <span v-if="total <= 0" class="text-xs leading-4 text-fig-text-red">
                      {{ $t('vacationSchedule.work.zeroDays') }}
                    </span>
                    <span
                      v-else
                      class="text-xs leading-4"
                      :class="mainShort ? 'text-fig-chip-amber-text' : 'text-fig-text-tertiary'"
                    >
                      {{ $t('vacationSchedule.work.min21') }}
                    </span>
                  </span>
                  <n-input-number
                    v-model:value="form.main_day"
                    class="w-[110px]! shrink-0"
                    @focus="selectAll"
                    :min="0"
                    :max="56"
                    :show-button="false"
                    :disabled="locked"
                    :status="total <= 0 ? 'error' : mainShort ? 'warning' : undefined"
                  >
                    <template #suffix>{{ $t('vacationSchedule.grid.dayUnit') }}</template>
                  </n-input-number>
                </div>
              </div>

                <!-- Guruh sarlavhasi: nomi chapda, izoh o'ngda -->
                <div class="flex items-baseline justify-between gap-3 pt-2">
                  <span class="text-sm font-semibold text-fig-text-primary">
                    {{ $t('vacationSchedule.work.additional') }}
                  </span>
                </div>
                <div class="flex flex-col gap-1.5">
                  <div
                    v-for="id in addIds"
                    :key="id"
                    class="flex items-center gap-3 rounded-xl border border-fig-br-disable bg-fig-block px-3 py-2 transition-colors"
                  >
                    <span class="flex min-w-0 flex-1 flex-col">
                      <span class="text-sm leading-5 font-medium text-fig-text-primary">
                        {{ nameOf(id) }}
                      </span>
                      <span class="text-xs leading-4 text-fig-text-tertiary">{{ hintOf(id) }}</span>
                    </span>
                    <n-input-number
                      :value="val(id)"
                      class="w-[110px]! shrink-0"
                      :min="0"
                      :max="56"
                      :show-button="false"
                      :disabled="locked"
                      @focus="selectAll"
                      @update:value="(v) => setVal(id, v)"
                    >
                      <template #suffix>{{ $t('vacationSchedule.grid.dayUnit') }}</template>
                    </n-input-number>
                  </div>
                </div>

                <div class="flex items-baseline justify-between gap-3 pt-2">
                  <span class="text-sm font-semibold text-fig-text-primary">
                    {{ $t('vacationSchedule.work.social', { n: SOCIAL_MIN }) }}
                  </span>
                </div>
                <div class="flex flex-col gap-1.5">
                  <div
                    v-for="id in SOCIAL"
                    :key="id"
                    class="flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors"
                    :class="
                      socialErr(id)
                        ? 'border-fig-br-error bg-fig-red-50'
                        : 'border-fig-br-disable bg-fig-block'
                    "
                  >
                    <span class="flex min-w-0 flex-1 flex-col">
                      <span class="text-sm leading-5 font-medium text-fig-text-primary">
                        {{ nameOf(id) }}
                      </span>
                      <span class="text-xs leading-4 text-fig-text-tertiary">{{ hintOf(id) }}</span>
                      <span v-if="socialErr(id)" class="text-xs leading-4 text-fig-text-red">
                        {{ $t('vacationSchedule.work.minDays', { n: SOCIAL_MIN }) }}
                      </span>
                    </span>
                    <n-input-number
                      :value="val(id)"
                      class="w-[110px]! shrink-0"
                      :min="0"
                      :max="56"
                      :show-button="false"
                      :disabled="locked"
                      :status="socialErr(id) ? 'error' : undefined"
                      @focus="selectAll"
                      @update:value="(v) => setVal(id, v)"
                    >
                      <template #suffix>{{ $t('vacationSchedule.grid.dayUnit') }}</template>
                    </n-input-number>
                  </div>
                </div>
            </template>

            <!-- Amallar: kartaning pastida qotib turadi -->
            <div
              class="sticky bottom-0 z-[1] -mx-3 -mb-3 flex items-center gap-2 rounded-b-2xl border-t border-fig-br-disable bg-fig-bg-secondary px-3 py-3"
            >
              <n-button :disabled="!canPrev || work.loading" @click="step(-1)">
                <template #icon><n-icon><ChevronLeft20Regular /></n-icon></template>
                {{ $t('vacationSchedule.work.prev') }}
              </n-button>
              <n-button
                :disabled="!canNext || work.loading"
                icon-placement="right"
                @click="step(1)"
              >
                <template #icon><n-icon><ChevronRight20Regular /></n-icon></template>
                {{ $t('vacationSchedule.work.next') }}
              </n-button>
              <span class="flex-1"></span>
              <n-button
                v-if="!custom"
                :disabled="locked || invalid || (work.saving && savingNext)"
                :loading="work.saving && !savingNext"
                @click="onSave(false)"
              >
                {{ $t('content.save') }}
              </n-button>
              <n-button
                v-if="!custom && canNext"
                type="primary"
                :disabled="locked || invalid || (work.saving && !savingNext)"
                :loading="work.saving && savingNext"
                @click="onSave(true)"
              >
                {{ $t('vacationSchedule.work.saveNext') }}
              </n-button>
            </div>
          </SchedulePanel>
        </div>

        <!-- O'ng ustun: xodim, kunlar, kompensatsiya -->
        <div class="flex flex-col gap-4">
          <SchedulePanel :title="$t('vacationSchedule.work.worker')" :icon="Person20Regular" inner-class="gap-3 p-3">
            <UIUser :data="person" :short="false" />
            <div class="h-px w-full bg-fig-br-disable"></div>
            <UIFigField
              variant="plain"
              :label="$t('vacationSchedule.form.table_number')"
              :value="card.worker?.table_number"
            >
              <template v-if="!card.worker?.table_number" #value>
                <UIBadge
                  :show-icon="false"
                  :type="Utils.colorTypes.secondary"
                  :label="$t('vacationSchedule.work.notEntered')"
                />
              </template>
            </UIFigField>
            <UIFigField
              variant="plain"
              :label="$t('vacationSchedule.work.hired')"
              :value="dmy(card.worker?.hire_date)"
            />
            <UIFigField
              variant="plain"
              :label="$t('vacationSchedule.work.contract')"
              :value="card.worker?.contract_type"
            />
          </SchedulePanel>

          <SchedulePanel
            v-if="!custom && period && form"
            :title="$t('vacationSchedule.work.days')"
            :icon="CalendarLtr20Regular"
            tint="green"
            inner-class="gap-2 p-3 text-sm"
          >
              <div class="flex justify-between text-xs text-fig-text-secondary">
                <span>{{ $t('vacationSchedule.work.legal') }}</span>
                <span class="font-semibold tabular-nums" :class="legal > LEGAL_CAP ? 'text-fig-text-red' : 'text-fig-text-primary'">
                  {{ legal }} / {{ LEGAL_CAP }}
                </span>
              </div>
              <n-progress
                type="line"
                :percentage="legalPct"
                :status="legalStatus"
                :show-indicator="false"
                :height="4"
              />
              <span v-if="legal > LEGAL_CAP" class="text-xs text-fig-text-red">
                {{ $t('vacationSchedule.work.overCap', { n: legal - LEGAL_CAP }) }}
              </span>
              <div class="flex justify-between text-fig-text-primary">
                <span>{{ $t('vacationSchedule.work.totalRight') }}</span>
                <span class="font-semibold tabular-nums">{{ total }}</span>
              </div>
              <div class="flex justify-between text-fig-text-secondary">
                <span>{{ $t('vacationSchedule.work.used') }}</span>
                <span class="tabular-nums">− {{ used }}</span>
              </div>
              <div
                v-for="c in period.commands"
                :key="c.command_id"
                class="flex justify-between pl-3 text-xs text-fig-text-tertiary"
              >
                <span>№{{ c.number }} · {{ periodText(c.from, c.to) }}</span>
                <span class="tabular-nums">− {{ c.days }}</span>
              </div>
              <div class="h-px w-full bg-fig-br-disable"></div>
            <div class="flex items-center justify-between">
              <span class="font-semibold text-fig-text-primary">{{ $t('vacationSchedule.work.left') }}</span>
              <span class="text-base font-semibold text-fig-text-brand tabular-nums">
                {{ left }} {{ $t('vacationSchedule.grid.dayUnit') }}
              </span>
            </div>
          </SchedulePanel>

          <SchedulePanel
            v-if="!custom && period && form"
            :title="$t('vacationSchedule.work.compensation')"
            :icon="Money20Regular"
            tint="amber"
            inner-class="gap-2 p-3 text-sm"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs text-fig-text-secondary">{{ $t('vacationSchedule.work.compWorking') }}</span>
              <span class="font-semibold text-fig-text-primary tabular-nums">
                {{ payable }} {{ $t('vacationSchedule.grid.dayUnit') }}
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-xs text-fig-text-secondary">{{ $t('vacationSchedule.work.compDismissed') }}</span>
              <span class="font-semibold text-fig-text-primary tabular-nums">
                {{ left }} {{ $t('vacationSchedule.grid.dayUnit') }}
              </span>
            </div>
          </SchedulePanel>
        </div>
      </div>
    </n-spin>
  </div>
</template>
