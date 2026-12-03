<script setup>
  import { Eye24Filled, EyeOff20Filled, Key24Regular, ShieldLock24Filled } from '@vicons/fluent'
  import { UIModal } from '@/components/index.js'
  import { useAccountStore, useComponentStore } from '@/store/modules/index.js'

  // Ko'z tugmasi: login paroli bilan JSHSHIR/telefon/pasportni ochish (sessiyaga 15 daqiqa, server tekshiradi).
  const store = useComponentStore()
  const accStore = useAccountStore()
  const canReveal = computed(() => accStore.checkPermission(accStore.pn.piiReveal))

  const visible = ref(false)
  const password = ref('')
  const loading = ref(false)
  const minutes = ref(15)
  const inputRef = ref(null)

  const reload = (reveal) => store._workerPreview(store.resumeId, reveal)

  const onToggle = async () => {
    if (store.previewRevealed) return reload(false)
    loading.value = true
    try {
      const res = await $ApiService.workerService._piiRevealStatus()
      minutes.value = res.data.data?.minutes ?? 15
      if (res.data.data?.active) return await reload(true)
      password.value = ''
      visible.value = true
      nextTick(() => inputRef.value?.focus())
    } finally {
      loading.value = false
    }
  }

  const onConfirm = async () => {
    if (!password.value) return
    loading.value = true
    try {
      await $ApiService.workerService._piiRevealUnlock({ data: { password: password.value } })
      visible.value = false
      await reload(true)
    } finally {
      password.value = ''
      loading.value = false
    }
  }
</script>

<template>
  <template v-if="canReveal">
    <n-tooltip trigger="hover">
      <template #trigger>
        <n-button
          size="large"
          class="!w-10 !h-10 !p-0 !rounded-full !bg-surface-section !border !border-surface-line !text-primary"
          :loading="loading && !visible"
          @click="onToggle"
        >
          <template #icon>
            <n-icon size="20">
              <Eye24Filled v-if="store.previewRevealed" />
              <EyeOff20Filled v-else />
            </n-icon>
          </template>
        </n-button>
      </template>
      {{ store.previewRevealed ? $t('piiReveal.hide') : $t('piiReveal.show') }}
    </n-tooltip>

    <UIModal v-model:visible="visible" :width="360" :title="$t('piiReveal.title')">
      <div class="flex flex-col items-center text-center gap-3 pt-1">
        <div class="pii-shield">
          <span class="pii-shield__ring" />
          <span class="pii-shield__ring pii-shield__ring--late" />
          <div class="pii-shield__core">
            <n-icon size="30"><ShieldLock24Filled /></n-icon>
          </div>
        </div>
        <div class="text-sm text-textColor1">{{ $t('piiReveal.hint') }}</div>
        <n-input
          ref="inputRef"
          v-model:value="password"
          class="w-full"
          type="password"
          size="large"
          show-password-on="click"
          :input-props="{ autocomplete: 'current-password' }"
          :placeholder="$t('piiReveal.password')"
          @keyup.enter="onConfirm"
        />
        <div class="text-xs text-textColor3">{{ $t('piiReveal.audit', { n: minutes }) }}</div>
      </div>
      <template #footer>
        <n-button type="primary" size="large" block :loading="loading" :disabled="!password" @click="onConfirm">
          <template #icon>
            <n-icon><Key24Regular /></n-icon>
          </template>
          {{ $t('piiReveal.confirm') }}
        </n-button>
      </template>
    </UIModal>
  </template>
</template>

<style scoped>
  .pii-shield {
    position: relative;
    width: 72px;
    height: 72px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 4px 0;
  }
  .pii-shield__core {
    position: relative;
    z-index: 1;
    width: 60px;
    height: 60px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    background: linear-gradient(135deg, var(--primary-color, #3b82f6), color-mix(in srgb, var(--primary-color, #3b82f6) 60%, #000));
    box-shadow: 0 8px 20px -6px color-mix(in srgb, var(--primary-color, #3b82f6) 70%, transparent);
  }
  .pii-shield__ring {
    position: absolute;
    inset: 6px;
    border-radius: 50%;
    border: 2px solid var(--primary-color, #3b82f6);
    opacity: 0;
    animation: pii-pulse 2.4s ease-out infinite;
  }
  .pii-shield__ring--late {
    animation-delay: 1.2s;
  }
  @keyframes pii-pulse {
    0% { transform: scale(0.85); opacity: 0.55; }
    100% { transform: scale(1.35); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .pii-shield__ring { animation: none; }
  }
</style>
