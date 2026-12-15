<script setup>
  import { History20Regular, ArrowDownload20Regular } from '@vicons/fluent'
  import { UIDrawer, UIPageContent, UIPageFilter } from '@/components/index.js'
  import Table from './ui/Table.vue'
  import { usePositionStore } from '@/store/modules/index.js'
  import createFrom from './ui/createForm.vue'
  import i18n from '@/i18n/index.js'
  import { AppPaths } from '@/utils/index.js'
  import { useAccountStore } from '@/store/modules/index.js'
  const accStore = useAccountStore()

  const { t } = i18n.global
  const store = usePositionStore()

  const onSearch = (v) => {
    store.params.page = 1
    store._index()
  }

  const onAdd = () => {
    if (!accStore.checkAction(accStore.pn.positionsWrite)) return
    store.resetForm()
    store.visibleType = true
    store.visible = true
  }

  // [↺ Tarix] — global audit sahifasiga o'tadi. `trigger_name` shu page'ning
  // kaliti (backend: `audit_pages.key`); audit sahifasida page filtri shu qiymatga
  // qulflanadi. Bo'limlardan farqli o'laroq tugma permission bilan yashirilmaydi:
  // lavozimlar tarixi backendda ham ochiq (`audit_pages.permission = NULL`),
  // sahifaning o'zini ko'rish esa allaqachon `positions-read` bilan cheklangan.
  const router = useRouter()
  const onHistory = () => {
    router.push({ path: AppPaths.Audit, query: { trigger_name: 'structure.positions' } })
  }

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.positionsRead)) return
    store._index()
  })
</script>

<template>
  <UIPageContent>
    <UIPageFilter
      :add-permission="accStore.pn.positionsWrite"
      v-model:search="store.params.search"
      @on-search="onSearch"
      :search-loading="store.loading"
      @on-add="onAdd"
      :show-filter-button="false"
    >
      <template #filterEnd>
        <n-button
          :title="$t('content.export')"
          class="ui-page-action-button"
          secondary
          type="success"
          :loading="store.downloadLoading"
          @click="store._download()"
        >
          <template #icon>
            <n-icon><ArrowDownload20Regular /></n-icon>
          </template>
          {{ $t('content.export') }}
        </n-button>
        <n-button
        :title="$t('audit.historyBtn')"
        :aria-label="$t('audit.historyBtn')"
          class="ui-history-btn ui-page-action-button"
          secondary
          @click="onHistory"
        >
          <template #icon>
            <n-icon><History20Regular /></n-icon>
          </template>
        </n-button>
      </template>
    </UIPageFilter>
    <Table />
    <UIDrawer
      :visible="store.visible"
      @update:visible="(v) => (store.visible = v)"
      :title="store.visibleType ? t('positionPage.createTitle') : t('positionPage.updateTitle')"
    >
      <template #content>
        <createFrom />
      </template>
    </UIDrawer>
  </UIPageContent>
</template>

<style scoped></style>
