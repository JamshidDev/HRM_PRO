<script setup>
  // «Blankalar» tabi: korxonalar blankalari ro'yxati (ko'rinishi bilan), filtr va tahrirlash.
  import { ArrowReset24Regular, DocumentOnePage20Regular, Edit32Regular, ErrorCircle12Filled } from '@vicons/fluent'
  import dayjs from 'dayjs'
  import { UIChip, UIPageFilter, UISelect, UITable } from '@/components/index.js'
  import icons from '@/assets/icons'
  import UIHelper from '@/utils/UIHelper.js'
  import { useAccountStore, useComponentStore, useDocumentBlankStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import { confirmDialog } from '@/components/notify/alertDialog.js'
  import BlankPreview from './BlankPreview.vue'
  import BlankEditModal from './BlankEditModal.vue'
  import BlankPageModal from './BlankPageModal.vue'

  const { t } = i18n.global
  const store = useDocumentBlankStore()
  const accStore = useAccountStore()
  const componentStore = useComponentStore()

  // BACKEND: alohida `document-blanks-write` ruxsati yo'q — hozircha shablon yozish ruxsati bilan.
  const canWrite = computed(() => accStore.checkPermission(accStore.pn.documentTemplatesWrite))

  const statusOptions = computed(() => [
    { value: 'filled', label: t('documentsMenu.blanks.status.filled') },
    { value: 'empty', label: t('documentsMenu.blanks.status.empty') }
  ])

  const filterCount = computed(
    () => Number(store.params.organizations.length > 0) + Number(Boolean(store.params.status))
  )

  const onSearch = () => {
    store.params.page = 1
    store._index()
  }
  const onFilterShow = () => {
    if (componentStore.structureList.length === 0) componentStore._structures()
  }
  const onOrgChange = (v) => {
    store.params.organizations = v
    onSearch()
  }
  const onStatusChange = (v) => {
    store.params.status = v
    onSearch()
  }
  const onFilterClear = () => {
    store.params.organizations = []
    store.params.status = null
    store.filterStructureCheck = []
    onSearch()
  }

  const changePage = (v) => {
    store.params.page = v.page
    store.params.per_page = v.per_page
    store._index()
  }

  const columns = computed(() => [
    { key: 'organization', title: t('documentsMenu.blanks.table.organization'), minWidth: 240 },
    { key: 'preview', title: t('documentsMenu.blanks.table.preview'), width: 360 },
    { key: 'mode', title: t('documentsMenu.blanks.table.mode'), width: 140 },
    { key: 'is_filled', title: t('documentsMenu.blanks.table.status'), width: 160 },
    { key: 'updated', title: t('documentsMenu.blanks.table.updated'), width: 180 }
  ])

  // «Hujjatda ko'rish» — tanlangan qatorning blankasi A4 varaq tepasida
  const pageRow = ref(null)
  const pageVisible = ref(false)
  const openPage = (row) => {
    pageRow.value = row
    pageVisible.value = true
  }

  const actions = computed(() => [
    {
      // To'ldirilmagan korxona hujjatlari standart blanka bilan chiqadi — ko'rsatadigan o'z blankasi yo'q
      label: t('documentsMenu.blanks.page.title'),
      key: 'page-blank',
      icon: UIHelper.renderIcon(DocumentOnePage20Regular),
      disabled: (row) => !row.is_filled,
      action: openPage
    },
    {
      label: t('content.edit'),
      key: 'edit-blank',
      icon: UIHelper.renderIcon(Edit32Regular),
      disabled: () => !canWrite.value,
      action: (row) => store.openEdit(row)
    },
    {
      // O'z (custom) yoki eski (legacy) blankasi bor korxona → standart blankaga qaytariladi (DELETE).
      label: t('documentsMenu.blanks.reset'),
      key: 'reset-blank',
      icon: UIHelper.renderIcon(ArrowReset24Regular),
      disabled: (row) => !canWrite.value || !row.is_filled || store.resettingId != null,
      action: (row) =>
        confirmDialog({
          type: 'warning',
          title: t('documentsMenu.blanks.reset'),
          message: t('documentsMenu.blanks.resetConfirm', { name: row.organization.name }),
          confirmText: t('documentsMenu.blanks.reset'),
          onConfirm: () => store._reset(row)
        })
    }
  ])

  // Ko'rinishi: matnli blanka — shablonda chiziladi (tiniq), eski / rasmli blanka — saqlangan PNG.
  const previewImage = (row) => (row.mode === 'text' ? null : row.image_url)
  const kindLabel = (row) =>
    row.source === 'legacy' ? 'legacy' : row.mode === 'image' ? 'image' : 'text'

  onMounted(() => store._index())
</script>

<template>
  <div class="flex flex-col gap-3 flex-1 min-h-0">
    <UIPageFilter
      v-model:search="store.params.search"
      :show-add-button="false"
      :filter-count="filterCount"
      :search-loading="store.loading"
      @on-search="onSearch"
      @show="onFilterShow"
      @on-clear="onFilterClear"
    >
      <template #filterContent>
        <div class="flex w-full flex-col gap-3">
          <div>
            <label class="mb-1 text-xs font-medium text-gray-500">{{ $t('content.organization') }}</label>
            <UISelect
              multiple
              :options="componentStore.structureList"
              :model-v="store.params.organizations"
              :checked-val="store.filterStructureCheck"
              :loading="componentStore.structureLoading"
              v-model:search="componentStore.structureParams.search"
              @updateModel="onOrgChange"
              @updateCheck="(v) => (store.filterStructureCheck = v)"
              @onSearch="componentStore._structures"
            />
          </div>
          <div>
            <label class="mb-1 text-xs font-medium text-gray-500">
              {{ $t('documentsMenu.blanks.table.status') }}
            </label>
            <n-select
              clearable
              :value="store.params.status"
              :options="statusOptions"
              :placeholder="$t('content.choose')"
              @update:value="onStatusChange"
            />
          </div>
        </div>
      </template>
    </UIPageFilter>

    <UITable
      storage-key="admin-document-blanks-v2"
      :columns="columns"
      :actions="actions"
      :data="store.list"
      :loading="store.loading"
      :page="store.params.page"
      :per-page="store.params.per_page"
      :total="store.total"
      @change-page="changePage"
    >
      <template #cell-organization="{ row }">
        <p class="text-sm font-semibold text-textColor0">{{ row.organization.name }}</p>
        <p class="text-xs text-textColor3">{{ row.organization.parent_name }}</p>
      </template>
      <template #cell-preview="{ row }">
        <!-- Qog'oz ko'rinishi: oq fon, ingichka chegara (dark mode'da ham) -->
        <div v-if="row.is_filled" class="blank-thumb">
          <BlankPreview
            :title="row.title"
            :subtitle="row.subtitle"
            :image="previewImage(row)"
            :width="320"
          />
        </div>
      </template>
      <template #cell-mode="{ row }">
        <span v-if="row.is_filled" class="text-sm text-textColor1">
          {{ $t(`documentsMenu.blanks.kinds.${kindLabel(row)}`) }}
        </span>
      </template>
      <template #cell-is_filled="{ row }">
        <UIChip
          :tone="row.is_filled ? 'success' : 'warning'"
          :icon="row.is_filled ? icons.figBadgeCheck : ErrorCircle12Filled"
        >
          {{ $t(`documentsMenu.blanks.status.${row.is_filled ? 'filled' : 'empty'}`) }}
        </UIChip>
      </template>
      <template #cell-updated="{ row }">
        <template v-if="row.updated_at">
          <p class="text-xs text-textColor1">{{ row.updated_by?.name }}</p>
          <p class="text-[11px] text-textColor3">{{ dayjs(row.updated_at).format('DD.MM.YYYY HH:mm') }}</p>
        </template>
      </template>
    </UITable>

    <BlankEditModal />
    <BlankPageModal
      v-model:visible="pageVisible"
      :title="pageRow?.title ?? ''"
      :subtitle="pageRow?.subtitle ?? ''"
      :image="pageRow ? previewImage(pageRow) : null"
      :organization-name="pageRow?.organization?.name ?? ''"
    />
  </div>
</template>

<style scoped>
  .blank-thumb {
    display: inline-block;
    padding: 4px;
    border: 1px solid var(--fig-br-disable);
    border-radius: 6px;
    background: #fff;
  }
</style>
