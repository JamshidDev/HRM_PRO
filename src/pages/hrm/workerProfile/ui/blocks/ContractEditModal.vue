<script setup>
  import { Info20Regular } from '@vicons/fluent'
  import {
    useComponentStore,
    useContractEditStore,
    useOldCareerStore,
    useWorkerProfileStore
  } from '@/store/modules/index.js'
  import ContractModal from '@/pages/docFlow/document/contract/ContractModal.vue'
  import { provideContractFormStore } from '@/pages/docFlow/document/contract/contractFormStore.js'

  /** Yangi shartnoma oynasining o'zi — faqat to'ldirilgan holda va tuzatish haqidagi izoh bilan. */
  const P = 'workerProfile.position.edit'
  const store = useContractEditStore()
  provideContractFormStore(store)
  const compStore = useComponentStore()
  const profileStore = useWorkerProfileStore()
  const careerStore = useOldCareerStore()

  const onSaved = () => {
    profileStore._index()
    careerStore._unified()
  }

  const clear = () => {
    compStore.worker = null
    compStore.isSelectedWorker = false
  }
  watch(
    () => store.visible,
    (v) => !v && clear()
  )
  onBeforeUnmount(() => {
    if (!store.visible) return
    store.visible = false
    clear()
  })
</script>

<template>
  <ContractModal v-model:visible="store.visible" :title="$t(`${P}.title`)" :call-back="onSaved">
    <template #notice>
      <div class="edit-note">
        <n-icon size="20" class="shrink-0 text-fig-text-brand"><Info20Regular /></n-icon>
        <div class="flex flex-col gap-1">
          <span class="font-medium">{{ $t(`${P}.noticeTitle`) }}</span>
          <span>{{ $t(store.staffEdit?.signed ? `${P}.signedHint` : `${P}.draftHint`) }}</span>
          <span v-if="store.staffEdit?.position_editable === false">
            {{ $t(`${P}.positionLocked`) }}
          </span>
        </div>
      </div>
    </template>
  </ContractModal>
</template>

<style lang="scss" scoped>
  .edit-note {
    display: flex;
    gap: 10px;
    padding: 12px;
    border: 1px solid color-mix(in srgb, var(--fig-text-brand) 25%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, var(--fig-text-brand) 7%, transparent);
    font-size: 13px;
    line-height: 18px;
    color: var(--fig-text-primary);
  }
</style>
