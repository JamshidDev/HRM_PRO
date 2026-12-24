<script setup>
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { UIDayPicker } from '@/components/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import validationRules from '@/utils/validationRules.js'
  import VacationHolidayNote from './VacationHolidayNote.vue'

  // 89 — Ta'tilning foydalanilmay qolgan qismi: qoldiq avvalgi ta'tildan olinadi, hisobda bo'lmasa qo'lda kiritiladi.
  const { t } = i18n.global
  const store = useCommandFormStore()
  const formRef = ref(null)

  // Ro'yxatda yo'q ta'til: ish yili va avvalgi buyruq qo'lda yoziladi.
  const MANUAL = 0
  const MAX_DAYS = 56
  // Sabab → Mehnat kodeksi moddasi (backend bilan bir xil).
  const REASON_ARTICLES = { 1: 232, 2: 231, 3: 230, 4: 229, 5: 229, 6: 229, 7: 229, 8: 228 }

  const rules = validationRules.form_89
  const leaves = ref([])
  const loading = ref(false)
  const loadFailed = ref(false)
  const holidays = ref([])

  const dmy = (v) => (v ? v.split('-').reverse().join('.') : '')
  const reasonOptions = computed(() =>
    Object.entries(REASON_ARTICLES).map(([id, article]) => ({
      value: Number(id),
      label: `${t(`commandPage.form_89.reasons.r${id}`)} (${t('commandPage.form_89.article', { n: article })})`
    }))
  )
  const leaveOptions = computed(() => [
    ...leaves.value.map((v) => ({
      value: v.id,
      label: `${dmy(v.period_from)} – ${dmy(v.period_to)} · ${
        v.available
          ? t('commandPage.form_89.left', { n: v.available })
          : t('commandPage.form_89.left_unknown')
      }`
    })),
    { value: MANUAL, label: t('commandPage.form_89.manual') }
  ])
  const selected = computed(() => leaves.value.find((v) => v.id === store.form_89.vacation_id) ?? null)
  const isManual = computed(() => store.form_89.vacation_id === MANUAL)
  const tracked = computed(() => selected.value?.available || 0)
  // Hisobda qoldiq yo'q — jami qolgan kunni HR kiritadi.
  const needTotal = computed(() => isManual.value || (selected.value && !tracked.value))
  const total = computed(() => tracked.value || Number(store.form_89.leftover_total) || 0)
  const remaining = computed(() => Math.max(0, total.value - (Number(store.form_89.all_day) || 0)))
  const orderText = (number, date) => [number ? `№ ${number}` : null, dmy(date)].filter(Boolean).join(', ')

  let leavesRequest = 0
  const loadLeaves = () => {
    const request = ++leavesRequest
    const id = store.payload.worker
    leaves.value = []
    loadFailed.value = false
    if (!id) {
      loading.value = false
      return
    }
    loading.value = true
    $ApiService.vacationService
      ._vacationLeftovers({ params: { worker_position_id: id } })
      .then((res) => {
        if (request !== leavesRequest) return
        leaves.value = res.data.data ?? []
        // Qoldig'i bor yagona ta'til — o'zi tanlanadi.
        const withRest = leaves.value.filter((v) => v.available)
        if (store.form_89.vacation_id === null && withRest.length === 1) {
          store.form_89.vacation_id = withRest[0].id
          onSelectLeave()
        }
      })
      .catch(() => {
        if (request === leavesRequest) loadFailed.value = true
      })
      .finally(() => {
        if (request === leavesRequest) loading.value = false
      })
  }

  watch(
    () => store.payload.worker,
    (v, old) => {
      // Xodim almashsa — avvalgi xodimning ta'tili qolmaydi.
      if (old !== undefined && v !== old && !store.restoring) {
        store.form_89.vacation_id = null
        store.form_89.leftover_total = null
        store.form_89.all_day = null
      }
      loadLeaves()
    },
    { immediate: true }
  )

  const onSelectLeave = () => {
    store.form_89.leftover_total = null
    store.form_89.all_day = tracked.value || null
    // Chaqirib olish yoki bo'lish buyrug'i bo'lsa — sabab tayyor taklif qilinadi.
    if (!store.form_89.reason) {
      if (selected.value?.recall_number) store.form_89.reason = 1
      else if (selected.value?.type === 46) store.form_89.reason = 2
    }
    loadDates()
  }

  // Tugash va ishga chiqish sanasi serverda hisoblanadi — bayramlar ta'tilni uzaytiradi.
  let datesRequest = 0
  const loadDates = () => {
    const request = ++datesRequest
    const { from, all_day: days } = store.form_89
    if (!from || !days) {
      store.form_89.to = null
      store.form_89.work_day = null
      holidays.value = []
      return
    }
    $ApiService.vacationService
      ._vacationDates({ params: { from: Utils.timeToZone(from), days } })
      .then((res) => {
        if (request !== datesRequest) return
        const v = res.data.data
        holidays.value = v.holidays
        store.form_89.to = new Date(v.to).getTime()
        store.form_89.work_day = new Date(v.work_day).getTime()
      })
  }

  const daysRule = [
    rules.all_day,
    {
      type: 'number',
      validator: (_r, v) => !v || !total.value || v <= total.value,
      message: () => t('commandPage.form_89.too_many', { n: total.value }),
      trigger: ['input', 'change', 'blur']
    }
  ]
  const periodToRule = [
    rules.period_to,
    {
      type: 'number',
      validator: (_r, v) => !v || !store.form_89.period_from || v >= store.form_89.period_from,
      message: t('commandPage.form_89.period_invalid'),
      trigger: ['change', 'blur']
    }
  ]

  const onSubmit = async (mainData) => {
    let data = null
    await formRef.value?.validate(async (error) => {
      if (error) return
      const f = store.form_89
      data = {
        ...mainData,
        vacation_id: isManual.value ? undefined : f.vacation_id,
        leftover_total: needTotal.value ? f.leftover_total : undefined,
        leftover_reason: f.reason,
        all_day: f.all_day,
        from: Utils.timeToZone(f.from),
        to: Utils.timeToZone(f.to),
        work_day: Utils.timeToZone(f.work_day),
        ...(isManual.value
          ? {
              period_from: Utils.timeToZone(f.period_from),
              period_to: Utils.timeToZone(f.period_to),
              reference_number: f.reference_number?.trim(),
              reference_date: Utils.timeToZone(f.reference_date)
            }
          : {})
      }
    })
    return { data, isValid: Boolean(data) }
  }

  const validateForm = async () => {
    await formRef.value?.validate()
  }

  defineExpose({ onSubmit, validateForm })
</script>

<template>
  <n-form
    ref="formRef"
    :model="store.form_89"
    :rules="rules"
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <div class="col-span-12 @4xl:col-span-6">
      <n-form-item :label="$t(`commandPage.form_89.leave`)" path="vacation_id">
        <n-select
          v-model:value="store.form_89.vacation_id"
          :options="leaveOptions"
          :loading="loading"
          :disabled="!store.payload.worker"
          :placeholder="
            $t(store.payload.worker ? 'commandPage.form_89.leave_ph' : 'commandPage.form_89.no_worker')
          "
          @update:value="onSelectLeave"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @4xl:col-span-6">
      <n-form-item :label="$t(`commandPage.form_89.reason`)" path="reason">
        <n-select v-model:value="store.form_89.reason" filterable :options="reasonOptions" />
      </n-form-item>
    </div>

    <div v-if="loadFailed" class="col-span-12 mb-4 flex items-center gap-2 text-xs text-danger">
      <span>{{ $t('commandPage.form_89.load_failed') }}</span>
      <n-button size="tiny" secondary @click="loadLeaves">{{ $t('commandPage.form_89.retry') }}</n-button>
    </div>

    <div
      v-if="selected"
      class="col-span-12 mb-4 flex flex-wrap gap-x-6 gap-y-1 rounded-lg border border-surface-line bg-surface-section px-3 py-2 text-xs text-textColor2"
    >
      <span>{{ $t('commandPage.form_89.given') }}: {{ dmy(selected.from) }} – {{ dmy(selected.to) }}</span>
      <span>{{ $t('commandPage.form_89.total_days') }}: {{ selected.all_day }}</span>
      <span v-if="orderText(selected.command_number, selected.command_date)">
        {{ $t('commandPage.form_89.order') }}: {{ orderText(selected.command_number, selected.command_date) }}
      </span>
      <span v-if="selected.recall_number">
        {{ $t('commandPage.form_89.recall_order') }}: {{ orderText(selected.recall_number, selected.recall_date) }}
      </span>
      <span v-if="needTotal" class="w-full text-warning">
        {{ $t(selected.has_later_leave ? 'commandPage.form_89.later_leave' : 'commandPage.form_89.not_tracked') }}
      </span>
    </div>

    <template v-if="isManual">
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
        <n-form-item :label="$t(`documentPage.command.form.period_from`)" path="period_from">
          <UIDayPicker class="w-full" v-model:value="store.form_89.period_from" mode="day" />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
        <n-form-item :label="$t(`documentPage.command.form.period_to`)" path="period_to" :rule="periodToRule">
          <UIDayPicker class="w-full" v-model:value="store.form_89.period_to" mode="day" />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
        <n-form-item :label="$t(`commandPage.form_89.reference_number`)" path="reference_number">
          <n-input v-model:value="store.form_89.reference_number" :maxlength="50" />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
        <n-form-item :label="$t(`commandPage.form_89.reference_date`)" path="reference_date">
          <UIDayPicker class="w-full" v-model:value="store.form_89.reference_date" mode="day" />
        </n-form-item>
      </div>
    </template>

    <div v-if="needTotal" class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`commandPage.form_89.leftover_total`)" path="leftover_total">
        <n-input-number
          class="w-full"
          :min="1"
          :max="MAX_DAYS"
          :precision="0"
          v-model:value="store.form_89.leftover_total"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`commandPage.form_89.days`)" path="all_day" :rule="daysRule">
        <n-input-number
          class="w-full"
          :min="1"
          :max="MAX_DAYS"
          :precision="0"
          v-model:value="store.form_89.all_day"
          @update:value="loadDates"
        >
          <template v-if="total" #suffix>
            <span class="text-xs text-textColor3">/ {{ total }}</span>
          </template>
        </n-input-number>
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`documentPage.command.form.from`)" path="from">
        <UIDayPicker
          class="w-full"
          v-model:value="store.form_89.from"
          mode="day"
          @update:value="loadDates"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`documentPage.command.form.to`)" path="to">
        <UIDayPicker class="w-full" v-model:value="store.form_89.to" mode="day" disabled />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`documentPage.command.form.work_day`)" path="work_day">
        <UIDayPicker class="w-full" v-model:value="store.form_89.work_day" mode="day" />
      </n-form-item>
    </div>
    <div v-if="remaining && store.form_89.all_day" class="col-span-12 mb-2 text-xs text-textColor3">
      {{ $t('commandPage.form_89.remaining', { n: remaining }) }}
    </div>
    <VacationHolidayNote class="col-span-12" :holidays="holidays" />
  </n-form>
</template>
