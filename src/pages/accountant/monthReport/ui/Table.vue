<script setup>
  import { UITable, UIUser, UIChip } from '@/components/index.js'
  import { useMonthReportStore } from '@/store/modules/index.js'
  import { ErrorCircle12Filled, Eye16Regular, Clock20Regular, ArrowSync16Regular } from '@vicons/fluent'
  import icons from '@/assets/icons'
  import UIHelper from '@/utils/UIHelper.js'
  import i18n from '@/i18n/index.js'
  import SystemHoursModal from './SystemHoursModal.vue'

  const { t } = i18n.global
  const store = useMonthReportStore()

  const changePage = (v) => {
    store.params.page = v.page
    store.params.per_page = v.per_page
    store._index()
  }

  const onSort = (key) => {
    if (key === 'status') store._filterStatus(key)
    else store._filterCol(key)
  }

  const onShow = (row) => {
    store.visible = true
    store.elementId = row.id
    // Bir xil PINFL bir nechta korxonada bo'lishi mumkin (ish joyi o'zgargan) —
    // karusel bosilgan qatorning korxonasidan ochilsin (organization_id bo'yicha).
    store.showOrgId = row.organization?.id ?? null
    store.showPrams.year = store.params.year
    store.showPrams.month = store.params.month
    store.workerPhotoUrl = row.worker?.photo
    store._show()
  }

  const sysHoursVisible = ref(false)
  const sysHoursId = ref(null)
  const onSystemHours = (row) => {
    sysHoursId.value = row.id
    sysHoursVisible.value = true
  }

  // Kataklarda bosiladigan narsa yo'q — «Batafsil» va «Tizim soati» qatorning ⋮ menyusida.
  const actions = computed(() => [
    {
      label: t('content.detail'),
      key: 'detail',
      icon: UIHelper.renderIcon(Eye16Regular),
      action: onShow
    },
    {
      label: t('monthReport.systemHours.column'),
      key: 'systemHours',
      icon: UIHelper.renderIcon(Clock20Regular),
      visible: (row) => Boolean(row.worker),
      action: onSystemHours
    },
    {
      // Bitta xodimni 1C'dan qayta tortib o'sha oy ma'lumotini yangilash.
      label: t('monthReport.repull'),
      key: 'repull',
      icon: UIHelper.renderIcon(ArrowSync16Regular),
      disabled: (row) => store.repullId === row.id,
      action: (row) => store._refreshOne(row)
    }
  ])

  const columns = computed(() => [
    {
      key: 'worker',
      title: t('content.fullName'),
      minWidth: 220
    },
    {
      key: 'status',
      title: t('content.status'),
      width: 140,
      align: 'center',
      sortable: true
    },
    {
      key: 'worker_organization.name',
      title: t('monthReport.form.workerOrganization'),
      minWidth: 230,
      render: (row) => row.worker_organization?.name ?? ''
    },
    {
      key: 'organization.name',
      title: t('monthReport.form.reportOrganization'),
      minWidth: 230,
      render: (row) => row.organization?.name ?? ''
    },
    {
      key: 'main_salary',
      title: t('monthReport.form.salary'),
      width: 200,
      align: 'right',
      sortable: true
    },
    {
      key: 'total_one',
      title: t('monthReport.form.totalOne'),
      width: 130,
      align: 'right',
      sortable: true
    },
    {
      key: 'total_three',
      title: t('monthReport.form.totalTwo'),
      width: 130,
      align: 'right',
      sortable: true
    },
    {
      key: 'total_four',
      title: t('monthReport.form.totalThree'),
      width: 140,
      align: 'right',
      sortable: true
    },
    {
      key: 'total_five',
      title: t('monthReport.form.totalFour'),
      width: 130,
      align: 'right',
      sortable: true
    },
    {
      key: 'work_time',
      title: t('monthReport.form.work_time'),
      width: 130,
      align: 'right',
      sortable: true
    },
    {
      key: 'system_hours',
      title: t('monthReport.systemHours.column'),
      width: 140,
      align: 'right'
    }
  ])
</script>

<template>
  <UITable
    :columns="columns"
    :actions="actions"
    :data="store.list"
    :loading="store.loading"
    :page="store.params.page"
    :per-page="store.params.per_page"
    :total="store.totalItems"
    :sort-by="store.params.sort_by"
    :sort-order="store.params.sort_order"
    storage-key="accountant-month-report-v3"
    @change-page="changePage"
    @sort="onSort"
  >
    <template #cell-worker="{ row }">
      <UIUser
        v-if="row.worker"
        :short="false"
        :data="{
          photo: row?.worker.photo,
          firstName: row?.worker.first_name,
          middleName: row?.worker.middle_name,
          lastName: row?.worker.last_name,
          position: row?.pin
        }"
      />
      <template v-else>
        <UIUser
          :short="false"
          :data="{
            photo: '',
            firstName: '',
            middleName: '',
            lastName: '',
            position: ''
          }"
        >
          <template #name>
            <p class="truncate text-nowrap">{{ row.full_name }}</p>
          </template>
          <template #position>
            <span class="text-xs text-textColor3"> {{ row?.pin }}</span>
          </template>
        </UIUser>
      </template>
    </template>

    <!-- Holat: xodim HRM bazasida bormi (boshqa sahifalardagi holat chipi bilan bir xil). -->
    <template #cell-status="{ row }">
      <UIChip
        :tone="row.worker ? 'green' : 'red'"
        :icon="row.worker ? icons.figBadgeCheck : ErrorCircle12Filled"
        :label="$t(row.worker ? 'monthReport.status.inBase' : 'monthReport.status.notInBase')"
      />
    </template>

    <!-- Kataklarda bosiladigan narsa yo'q (qoida): «Batafsil» va «Tizim soati» ⋮ menyusida. -->
    <template #cell-total_four="{ row }">
      <!-- Oddiy raqam, boshqa ustunlar kabi (avval 4-ilova bilan mosligiga qarab yashil/qizil chip edi). -->
      <span class="tabular-nums">{{ row.total_four }}</span>
    </template>

    <template #cell-system_hours="{ row }">
      <span class="text-sm tabular-nums text-textColor1">
        {{ row.worker ? (row.system_hours ?? 0) : 0 }}
      </span>
    </template>
  </UITable>
  <SystemHoursModal v-model:visible="sysHoursVisible" :statement-id="sysHoursId" />
</template>
