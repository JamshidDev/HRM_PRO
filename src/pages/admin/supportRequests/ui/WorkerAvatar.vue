<script setup>
  import { getAvatarColor, getInitials } from '@/pages/chat/live-chat/ui/format.js'

  const props = defineProps({ name: { type: String, default: '' }, size: { type: Number, default: 40 } })

  // Rang familiyadan: ro'yxatda qisqa, oynada to'liq ism — ikkalasida bir xil chiqadi.
  const color = computed(() =>
    getAvatarColor([...(props.name || '').split(' ')[0]].reduce((a, c) => a + c.charCodeAt(0), 0))
  )
</script>

<template>
  <n-avatar round class="shrink-0" :size="size" :color="color">{{ getInitials(name) || '?' }}</n-avatar>
</template>
