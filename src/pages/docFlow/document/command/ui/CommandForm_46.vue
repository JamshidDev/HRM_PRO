<script setup>
  import VacationHolidayNote from './VacationHolidayNote.vue'
  import { UIDayPicker } from '@/components/index.js'
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { Calculator24Regular, DismissCircle20Filled, Info20Filled } from '@vicons/fluent'
  import { useComponentStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import validationRules from '@/utils/validationRules.js'
  import i18n from '@/i18n/index.js'
  import LastVacationItem from '@/pages/docFlow/document/command/ui/LastVacationItem.vue'

  const store = useCommandFormStore()
  const componentStore = useComponentStore()
  const formRef = ref(null)
  const lastVacationRef = ref(null)
  const { t } = i18n.global

  // «Qo'shimcha ta'til kuni» alohida input emas — «Qo'shimchalar» ro'yxatidan tanlanadi (41-buyruqdagidek).
  const SECOND_DAY_ID = 'second_day'
  const additionalOptions = computed(() => [
    { id: SECOND_DAY_ID, name: t('documentPage.command.form.second_day') },
    ...componentStore.vacationAdditional
  ])
  const secondDay = () =>
    store.form_46.addList.find((v) => v.id === SECOND_DAY_ID)?.day ?? 0
  const additionalItems = () =>
    store.form_46.addList
      .filter((v) => v.id !== SECOND_DAY_ID)
      .map((v) => ({ id: v.id, value: v.day }))
  const itemName = (item) =>
    item.id === SECOND_DAY_ID ? t('documentPage.command.form.second_day') : item.name

  const onSubmit = async (mainData) => {
    let data = null
    await formRef.value?.validate(async (error) => {
      if (!error) {
        if (!store.form_46.result || !store.form_46.result?.all_day) {
          return {
            data: null,
            isValid: false
          }
        }

        data = {
          ...mainData,
          period_from: Utils.timeToZone(store.form_46.result.period_from),
          period_to: Utils.timeToZone(store.form_46.result.period_to),
          work_day: Utils.timeToZone(store.form_46.result.work_day),
          to: Utils.timeToZone(store.form_46.result.to),
          all_day: store.form_46.result.all_day,

          from: Utils.timeToZone(store.form_46.from),
          main_day: store.form_46.main_day,
          second_day: secondDay(),
          additional: additionalItems(),

          half_one_day: store.form_46.half_one_day,
          half_two_base: store.form_46.half_two_base === 2,
          half_two_day: store.form_46.half_two_base === 2 ? store.form_46.half_two_day : undefined,
          half_two_date:
            store.form_46.half_two_base === 2
              ? Utils.timeToZone(store.form_46.half_two_date)
              : undefined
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

  // Asosiy kun yoki qo'shimchalar o'zgarsa hisoblangan kunlar eskiradi — qayta hisoblanadi yoki qo'lda
  // yoziladi. Davr va staj kunlarga bog'liq emas; birinchi qism kiritilgan bo'lsa sanalar ham o'sha
  // qism bo'yicha — ular qoladi.
  let calcRequest = 0
  const clearResult = () => {
    calcRequest++
    const { result, half_one_day } = store.form_46
    result.all_day = null
    if (half_one_day) return
    datesRequest++
    result.to = null
    result.work_day = null
    holidays.value = []
  }

  const onRemove = (id) => {
    store.form_46.addList = store.form_46.addList.filter((v) => v.id !== id)
    clearResult()
  }

  // Tanlangan bandlar selectda belgilangan (✓) turadi: belgi qo'yilsa qator qo'shiladi, olinsa o'chadi.
  const onChange = (ids) => {
    const kept = store.form_46.addList.filter((x) => ids.includes(x.id))
    const added = additionalOptions.value
      .filter((v) => ids.includes(v.id) && !kept.some((x) => x.id === v.id))
      .map((v) => ({ ...v, day: 0 }))
    store.form_46.addList = [...kept, ...added]
    clearResult()
  }

  const onCalculate = () => {
    if (!store.payload.worker || !store.form_46.main_day || !store.form_46.from) {
      $Alert.validation(t('message.warning-data'))
      return
    }

    const data = {
      id: store.payload.worker,
      from: Utils.timeToZone(store.form_46.from),
      main_day: store.form_46.main_day,
      second_day: secondDay(),
      additional: additionalItems()
    }
    const request = ++calcRequest
    store.calculateLoading = true
    $ApiService.vacationService
      ._vacationCalculate({ data: { worker_positions: [data] }, silent: true })
      .then((res) => {
        // Hisoblash paytida kunlar o'zgartirilgan bo'lsa eski javob yozilmaydi.
        if (request !== calcRequest) return
        $Toast.success(t('message.successDone'))
        if (res.data.data?.[0]) {
          const v = res.data.data?.[0]
          store.form_46.result.all_day = v.all_day
          store.form_46.result.experience = v.experience?.toString()
          store.form_46.result.period_from = new Date(v.period_from).getTime()
          store.form_46.result.period_to = new Date(v.period_to).getTime()
          store.form_46.result.work_day = new Date(v.work_day).getTime()
          store.form_46.result.to = new Date(v.to).getTime()
          holidays.value = v.holidays ?? []
          // Birinchi qism kiritilgan bo'lsa — sanalar faqat shu qism bo'yicha.
          autoCalculateTo()
        }
      })
      .finally(() => {
        store.calculateLoading = false
      })
  }

  const options = [
    {
      name: 'Pullik kompensatsiya',
      id: 1
    },
    {
      name: "Boshqa muddatga ko'chirish",
      id: 2
    }
  ]

  const validateForm = async () => {
    if (!store.form_46.result || !store.form_46.result?.all_day) {
      $Alert.validation(t('message.warning-data'))
      return false
    }
    await formRef.value?.validate()
  }

  watchEffect(() => {
    const { result, half_one_day } = store.form_46
    store.form_46.half_two_day = result.all_day ? Number(result.all_day) - Number(half_one_day) : null
  })

  // Sanalar serverda hisoblanadi — bayramlar ta'tilni uzaytiradi, ishga chiqish ish kuniga tushadi.
  const holidays = ref([])
  let datesRequest = 0
  const loadDates = (params) => {
    const request = ++datesRequest
    return $ApiService.vacationService._vacationDates({ params }).then((res) => {
      if (request !== datesRequest) return
      const v = res.data.data
      holidays.value = v.holidays
      store.form_46.result.to = new Date(v.to).getTime()
      store.form_46.result.work_day = new Date(v.work_day).getTime()
    })
  }

  // Mehnat kodeksi 231-modda: bir qismi kamida 14 kalendar kun (backend bilan bir xil).
  const MIN_FIRST_DAYS = 14
  const DAY_MS = 86400000
  const minDaysText = () => t('commandPage.form_46.min_days', { n: MIN_FIRST_DAYS })
  const firstDaysRule = [
    validationRules.common.requiredNumberField,
    {
      type: 'number',
      validator: (_r, v) => !v || v >= MIN_FIRST_DAYS,
      message: minDaysText,
      trigger: ['input', 'change', 'blur']
    }
  ]
  const firstToRule = [
    validationRules.common.requiredNumberField,
    {
      type: 'number',
      validator: (_r, v) =>
        !v ||
        !store.form_46.from ||
        // Kun soni kam bo'lsa — xato o'sha maydonda ko'rinadi, ikki marta chiqmaydi.
        store.form_46.half_one_day < MIN_FIRST_DAYS ||
        Math.round((v - store.form_46.from) / DAY_MS) + 1 >= MIN_FIRST_DAYS,
      message: minDaysText,
      trigger: ['change', 'blur']
    }
  ]

  const autoCalculateTo = () => {
    const { from, half_one_day } = store.form_46
    if (from && half_one_day) loadDates({ from: Utils.timeToZone(from), days: half_one_day })
  }

  const autoCalculateWorkDay = () => {
    const to = Utils.timeToZone(store.form_46.result.to)
    if (to) loadDates({ from: to, to })
  }

  defineExpose({
    onSubmit,
    validateForm
  })

  onMounted(() => {
    componentStore._enums()
    // Eski holatda (alohida input) kiritilgan qo'shimcha kun ro'yxatga o'tkaziladi.
    const legacy = Number(store.form_46.second_day) || 0
    if (legacy > 0 && !store.form_46.addList.some((x) => x.id === SECOND_DAY_ID)) {
      store.form_46.addList.unshift({ id: SECOND_DAY_ID, day: legacy })
    }
  })
</script>

<template>
  <n-form
    ref="formRef"
    :model="store.form_46"
    :rules="validationRules.common"
    class="grid grid-cols-12 mb-8 gap-x-4 gap-y-2 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <div class="col-span-12">
      <LastVacationItem ref="lastVacationRef" />
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.from`)"
        :rule-path="validationRules.rulesNames.requiredNumberField"
        path="from"
      >
        <UIDayPicker
          class="w-full"
          v-model:value="store.form_46.from"
          mode="day"
          @update:value="autoCalculateTo"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.main_day`)"
        path="main_day"
        :rule-path="validationRules.rulesNames.requiredNumberField"
      >
        <n-input-number
          class="w-full"
          min="0"
          max="100"
          v-model:value="store.form_46.main_day"
          @update:value="clearResult"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-12 @4xl:col-span-8">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.additional`)"
        path="additional"
      >
        <n-select
          :value="store.form_46.addList.map((v) => v.id)"
          multiple
          filterable
          max-tag-count="responsive"
          :options="additionalOptions"
          label-field="name"
          value-field="id"
          :loading="componentStore.enumLoading"
          @update:value="onChange"
        />
      </n-form-item>
    </div>
    <div class="col-span-12">
      <template v-for="(subItem, index) in store.form_46.addList" :key="index">
        <div
          class="flex justify-between items-center w-full bg-surface-section border border-surface-line mt-2 px-2 py-1 rounded-md"
        >
          <span class="text-xs font-semibold">{{ itemName(subItem) }}</span>
          <span class="w-[160px] shrink-0 flex gap-4">
            <n-input-number
              v-model:value="subItem.day"
              :min="0"
              :precision="0"
              :input-props="{ style: 'text-align: right' }"
              @update:value="clearResult"
            >
              <template #suffix>{{ $t('documentPage.command.form.dayUnit') }}</template>
            </n-input-number>
            <n-button @click="onRemove(subItem.id)" circle type="error" secondary>
              <template #icon>
                <DismissCircle20Filled />
              </template>
            </n-button>
          </span>
        </div>
      </template>
    </div>
    <div
      class="col-span-12 grid mt-2 grid-cols-12 gap-x-4 w-full border border-dashed border-surface-line bg-surface-section/40 rounded-md p-2"
    >
      <div class="col-span-12 flex justify-center mb-4">
        <n-button
          :loading="store.calculateLoading"
          @click="onCalculate(idx)"
          type="primary"
          secondary
          size="tiny"
        >
          <template #icon>
            <Calculator24Regular />
          </template>
          {{ $t('documentPage.command.form.calculateVacation') }}
        </n-button>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3 mb-2 @4xl:mb-0">
        <n-form-item
          :show-feedback="false"
          :label="$t(`documentPage.command.form.period_from`)"
          path="result.period_from"
          :rule-path="validationRules.rulesNames.requiredNumberField"
        >
          <UIDayPicker
            class="w-full"
            v-model:value="store.form_46.result.period_from"
            mode="day"
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3 mb-2 @4xl:mb-0">
        <n-form-item
          :show-feedback="false"
          :label="$t(`documentPage.command.form.period_to`)"
          path="result.period_to"
          :rule-path="validationRules.rulesNames.requiredNumberField"
        >
          <UIDayPicker
            class="w-full"
            v-model:value="store.form_46.result.period_to"
            mode="day"
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3 mb-2 @4xl:mb-0">
        <n-form-item
          :show-feedback="false"
          :label="$t(`documentPage.command.form.all_day`)"
          path="result.all_day"
          :rule-path="validationRules.rulesNames.requiredNumberField"
        >
          <n-input-number
            class="w-full"
            min="0"
            max="100"
            v-model:value="store.form_46.result.all_day"
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3 mb-2 @4xl:mb-0">
        <n-form-item
          :show-feedback="false"
          :label="$t(`vacationSchedule.form.experience`)"
          path="experience"
        >
          <n-input disabled v-model:value="store.form_46.result.experience">
            <template #suffix>
              {{ $t('content.year') }}
            </template>
          </n-input>
        </n-form-item>
      </div>
    </div>

    <div
      class="col-span-12 grid mt-2 grid-cols-12 gap-x-4 gap-y-2 w-full border border-dashed border-surface-line bg-surface-section/40 rounded-md p-2"
    >
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
        <n-form-item
          :label="$t(`documentPage.command.form.half_one_day`)"
          path="half_one_day"
          :rule="firstDaysRule"
        >
          <n-input-number
            class="w-full"
            min="1"
            max="100"
            v-model:value="store.form_46.half_one_day"
            @update:value="autoCalculateTo"
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
        <n-form-item :show-feedback="false" :label="$t(`content.type`)" path="additional">
          <n-select
            v-model:value="store.form_46.half_two_base"
            filterable
            :options="options"
            label-field="name"
            value-field="id"
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
        <n-form-item
          :label="$t(`documentPage.command.form.to`)"
          path="result.to"
          :rule="firstToRule"
        >
          <UIDayPicker
            class="w-full"
            v-model:value="store.form_46.result.to"
            mode="day"
            @update:value="autoCalculateWorkDay"
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
        <n-form-item
          :show-feedback="false"
          :label="$t(`documentPage.command.form.work_day`)"
          path="result.work_day"
          :rule-path="validationRules.rulesNames.requiredNumberField"
        >
          <UIDayPicker
            class="w-full"
            v-model:value="store.form_46.result.work_day"
            mode="day"
          />
        </n-form-item>
      </div>
      <VacationHolidayNote class="col-span-12" :holidays="holidays" />
      <template v-if="store.form_46.half_two_base === 2">
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
          <n-form-item
            :show-feedback="false"
            :label="$t(`documentPage.command.form.half_two_date`)"
            path="half_two_date"
            :rule-path="validationRules.rulesNames.requiredNumberField"
          >
            <UIDayPicker
              class="w-full"
              v-model:value="store.form_46.half_two_date"
              mode="day"
            />
          </n-form-item>
        </div>
        <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
          <n-form-item :show-feedback="false" :label="$t(`documentPage.command.form.half_two_day`)">
            <n-input-number
              :disabled="true"
              class="w-full"
              min="1"
              max="100"
              v-model:value="store.form_46.half_two_day"
            />
          </n-form-item>
        </div>
      </template>
    </div>
  </n-form>
</template>
