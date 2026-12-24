<script setup>
  import Utils from '@/utils/Utils.js'
  import { workerMedals } from '@/utils/workerAwards.js'
  import MedalImage from './MedalImage.vue'

  // Xodim medallari: ro'yxatda bitta (eng yuqorisi), profilda ism yonida hammasi.
  // Ustiga borilganda barcha mukofotlar nomi va sanasi chiqadi.
  const props = defineProps({
    awards: { type: Array, default: () => [] },
    max: { type: Number, default: 1 },
    size: { type: Number, default: 28 }
  })

  const medals = computed(() => workerMedals(props.awards))
  const shown = computed(() => medals.value.slice(0, props.max))
  // Ro'yxatda «+N» yozilmaydi: qolganlari oynachada
  const rest = computed(() => (props.max > 1 ? medals.value.length - shown.value.length : 0))
</script>

<template>
  <n-tooltip v-if="medals.length" trigger="hover">
    <template #trigger>
      <span class="inline-flex items-center gap-1 shrink-0">
        <MedalImage
          v-for="(medal, idx) in shown"
          :key="idx"
          :medal="medal"
          :size="size"
          :disc="max === 1"
        />
        <span v-if="rest > 0" class="text-xs font-semibold text-textColor2">+{{ rest }}</span>
      </span>
    </template>
    <div class="flex flex-col gap-2 max-w-[320px]">
      <div v-for="(medal, idx) in medals" :key="idx" class="flex items-center gap-2">
        <span class="w-10 shrink-0 flex justify-center">
          <MedalImage :medal="medal" :size="56" />
        </span>
        <div class="flex flex-col leading-[1.3]">
          <span>{{ medal.name }}</span>
          <span v-if="medal.date" class="text-xs opacity-70">{{ Utils.timeOnlyDate(medal.date) }}</span>
          <span v-if="medal.credit" class="text-[10px] opacity-50">{{ medal.credit }}</span>
        </div>
      </div>
    </div>
  </n-tooltip>
</template>
