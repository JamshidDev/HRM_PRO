<script setup>
  import Utils from '@/utils/Utils.js'
  import { workerMedals } from '@/utils/workerAwards.js'
  import MedalFlip from './MedalFlip.vue'
  import MedalImage from './MedalImage.vue'

  // Xodim medallari. `large` = profil oynasi sarlavhasida katta, aylanadigan medallar;
  // aks holda ro'yxatda avatar ustidagi kichik belgilar, hover'da katta ko'rinishi va nomi chiqadi.
  const props = defineProps({
    awards: { type: Array, default: () => [] },
    max: { type: Number, default: 3 },
    large: { type: Boolean, default: false },
    size: { type: Number, default: 72 }
  })

  const medals = computed(() => workerMedals(props.awards))
  const shown = computed(() => medals.value.slice(0, props.max))
  const rest = computed(() => medals.value.length - shown.value.length)

  // Bitta medal kattaroq; bir nechtasi avatar (40px) eniga sig'ishi uchun kichikroq va ustma-ust
  const discSize = computed(() => (shown.value.length > 1 ? 15 : 18))
</script>

<template>
  <div v-if="large && medals.length" class="flex items-center gap-3 shrink-0">
    <n-tooltip v-for="(medal, idx) in shown" :key="idx" trigger="hover" placement="bottom">
      <template #trigger>
        <span class="inline-flex">
          <MedalFlip :medal="medal" :size="size" enter :delay="idx * 130" />
        </span>
      </template>
      <div class="flex flex-col max-w-[260px] leading-[1.3]">
        <span>{{ medal.name }}</span>
        <span v-if="medal.date" class="text-xs opacity-70">{{ Utils.timeOnlyDate(medal.date) }}</span>
        <span v-if="medal.credit" class="text-[10px] opacity-50">{{ medal.credit }}</span>
      </div>
    </n-tooltip>
    <n-tooltip v-if="rest > 0" trigger="hover" placement="bottom">
      <template #trigger>
        <span class="text-sm font-semibold text-textColor2">+{{ rest }}</span>
      </template>
      <div class="flex flex-col gap-1 max-w-[260px]">
        <span v-for="(medal, idx) in medals.slice(max)" :key="idx">{{ medal.name }}</span>
      </div>
    </n-tooltip>
  </div>

  <!-- Pastda ochiladi: yonda ochilsa shu qatordagi ismni yopib, bosishga xalaqit berardi -->
  <n-popover v-else-if="medals.length" trigger="hover" placement="bottom-start">
    <template #trigger>
      <!-- Teskari tartib: eng yuqori mukofot o'ngda va ustida turadi -->
      <span class="inline-flex flex-row-reverse items-end">
        <MedalImage
          v-for="(medal, idx) in shown"
          :key="idx"
          :medal="medal"
          :size="discSize"
          disc
          class="relative drop-shadow-sm"
          :class="idx > 0 && '-mr-1.5'"
          :style="{ zIndex: shown.length - idx }"
        />
      </span>
    </template>
    <div class="flex flex-wrap items-start gap-4 max-w-[480px]">
      <div
        v-for="(medal, idx) in medals"
        :key="idx"
        class="w-[104px] flex flex-col items-center gap-2 text-center leading-[1.3]"
      >
        <MedalFlip :medal="medal" :size="120" />
        <span class="text-xs text-textColor2">{{ medal.name }}</span>
        <span v-if="medal.date" class="text-xs text-textColor3">{{ Utils.timeOnlyDate(medal.date) }}</span>
        <span v-if="medal.credit" class="text-[10px] text-textColor3">{{ medal.credit }}</span>
      </div>
    </div>
  </n-popover>
</template>
