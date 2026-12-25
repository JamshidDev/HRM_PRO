<script setup>
  import DeadlineRow from '@/components/general/DeadlineRow.vue'
  import { useDeadlineNoticeStore } from '@/store/modules/index.js'
  import { NOTICE_LOCKS, toIso } from '@/utils/deadlineNotices.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const store = useDeadlineNoticeStore()
  const formRef = ref(null)

  const otherLangs = [
    { key: 'uz_kr', label: "O'zbekcha (кирилл)" },
    { key: 'ru', label: 'Русский' },
    { key: 'en', label: 'English' }
  ]

  const lockOptions = computed(() => [
    { label: t('deadlineNotices.lock.none'), value: 'none' },
    ...NOTICE_LOCKS.map((v) => ({ label: t(`deadlineNotices.lock.${v}`), value: v }))
  ])

  const rules = computed(() => ({
    'text.uz': {
      required: true,
      whitespace: true,
      message: t('rules.requiredField'),
      trigger: ['input', 'blur']
    },
    end_at: {
      trigger: ['change', 'blur'],
      validator: () => {
        const { start_at, end_at } = store.payload
        if (!end_at) return new Error(t('rules.requiredField'))
        return !start_at || start_at < end_at || new Error(t('deadlineNotices.form.endAfterStart'))
      }
    }
  }))

  // Saqlashdan oldin tepadagi panel qanday chiqishini ko'rsatadi.
  const preview = computed(() => ({
    text: { uz: store.payload.text.uz || t('deadlineNotices.form.textPlaceholder') },
    end_at: toIso(store.payload.end_at)
  }))

  const onSubmit = () => formRef.value?.validate((errors) => !errors && store._save())
</script>

<template>
  <n-form ref="formRef" :model="store.payload" :rules="rules">
    <n-form-item :label="$t('deadlineNotices.form.text')" path="text.uz">
      <n-input
        v-model:value="store.payload.text.uz"
        type="textarea"
        :autosize="{ minRows: 2, maxRows: 4 }"
        :maxlength="160"
        show-count
        :placeholder="$t('deadlineNotices.form.textPlaceholder')"
      />
    </n-form-item>

    <n-collapse class="mb-4">
      <n-collapse-item :title="$t('deadlineNotices.form.otherLangs')" name="langs">
        <n-form-item v-for="l in otherLangs" :key="l.key" :label="l.label">
          <n-input v-model:value="store.payload.text[l.key]" :maxlength="160" placeholder="" />
        </n-form-item>
      </n-collapse-item>
    </n-collapse>

    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <n-form-item :label="$t('deadlineNotices.form.start')" path="start_at">
        <n-date-picker
          v-model:formatted-value="store.payload.start_at"
          class="w-full disable-mask"
          type="datetime"
          :first-day-of-week="0"
          clearable
          :actions="['clear', 'confirm']"
          format="dd.MM.yyyy HH:mm"
          value-format="yyyy-MM-dd HH:mm"
          :placeholder="$t('deadlineNotices.form.startNow')"
        />
      </n-form-item>
      <n-form-item :label="$t('deadlineNotices.form.end')" path="end_at">
        <n-date-picker
          v-model:formatted-value="store.payload.end_at"
          class="w-full disable-mask"
          type="datetime"
          :first-day-of-week="0"
          clearable
          :actions="['clear', 'confirm']"
          default-time="23:59:00"
          format="dd.MM.yyyy HH:mm"
          value-format="yyyy-MM-dd HH:mm"
          placeholder=""
        />
      </n-form-item>
      <n-form-item :label="$t('deadlineNotices.form.lock')">
        <n-select
          :value="store.payload.lock || 'none'"
          :options="lockOptions"
          @update:value="(v) => (store.payload.lock = v === 'none' ? null : v)"
        />
      </n-form-item>
      <n-form-item :label="$t('deadlineNotices.form.expiredDays')">
        <n-input-number
          :value="store.payload.expired_days"
          class="w-full"
          :min="0"
          :max="30"
          :precision="0"
          @update:value="(v) => (store.payload.expired_days = v ?? 0)"
        />
      </n-form-item>
    </div>

    <label class="mb-4 flex w-fit cursor-pointer items-center gap-3 text-sm text-textColor1">
      <n-switch v-model:value="store.payload.is_active" />
      {{ $t('deadlineNotices.form.active') }}
    </label>
  </n-form>

  <template v-if="preview.end_at">
    <div class="mb-1 text-xs text-textColor3">{{ $t('deadlineNotices.form.preview') }}</div>
    <div class="mb-5 flex rounded-xl border border-surface-line bg-surface-section px-3 py-1.5">
      <DeadlineRow class="sm:flex-wrap!" :item="preview" />
    </div>
  </template>

  <div class="grid grid-cols-2 gap-2">
    <n-button type="error" ghost @click="store.visible = false">{{ $t('content.cancel') }}</n-button>
    <n-button type="primary" :loading="store.saveLoading" @click="onSubmit">
      {{ $t('content.save') }}
    </n-button>
  </div>
</template>
