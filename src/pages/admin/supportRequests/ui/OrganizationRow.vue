<script setup>
  import { BuildingMultiple20Regular } from '@vicons/fluent'
  import { useSupportRequestStore } from '@/store/modules/index.js'
  import { getAvatarColor } from '@/pages/chat/live-chat/ui/format.js'
  import NewBadge from './NewBadge.vue'

  const props = defineProps({ item: { type: Object, required: true } })
  const store = useSupportRequestStore()

  const selected = computed(() => store.orgPicked && store.params.organization_id === props.item.id)
  // Bosh harflar: qo'shtirnoq hisobga olinmaydi. Korxona — kvadrat, xodim — doira (adashmasin).
  const initials = computed(() =>
    props.item.name
      .replace(/[^\p{L}\p{N} ]/gu, '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((v) => v[0].toUpperCase())
      .join('')
  )
  // Rang id bo'yicha — har ochilganda bir xil.
  const color = computed(() => getAvatarColor(props.item.id))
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
      class="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-xs font-semibold"
      :class="item.id === null ? 'bg-brand-surface text-primary' : 'text-white'"
      :style="item.id === null ? null : { backgroundColor: color }"
    >
      <n-icon v-if="item.id === null" size="20"><BuildingMultiple20Regular /></n-icon>
      <template v-else>{{ initials }}</template>
    </span>
    <span class="min-w-0 flex-1">
      <span
        class="line-clamp-2 text-[13px] leading-[17px] font-medium break-words text-textColor0"
      >{{ item.name }}</span>
      <span class="block text-xs leading-4 text-textColor3 tabular-nums">{{ $t('content.total', { n: item.total }) }}</span>
    </span>
    <NewBadge :count="item.fresh" soft />
  </button>
</template>
