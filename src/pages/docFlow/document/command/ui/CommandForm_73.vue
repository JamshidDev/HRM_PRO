<script setup>
  import { financialAidReasons } from '@/utils/financialAidReasons.js'
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import {
    PersonNote20Regular,
    DismissCircle16Regular,
    Eye24Regular,
    ChevronDown16Regular
  } from '@vicons/fluent'
  import Utils from '../../../../../utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import { isEmptyValue, useEmptyFieldMarks } from '../useEmptyFieldMarks.js'

  const store = useCommandFormStore()
  const componentStore = useComponentStore()
  const { t } = i18n.global
  const { showErrors, status } = useEmptyFieldMarks()

  const loading = ref(false)

  const onRemoveWorker = (id) => {
    store.workerData = store.workerData.filter((v) => v.id !== id)
    store.payload.workers = store.payload.workers.filter((workerId) => workerId !== id)
  }
  const onSubmit = (mainData) => {
    const checkForm = store.workerData.every(
      (v) => !isEmptyValue(v.reason) && !isEmptyValue(v.type) && !isEmptyValue(v.amount)
    )
    showErrors.value = !checkForm
    if (checkForm) {
      const data = store.workerData.map((v) => ({
        id: v.id,
        reason: v.reason,
        type: v.type,
        amount: v.amount
      }))

      return {
        data: {
          ...mainData,
          // Kimga berilyapti — backend `worker_positions[].id` ni shunga qarab
          // resolve qiladi ('pensioner' bo'lsa id = pensioners.id).
          recipient_type: store.recipientType,
          worker_positions: data,
          command_additional: {
            base: store.commandBase || null
          }
        },
        isValid: true
      }
    } else {
      $Alert.validation(t('message.warning-data'))
      return {
        data: null,
        isValid: false
      }
    }
  }

  const options = financialAidReasons(t)

  // Sabablar ro'yxati ochiq turgan xodim qatori (bir vaqtda bittasi).
  const openReasonIdx = ref(null)
  const onToggleReasons = (index, show) => {
    if (show) openReasonIdx.value = index
    else if (openReasonIdx.value === index) openReasonIdx.value = null
  }

  const onSelectReason = (index, v) => {
    openReasonIdx.value = null
    store.workerData[index].reason = v
  }

  const onChange = (v, item, index) => {
    if (v === 2) {
      getAdditionalData(index, item.id)
    }
  }

  const getAdditionalData = (index, id) => {
    loading.value = true
    const params = {
      type: 'financial_assistance'
    }
    $ApiService.commandService
      ._additionalData({ id, params })
      .then((res) => {
        store.workerData[index].amount = res.data.data.data.experience_coefficient?.toString()
      })
      .finally(() => {
        loading.value = false
      })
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
    v-for="(item, idx) in store.workerData"
    :key="idx"
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line p-2 rounded-md bg-surface-ground"
  >
    <div class="col-span-12 flex justify-between">
      <n-button type="info" secondary size="tiny">
        <template #icon>
          <PersonNote20Regular />
        </template>
        {{ Utils.combineFullName(item.worker.worker) }}
      </n-button>
      <n-button
        v-if="!store.fromApplication"
        type="error"
        secondary
        size="tiny"
        @click="onRemoveWorker(item.id)"
      >
        <template #icon>
          <DismissCircle16Regular />
        </template>
        {{ $t('documentPage.command.form.removeWorker') }}
      </n-button>
    </div>

    <div class="col-span-12">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.reason`)"
        path="reason"
        :validation-status="status(item.reason)"
      >
        <div class="!w-full flex gap-2">
          <n-input
            class="w-full"
            type="textarea"
            :autosize="true"
            :rows="1"
            v-model:value="item.reason"
            clearable
          />
          <n-popover
            :show="openReasonIdx === idx"
            placement="bottom"
            trigger="click"
            @update:show="(v) => onToggleReasons(idx, v)"
          >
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
                @click="onSelectReason(idx, item.text)"
              >
                {{ item.id }}. {{ item.name }}
              </div>
            </div>
          </n-popover>
        </div>
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-4">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.financeType`)"
        path="financeType"
        :validation-status="status(item.type)"
      >
        <n-select
          :disabled="loading"
          v-model:value="item.type"
          filterable
          :options="componentStore.financialAssistance"
          label-field="name"
          value-field="id"
          :loading="componentStore.enumLoading"
          @update:value="onChange($event, item, idx)"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-4">
      <n-form-item
        :show-feedback="false"
        :label="$t(`documentPage.command.form.amount`)"
        path="amount"
        :validation-status="status(item.amount)"
      >
        <n-input
          class="w-full"
          :allow-input="Utils.onlyAllowNumber"
          v-model:value="item.amount"
          :loading="loading"
        />
      </n-form-item>
    </div>
  </div>

  <div
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line p-2 rounded-md bg-surface-ground"
  >
    <div class="col-span-12">
      <n-form-item :show-feedback="false" :label="$t(`documentPage.command.form.base`)" path="base">
        <n-input
          class="w-full"
          type="textarea"
          :autosize="true"
          :rows="1"
          v-model:value="store.commandBase"
          clearable
        />
      </n-form-item>
    </div>
  </div>
</template>
