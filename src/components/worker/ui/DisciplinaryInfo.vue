<script setup>
  import { Warning24Filled } from '@vicons/fluent'
  import { useComponentStore } from '@/store/modules/index.js'
  import SectionHeader from './shared/SectionHeader.vue'
  import Utils from '../../../utils/Utils.js'
  import InfoBox from './shared/InfoBox.vue'
  import RecordStatusBadge from '@/pages/hrm/_shared/RecordStatusBadge.vue'

  const store = useComponentStore()
</script>

<template>
  <div class="flex flex-col gap-4">
    <SectionHeader :title="$t('workerView.tabs.punishment')" :icon="Warning24Filled">
      <div v-if="store.workerPreview?.worker?.disciplinary_actions?.length" class="flex flex-col">
        <div
          v-for="(item, idx) in store.workerPreview?.worker?.disciplinary_actions"
          :key="idx"
          class="py-4"
          :class="idx !== 0 ? 'border-t border-surface-line' : 'pt-0'"
        >
          <div class="flex items-start justify-between gap-3 mb-3">
            <n-tooltip trigger="hover" :style="{ maxWidth: '300px' }">
              <template #trigger>
                <div class="font-semibold text-lg text-primary truncate-text cursor-pointer">
                  {{ item.fine }}
                </div>
              </template>
              {{ item.fine }}
            </n-tooltip>
            <RecordStatusBadge
              :status="item.status"
              :expires-at="item.expires_at"
              :ended-at="item.ended_at"
              :reason="item.cancel_reason"
            />
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <InfoBox :label="$t('content.date')" :value="Utils.timeOnlyDate(item.date) || ''" />
            <InfoBox :label="$t('content.organization')" :value="item.organization?.name || ''" />
            <InfoBox :label="$t('content.number')" :value="item.number || ''" />
            <InfoBox :label="$t('incentive.form.reason')" :value="item.reason || ''" />
          </div>
        </div>
      </div>
      <span v-else class="w-full text-center text-sm inline-block text-textColor3">
        {{ $t('content.no-data') }}
      </span>
    </SectionHeader>
  </div>
</template>

<style scoped>
  .truncate-text {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
