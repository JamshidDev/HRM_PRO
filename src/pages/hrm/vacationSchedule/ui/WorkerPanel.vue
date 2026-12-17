<script setup>
  // Ishlash tabi o'ng qismi: davr tanlash, ta'til ma'lumotlari, kunlar hisobi va kompensatsiya.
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
    dmy,
    monthInPeriod,
    periodText
  } from './vacationScheduleUtils.js'
  import AddPeriodModal from './AddPeriodModal.vue'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const accStore = useAccountStore()
  const componentStore = useComponentStore()
  const work = computed(() => store.work)
  const card = computed(() => work.value.card)
  const form = computed(() => work.value.form)
  const addVisible = ref(false)

  onMounted(() => {
    if (!componentStore.vacationAdditional?.length && !componentStore.enumLoading)
      componentStore._enums()
  })

  const period = computed(
    () => card.value?.periods.find((p) => p.id === work.value.periodId) || null
  )
  const isOld = computed(() => period.value?.kind === 2)
  const canWrite = computed(
    () => accStore.checkPermission?.(accStore.pn.hrVacationScheduleWrite) ?? true
  )
  const locked = computed(() => !period.value || period.value.locked || !canWrite.value)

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
  const hiddenCount = computed(() => Math.max(0, (card.value?.history.length ?? 0) - HISTORY_SHOWN))

  const docApproved = (r) => r.history || r.doc_status === 'approved'

  // Oylar: grafik yili; joriy/yangi davrda — faqat davr ichidagi oylar, birinchi ish yilida 6 oydan keyin.
  const monthOptions = computed(() => {
    const y = card.value?.year
    const p = period.value
    if (!y || !p) return []
    const hire = card.value.worker?.hire_date
    const six = hire && p.kind === 1 && p.period_from === hire ? addMonths(hire, 6) : null
    return MONTH_KEYS.map((k, i) => {
      const m = i + 1
      const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
      const out = !isOld.value && p.period_from && !monthInPeriod(y, m, p.period_from, p.period_to)
      return {
        label: `${t(`month.${k}`)} ${y}`,
        value: m,
        disabled: Boolean(out || (six && end < six))
      }
    })
  })
  function addMonths(d, n) {
    const dt = new Date(`${d.slice(0, 10)}T00:00:00Z`)
    dt.setUTCMonth(dt.getUTCMonth() + n)
    return dt.toISOString().slice(0, 10)
  }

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
  const total = computed(() =>
    isOld.value
      ? Number(form.value?.rest_day) || 0
      : (Number(form.value?.main_day) || 0) + sumAdds.value
  )
  const used = computed(() => period.value?.used ?? 0)
  const left = computed(() => Math.max(0, total.value - used.value))
  const legalPct = computed(() => Math.min(100, Math.round((legal.value / LEGAL_CAP) * 100)))
  const legalStatus = computed(() =>
    legal.value > LEGAL_CAP ? 'error' : legal.value > 50 ? 'warning' : 'info'
  )
  // Ishlayotganda pulga faqat tarmoq kelishuvi va staj qo'shimchasi; bo'shatilganda — barcha qolgan kunlar.
  const payable = computed(() =>
    isOld.value
      ? 0
      : Math.min(
          left.value,
          PAYABLE.reduce((s, id) => s + val(id), 0)
        )
  )
  const invalid = computed(
    () =>
      legal.value > LEGAL_CAP ||
      SOCIAL.some((id) => socialErr(id)) ||
      (isOld.value && !form.value?.rest_day)
  )

  const lockMsg = computed(() => {
    if (!period.value?.locked) return null
    return card.value?.locked
      ? t('vacationSchedule.grid.locked')
      : t('vacationSchedule.work.lockedOld')
  })

  // Oldingi / keyingi xodim — joriy sahifa ichida.
  const idx = computed(() =>
    work.value.workers.findIndex((r) => r.worker.id === work.value.workerId)
  )
  const step = (d) => {
    const r = work.value.workers[idx.value + d]
    if (r) store.openWorker(r.worker.id)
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
  const onRemove = (r) => store._removePeriod(r.id)
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4">
    <Teleport defer to="#schedule-work-actions">
      <n-button
        type="primary"
        :disabled="locked || invalid"
        :loading="work.saving"
        @click="store._savePeriod()"
      >
        {{ $t('content.save') }}
      </n-button>
      <n-button :disabled="idx <= 0" @click="step(-1)">
        <template #icon><n-icon><ChevronLeft20Regular /></n-icon></template>
      </n-button>
      <n-button
        :disabled="idx < 0 || idx >= work.workers.length - 1"
        icon-placement="right"
        @click="step(1)"
      >
        <template #icon><n-icon><ChevronRight20Regular /></n-icon></template>
        {{ $t('vacationSchedule.work.next') }}
      </n-button>
    </Teleport>

    <n-spin :show="work.cardLoading">
      <SchedulePanel v-if="!card" :title="$t('vacationSchedule.work.title')" :icon="DocumentText20Regular">
        <span class="py-16 text-center text-sm text-fig-text-secondary">
          {{ $t('vacationSchedule.work.pickWorker') }}
        </span>
      </SchedulePanel>

      <div v-else class="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div class="flex min-w-0 flex-col gap-4">
          <!-- 1. Davr tanlash -->
          <SchedulePanel
            :title="'1. ' + $t('vacationSchedule.work.pickPeriod')"
            :icon="CalendarLtr20Regular"
            inner-class="p-1"
          >
            <template #header-extra>
              <n-button
                type="primary"
                size="small"
                :disabled="card.locked || !canWrite"
                @click="addVisible = true"
              >
                <template #icon><n-icon><Add20Regular /></n-icon></template>
                {{ $t('vacationSchedule.work.addPeriod') }}
              </n-button>
            </template>
            <div
              class="grid grid-cols-[minmax(0,1fr)_140px_100px_90px_32px] px-3 py-2 text-xs font-medium text-fig-text-tertiary"
            >
              <span>{{ $t('vacationSchedule.work.periodCol') }}</span>
              <span>{{ $t('vacationSchedule.work.docCol') }}</span>
              <span class="text-right">{{ $t('vacationSchedule.work.entitled') }}</span>
              <span class="text-right">{{ $t('vacationSchedule.work.left') }}</span>
              <span></span>
            </div>
            <div class="flex flex-col gap-1">
              <div
                v-for="r in rows"
                :key="r.id"
                :role="r.history ? undefined : 'button'"
                class="grid grid-cols-[minmax(0,1fr)_140px_100px_90px_32px] items-center rounded-xl px-3 py-2 text-sm transition-colors"
                :class="[
                  work.periodId === r.id
                    ? 'bg-fig-bg-brand-surface shadow-[inset_0_0_0_1px_var(--fig-text-brand)]'
                    : 'bg-fig-block',
                  r.history ? 'opacity-60' : 'cursor-pointer hover:bg-fig-bg-tertiary'
                ]"
                @click="!r.history && store.pickPeriod(r)"
              >
                <span class="flex flex-wrap items-center gap-1.5">
                  <span class="font-semibold text-fig-text-primary tabular-nums">
                    {{ periodText(r.period_from, r.period_to) }}
                  </span>
                  <UIBadge
                    v-if="r.kind === 2"
                    :show-icon="false"
                    :type="Utils.colorTypes.warning"
                    :label="$t('vacationSchedule.work.oldLabel')"
                  />
                  <UIBadge
                    v-else-if="r.kind === 3"
                    :show-icon="false"
                    :label="$t('vacationSchedule.work.newLabel')"
                  />
                </span>
                <span>
                  <UIBadge
                    v-if="docApproved(r)"
                    :type="Utils.colorTypes.success"
                    :label="$t('vacationSchedule.work.docApproved')"
                  />
                  <UIBadge
                    v-else
                    :show-icon="false"
                    :type="Utils.colorTypes.secondary"
                    :label="$t('vacationSchedule.work.docDraft')"
                  />
                </span>
                <span class="text-right text-fig-text-secondary tabular-nums">
                  {{ r.entitled }} {{ $t('vacationSchedule.grid.dayUnit') }}
                </span>
                <span class="text-right font-semibold text-fig-text-primary tabular-nums">
                  {{ r.left }} {{ $t('vacationSchedule.grid.dayUnit') }}
                </span>
                <span class="flex justify-end">
                  <n-button
                    v-if="!r.history && r.kind !== 1 && !r.locked && canWrite"
                    quaternary
                    circle
                    size="tiny"
                    type="error"
                    @click.stop="onRemove(r)"
                  >
                    <template #icon><n-icon><Delete20Regular /></n-icon></template>
                  </n-button>
                </span>
              </div>
            </div>
            <span v-if="hiddenCount" class="px-3 pt-2 pb-1 text-xs text-fig-text-tertiary">
              {{ $t('vacationSchedule.work.hidden', { n: hiddenCount }) }}
            </span>
          </SchedulePanel>

          <!-- 2. Ta'til ma'lumotlari -->
          <SchedulePanel
            v-if="period && form"
            :title="'2. ' + $t('vacationSchedule.work.details')"
            :icon="TextBulletListSquare20Regular"
            tint="indigo"
            inner-class="gap-3 p-3"
          >
            <template #header-extra>
              <UIBadge :show-icon="false" :label="periodText(period.period_from, period.period_to)" />
            </template>

            <div class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-fig-text-primary">
                {{ $t('vacationSchedule.grid.vacationMonth') }}
              </span>
              <n-select
                v-model:value="form.month"
                class="w-[200px]!"
                clearable
                :disabled="locked"
                :options="monthOptions"
                :placeholder="$t('vacationSchedule.grid.month')"
              />
            </div>

            <div v-if="isOld" class="flex items-center justify-between gap-3">
              <span class="flex flex-col">
                <span class="text-sm font-medium text-fig-text-primary">
                  {{ $t('vacationSchedule.work.unused') }}
                </span>
                <span v-if="period.orig_plan_date" class="text-xs text-fig-text-tertiary">
                  {{ $t('vacationSchedule.work.wasPlanned', { date: monthLabel(period.orig_plan_date) }) }}
                </span>
              </span>
              <n-input-number
                v-model:value="form.rest_day"
                class="w-[90px]!"
                :min="1"
                :max="56"
                :show-button="false"
                :disabled="locked"
              />
            </div>

            <template v-else>
              <div class="flex items-center justify-between gap-3">
                <span class="flex flex-col">
                  <span class="text-sm font-medium text-fig-text-primary">
                    {{ $t('vacationSchedule.grid.mainDay') }}
                  </span>
                  <span class="text-xs text-fig-text-tertiary">{{ $t('vacationSchedule.work.min21') }}</span>
                </span>
                <n-input-number
                  v-model:value="form.main_day"
                  class="w-[90px]!"
                  :min="0"
                  :max="56"
                  :show-button="false"
                  :disabled="locked"
                />
              </div>

              <div class="flex justify-between pt-1 text-xs font-medium text-fig-text-tertiary">
                <span>{{ $t('vacationSchedule.work.additional') }}</span>
                <span>{{ $t('vacationSchedule.work.typeDays') }}</span>
              </div>
              <div class="flex flex-col gap-1">
                <div
                  v-for="id in addIds"
                  :key="id"
                  class="flex items-center gap-3 rounded-xl px-3 py-2"
                  :class="val(id) > 0 ? 'bg-fig-bg-brand-surface' : 'bg-fig-block'"
                >
                  <span class="flex min-w-0 flex-1 flex-col">
                    <span class="text-[13px] leading-[18px] text-fig-text-primary">{{ nameOf(id) }}</span>
                    <span class="text-[11px] leading-4 text-fig-text-tertiary">{{ hintOf(id) }}</span>
                  </span>
                  <n-input-number
                    :value="val(id)"
                    class="w-[70px]!"
                    size="small"
                    :min="0"
                    :max="56"
                    :show-button="false"
                    :disabled="locked"
                    @update:value="(v) => setVal(id, v)"
                  />
                  <span class="w-6 text-xs text-fig-text-secondary">
                    {{ $t('vacationSchedule.grid.dayUnit') }}
                  </span>
                </div>
              </div>

              <div class="flex justify-between pt-1 text-xs font-medium text-fig-text-tertiary">
                <span>{{ $t('vacationSchedule.work.social', { n: SOCIAL_MIN }) }}</span>
                <span>{{ $t('vacationSchedule.work.socialHint') }}</span>
              </div>
              <div class="flex flex-col gap-1">
                <div
                  v-for="id in SOCIAL"
                  :key="id"
                  class="flex items-center gap-3 rounded-xl px-3 py-2"
                  :class="
                    socialErr(id)
                      ? 'bg-fig-red-50 shadow-[inset_0_0_0_1px_var(--fig-br-error)]'
                      : val(id) > 0
                        ? 'bg-fig-bg-brand-surface'
                        : 'bg-fig-block'
                  "
                >
                  <span class="flex min-w-0 flex-1 flex-col">
                    <span class="text-[13px] leading-[18px] text-fig-text-primary">{{ nameOf(id) }}</span>
                    <span class="text-[11px] leading-4 text-fig-text-tertiary">{{ hintOf(id) }}</span>
                  </span>
                  <span v-if="socialErr(id)" class="text-[11px] text-fig-text-red">
                    {{ $t('vacationSchedule.work.minDays', { n: SOCIAL_MIN }) }}
                  </span>
                  <n-input-number
                    :value="val(id)"
                    class="w-[70px]!"
                    size="small"
                    :min="0"
                    :max="56"
                    :show-button="false"
                    :disabled="locked"
                    @update:value="(v) => setVal(id, v)"
                  />
                  <span class="w-6 text-xs text-fig-text-secondary">
                    {{ $t('vacationSchedule.grid.dayUnit') }}
                  </span>
                </div>
              </div>
            </template>
            <UIBadge v-if="lockMsg" :type="Utils.colorTypes.warning" :label="lockMsg" />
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
            />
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
            v-if="period && form"
            :title="$t('vacationSchedule.work.days')"
            :icon="CalendarLtr20Regular"
            tint="green"
            inner-class="gap-2 p-3 text-sm"
          >
            <template v-if="!isOld">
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
            </template>
            <div class="flex items-center justify-between">
              <span class="font-semibold text-fig-text-primary">{{ $t('vacationSchedule.work.left') }}</span>
              <span class="text-base font-semibold text-fig-text-brand tabular-nums">
                {{ left }} {{ $t('vacationSchedule.grid.dayUnit') }}
              </span>
            </div>
          </SchedulePanel>

          <SchedulePanel
            v-if="period && form"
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

    <AddPeriodModal v-model:visible="addVisible" />
  </div>
</template>
