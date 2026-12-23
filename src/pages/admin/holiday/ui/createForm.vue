<script setup>
  import { UIDayPicker } from '@/components/index.js'
  import validationRules from '@/utils/validationRules.js'
  import { useHolidayStore } from '@/store/modules/index.js'

  const formRef = ref(null)
  const store = useHolidayStore()
  const types = [
    { id: 1, label: 'holidayPage.legendPublic', hint: 'holidayPage.hintPublic' },
    { id: 2, label: 'holidayPage.legendOff', hint: 'holidayPage.hintOff' }
  ]

  const onSubmit = () => {
    formRef.value?.validate((errors) => {
      if (!errors) store._save()
    })
  }
</script>

<template>
  <n-form ref="formRef" :rules="validationRules.holidayPage" :model="store.payload">
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <n-form-item
        :class="{ 'sm:col-span-2': !store.visibleType }"
        :label="$t(`holidayPage.form.holiday_date`)"
        path="holiday_date"
      >
        <UIDayPicker v-model:value="store.payload.holiday_date" class="w-full" mode="day" />
      </n-form-item>
      <n-form-item
        v-if="store.visibleType"
        :label="$t(`holidayPage.form.end_date`)"
        path="end_date"
      >
        <UIDayPicker v-model:value="store.payload.end_date" class="w-full" mode="day" />
      </n-form-item>
    </div>
    <div v-if="store.visibleType" class="-mt-4 pb-3 text-[11px] leading-4 text-fig-text-secondary">
      {{ $t('holidayPage.form.end_hint') }}
    </div>

    <n-form-item :label="$t(`holidayPage.form.type`)" path="type">
      <div class="grid w-full grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
        <button
          v-for="v in types"
          :key="v.id"
          type="button"
          role="radio"
          :aria-checked="store.payload.type === v.id"
          class="cursor-pointer rounded-lg border px-2.5 py-2 text-left transition-colors"
          :class="
            store.payload.type === v.id
              ? 'border-primary bg-fig-bg-brand-surface'
              : 'border-surface-line hover:bg-surface-ground'
          "
          @click="store.payload.type = v.id"
        >
          <span class="block text-[13px] font-medium leading-4 text-textColor1">{{
            $t(v.label)
          }}</span>
          <span class="mt-0.5 block text-[11px] leading-[14px] text-fig-text-secondary">{{
            $t(v.hint)
          }}</span>
        </button>
      </div>
    </n-form-item>

    <n-form-item :label="$t(`holidayPage.form.name`)" path="name">
      <n-input v-model:value="store.payload.name" type="text" maxlength="255" />
    </n-form-item>
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <n-form-item :label="$t(`holidayPage.form.name_ru`)" path="name_ru">
        <n-input v-model:value="store.payload.name_ru" type="text" maxlength="255" />
      </n-form-item>
      <n-form-item :label="$t(`holidayPage.form.name_en`)" path="name_en">
        <n-input v-model:value="store.payload.name_en" type="text" maxlength="255" />
      </n-form-item>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <n-button type="error" ghost @click="store.visible = false">
        {{ $t('content.cancel') }}
      </n-button>
      <n-button type="primary" :loading="store.saveLoading" @click="onSubmit">
        {{ $t('content.save') }}
      </n-button>
    </div>
  </n-form>
</template>
