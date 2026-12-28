<script setup>
  import { UIDayPicker } from '@/components/index.js'
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import validationRules from '@/utils/validationRules.js'
  import i18n from '@/i18n/index.js'
  import LastVacationItem from '@/pages/docFlow/document/command/ui/LastVacationItem.vue'
  import { ChevronDown16Regular, Eye24Regular } from '@vicons/fluent'

  const store = useCommandFormStore()
  const componentStore = useComponentStore()
  const formRef = ref(null)
  const lastVacationRef = ref(null)
  const { t } = i18n.global
  const onSubmit = async (mainData) => {
    let data = null
    await formRef.value?.validate(async (error) => {
      if (!error) {
        data = {
          ...mainData,

          contract_to_date: Utils.timeToZone(store.form_34.contract_to_date),
          command_additional: {
            warning_date: isShowWarningItem.value
              ? Utils.timeToZone(store.form_34.warning_date)
              : undefined,
            warning_number: isShowWarningItem.value
              ? store.form_34.warning_number || null
              : undefined,
            reason: store.form_34.reason || null,
            reasonId: store.form_34.reasonId || null,
            pension_count: showPension.value ? store.form_34.pension_count : undefined,
            pension_coefficient: showPensionCoefficient.value
              ? store.form_34.pension_coefficient
              : undefined,
            base: store.payload.command_type === 39 ? store.form_34.base : undefined,
            salary_withholding: showSalaryWithholding.value
              ? {
                  ...store.form_34.salary_withholding,
                  period1: Utils.timeToZone(store.form_34.salary_withholding.period1),
                  period2: Utils.timeToZone(store.form_34.salary_withholding.period2)
                }
              : undefined,
            compensation: showCompensation.value
              ? {
                  ...store.form_34.compensation,
                  period1: Utils.timeToZone(store.form_34.compensation.period1),
                  period2: Utils.timeToZone(store.form_34.compensation.period2)
                }
              : undefined
          }
        }
      } else {
        data = null
      }
    })
    return {
      data: data,
      isValid: Boolean(data)
    }
  }

  const typeConfig = {
    pensionCount: 'pension_count',
    pensionCoefficient: 'pension_coefficient',
    compensation: 'compensation',
    salaryWithHolding: 'salary_withholding'
  }

  const pensionCountLoading = ref(false)
  const pensionCoefficientLoading = ref(false)
  const compensationLoading = ref(false)
  const salaryWithholdingLoading = ref(false)

  const loadingRefs = {
    [typeConfig.pensionCount]: pensionCountLoading,
    [typeConfig.pensionCoefficient]: pensionCoefficientLoading,
    [typeConfig.compensation]: compensationLoading,
    [typeConfig.salaryWithHolding]: salaryWithholdingLoading
  }

  const showPension = computed(() =>
    Boolean(store.form_34.command_additional.find((v) => v === typeConfig.pensionCount))
  )
  const showPensionCoefficient = computed(() =>
    Boolean(store.form_34.command_additional.find((v) => v === typeConfig.pensionCoefficient))
  )
  // 39 shablonida ogohlantirish xati yo'q — maydonlar ko'rsatilmaydi va yuborilmaydi.
  const isShowWarningItem = computed(() => store.payload.command_type !== 39)
  const showCompensation = computed(() =>
    Boolean(store.form_34.command_additional.find((v) => v === typeConfig.compensation))
  )
  const showSalaryWithholding = computed(() =>
    Boolean(store.form_34.command_additional.find((v) => v === typeConfig.salaryWithHolding))
  )

  watch(
    () => store.form_34.command_additional,
    (newValue, oldValue) => {
      if (store.restoring) return
      if (newValue.length === 0 || newValue.length < oldValue.length) return
      const paramType = newValue.at(-1)

      pensionCountLoading.value = paramType === typeConfig.pensionCount
      pensionCoefficientLoading.value = paramType === typeConfig.pensionCoefficient
      compensationLoading.value = paramType === typeConfig.compensation
      salaryWithholdingLoading.value = paramType === typeConfig.salaryWithHolding
      store._additionalData({ type: paramType }, (res) => {
        const { data, type } = res.data
        // Ma'lumot topilmasa maydonlar bo'sh qoladi, qo'lda to'ldiriladi.
        if (!data) return

        if (type === typeConfig.pensionCount) {
          store.form_34.pension_count.year = data.year
          store.form_34.pension_count.count = data.count
        } else if (type === typeConfig.pensionCoefficient) {
          store.form_34.pension_coefficient.year = data.year
          store.form_34.pension_coefficient.coefficient = data.coefficient
        } else if (type === typeConfig.compensation) {
          store.form_34.compensation.period1 = data.period1
            ? new Date(data.period1).getTime()
            : null
          store.form_34.compensation.period2 = data.period2
            ? new Date(data.period2).getTime()
            : null
          store.form_34.compensation.rest_day = data.rest_day
        } else if (type === typeConfig.salaryWithHolding) {
          store.form_34.salary_withholding.period1 = data.period1
            ? new Date(data.period1).getTime()
            : null
          store.form_34.salary_withholding.period2 = data.period2
            ? new Date(data.period2).getTime()
            : null
          store.form_34.salary_withholding.all_day = data.all_day
          store.form_34.salary_withholding.rest_day = data.rest_day
          store.form_34.salary_withholding.month = data.month
        }
      }, () => {
        loadingRefs[paramType].value = false
      })
    }
  )

  const pairs = {
    pension_count: 'pension_coefficient',
    pension_coefficient: 'pension_count',
    compensation: 'salary_withholding',
    salary_withholding: 'compensation'
  }

  const selectOptions = computed(() => {
    return componentStore.deleteCommandEnum.map((v) => ({
      ...v,
      disabled: store.form_34.command_additional.includes(pairs[v.id])
    }))
  })

  const options_34 = [
    {
      id: 1,
      name: t('documentPage.command.form.warning_one')
    },
    {
      id: 2,
      name: t('documentPage.command.form.warning_two')
    },
    {
      id: 3,
      name: t('documentPage.command.form.warning_three')
    },
    {
      id: 4,
      name: t('documentPage.command.form.warning_four')
    },
    {
      id: 5,
      name: t('documentPage.command.form.warning_five')
    },
    {
      id: 100,
      name: t('documentPage.command.form.warning_six')
    }
  ]

  const options_35 = [
    {
      id: 1,
      name: t('documentPage.command.form.warning_seven')
    },
    {
      id: 2,
      name: t('documentPage.command.form.warning_eight')
    },
    {
      id: 3,
      name: t('documentPage.command.form.warning_nine')
    },
    {
      id: 100,
      name: t('documentPage.command.form.warning_six')
    }
  ]

  const options_39 = [
    { id: 1, name: t('documentPage.command.form.warning_ten') },
    { id: 2, name: t('documentPage.command.form.warning_eleven') },
    { id: 3, name: t('documentPage.command.form.warning_twelve') },
    { id: 4, name: t('documentPage.command.form.warning_thirteen') },
    { id: 5, name: t('documentPage.command.form.warning_fourteen') },
    { id: 6, name: t('documentPage.command.form.warning_fifteen') },
    { id: 7, name: t('documentPage.command.form.warning_sixteen') },
    { id: 8, name: t('documentPage.command.form.warning_seventeen') },
    { id: 9, name: t('documentPage.command.form.warning_eighteen') },
    { id: 10, name: t('documentPage.command.form.warning_nineteen') },
    { id: 11, name: t('documentPage.command.form.warning_twenty') },
    {
      id: 100,
      name: t('documentPage.command.form.warning_six')
    }
  ]
  // 100 => this special number for backend which detects the last item of options
  const disableReasonInput = computed(() => store.form_34.reasonId !== 100)

  const options = computed(() => {
    const type = store.payload.command_type

    if (type === 34) return options_34
    if (type === 35) return options_35
    else return options_39
  })

  const reasonOpen = ref(false)

  const onSelectReason = (v) => {
    reasonOpen.value = false
    store.form_34.reasonId = v.id
    store.form_34.reason = v.id === 100 ? null : v.name
  }

  defineExpose({
    onSubmit
  })
</script>

<template>
  <n-form
    ref="formRef"
    :model="store.form_34"
    :rules="validationRules.form_32"
    class="grid grid-cols-12 mb-8 gap-x-4 gap-y-2 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <div v-if="isShowWarningItem" class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.warning_number`)"
        path="warning_number"
      >
        <n-input class="!w-full" type="text" v-model:value="store.form_34.warning_number" />
      </n-form-item>
    </div>
    <div v-if="isShowWarningItem" class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.warning_date`)"
        path="warning_date"
      >
        <UIDayPicker
          class="w-full"
          v-model:value="store.form_34.warning_date"
          mode="day"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-12 @4xl:col-span-12">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.reason`)"
        path="reason"
      >
        <div class="!w-full flex gap-2">
          <n-input
            :disabled="disableReasonInput"
            :placeholder="disableReasonInput ? $t('content.choose') : undefined"
            rows="1"
            class="!w-full"
            type="textarea"
            v-model:value="store.form_34.reason"
            :autosize="true"
            clearable
          />
          <n-popover v-model:show="reasonOpen" placement="bottom" trigger="click">
            <template #trigger>
              <n-button type="primary" secondary icon-placement="right">
                <template #icon>
                  <n-icon><ChevronDown16Regular /></n-icon>
                </template>
                {{ $t('content.choose') }}
              </n-button>
            </template>
            <div class="max-w-[400px] h-[300px] overflow-y-auto">
              <div
                v-for="item in options"
                :key="item.id"
                class="leading-[1.2] mb-1 text-[14px] text-secondary cursor-pointer p-2 bg-transparent hover:bg-primary/10 rounded-xl"
                @click="onSelectReason(item)"
              >
                {{ item.id }}. {{ item.name }}
              </div>
            </div>
          </n-popover>
        </div>
      </n-form-item>
    </div>

    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item
        :label="$t(`documentPage.command.form.contract_to_date`)"
        path="contract_to_date"
      >
        <UIDayPicker
          class="w-full"
          v-model:value="store.form_34.contract_to_date"
          mode="day"
        />
      </n-form-item>
    </div>
    <div v-if="store.payload.worker" class="col-span-12 @xl:col-span-6 @4xl:col-span-9">
      <n-form-item :show-feedback="false" :label="$t(`documentPage.command.form.additional`)">
        <n-select
          :consistent-menu-width="false"
          multiple
          v-model:value="store.form_34.command_additional"
          filterable
          :options="selectOptions"
          label-field="name"
          value-field="id"
          :loading="componentStore.enumLoading"
        />
      </n-form-item>
    </div>

    <n-spin :show="pensionCountLoading" class="col-span-12">
      <div
        v-if="showPension"
        class="grid grid-cols-12 gap-x-4 gap-y-2 p-2 border border-dashed rounded-lg border-surface-line bg-surface-section/80"
      >
        <div class="col-span-12 text-xs">
          <n-button type="primary" secondary size="tiny">{{
            componentStore.deleteCommandEnum?.[0]?.name
          }}</n-button>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item :show-feedback="false" :label="$t(`content.year`)" path="pension_count.year">
            <n-input-number
              class="w-full"
              min="0"
              max="100"
              v-model:value="store.form_34.pension_count.year"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`documentPage.command.form.count`)"
            path="pension_count.count"
          >
            <n-input-number
              class="w-full"
              min="0"
              max="100"
              v-model:value="store.form_34.pension_count.count"
            />
          </n-form-item>
        </div>
      </div>
    </n-spin>

    <n-spin :show="pensionCoefficientLoading" class="col-span-12">
      <div
        v-if="showPensionCoefficient"
        class="grid grid-cols-12 gap-x-4 gap-y-2 p-2 border border-dashed rounded-lg border-surface-line bg-surface-section/80"
      >
        <div class="col-span-12 text-xs">
          <n-button type="primary" secondary size="tiny">{{
            componentStore.deleteCommandEnum?.[1]?.name
          }}</n-button>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item :show-feedback="false" :label="$t(`content.year`)" path="pension_count.year">
            <n-input-number
              class="w-full"
              min="0"
              max="100"
              v-model:value="store.form_34.pension_coefficient.year"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`documentPage.command.form.coefficient`)"
            path="pension_count.count"
          >
            <n-input-number
              class="w-full"
              min="0"
              max="100"
              v-model:value="store.form_34.pension_coefficient.coefficient"
            />
          </n-form-item>
        </div>
      </div>
    </n-spin>

    <n-spin :show="compensationLoading" class="col-span-12">
      <div
        v-if="showCompensation"
        class="grid grid-cols-12 gap-x-4 gap-y-2 p-2 border border-dashed rounded-lg border-surface-line bg-surface-section/80"
      >
        <div class="col-span-12 text-xs">
          <n-button type="primary" secondary size="tiny">{{
            componentStore.deleteCommandEnum?.[3]?.name
          }}</n-button>
        </div>
        <LastVacationItem ref="lastVacationRef" />
        <div class="col-span-12 flex justify-center mb-1">
          <n-button
            :loading="store.vacationLoading"
            ghost
            size="tiny"
            @click="lastVacationRef.getLastVacation(store.payload.worker)"
          >
            <template #icon>
              <Eye24Regular />
            </template>
            {{ $t('documentPage.command.lastVacation') }}
          </n-button>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`content.from`)"
            path="compensation.period1"
          >
            <UIDayPicker
              class="w-full"
              v-model:value="store.form_34.compensation.period1"
              mode="day"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item :show-feedback="false" :label="$t(`content.to`)" path="compensation.period2">
            <UIDayPicker
              class="w-full"
              v-model:value="store.form_34.compensation.period2"
              mode="day"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`documentPage.command.form.all_day`)"
            path="pension.count"
          >
            <n-input-number
              class="w-full"
              min="0"
              max="1000"
              v-model:value="store.form_34.compensation.rest_day"
            />
          </n-form-item>
        </div>
      </div>
    </n-spin>

    <n-spin :show="salaryWithholdingLoading" class="col-span-12">
      <div
        v-if="showSalaryWithholding"
        class="grid grid-cols-12 gap-x-4 gap-y-2 p-2 border border-dashed rounded-lg border-surface-line bg-surface-section/80"
      >
        <div class="col-span-12 text-xs">
          <n-button type="primary" secondary size="tiny">{{
            componentStore.deleteCommandEnum?.[2]?.name
          }}</n-button>
        </div>
        <LastVacationItem ref="lastVacationRef" />
        <div class="col-span-12 flex justify-center mb-1">
          <n-button
            :loading="store.vacationLoading"
            ghost
            size="tiny"
            @click="lastVacationRef.getLastVacation(store.payload.worker)"
          >
            <template #icon>
              <Eye24Regular />
            </template>
            {{ $t('documentPage.command.lastVacation') }}
          </n-button>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`content.from`)"
            path="salary_withholding.period1"
          >
            <UIDayPicker
              class="w-full"
              v-model:value="store.form_34.salary_withholding.period1"
              mode="day"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`content.to`)"
            path="salary_withholding.period2"
          >
            <UIDayPicker
              class="w-full"
              v-model:value="store.form_34.salary_withholding.period2"
              mode="day"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`documentPage.command.form.all_day`)"
            path="salary_withholding.all_day"
          >
            <n-input-number
              class="w-full"
              min="0"
              max="1000"
              v-model:value="store.form_34.salary_withholding.all_day"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`documentPage.command.form.rest_day`)"
            path="salary_withholding.rest_day"
          >
            <n-input-number
              class="w-full"
              min="0"
              max="1000"
              v-model:value="store.form_34.salary_withholding.rest_day"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
          <n-form-item
            :show-feedback="false"
            :label="$t(`content.month`)"
            path="salary_withholding.month"
          >
            <n-select
              v-model:value="store.form_34.salary_withholding.month"
              filterable
              :options="Utils.monthList"
              label-field="name"
              value-field="id"
            />
          </n-form-item>
        </div>
      </div>
    </n-spin>

    <div v-if="store.payload.command_type === 39" class="col-span-12">
      <n-form-item :show-feedback="false" :label="$t(`documentPage.command.form.base`)">
        <n-input
          class="w-full"
          type="textarea"
          :autosize="true"
          :rows="1"
          v-model:value="store.form_34.base"
          :placeholder="$t('documentPage.command.form.base_placeholder_39')"
          clearable
        />
      </n-form-item>
    </div>
  </n-form>
</template>
