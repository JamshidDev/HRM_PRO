<script setup>
  import AppHeader from './AppHeader.vue'
  import EimzoNoticeBar from '@/components/general/EimzoNoticeBar.vue'
  import CareerDeadlineBar from '@/components/general/CareerDeadlineBar.vue'
  import { useAppStore, useAccountStore } from '@/store/modules/index.js'

  const appStore = useAppStore()
  const accountStore = useAccountStore()
  const emits = defineEmits(['onOpen'])

  const onClick = () => {
    emits('onOpen')
  }

  const mainContentClass = computed(() => {
    return appStore.hasTeleportedContent ? 'main-content-with-tabs' : 'main-content'
  })
</script>

<template>
  <div class="page-content flex flex-col">
    <!-- «Faqat E-IMZO» ogohlantirishi + taymer — skroll qilinmaydi, tepada turadi -->
    <EimzoNoticeBar />
    <!-- «Mehnat faoliyati» tahrirlash muddati (DAS-20909) — hammaga -->
    <CareerDeadlineBar />
    <AppHeader @on-change="onClick" />
    <div id="layout-header-tab"></div>

    <div :class="mainContentClass" id="mainContent" class="flex-1 flex flex-col relative">
      <router-view v-slot="{ Component, route }">
        <transition name="slide-right" mode="out-in">
          <!-- scopeVersion: hisob almashganda joriy sahifa ham qayta mount bo'lib, yangi ma'lumot oladi -->
          <component :is="Component" :key="`${route.path}|${accountStore.scopeVersion}`" />
        </transition>
      </router-view>
    </div>
  </div>
</template>
