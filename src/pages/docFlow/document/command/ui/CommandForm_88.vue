<script setup>
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { UIDayPicker } from '@/components/index.js'
  import ColleagueSelect from './ColleagueSelect.vue'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import validationRules from '@/utils/validationRules.js'
  import { DismissCircle16Regular } from '@vicons/fluent'

  // 88 — Tungi smenada ishlash (MK 188, 264): har xodimga smena vaqti (tanlanadi) va davri.
  const { t } = i18n.global
  const store = useCommandFormStore()
  const formRef = ref(null)

  const PRESETS = [
    ['20:00', '08:00'],
    ['22:00', '06:00']
  ]
  const rules = validationRules.form_88
  const rowRules = validationRules.form_88_row

  // Xodimlar tanlovi o'zgarsa qatorlar moslanadi, kiritilgan vaqtlar saqlanadi.
  watch(
    () => [store.payload.workers.join(','), store.workerList],
    () => {
      const old = new Map(store.form_88.rows.map((r) => [r.id, r]))
      store.form_88.rows = store.payload.workers.map((id) => {
        const row = old.get(id) ?? { id, name: null, position: null, start_time: null, end_time: null, from: null, to: null }
        const found = store.workerList.find((v) => v.id === id)
        return found ? { ...row, name: found.name, position: found.position } : row
      })
    },
    { immediate: true }
  )

  const endRule = (row) => [
    rowRules.end_time,
    {
      validator: (_r, v) => !v || v !== row.start_time,
      message: t('commandPage.form_88.same_time'),
      trigger: ['change', 'blur']
    }
  ]
  const toRule = (row) => [
    rowRules.to,
    {
      type: 'number',
      validator: (_r, v) => !v || !row.from || v >= row.from,
      message: t('commandPage.form_88.period_invalid'),
      trigger: ['change', 'blur']
    }
  ]

  const isNextDay = (row) => Boolean(row.start_time && row.end_time && row.end_time < row.start_time)
  // Tugma bilan to'ldirilganda eski «majburiy» xatolari tozalanadi.
  const clearErrors = () => nextTick(() => formRef.value?.restoreValidation())
  const setPreset = (row, [start, end]) => {
    row.start_time = start
    row.end_time = end
    clearErrors()
  }
  const applyToAll = (src) => {
    const { start_time, end_time, from, to } = src
    store.form_88.rows.forEach((r) => Object.assign(r, { start_time, end_time, from, to }))
    clearErrors()
  }
  const onRemoveWorker = (id) => {
    store.payload.workers = store.payload.workers.filter((v) => v !== id)
  }

  const onSubmit = async (mainData) => {
    let data = null
    const form = store.form_88
    await formRef.value?.validate((error) => {
      if (error) return
      data = {
        ...mainData,
        worker_positions: form.rows.map((r) => ({
          id: r.id,
          start_time: r.start_time,
          end_time: r.end_time,
          from: Utils.timeToZone(r.from),
          to: Utils.timeToZone(r.to)
        })),
        hr_worker_position_id: form.hr_position_id,
        department_head_position_id: form.head_position_id,
        supervisor_position_id: form.supervisor_position_id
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
    :model="store.form_88"
    :rules="rules"
    class="mb-8 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <n-alert type="warning" :bordered="false" :title="$t('commandPage.form_88.reminder_title')" class="mb-4">
      <ul class="list-disc pl-4 text-xs">
        <li>{{ $t('commandPage.form_88.reminder_minor') }}</li>
        <li>{{ $t('commandPage.form_88.reminder_consent') }}</li>
        <li>{{ $t('commandPage.form_88.reminder_medical') }}</li>
      </ul>
    </n-alert>

    <div class="text-sm font-medium text-textColor1 mb-2">{{ $t('commandPage.form_88.workers') }}</div>
    <div v-if="!store.form_88.rows.length" class="text-xs text-textColor3 mb-4">
      {{ $t('commandPage.form_88.no_workers') }}
    </div>
    <div
      v-for="(row, idx) in store.form_88.rows"
      :key="row.id"
      class="grid grid-cols-12 gap-x-4 border border-surface-line rounded-md p-2 mb-3"
    >
      <div class="col-span-12 flex flex-wrap items-start justify-between gap-2 mb-2">
        <div class="min-w-0">
          <div class="text-sm font-medium text-textColor1">{{ idx + 1 }}. {{ row.name ?? `#${row.id}` }}</div>
          <div class="text-xs text-textColor3">{{ row.position }}</div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <n-button
            v-for="p in PRESETS"
            :key="p[0]"
            size="tiny"
            secondary
            :type="row.start_time === p[0] && row.end_time === p[1] ? 'primary' : 'default'"
            @click="setPreset(row, p)"
          >
            {{ p[0] }}–{{ p[1] }}
          </n-button>
          <n-button
            v-if="idx === 0 && store.form_88.rows.length > 1"
            size="tiny"
            type="primary"
            ghost
            @click="applyToAll(row)"
          >
            {{ $t('commandPage.form_88.apply_all') }}
          </n-button>
          <n-button size="tiny" quaternary type="error" @click="onRemoveWorker(row.id)">
            <template #icon>
              <n-icon :component="DismissCircle16Regular" />
            </template>
          </n-button>
        </div>
      </div>
      <div class="col-span-6 @4xl:col-span-3">
        <n-form-item
          :label="$t('commandPage.form_88.start_time')"
          :path="`rows[${idx}].start_time`"
          :rule="rowRules.start_time"
        >
          <n-time-picker
            v-model:formatted-value="row.start_time"
            class="w-full"
            format="HH:mm"
            value-format="HH:mm"
            :minutes="5"
            input-readonly
            :actions="['confirm']"
          />
        </n-form-item>
      </div>
      <div class="col-span-6 @4xl:col-span-3">
        <n-form-item :path="`rows[${idx}].end_time`" :rule="endRule(row)">
          <template #label>
            {{ $t('commandPage.form_88.end_time') }}
            <span v-if="isNextDay(row)" class="text-xs text-textColor3">({{ $t('commandPage.form_88.next_day') }})</span>
          </template>
          <n-time-picker
            v-model:formatted-value="row.end_time"
            class="w-full"
            format="HH:mm"
            value-format="HH:mm"
            :minutes="5"
            input-readonly
            :actions="['confirm']"
          />
        </n-form-item>
      </div>
      <div class="col-span-6 @4xl:col-span-3">
        <n-form-item :label="$t('commandPage.form_88.from')" :path="`rows[${idx}].from`" :rule="rowRules.from">
          <UIDayPicker v-model:value="row.from" class="w-full" mode="day" />
        </n-form-item>
      </div>
      <div class="col-span-6 @4xl:col-span-3">
        <n-form-item :label="$t('commandPage.form_88.to')" :path="`rows[${idx}].to`" :rule="toRule(row)">
          <UIDayPicker v-model:value="row.to" class="w-full" mode="day" />
        </n-form-item>
      </div>
    </div>

    <div class="grid grid-cols-12 gap-x-4">
      <div class="col-span-12 @4xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_88.hr')" path="hr_position_id">
          <ColleagueSelect v-model="store.form_88.hr_position_id" v-model:option="store.form_88.hr_option" />
        </n-form-item>
      </div>
      <div class="col-span-12 @4xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_88.head')" path="head_position_id">
          <ColleagueSelect v-model="store.form_88.head_position_id" v-model:option="store.form_88.head_option" />
        </n-form-item>
      </div>
      <div class="col-span-12 @4xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_88.supervisor')" path="supervisor_position_id">
          <ColleagueSelect
            v-model="store.form_88.supervisor_position_id"
            v-model:option="store.form_88.supervisor_option"
            :exclude-ids="store.payload.workers"
          />
        </n-form-item>
      </div>
    </div>
  </n-form>
</template>
