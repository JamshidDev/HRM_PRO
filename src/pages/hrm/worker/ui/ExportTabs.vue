<script setup>
  import { useExportStore } from '@/store/modules'
  import { DocumentBulletList24Regular, DocumentTable24Regular, PeopleTeam24Regular } from '@vicons/fluent'

  const store = useExportStore()

  // Tab almashganda Excel 1-bosqichdan boshlanadi; qarindoshlar ustunlari bir marta olinadi.
  const onTabChange = (key) => {
    if (key === 'excel') store.step = 1
    if (key === 'relatives') store._relative_columns()
  }
</script>

<template>
  <UITabs
    v-model:value="store.tab"
    @update:value="onTabChange"
    type="line"
    class="ui-pill-tabs ui-pill-tabs--inline export-tabs"
  >
    <n-tab name="excel">
      <span class="export-tab">
        <n-icon size="17"><DocumentTable24Regular /></n-icon>
        Excel
      </span>
    </n-tab>
    <n-tab name="relatives">
      <span class="export-tab">
        <n-icon size="17"><PeopleTeam24Regular /></n-icon>
        {{ $t('exportPage.tabRelatives') }}
      </span>
    </n-tab>
    <n-tab name="reference">
      <span class="export-tab">
        <n-icon size="17"><DocumentBulletList24Regular /></n-icon>
        {{ $t('exportPage.tabReference') }}
      </span>
    </n-tab>
  </UITabs>
</template>

<style scoped>
  .export-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .export-tabs {
    min-width: 0;
    max-width: 100%;
  }
</style>
