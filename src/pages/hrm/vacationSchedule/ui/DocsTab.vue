<script setup>
  // «Hujjatlar» tabi: tanlangan yil grafigi bo'yicha bo'linma hujjatlari (ta'tillar jadvali) va imzo holati.
  import {
    NoDataPicture,
    UIElectronicNumber,
    UIOfficeApp,
    UIPageFilter,
    UIStatus,
    UITable,
    UIUserGroup
  } from '@/components/index.js'
  import { useAccountStore, useVacationScheduleStore } from '@/store/modules/index.js'
  import UIHelper from '@/utils/UIHelper.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import { Add16Regular, Delete20Regular, Eye16Regular } from '@vicons/fluent'
  import DocForm from './DocForm.vue'
  import ScheduleSwitch from './ScheduleSwitch.vue'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const accStore = useAccountStore()
  const officeAppRef = ref(null)

  const canWrite = computed(() => accStore.checkPermission(accStore.pn.hrVacationScheduleWrite))

  const onCreate = () => {
    if (!accStore.checkAction(accStore.pn.hrVacationScheduleWrite)) return
    store.openDocForm()
  }

  const docTitle = (row) => Utils.documentTitle(row.number, t('vacationSchedule.docs.title'))
  const onView = (row) => {
    officeAppRef.value?.openPdf(row.id, Utils.documentModels.documents, undefined, docTitle(row))
  }
  const onDelete = (row) => {
    if (!accStore.checkAction(accStore.pn.hrVacationScheduleDelete)) return
    store._deleteDoc(row.id)
  }

  const deptNames = (row) => row.departments.map((d) => d.name).filter(Boolean).join(', ')
  const signerGroup = (row) =>
    row.signers.map((s) => ({
      photo: s.worker.photo,
      fullName: `${Utils.combineFullName(s.worker)} — ${s.position ?? ''}`
    }))
  const signedCount = (row) => row.signers.filter((s) => s.status === 3).length

  const columns = computed(() => [
    { key: 'departments', title: t('vacationSchedule.docs.departments'), minWidth: 280 },
    { key: 'workers_count', title: t('vacationSchedule.docs.workers'), width: 110, align: 'center' },
    { key: 'number', title: t('vacationSchedule.docs.number'), width: 120 },
    { key: 'electronic_number', title: t('documentSettings.electronicNumber'), width: 130 },
    { key: 'document_date', title: t('vacationSchedule.docs.date'), width: 120 },
    { key: 'confirmation', title: t('content.status'), width: 150 },
    { key: 'signers', title: t('vacationSchedule.docs.signers'), minWidth: 170 }
  ])

  // Tasdiqlangan hujjat o'chirilmaydi (backend ham bloklaydi).
  const actions = computed(() => [
    {
      label: t('content.view'),
      key: Utils.ActionTypes.view,
      icon: UIHelper.renderIcon(Eye16Regular),
      action: onView
    },
    {
      label: t('content.delete'),
      key: Utils.ActionTypes.delete,
      icon: UIHelper.renderIcon(Delete20Regular),
      visible: (row) => row?.confirmation?.id !== 3,
      action: onDelete
    }
  ])

  watch(
    () => store.activeId,
    (id) => id && !store.docs.list.length && store._docs(),
    { immediate: true }
  )
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col gap-4">
    <UIPageFilter
      :show-search-input="false"
      :show-add-button="false"
      :filter-count="0"
      @onClear="store.selectYearValue(new Date().getFullYear() + 1)"
    >
      <template #filterAction>
        <div class="flex items-center gap-2">
          <n-button v-if="store.activeId && canWrite" type="primary" @click="onCreate">
            <template #icon><n-icon><Add16Regular /></n-icon></template>
            {{ $t('vacationSchedule.docs.create') }}
          </n-button>
          <ScheduleSwitch />
        </div>
      </template>
      <!-- Yil — filtr ichida (Ro'yxat tabidagidek) -->
      <template #filterContent>
        <div class="ui-filter-grid grid grid-cols-12 gap-x-5 gap-y-4">
          <div class="col-span-12">
            <label>{{ $t('content.year') }}</label>
            <n-select
              :value="store.activeYear"
              :options="store.yearOptions"
              :loading="store.yearsLoading"
              :placeholder="$t('content.year')"
              @update:value="store.selectYearValue"
            />
          </div>
        </div>
      </template>
    </UIPageFilter>

    <NoDataPicture
      v-if="!store.yearsLoading && !store.activeId"
      :title="$t('vacationSchedule.empty')"
      :hint="$t('vacationSchedule.emptyHint')"
    />
    <div v-else class="min-h-0 flex-1">
      <UITable
        permission-prefix="hr-vacation-schedule"
        :columns="columns"
        :actions="actions"
        :delete-warning="() => $t('vacationSchedule.docs.deleteConfirm')"
        :data="store.docs.list"
        :loading="store.docs.loading"
        storage-key="hrm-vacation-schedule-docs-v1"
      >
        <template #empty>
          <NoDataPicture :title="$t('vacationSchedule.docs.emptyTitle')" :hint="$t('vacationSchedule.docs.emptyHint')" />
        </template>
        <template #cell-departments="{ row }">
          <span class="line-clamp-2 text-sm text-fig-text-primary">{{ deptNames(row) }}</span>
        </template>
        <template #cell-workers_count="{ row }">
          <span class="text-sm tabular-nums text-fig-text-primary">{{ row.workers_count }}</span>
        </template>
        <template #cell-number="{ row }">
          <span class="text-sm text-fig-text-primary">{{ row.number || '—' }}</span>
        </template>
        <template #cell-electronic_number="{ row }">
          <UIElectronicNumber :value="row.electronic_number" />
        </template>
        <template #cell-document_date="{ row }">
          <span class="text-sm tabular-nums text-fig-text-primary">{{ Utils.timeOnlyDate(row.document_date) }}</span>
        </template>
        <template #cell-confirmation="{ row }">
          <UIStatus :status="row.confirmation" :tooltip="false" />
        </template>
        <template #cell-signers="{ row }">
          <div class="flex items-center gap-2">
            <UIUserGroup :data="signerGroup(row)" :max="4" />
            <span class="text-xs tabular-nums text-fig-text-secondary">{{ signedCount(row) }}/{{ row.signers.length }}</span>
          </div>
        </template>
      </UITable>
    </div>

    <DocForm />
    <UIOfficeApp ref="officeAppRef" @signatureEv="store._docs()" />
  </div>
</template>
