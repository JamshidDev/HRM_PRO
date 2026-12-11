<script setup>
  import { UITabbedPage } from '@/components/index.js'
  import { useAccountStore } from '@/store/modules/index.js'
  import LeaderListTab from './LeaderListTab.vue'
  import NotificationTab from './notification/NotificationTab.vue'
  import i18n from '@/i18n/index.js'

  const accStore = useAccountStore()
  const { t } = i18n.global

  const tabs = computed(() =>
    accStore.canView(accStore.pn.hrLeadersRead)
      ? [
          { id: 'leaders', name: t('organizationLeaderPage.tabs.leaders'), component: LeaderListTab },
          {
            id: 'notifications',
            name: t('organizationLeaderPage.tabs.notifications'),
            component: NotificationTab
          }
        ]
      : []
  )
</script>

<template>
  <UITabbedPage :tabs="tabs" />
</template>
