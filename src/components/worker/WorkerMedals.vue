<script setup>
  import { UIModal } from '@/components/index.js'
  import Utils from '@/utils/Utils.js'
  import { workerMedals } from '@/utils/workerAwards.js'
  import MedalFlip from './MedalFlip.vue'
  import MedalImage from './MedalImage.vue'

  // three.js og'ir: faqat medal bosilganda yuklanadi
  const Medal3dViewer = defineAsyncComponent(() => import('./Medal3dViewer.vue'))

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

  // 3D oyna (faqat `large` da va modeli bor medalda)
  const show3d = ref(false)
  const medal3d = ref(null)
  const open3d = (medal) => {
    medal3d.value = medal
    show3d.value = true
  }

  // Bitta medal kattaroq; bir nechtasi avatar (40px) eniga sig'ishi uchun kichikroq va ustma-ust
  const discSize = computed(() => (shown.value.length > 1 ? 15 : 18))
</script>

<template>
  <div v-if="large && medals.length" class="flex items-center gap-3 shrink-0">
    <n-tooltip v-for="(medal, idx) in shown" :key="idx" trigger="hover" placement="bottom">
      <template #trigger>
        <span class="inline-flex">
          <MedalFlip
            :medal="medal"
            :size="size"
            enter
            :delay="idx * 130"
            :open3d="!!medal.model"
            @open="open3d(medal)"
          />
        </span>
      </template>
      <div class="flex flex-col max-w-[260px] leading-[1.3]">
        <span>{{ medal.name }}</span>
        <span v-if="medal.date" class="text-xs opacity-70">{{ Utils.timeOnlyDate(medal.date) }}</span>
        <span v-if="medal.model" class="text-xs opacity-70">{{ $t('medal3d.open') }}</span>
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

    <UIModal
      v-model:visible="show3d"
      :title="medal3d?.name"
      :width="640"
      height="min(85vh, 680px)"
      :persistent="false"
      fullscreen-on-mobile
      compact
    >
      <Medal3dViewer v-if="show3d && medal3d" :medal="medal3d" />
    </UIModal>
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
    <!-- Balandligi ekran yarmidan kam: yuqoriga yoki pastga ochilganda ham doim sig'adi -->
    <div class="flex flex-col gap-1.5 w-[180px] max-h-[min(240px,42vh)] overflow-y-auto overflow-x-hidden">
      <div v-for="(medal, idx) in medals" :key="idx" class="flex items-center gap-2 shrink-0">
        <span class="w-8 shrink-0 flex justify-center">
          <MedalFlip :medal="medal" :size="38" />
        </span>
        <div class="flex flex-col min-w-0 leading-[1.25]">
          <span class="text-[10px] text-textColor2 line-clamp-3" :title="medal.name">{{ medal.name }}</span>
          <span v-if="medal.date" class="text-[9px] text-textColor3">{{ Utils.timeOnlyDate(medal.date) }}</span>
        </div>
      </div>
    </div>
  </n-popover>
</template>
