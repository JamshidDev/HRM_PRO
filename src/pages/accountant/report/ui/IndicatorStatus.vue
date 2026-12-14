<script setup>
  import { UIChip } from '@/components/index.js'

  const props = defineProps({
    status: {
      type: Boolean,
      default: false
    },
    count: {
      type: Number,
      default: 0
    }
  })

  const type = computed(() => {
    return props.status ? 'green' : 'amber'
  })
</script>

<template>
  <!-- Soni (bosiladigan tugma emas): tasdiqlangan — yashil, tasdiqlanmagan — sariq. -->
  <UIChip v-if="count > 0" compact :tone="type" :label="count" />
</template>
