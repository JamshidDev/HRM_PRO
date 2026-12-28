<script setup>
  import { computed } from 'vue'
  import { useMessage } from 'naive-ui'
  import { UIModal } from '@/components/index.js'
  import { useUploadReportStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'

  // Hisobot yuklashni ochish modali — ko'p-oylik + muddat tanlab, tanlangan
  // korxona(lar) uchun davrni ochadi. BulkConfirmBar «Hammasini ochish» va
  // OrgHeader bitta korxona «Ochish» tugmalaridan chaqiriladi.
  const { t } = i18n.global
  const store = useUploadReportStore()
  const message = useMessage()

  const monthOptions = computed(() =>
    Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: Utils.getMonthNameById(i + 1) }))
  )

  const allSelected = computed(() => store.openPeriod.months.length === 12)
  const someSelected = computed(
    () => store.openPeriod.months.length > 0 && store.openPeriod.months.length < 12
  )

  const toggleAll = (checked) => {
    store.openPeriod.months = checked ? monthOptions.value.map((m) => m.value) : []
  }

  const toggleMonth = (value, checked) => {
    if (checked) {
      if (!store.openPeriod.months.includes(value)) store.openPeriod.months.push(value)
    } else {
      store.openPeriod.months = store.openPeriod.months.filter((m) => m !== value)
    }
  }

  const onSubmit = () => {
    if (!store.openPeriod.months.length) {
      message.warning(t('uploadReport.openPeriod.selectMonths'))
      return
    }
    if (!store.openPeriod.deadline) {
      message.warning(t('uploadReport.openPeriod.selectDeadline'))
      return
    }
    store._submitOpenPeriod()
  }
</script>

<template>
  <UIModal
    :width="520"
    v-model:visible="store.openPeriodVisible"
    :title="$t('uploadReport.openPeriod.title')"
  >
    <div class="flex flex-col gap-4 p-1">
      <!-- Oylar (ko'p tanlov) -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm font-medium text-textColor2">{{ $t('uploadReport.openPeriod.months') }}</span>
          <n-checkbox
            :checked="allSelected"
            :indeterminate="someSelected"
            @update:checked="toggleAll"
          >
            {{ $t('uploadReport.openPeriod.selectAll') }}
          </n-checkbox>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <n-checkbox
            v-for="m in monthOptions"
            :key="m.value"
            :checked="store.openPeriod.months.includes(m.value)"
            @update:checked="(c) => toggleMonth(m.value, c)"
          >
            {{ m.label }}
          </n-checkbox>
        </div>
      </div>

      <!-- Muddat (shu sana ham kiradi) -->
      <div>
        <div class="text-sm font-medium text-textColor2 mb-2">
          {{ $t('uploadReport.openPeriod.deadline') }}
        </div>
        <n-date-picker
          v-model:value="store.openPeriod.deadline"
          type="date"
          class="w-full"
          :placeholder="$t('uploadReport.openPeriod.deadline')"
          clearable
        />
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2 px-2 pb-2">
        <n-button @click="store.openPeriodVisible = false">
          {{ $t('uploadReport.openPeriod.cancel') }}
        </n-button>
        <n-button type="success" :loading="store.openPeriodLoading" @click="onSubmit">
          {{ $t('uploadReport.openPeriod.open') }}
        </n-button>
      </div>
    </template>
  </UIModal>
</template>
