<script setup>
  // Sanalar qatori: chiqish sanasi, hisoblash tugmasi, tugash va ishga chiqish sanasi (joyida tuzatiladi).
  import { UIDayPicker } from '@/components/index.js'
  import { Calculator20Regular } from '@vicons/fluent'

  const props = defineProps({
    form: { type: Object, required: true },
    loading: { type: Boolean, default: false },
    failed: { type: Boolean, default: false },
    canCalculate: { type: Boolean, default: false },
    touched: { type: Boolean, default: false }
  })
  const emit = defineEmits(['from', 'calculate'])
  const form = props.form
  const onFrom = (v) => {
    form.from = v
    emit('from')
  }
  const onDate = (key, v) => {
    form[key] = v
    // Sana qo'lda o'zgarsa tizim izohi unga mos kelmaydi.
    form.days_off = null
  }
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <div class="flex flex-wrap items-end gap-2">
      <slot />
      <div class="w-[165px]">
        <div class="mb-1 truncate text-xs text-textColor2">{{ $t('documentPage.command.form.from') }}</div>
        <UIDayPicker
          :value="form.from"
          class="w-full"
          mode="day"
          :status="touched && !form.from ? 'error' : undefined"
          @update:value="onFrom"
        />
      </div>
      <n-button type="primary" :disabled="!canCalculate" :loading="loading" @click="$emit('calculate')">
        <template #icon><Calculator20Regular /></template>
        {{ $t('commandPage.form_41.calc') }}
      </n-button>
      <div v-for="key in ['to', 'work_day']" :key="key" class="min-w-[150px] flex-1">
        <div class="mb-1 truncate text-xs text-textColor2">{{ $t(`documentPage.command.form.${key}`) }}</div>
        <UIDayPicker
          :value="form[key]"
          class="w-full"
          mode="day"
          :disabled="!form.to"
          :loading="loading"
          placeholder="—"
          @update:value="(v) => onDate(key, v)"
        />
      </div>
    </div>
    <div v-if="failed" class="flex items-center gap-2">
      <span class="text-xs text-danger">{{ $t('commandPage.form_41.failed') }}</span>
      <n-button size="tiny" secondary @click="$emit('calculate')">{{ $t('commandPage.form_89.retry') }}</n-button>
    </div>
  </div>
</template>
