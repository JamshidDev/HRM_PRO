<script setup>
  import { UIDayPicker } from '@/components/index.js'
  import validationRules from '@/utils/validationRules.js'
  const formRef = ref(null)
  import { useOldCareerStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import Utils from '@/utils/Utils.js'

  const { t } = i18n.global
  const store = useOldCareerStore()

  // Kalendarda faqat bugundan keyingi kunlar yopiq; qolgan cheklovlar saqlashda validatsiya bilan (QA-22).
  const endOfToday = () => new Date().setHours(23, 59, 59, 999)
  // Yangi qator joriy ish joyi boshlanishidan keyin bo'lmaydi.
  const afterCurrent = (ts) =>
    !!(store.visibleType && store.currentStart) &&
    ts > new Date(store.currentStart).setHours(23, 59, 59, 999)
  const dayStart = (v) => new Date(v).setHours(0, 0, 0, 0)
  // Bir kunlik davr yo'q: «Qachongacha» da boshlanish kuni va undan oldingi kunlar yopiq.
  const isToDateDisabled = (ts) => !!store.payload.from_date && dayStart(ts) <= dayStart(store.payload.from_date)

  const DATE_TRIGGER = ['input', 'blur', 'change']
  const notFuture = {
    validator: (_, value) => {
      if (!value) return true
      if (value > endOfToday()) return new Error(t('rules.futureDate'))
      if (afterCurrent(value)) return new Error(t('oldCareerPage.afterCurrent', { date: Utils.timeOnlyDate(store.currentStart) }))
      return true
    },
    trigger: DATE_TRIGGER
  }
  const rules = {
    ...validationRules.oldCareerPage,
    from_date: [validationRules.oldCareerPage.from_date, notFuture],
    to_date: [
      validationRules.oldCareerPage.to_date,
      notFuture,
      {
        validator: (_, value) => {
          if (!value || !store.payload.from_date) return true
          return dayStart(value) < dayStart(store.payload.from_date) ? new Error(t('rules.endBeforeStart')) : true
        },
        key: 'endDate',
        trigger: DATE_TRIGGER
      }
    ]
  }

  // Boshlanish sanasi o'zgarsa tugash sanasi qayta tekshiriladi
  const onFromDateChange = () => {
    if (!store.payload.to_date) return
    nextTick(() => formRef.value?.validate(undefined, (r) => r.key === 'endDate').catch(() => {}))
  }

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (!error) {
        store.saveLoading = true
        if (store.visibleType) {
          store._create()
        } else {
          store._update()
        }
      }
    })
  }
</script>

<template>
  <div style="height: calc(100vh - 120px)" class="overflow-y-auto">
    <n-form ref="formRef" :rules="rules" :model="store.payload">
      <n-form-item v-if="!store.nameOnly" :label="$t(`oldCareerPage.form.from_date`)" path="from_date">
        <UIDayPicker
          class="w-full"
          v-model:value="store.payload.from_date"
          mode="day"
          :quick="false"
          :max-date="Date.now()"
          @update:value="onFromDateChange"
        />
      </n-form-item>
      <n-form-item v-if="!store.nameOnly" :label="$t(`oldCareerPage.form.to_date`)" path="to_date">
        <UIDayPicker
          class="w-full"
          v-model:value="store.payload.to_date"
          mode="day"
          :quick="false"
          :max-date="Date.now()"
          :is-date-disabled="isToDateDisabled"
          :default-calendar-start-time="store.payload.from_date ?? undefined"
        />
      </n-form-item>
      <n-form-item :label="$t(`oldCareerPage.form.post_name`)" path="post_name">
        <n-input
          type="textarea"
          :autosize="{ minRows: 3, maxRows: 8 }"
          v-model:value="store.payload.post_name"
        />
      </n-form-item>
    </n-form>
  </div>
  <div class="grid grid-cols-2 gap-2">
    <n-button @click="store.openVisible(false)" type="error" ghost>
      {{ $t('content.cancel') }}
    </n-button>
    <n-button @click="onSubmit" :loading="store.saveLoading" type="primary">
      {{ $t('content.save') }}
    </n-button>
  </div>
</template>

<style scoped></style>
