<script setup>
  import { computed } from 'vue'
  import { UIModal } from '@/components/index.js'
  import { usePdfViewerStore, useSignatureStore } from '@/store/modules/index.js'

  const store = usePdfViewerStore()
  const signatureStore = useSignatureStore()

  const visible = defineModel('visible', { type: Boolean, default: false })
  const emits = defineEmits(['onConfirm'])

  // Rahbar imzosidan oldin: hujjat bilan kelishmagan (rad etgan / imzolamagan) kelishuvchi va xodimlar.
  const rows = computed(() => {
    const ids = store.permissions?.disagreed || []
    return (store.confirmations || [])
      .filter((c) => ids.includes(c.id))
      .map((c) => ({
        id: c.id,
        name: [c.worker?.last_name, c.worker?.first_name, c.worker?.middle_name].filter(Boolean).join(' '),
        role: c.type === 'w' ? 'worker' : 'approver',
        rejected: c.status?.id === 4
      }))
  })
</script>

<template>
  <UIModal :width="500" v-model:visible="visible" :title="$t('documentPage.signature.disagreed.title')">
    <template #default>
      <div class="w-full">
        <p class="text-sm text-textColor2 mb-3">
          {{ $t('documentPage.signature.disagreed.desc') }}
        </p>
        <div class="flex flex-col gap-1.5 mb-4 max-h-[300px] overflow-auto">
          <div
            v-for="r in rows"
            :key="r.id"
            class="flex items-center justify-between gap-3 rounded-lg border border-surface-line px-3 py-2"
          >
            <div class="min-w-0">
              <div class="text-sm font-medium text-textColor1 truncate">{{ r.name }}</div>
              <div class="text-xs text-textColor3">
                {{ $t(`documentPage.signature.disagreed.${r.role}`) }}
              </div>
            </div>
            <n-tag size="small" round :bordered="false" :type="r.rejected ? 'error' : 'warning'">
              {{ $t(`documentPage.signature.disagreed.${r.rejected ? 'rejected' : 'unsigned'}`) }}
            </n-tag>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <n-button class="w-full" secondary @click="visible = false">
            {{ $t('documentPage.signature.disagreed.close') }}
          </n-button>
          <n-button class="w-full" type="warning" :loading="signatureStore.loading" @click="emits('onConfirm')">
            {{ $t('documentPage.signature.disagreed.signAnyway') }}
          </n-button>
        </div>
      </div>
    </template>
  </UIModal>
</template>
