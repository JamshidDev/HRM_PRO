<script setup>
  import { UIChip } from '@/components/index.js'
  import { SUPPORT_STATUS } from '@/store/modules/index.js'

  const props = defineProps({ status: { type: Number, default: SUPPORT_STATUS.new } })

  const VIEW = {
    [SUPPORT_STATUS.new]: { tone: 'amber', label: 'supportRequestsPage.status.new' },
    [SUPPORT_STATUS.viewed]: { tone: 'brand', label: 'supportRequestsPage.status.viewed' },
    [SUPPORT_STATUS.answered]: { tone: 'green', label: 'supportRequestsPage.status.answered' }
  }
  const view = computed(() => VIEW[props.status] ?? VIEW[SUPPORT_STATUS.new])
</script>

<template>
  <UIChip :tone="view.tone" compact>{{ $t(view.label) }}</UIChip>
</template>
