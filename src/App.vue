<script setup>
  import { darkTheme } from 'naive-ui'
  import ToastProvider from '@/components/Toast/ToastProvider.vue'
  import MediaViewer from '@/components/mediaViewer/MediaViewer.vue'
  import AppLayout from '@/layouts/AppLayout.vue'
  import { UIMainLoading } from '@/components/index.js'
  import AppWatermark from '@/components/watermark/AppWatermark.vue'
  import SignatureInstance from '@/pages/app/e-imzo/SignatureInstance.vue'
  import AIConversationModal from '@/pages/app/ai/AIConversationModal.vue'
  import SessionEndedView from '@/features/sessionEnded/SessionEndedView.vue'
  import SudoBanner from '@/features/impersonation/SudoBanner.vue'
  import { naiveBreakpoints, naiveIcons } from '@/assets/theme/theme.js'
  import { useLocaleProvider, useAppInit } from '@/composables/index.js'
  import { useAppStore } from '@/store/modules/index.js'
  const { localeProvider } = useLocaleProvider()
  const appStore = useAppStore()
  useAppInit()
</script>
<template>
  <n-config-provider
    :breakpoints="naiveBreakpoints"
    :theme="appStore.isDark ? darkTheme : null"
    :theme-overrides="appStore.theme"
    :locale="localeProvider.lang"
    :date-locale="localeProvider.date"
    :icons="naiveIcons"
  >
    <n-notification-provider>
      <!-- Toast tepada o'rtada: o'ng yuqorida sahifa sarlavhasining tugmalari («Tarix»,
           «Hisobot olish»…) turadi — toast ularni to'sib qo'yardi (DAS-14222). -->
      <n-message-provider placement="top" :container-style="{ zIndex: 10000 }">
        <n-dialog-provider>
          <AppLayout />
          <ToastProvider />
          <MediaViewer />
          <SignatureInstance />
          <AIConversationModal />
          <SessionEndedView />
          <SudoBanner />
        </n-dialog-provider>
      </n-message-provider>
    </n-notification-provider>
  </n-config-provider>
  <UIMainLoading />
  <AppWatermark />
</template>
