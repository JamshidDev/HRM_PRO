<script setup>
  import { UIDayPicker } from '@/components/index.js'
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import {
    DismissCircle20Filled,
    Calculator24Regular,
    PersonNote20Regular,
    DismissCircle16Regular,
    Eye24Regular
  } from '@vicons/fluent'
  import Utils from '../../../../../utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import VacationHolidayNote from './VacationHolidayNote.vue'
  import LastVacationItem from '@/pages/docFlow/document/command/ui/LastVacationItem.vue'

  const store = useCommandFormStore()
  const componentStore = useComponentStore()
  const { t } = i18n.global
  const lastVacationRefs = ref([])

  // «Qo'shimcha ta'til kuni» alohida input emas — «Qo'shimchalar» ro'yxatidan tanlanadi.
  const SECOND_DAY_ID = 'second_day'
  const additionalOptions = computed(() => [
    { id: SECOND_DAY_ID, name: t('documentPage.command.form.second_day') },
    ...componentStore.vacationAdditional
  ])
  // Qo'shimcha kun yorlig'i doim joriy tarjimadan (eski qoralamada saqlangan nom emas).
  const itemName = (item) =>
    item.id === SECOND_DAY_ID ? t('documentPage.command.form.second_day') : item.name
  const getSecondDay = (details) =>
    details.addList.find((v) => v.id === SECOND_DAY_ID)?.day ?? 0
  const getAdditional = (details) =>
    details.addList
      .filter((v) => v.id !== SECOND_DAY_ID)
      .map((v) => ({ id: v.id, value: v.day ?? 0 }))

  // Sana, asosiy kun yoki qo'shimchalar o'zgarsa eski hisob yaroqsiz: qayta hisoblash talab qilinadi.
  const clearResult = (idx) => {
    store.vacations[idx].result = null
  }
  // Tanlangan bandlar selectda belgilangan (✓) turadi: belgi qo'yilsa qator qo'shiladi, olinsa o'chadi.
  const onChange = (ids, idx) => {
    const details = store.vacations[idx]
    const kept = details.addList.filter((x) => ids.includes(x.id))
    const added = additionalOptions.value
      .filter((v) => ids.includes(v.id) && !kept.some((x) => x.id === v.id))
      .map((v) => ({ ...v, day: 0 }))
    details.addList = [...kept, ...added]
    clearResult(idx)
  }
  const onRemove = (id, idx) => {
    store.vacations[idx].addList = store.vacations[idx].addList.filter((x) => x.id !== id)
    clearResult(idx)
  }
  const onRemoveWorker = (id) => {
    store.vacations = store.vacations.filter((v) => v.id !== id)
    store.payload.workers = store.payload.workers.filter((workerId) => workerId !== id)
  }
  const calcData = (details) => ({
    id: details.id,
    from: Utils.timeToZone(details.from),
    main_day: details.main_day,
    second_day: getSecondDay(details),
    additional: getAdditional(details)
  })
  const onCalculate = (idx) => {
    const details = store.vacations[idx]
    if (details.main_day && details.from) {
      const data = calcData(details)
      const sent = JSON.stringify(data)
      // Javob kelguncha forma o'zgargan bo'lsa, eski javob yozilmaydi.
      const isActual = () => {
        const current = store.vacations[idx]
        return Boolean(current) && JSON.stringify(calcData(current)) === sent
      }
      store._calculateVacation(data, idx, isActual)
    } else {
      $Alert.validation(t('documentPage.command.form.isNotValid'))
    }
  }
  const onSubmit = (mainData) => {
    const checkForm = store.vacations.every((v) => v.result !== null)
    if (checkForm) {
      const data = store.vacations.map((v) => ({
        id: v.id,
        period_from: Utils.timeToZone(v.result?.period_from),
        period_to: Utils.timeToZone(v.result?.period_to),
        from: Utils.timeToZone(v.from),
        to: Utils.timeToZone(v.result?.to),
        work_day: Utils.timeToZone(v.result?.work_day),
        all_day: v.result?.all_day,
        main_day: v.main_day,
        second_day: getSecondDay(v),
        additional: getAdditional(v)
      }))

      return {
        data: {
          ...mainData,
          worker_positions: data
        },
        isValid: true
      }
    } else {
      $Alert.warning(t('documentPage.command.form.isNotCalculate'))
      return {
        data: null,
        isValid: false
      }
    }
  }

  defineExpose({
    onSubmit
  })

  onMounted(() => {
    componentStore._enums()
  })
</script>

<template>
  <div
    v-for="(item, idx) in store.vacations"
    :key="idx"
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line p-2 rounded-md bg-surface-ground"
  >
    <LastVacationItem :ref="(el) => (lastVacationRefs[idx] = el)" />

    <div class="col-span-12 flex justify-center mb-1">
      <n-button
        :loading="store.vacationLoading"
        ghost
        size="tiny"
        @click="lastVacationRefs[idx]?.getLastVacation(item.id)"
      >
        <template #icon>
          <Eye24Regular />
        </template>
        {{ $t('documentPage.command.lastVacation') }}
      </n-button>
    </div>

    <div class="col-span-12 flex justify-between">
      <n-button type="info" secondary size="tiny">
        <template #icon>
          <PersonNote20Regular />
        </template>
        {{ Utils.combineFullName(item.worker.worker) }}
      </n-button>
      <n-button type="error" secondary size="tiny" @click="onRemoveWorker(item.id)">
        <template #icon>
          <DismissCircle16Regular />
        </template>
        {{ $t('documentPage.command.form.removeWorker') }}
      </n-button>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
      <n-form-item :show-feedback="false" :label="$t(`documentPage.command.form.from`)" path="from">
        <UIDayPicker
          class="w-full"
          v-model:value="item.from"
          mode="day"
          @update:value="clearResult(idx)"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.main_day`)"
        path="main_day"
      >
        <n-input
          class="w-full"
          type="text"
          v-model:value="item.main_day"
          @update:value="clearResult(idx)"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-8">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.additional`)"
        path="additional"
      >
        <n-select
          :value="item.addList.map((v) => v.id)"
          multiple
          filterable
          max-tag-count="responsive"
          :options="additionalOptions"
          label-field="name"
          value-field="id"
          :loading="componentStore.enumLoading"
          @update:value="(ids) => onChange(ids, idx)"
        />
      </n-form-item>
    </div>
    <div class="col-span-12">
      <template v-for="subItem in item.addList" :key="subItem.id">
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
              @update:value="clearResult(idx)"
            >
              <template #suffix>{{ $t('documentPage.command.form.dayUnit') }}</template>
            </n-input-number>
            <n-button @click="onRemove(subItem.id, idx)" circle type="error" secondary>
              <template #icon>
                <DismissCircle20Filled />
              </template>
            </n-button>
          </span>
        </div>
      </template>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2 flex justify-center pt-11">
      <n-button
        :loading="store.calculateLoading"
        @click="onCalculate(idx)"
        type="success"
        secondary
      >
        <template #icon>
          <Calculator24Regular />
        </template>
        {{ $t('documentPage.command.form.calculateVacation') }}
      </n-button>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-10 flex items-end">
      <template v-if="item.result">
        <div
          class="grid mt-2 grid-cols-12 gap-x-4 w-full border border-dashed border-surface-line bg-surface-section rounded-md p-2"
        >
          <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3 mb-2 @4xl:mb-0">
            <n-form-item
              :show-feedback="false"
              :label="$t(`documentPage.command.form.to`)"
              path="to"
            >
              <UIDayPicker
                class="w-full"
                v-model:value="item.result.to"
                mode="day"
              />
            </n-form-item>
          </div>
          <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3 mb-2 @4xl:mb-0">
            <n-form-item
              :show-feedback="false"
              :label="$t(`documentPage.command.form.work_day`)"
              path="work_day"
            >
              <UIDayPicker
                class="w-full"
                v-model:value="item.result.work_day"
                mode="day"
              />
            </n-form-item>
          </div>
          <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2 mb-2 @4xl:mb-0">
            <n-form-item
              :show-feedback="false"
              :label="$t(`documentPage.command.form.period_from`)"
              path="period_from"
            >
              <UIDayPicker
                class="w-full"
                v-model:value="item.result.period_from"
                mode="day"
              />
            </n-form-item>
          </div>
          <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2 mb-2 @4xl:mb-0">
            <n-form-item
              :show-feedback="false"
              :label="$t(`documentPage.command.form.period_to`)"
              path="period_to"
            >
              <UIDayPicker
                class="w-full"
                v-model:value="item.result.period_to"
                mode="day"
              />
            </n-form-item>
          </div>
          <div class="col-span-12 @xl:col-span-6 @4xl:col-span-2 mb-2 @4xl:mb-0">
            <n-form-item
              :show-feedback="false"
              :label="$t(`documentPage.command.form.all_day`)"
              path="all_day"
            >
              <n-input class="w-full" type="text" v-model:value="item.result.all_day" />
            </n-form-item>
          </div>
          <VacationHolidayNote class="col-span-12 mt-2" :holidays="item.result.holidays" />
        </div>
      </template>
      <template v-else>
        <span class="w-full text-center block text-xs font-medium text-danger mt-4">{{
          $t('documentPage.command.form.no-calculate')
        }}</span>
      </template>
    </div>
  </div>
</template>
