<script setup>
  import { AppStore24Filled } from '@vicons/fluent'
  import playMarketSvg from '@/assets/images/svg/playMarket.svg?url'

  // glass prop eski chaqiruvlar uchun qabul qilinadi — ikkala variant ham bitta badge ko'rinishga keladi
  defineProps({
    glass: { type: Boolean, default: false }
  })

  const playMarketUrl = 'https://play.google.com/store/apps/details?id=hrms.railway.uz'
  const appStoreUrl = 'https://apps.apple.com/us/app/hr-rail/id6759365016'
</script>

<template>
  <div class="grid grid-cols-2 gap-2.5">
    <a
      :href="appStoreUrl"
      target="_blank"
      class="store-badge flex items-center justify-center gap-2 px-3 h-[46px] rounded-[9px] border"
    >
      <n-icon size="22">
        <AppStore24Filled />
      </n-icon>
      <span class="flex flex-col items-start leading-tight text-left">
        <span class="text-[10px] opacity-80">Download on the</span>
        <span class="text-xs font-semibold">App Store</span>
      </span>
    </a>
    <a
      target="_blank"
      :href="playMarketUrl"
      class="store-badge flex items-center justify-center gap-2 px-3 h-[46px] rounded-[9px] border"
    >
      <img class="h-[18px]" :src="playMarketSvg" alt="" />
      <span class="flex flex-col items-start leading-tight text-left">
        <span class="text-[10px] uppercase opacity-80">Get it on</span>
        <span class="text-xs font-semibold">Google Play</span>
      </span>
    </a>
  </div>
</template>

<style scoped>
  .store-badge {
    background-color: var(--login-badge-bg);
    border-color: var(--login-badge-border);
    color: #ffffff;
    transition:
      border-color 0.2s ease,
      transform 0.2s ease;
  }

  .store-badge:hover {
    border-color: var(--login-link);
    transform: translateY(-1px);
  }
</style>
