<script setup>
  // Korxonalar, bo'limlar va xodimlar soni — yozuvsiz, ikonka bilan (nomi hover'da va ekran o'quvchida).
  import icons from '@/assets/icons'
  import { formatNumber } from './treeData.js'
  import { statsOf } from './treeIcons.js'

  const props = defineProps({
    node: { type: Object, required: true },
    size: { type: Number, default: 16 }
  })

  const ICON = { workers: icons.figUsers, orgs: icons.figBuilding, depts: icons.figSitemap }
  const items = computed(() => statsOf(props.node))
</script>

<template>
  <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
    <span
      v-for="[key, value] in items"
      :key="key"
      class="inline-flex items-center gap-1 font-semibold whitespace-nowrap"
      :title="$t(`dashboardPage.orgTree.${key}`)"
    >
      <component
        :is="ICON[key]"
        class="org-tree-stat shrink-0"
        :style="{ width: `${size}px`, height: `${size}px` }"
        role="img"
        :aria-label="$t(`dashboardPage.orgTree.${key}`)"
      />
      {{ formatNumber(value) }}
    </span>
  </span>
</template>

<style scoped>
  .org-tree-stat {
    color: var(--ot-kind, var(--fig-text-tertiary));
  }
</style>
