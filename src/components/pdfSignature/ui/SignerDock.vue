<script setup>
  /** Tanlangan ishtirokchi uchun amallar — «Imzolash jarayoni» paneli pastida turadi. */
  import {
    Link20Filled,
    Chat20Filled,
    ArrowRepeatAll20Regular,
    Delete20Regular
  } from '@vicons/fluent'

  const props = defineProps({
    item: { type: Object, required: true },
    canChat: { type: Boolean, default: false },
    canLink: { type: Boolean, default: false },
    linkLoading: { type: Boolean, default: false },
    // Havola nofaol bo'lsa — sababi (tooltip). Null — faol.
    linkReason: { type: String, default: null },
    // HR amallari (qayta kelishuvga yuborish, o'chirish).
    canManage: { type: Boolean, default: false }
  })

  const emit = defineEmits(['link', 'chat', 'action'])

  const fullName = computed(() =>
    [props.item.worker?.last_name, props.item.worker?.first_name, props.item.worker?.middle_name]
      .filter(Boolean)
      .join(' ')
  )
</script>

<template>
  <div
    role="group"
    :aria-label="$t('documentPage.signature.approval.signerMenu.title')"
    class="px-3 pt-2.5 pb-3.5 border-t border-surface-line"
  >
    <div class="truncate text-[11px] text-textColor3" :title="fullName">
      {{ $t('documentPage.signature.approval.signerMenu.selected') }}:
      <span class="font-semibold text-textColor1">{{ fullName }}</span>
    </div>
    <div class="signer-dock__actions mt-2 grid grid-cols-2 gap-2">
      <n-tooltip v-if="canLink" trigger="hover" :disabled="!linkReason">
        <template #trigger>
          <!-- O'ram: nofaol tugma hover hodisasini bermaydi, sabab baribir ko'rinsin -->
          <div>
            <n-button
              block
              secondary
              type="primary"
              :loading="linkLoading || undefined"
              :disabled="!!linkReason"
              @click="emit('link', item)"
            >
              <template #icon><Link20Filled /></template>
              {{ $t('documentPage.signature.link') }}
            </n-button>
          </div>
        </template>
        {{ linkReason }}
      </n-tooltip>
      <n-button v-if="canChat" @click="emit('chat', item)">
        <template #icon><Chat20Filled /></template>
        {{ $t('documentPage.signature.approval.chat') }}
      </n-button>
      <template v-if="canManage">
        <n-button
          :title="$t('documentPage.signature.approval.signerMenu.resend')"
          @click="emit('action', { key: 'resend', item })"
        >
          <template #icon><ArrowRepeatAll20Regular /></template>
          {{ $t('documentPage.signature.approval.signerMenu.resendShort') }}
        </n-button>
        <n-button secondary type="error" @click="emit('action', { key: 'remove', item })">
          <template #icon><Delete20Regular /></template>
          {{ $t('documentPage.signature.approval.signerMenu.remove') }}
        </n-button>
      </template>
    </div>
  </div>
</template>

<style scoped>
  /* Hammasi bir o'lcham (36px), havola och ko'k, o'chirish och qizil, qolganlari oddiy. Yon bo'shliq kichik — uzun tarjima 320px panelda ham sig'adi */
  .signer-dock__actions :deep(.n-button) {
    --n-height: 36px !important;
    --n-padding: 0 8px !important;
    --n-border-radius: 10px !important;
    --n-font-size: 13px !important;
    --n-icon-margin: 6px !important;
    min-width: 0;
    font-weight: 600;
  }

  /* Tugmalar soni toq bo'lsa oxirgisi butun qatorni egallaydi */
  .signer-dock__actions > :last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
</style>
