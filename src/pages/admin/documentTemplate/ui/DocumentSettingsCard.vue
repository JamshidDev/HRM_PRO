<script setup>
  import { Save20Regular, Settings20Regular } from '@vicons/fluent'
  import { UIFigBlock, UIProfileButton } from '@/components/index.js'
  import { useDocumentSettingsStore, useAccountStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import { confirmDialog } from '@/components/notify/alertDialog.js'

  // «Umumiy sozlamalar»: sana/imzo muddatlari, elektron raqam prefiksi va xodimlar soni chegaralari (0 — cheklov yo'q).
  const { t } = i18n.global
  const store = useDocumentSettingsStore()
  const accStore = useAccountStore()

  const canWrite = computed(() => accStore.checkPermission(accStore.pn.documentLimitsWrite))
  const prefixValid = computed(() => /^[A-Z]{2,5}$/.test(store.form.electronic_prefix ?? ''))
  const canSave = computed(
    () => canWrite.value && store.dirty && prefixValid.value && !store.saving && !store.loading
  )
  const sample = computed(() => `${store.form.electronic_prefix || 'UTY'}-482917`)

  const dayHint = (v) =>
    v ? t('documentSettings.daysValue', { n: v }) : t('documentSettings.noLimit')

  // Raqamli maydonlar: kalit, min/max, birlik va izoh.
  const numberFields = computed(() => [
    {
      key: 'effective_grace_days',
      min: 0,
      max: 28,
      unit: t('documentSettings.days'),
      hint: t('documentSettings.graceHint', { n: store.form.effective_grace_days ?? 0 })
    },
    {
      key: 'effective_future_months',
      min: 0,
      max: 12,
      unit: t('documentSettings.months'),
      hint: t('documentSettings.futureHint')
    },
    {
      key: 'org_transfer_max_workers',
      min: 1,
      max: 500,
      unit: t('documentSettings.persons'),
      hint: t('documentSettings.orgTransferHint')
    },
    {
      key: 'aid_agreement_max_workers',
      min: 1,
      max: 200,
      unit: t('documentSettings.persons'),
      hint: t('documentSettings.aidAgreementHint')
    }
  ])

  const onPrefix = (v) => {
    store.form.electronic_prefix = (v ?? '')
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 5)
  }

  const onSave = () => {
    confirmDialog({
      title: t('documentSettings.confirmTitle'),
      message: t('documentSettings.confirmText'),
      confirmText: t('content.save'),
      onConfirm: () => store._save()
    })
  }

  onMounted(() => {
    store._show()
  })
</script>

<template>
  <UIFigBlock class="ds-card" :watermark="false" :title="$t('documentSettings.title')" :icon="Settings20Regular">
    <n-spin :show="store.loading">
      <div class="ds-lock">
        <n-switch v-model:value="store.form.period_lock_enabled" :disabled="!canWrite" />
        <div class="min-w-0">
          <div class="ds-label">{{ $t('documentSettings.periodLock') }}</div>
          <span class="ds-hint">
            {{
              store.form.period_lock_enabled
                ? $t('documentSettings.periodLockOn')
                : $t('documentSettings.periodLockOff')
            }}
          </span>
        </div>
      </div>
      <div class="ds-grid">
        <div class="ds-field">
          <label class="ds-label">{{ $t('documentSettings.backdate') }}</label>
          <n-input-number
            v-model:value="store.form.backdate_days"
            class="w-full"
            :min="0"
            :max="30"
            :precision="0"
            :disabled="!canWrite"
          >
            <template #suffix>{{ $t('documentSettings.days') }}</template>
          </n-input-number>
          <span class="ds-hint"
            >{{ dayHint(store.form.backdate_days) }} ·
            {{ $t('documentSettings.backdateHint') }}</span
          >
        </div>

        <div class="ds-field">
          <label class="ds-label">{{ $t('documentSettings.signDeadline') }}</label>
          <n-input-number
            v-model:value="store.form.sign_deadline_days"
            class="w-full"
            :min="0"
            :max="30"
            :precision="0"
            :disabled="!canWrite"
          >
            <template #suffix>{{ $t('documentSettings.days') }}</template>
          </n-input-number>
          <span class="ds-hint"
            >{{ dayHint(store.form.sign_deadline_days) }} ·
            {{ $t('documentSettings.signDeadlineHint') }}</span
          >
        </div>

        <div class="ds-field">
          <label class="ds-label">{{ $t('documentSettings.prefix') }}</label>
          <n-input
            :value="store.form.electronic_prefix"
            :status="prefixValid ? undefined : 'error'"
            :maxlength="5"
            :disabled="!canWrite"
            @update:value="onPrefix"
          />
          <span class="ds-hint" :class="{ 'ds-hint--error': !prefixValid }">
            {{
              prefixValid
                ? $t('documentSettings.prefixSample', { sample })
                : $t('documentSettings.prefixInvalid')
            }}
          </span>
        </div>

        <div v-for="f in numberFields" :key="f.key" class="ds-field">
          <label class="ds-label">{{ $t(`documentSettings.fields.${f.key}`) }}</label>
          <n-input-number
            v-model:value="store.form[f.key]"
            class="w-full"
            :min="f.min"
            :max="f.max"
            :precision="0"
            :disabled="!canWrite"
          >
            <template #suffix>{{ f.unit }}</template>
          </n-input-number>
          <span class="ds-hint">{{ f.hint }}</span>
        </div>

        <div v-if="canWrite" class="ds-actions">
          <UIProfileButton
            variant="brand"
            :icon="Save20Regular"
            :loading="store.saving"
            :disabled="!canSave"
            @click="onSave"
          >
            {{ $t('content.save') }}
          </UIProfileButton>
        </div>
      </div>
    </n-spin>
  </UIFigBlock>
</template>

<style scoped>
  .ds-card {
    flex: none;
  }

  .ds-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    align-items: start;
  }

  .ds-lock {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--fig-border, rgba(0, 0, 0, 0.06));
  }

  .ds-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .ds-label {
    font-size: 12px;
    font-weight: 500;
    color: var(--fig-text-secondary);
  }

  .ds-hint {
    font-size: 11px;
    line-height: 16px;
    color: var(--fig-text-secondary);
  }

  .ds-hint--error {
    color: var(--fig-text-red);
  }

  .ds-actions {
    grid-column: 1 / -1;
    display: flex;
    justify-content: flex-end;
  }

  @media (max-width: 900px) {
    .ds-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
