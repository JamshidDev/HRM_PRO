<script setup>
  import { History20Regular, Link20Regular } from '@vicons/fluent'
  import ApplicationLinkModal from './ApplicationLinkModal.vue'
  import { UIDayPicker, UIPageFilter, UISelect } from '@/components/index.js'
  import { useAccountStore, useApplicationStore, useComponentStore } from '@/store/modules/index.js'
  import { AppPaths } from '@/utils/index.js'

  const store = useApplicationStore()
  const linkVisible = ref(false)
  const accStore = useAccountStore()
  const componentStore = useComponentStore()
  const onSearch = () => {
    if (!accStore.checkAction(accStore.pn.hrWorkerApplicationsRead)) return
    store.params.page = 1
    store._index()
  }

  const filterEvent = () => {
    store.params.page = 1
    store._index()
  }

  const filterCount = computed(
    () =>
      Number(Boolean(store.params.organizations.length)) +
      Number(Boolean(store.params.confirmation)) +
      Number(Boolean(store.params.type)) +
      Number(Boolean(store.params.created))
  )

  const beforeShow = (v) => {
    if (v && componentStore.confirmationStatusList.length === 0) {
      componentStore._enumsAdmin()
    }
    if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }
    if (v && componentStore.workerApplicationTypes.length === 0) {
      componentStore._workerApplicationEnums()
    }
  }

  // Ariza turlari: «Arizalar»da oddiy turlar, «Bildirgilar»da faqat bildirgi turlari.
  const typeOptions = computed(() =>
    componentStore.workerApplicationTypes.filter(
      (v) => !!v.notice === (store.params.kind === 'notice')
    )
  )

  const onChangeStructure = (v) => {
    store.params.organizations = v
    filterEvent()
  }

  const resetFilter = () => {
    store.params.organizations = []
    store.params.confirmation = null
    store.params.type = null
    store.params.created = null
    filterEvent()
  }

  // [↺ Tarix] — global audit sahifasiga o'tadi, page filtri shu hujjat turiga qulflanadi.
  const router = useRouter()
  const onHistory = () => {
    router.push({ path: AppPaths.Audit, query: { trigger_name: 'hr.applications' } })
  }
</script>

<template>
  <UIPageFilter
    :placeholder="$t('documentSettings.searchPlaceholder')"
    :show-add-button="false"
    v-model:search="store.params.search"
    @onSearch="onSearch"
    @show="beforeShow"
    @onClear="resetFilter"
    :filter-count="filterCount"
    :search-loading="store.loading"
    filter-placement="bottom-end"
    :popover-style="{ width: '560px', maxWidth: 'calc(100vw - 32px)', padding: '0', borderRadius: '20px' }"
  >
    <!-- Qidiruvdan keyin, bir qatorda (sahifadan holat tablari) -->
    <template #filterSearch>
      <slot name="afterSearch" />
    </template>
    <template #filterContent>
      <div class="ui-filter-grid grid grid-cols-12 gap-x-5 gap-y-4">
        <!-- Korxona va tur butun kenglikda, holat va sana yonma-yon. -->
        <div class="col-span-12">
          <label>{{ $t('actionLog.table.structure') }}</label>
          <UISelect
            :options="componentStore.structureList"
            :model-v="store.params.organizations"
            @defaultValue="(v) => (store.params.organizations = v)"
            @updateModel="onChangeStructure"
            :checked-val="store.structureCheck2"
            @updateCheck="(v) => (store.structureCheck2 = v)"
            v-model:search="componentStore.structureParams.search"
            @onSearch="componentStore._structures"
            :loading="componentStore.structureLoading"
            @onSubmit="filterEvent"
          />
        </div>
        <div class="col-span-12">
          <label>{{ $t('content.type') }}</label>
          <n-select
            v-model:value="store.params.type"
            :options="typeOptions"
            label-field="name"
            value-field="id"
            filterable
            clearable
            @update:value="filterEvent"
            :loading="componentStore.workerApplicationLoading"
          />
        </div>
        <div class="col-span-12 md:col-span-6">
          <label>{{ $t('content.status') }}</label>
          <n-select
            v-model:value="store.params.confirmation"
            :options="componentStore.draftDocumentStatusList"
            label-field="name"
            value-field="id"
            clearable
            @update:value="filterEvent"
            :loading="componentStore.enumAdminLoading"
          />
        </div>
        <div class="col-span-12 md:col-span-6">
          <label>{{ $t('content.created') }}</label>
          <!-- Yangi kun tanlagich (DAS-17755): qiymat avvalgidek son (ms) — store o'zgarmaydi. -->
          <UIDayPicker v-model:value="store.params.created" mode="period" clearable @update:value="filterEvent" />
        </div>
      </div>
    </template>
    <template #filterEnd>
      <div class="flex items-center gap-2">
        <!-- Muddatli ariza havolasi (faqat Arizalar, Bildirgilarda emas) -->
        <n-button
          v-if="store.params.kind !== 'notice' && accStore.checkPermission(accStore.pn.hrWorkerApplicationsWrite)"
          :title="$t('applicationLink.modalTitle')"
          :aria-label="$t('applicationLink.modalTitle')"
          class="ui-history-btn ui-page-action-button"
          secondary
          @click="linkVisible = true"
        >
          <template #icon>
            <n-icon><Link20Regular /></n-icon>
          </template>
        </n-button>
        <n-button
          :title="$t('audit.historyBtn')"
          :aria-label="$t('audit.historyBtn')"
          v-if="accStore.checkPermission(accStore.pn.hrWorkerApplicationsRead)"
          class="ui-history-btn ui-page-action-button"
          secondary
          @click="onHistory"
        >
          <template #icon>
            <n-icon><History20Regular /></n-icon>
          </template>
        </n-button>
      </div>
    </template>
  </UIPageFilter>
  <ApplicationLinkModal v-model:visible="linkVisible" />
</template>
