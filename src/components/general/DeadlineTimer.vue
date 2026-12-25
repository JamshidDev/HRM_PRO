<script setup>
  import { useServerNow } from '@/composables/useServerNow.js'
  import { noticeLeft } from '@/utils/deadlineNotices.js'

  // Har soniyada faqat shu kichik komponent yangilanadi — panel va jadval qayta chizilmaydi.
  const props = defineProps({
    item: { type: Object, required: true },
    boxClass: { type: String, default: '' }
  })

  const now = useServerNow()
  const units = computed(() => {
    const total = Math.floor(noticeLeft(props.item, now.value) / 1000)
    return [
      { key: 'days', value: Math.floor(total / 86400) },
      { key: 'hours', value: Math.floor((total % 86400) / 3600) },
      { key: 'minutes', value: Math.floor((total % 3600) / 60) },
      { key: 'seconds', value: total % 60 }
    ].filter((u) => u.key !== 'days' || u.value)
  })

  const pad = (n) => String(n).padStart(2, '0')
</script>

<template>
  <div class="flex shrink-0 items-center gap-1">
    <template v-for="(u, i) in units" :key="u.key">
      <span v-if="i" class="text-xs font-semibold text-textColor3">:</span>
      <span class="flex items-baseline gap-0.5 rounded-md px-1.5 py-0.5" :class="boxClass">
        <span class="text-[13px] font-bold tabular-nums">{{ pad(u.value) }}</span>
        <span class="text-[10px] font-medium opacity-80">{{ $t(`eimzoNotice.${u.key}`) }}</span>
      </span>
    </template>
  </div>
</template>
