<script setup>
  import { BuildingMultiple20Regular } from '@vicons/fluent'
  import { useSupportRequestStore } from '@/store/modules/index.js'
  import WorkerAvatar from './WorkerAvatar.vue'

  const props = defineProps({ item: { type: Object, required: true } })
  const store = useSupportRequestStore()

  const selected = computed(() => store.params.organization_id === props.item.id)
  // Nomdagi qo'shtirnoq bosh harfga tushmasin.
  const plainName = computed(() => props.item.name.replace(/[^\p{L}\p{N} ]/gu, ''))
</script>

<template>
  <button
    type="button"
    class="grid-press"
    :class="selected && 'is-selected'"
    :aria-pressed="selected"
    :title="item.name"
    @click="store.selectOrganization(item.id)"
  >
    <span
      v-if="item.id === null"
      class="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-surface text-primary"
    >
      <n-icon size="20"><BuildingMultiple20Regular /></n-icon>
    </span>
    <WorkerAvatar v-else :name="plainName" />
    <span class="min-w-0 flex-1">
      <span
        class="line-clamp-2 text-[13px] leading-[18px] break-words text-textColor0"
        :class="item.fresh ? 'font-semibold' : 'font-medium'"
      >{{ item.name }}</span>
      <span class="block text-xs leading-4 text-textColor3 tabular-nums">{{ $t('content.total', { n: item.total }) }}</span>
    </span>
    <span
      v-if="item.fresh"
      class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-white tabular-nums"
      :title="$t('supportRequestsPage.status.new')"
    >{{ item.fresh > 99 ? '99+' : item.fresh }}</span>
  </button>
</template>
