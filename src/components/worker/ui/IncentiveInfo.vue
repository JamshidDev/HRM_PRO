<script setup>
  import { Money20Filled, BookOpen20Filled, Heart20Filled } from '@vicons/fluent'
  import { useComponentStore } from '@/store/modules/index.js'
  import SectionHeader from './shared/SectionHeader.vue'
  import Utils from '../../../utils/Utils.js'
  import AwardIcon from '@/assets/icons/awardIcon.svg'
  import InfoBox from './shared/InfoBox.vue'
  import { UIChip } from '@/components/index.js'
  import RecordStatusBadge from '@/pages/hrm/_shared/RecordStatusBadge.vue'

  const store = useComponentStore()

  // TODO: backend'da rag'batlantirish kategoriyasi (moddiy/davlat/ma'naviy) uchun
  // alohida maydon yo'q — "gift" nomiga qarab taxminiy icon/rang/kategoriya tanlanmoqda.
  const GIFT_META = [
    {
      match: /pul mukofot/i,
      icon: Money20Filled,
      color: 'var(--fig-icon-green)',
      tone: 'green',
      categoryKey: 'workerView.incentive.categoryMaterial'
    },
    {
      match: /faxriy yorliq/i,
      icon: BookOpen20Filled,
      color: 'var(--fig-icon-amber)',
      tone: 'amber',
      categoryKey: 'workerView.incentive.categoryState'
    },
    {
      match: /minnatdorchilik/i,
      icon: Heart20Filled,
      color: 'var(--primary-color)',
      tone: 'brand',
      categoryKey: 'workerView.incentive.categoryMoral'
    }
  ]
  const DEFAULT_GIFT_META = { icon: Money20Filled, color: 'var(--textColor3)', tone: 'neutral', categoryKey: null }

  const giftMeta = (name) => GIFT_META.find((v) => v.match.test(name || '')) || DEFAULT_GIFT_META
</script>

<template>
  <div class="flex flex-col gap-4">
    <SectionHeader :title="$t('workerView.tabs.incentive')" :icon="AwardIcon">
      <template #title-suffix>
        <UIChip
          v-if="store.workerPreview?.worker?.incentives?.length"
          tone="amber"
          compact
          :label="$t('workerView.incentive.count', { count: store.workerPreview?.worker?.incentives?.length })"
        />
      </template>

      <div v-if="store.workerPreview?.worker?.incentives?.length" class="flex flex-col">
        <div
          v-for="(item, idx) in store.workerPreview?.worker?.incentives"
          :key="idx"
          class="py-4"
          :class="idx !== 0 ? 'border-t border-surface-line' : 'pt-0'"
        >
          <div class="flex items-center gap-2 flex-wrap mb-3">
            <!-- Turi: rangli fon ustida o'z rangidagi ikonka (bildirishnoma plitkalari kabi) -->
            <span
              class="gift-tile w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              :style="{ '--gift-color': giftMeta(item.gift).color }"
            >
              <n-icon size="22">
                <component :is="giftMeta(item.gift).icon" />
              </n-icon>
            </span>
            <span class="font-semibold text-textColor0">{{ item.gift }}</span>
            <UIChip
              v-if="giftMeta(item.gift).categoryKey"
              :tone="giftMeta(item.gift).tone"
              :label="$t(giftMeta(item.gift).categoryKey)"
            />
            <RecordStatusBadge
              class="ml-auto"
              :status="item.status"
              :ended-at="item.ended_at"
              :reason="item.cancel_reason"
            />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <InfoBox :label="$t('incentive.form.reason')" :value="item.reason || ''" />
            <InfoBox :label="$t('content.organization')" :value="item.organization?.name || ''" />
            <InfoBox :label="$t('incentive.form.who')" :value="item.by_whom || ''" />
            <InfoBox :label="$t('content.date')" :value="Utils.timeOnlyDate(item.date) || ''" />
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
  .gift-tile {
    color: var(--gift-color);
    background: color-mix(in srgb, var(--gift-color) 12%, transparent);
  }
</style>
