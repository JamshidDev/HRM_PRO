<script setup>
  import { UITabbedPage } from '@/components/index.js'
  import { useAccountStore } from '@/store/modules/index.js'
  import ConfirmationPage from '@/pages/hrm/confirmation/ConfirmationPage.vue'
  import LeaderListTab from '@/pages/hrm/organizationLeader/LeaderListTab.vue'
  import NotificationTab from '@/pages/hrm/organizationLeader/notification/NotificationTab.vue'
  import i18n from '@/i18n/index.js'

  const accStore = useAccountStore()
  const { t } = i18n.global

  // Har bob o'z ruxsatiga bog'liq — ruxsat yo'q bo'lsa bob umuman chizilmaydi.
  const tabs = computed(() =>
    [
      accStore.canView(accStore.pn.hrConfirmationsRead)
        ? { id: 'confirmation', name: t('confirmationPage.name'), component: ConfirmationPage }
        : null,
      accStore.canView(accStore.pn.hrLeadersRead)
        ? { id: 'leader', name: t('organizationLeaderPage.name'), component: LeaderListTab }
        : null,
      accStore.canView(accStore.pn.hrLeadersRead)
        ? {
            id: 'notifications',
            name: t('organizationLeaderPage.tabs.notifications'),
            component: NotificationTab
          }
        : null
    ].filter(Boolean)
  )
</script>

<template>
  <UITabbedPage :tabs="tabs" />
</template>
