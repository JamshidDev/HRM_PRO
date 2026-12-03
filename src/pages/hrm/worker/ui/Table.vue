<script setup>
  import {
    PasswordUpdateModal,
    UIGender,
    UIHighlight,
    UIPhoneNumber,
    UITable,
    UIUser,
    UIWorkerView
  } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import {
    useAccountStore,
    useComponentStore,
    useExportStore,
    useWorkerStore
  } from '@/store/modules/index.js'
  import { AppPaths } from '@/utils/index.js'
  import UIHelper from '@/utils/UIHelper.js'
  import Utils from '@/utils/Utils.js'
  import { useRouter } from 'vue-router'
  import WorkerRolesModal from '@pages/hrm/worker/ui/WorkerRolesModal.vue'
  import EyeIcon from '@/assets/icons/eyeAlt.svg'
  import PenSquareIcon from '@/assets/icons/penSquareAlt.svg'
  import AwardIcon from '@/assets/icons/awardIcon.svg'
  import LockAltIcon from '@/assets/icons/lockAlt.svg'

  const { t } = i18n.global

  const router = useRouter()
  const previewRef = ref(null)

  const store = useWorkerStore()
  const accStore = useAccountStore()
  const exportStore = useExportStore()
  const componentStore = useComponentStore()

  // Niqoblangan qiymatda faqat ochiq qismlar (boshi/oxiri) qidiruv so'ziga mos kelsa belgilanadi.
  const maskedQuery = (text) => {
    const value = String(text ?? '').toLocaleLowerCase()
    const query = store.searchHighlight || ''
    if (!value.includes('*')) return query
    const [head, tail] = [value.match(/^[^*]*/)[0], value.match(/[^*]*$/)[0]]
    const hit = query
      .toLocaleLowerCase()
      .split(/\s+/)
      .some(
        (w) =>
          w.length >= head.length + tail.length &&
          (head || tail) &&
          w.startsWith(head) &&
          w.endsWith(tail)
      )
    return hit ? [head, tail].filter(Boolean).join(' ') : ''
  }

  onMounted(() => {
    if (componentStore.maritalList.length === 0) componentStore._enums()
  })

  const maritalStatusName = (id) => componentStore.maritalList.find((v) => v.id === id)?.name ?? ''

  const onPreview = (row) => {
    if (!accStore.checkAction(accStore.pn.hrWorkersRead)) return
    previewRef?.value.openPreview(row.uuid)
  }

  const onEdit = (row) => {
    if (!accStore.checkAction(accStore.pn.hrWorkersWrite)) return
    router.push({
      path: `${AppPaths.Hrm}${AppPaths.WorkerProfile}`,
      query: { id: row.worker.uuid }
    })
  }

  // «Rollar» — biriktirish va olib tashlash BITTA modalda (talab bo'yicha).
  // Ruxsat `hr-users-attach-role` — modal `/extra/users/*` endpointlarini
  // chaqiradi («Qo'shimchalar» sahifasi bilan bir xil), backend ham shu slugni
  // tekshiradi. `hr-workers-write` bilan gate qilinsa 403 chiqardi.
  const onWorkerRoles = (row) => {
    if (!accStore.checkAction(accStore.pn.hrUsersAttachRole)) return
    store.rolesWorkerUuid = row.worker?.uuid
    store.rolesVisible = true
  }

  // «Parolni yangilash» — «Qo'shimchalar → Foydalanuvchilar» dagi bilan bir xil
  // modal (`PasswordUpdateModal`). Backend `hr-workers-password` bilan gate qiladi.
  const onUpdatePassword = (row) => {
    if (!accStore.checkAction(accStore.pn.hrWorkersPassword)) return
    store.passwordWorkerUuid = row.worker?.uuid
    store.passwordVisible = true
  }

  const changePage = (v) => {
    store.params.page = v.page
    store.params.per_page = v.per_page
    store._index()
  }

  // Uzun bo'lim/lavozim/tashkilot nomlari ikki qatorgacha ko'rinadi, undan uzuni
  // kesiladi va sichqoncha ustiga kelganda to'liq matn chiqadi (QA-21)
  const TWO_LINES = { lineClamp: 2, tooltip: { style: { maxWidth: '300px' } } }

  const columns = computed(() => [
    {
      key: 'worker',
      title: t('content.worker'),
      minWidth: 280
    },
    {
      key: 'department.name',
      title: t('workerPage.table.department'),
      minWidth: 200,
      ellipsis: TWO_LINES
    },
    {
      key: 'position.name',
      title: t('workerPage.table.position'),
      minWidth: 200,
      ellipsis: TWO_LINES
    },
    {
      key: 'organization.name',
      title: t('workerPage.table.organization'),
      minWidth: 200,
      ellipsis: TWO_LINES
    },
    {
      key: 'group',
      title: t('workerPage.table.groupFull'),
      minWidth: 88,
      align: 'center'
    },
    {
      key: 'rank',
      title: t('workerPage.table.rankFull'),
      minWidth: 88,
      align: 'center'
    },
    {
      key: 'rate',
      title: t('workerPage.table.rateFull'),
      minWidth: 88,
      align: 'center'
    },
    {
      key: 'type.name',
      title: t('workerPage.filter.position_type'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'position_date',
      title: t('workerPage.table.position_date'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'salary',
      title: t('workerPage.table.salary'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.birthday',
      title: t('workerPage.table.birthday'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.pin',
      title: t('createWorkerPage.form.pin'),
      minWidth: 160,
      visible: false
    },
    {
      key: 'worker.sex',
      title: t('createWorkerPage.form.sex'),
      minWidth: 100,
      visible: false
    },
    {
      key: 'worker.marital_status',
      title: t('createWorkerPage.form.marital_status'),
      minWidth: 200,
      ellipsis: {
        tooltip: true
      },
      visible: false
    },
    {
      key: 'worker.work_experience',
      title: t('workerPage.table.workExperience'),
      minWidth: 100,
      visible: false
    },
    {
      key: 'worker.address',
      title: t('createWorkerPage.form.address'),
      minWidth: 260,
      visible: false
    },
    {
      key: 'worker.nationality.name',
      title: t('createWorkerPage.form.nationality_id'),
      minWidth: 100,
      visible: false
    },
    {
      key: 'worker.region.name',
      title: t('createWorkerPage.form.region'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.city.name',
      title: t('createWorkerPage.form.city'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.current_region.name',
      title: t('createWorkerPage.form.currentRegion'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.current_city.name',
      title: t('createWorkerPage.form.currentCity'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.phones',
      title: t('content.phone'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.passport.serial_number',
      title: t('createWorkerPage.form.serial_number'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.passport.from_date',
      title: t('createWorkerPage.form.from_date'),
      minWidth: 140,
      visible: false
    },
    {
      key: 'worker.passport.to_date',
      title: t('createWorkerPage.form.to_date'),
      minWidth: 160,
      visible: false
    },
    {
      key: 'worker.passport.address',
      title: t('createWorkerPage.form.passport_address'),
      minWidth: 260,
      visible: false
    }
  ])

  const actions = computed(() => [
    {
      label: t('content.view'),
      key: Utils.ActionTypes.view,
      icon: UIHelper.renderIcon(EyeIcon),
      action: onPreview
    },
    {
      label: t('content.edit'),
      key: Utils.ActionTypes.edit,
      icon: UIHelper.renderIcon(PenSquareIcon),
      action: onEdit
    },
    {
      label: t('workerRole.attachRole'),
      key: 'worker_roles',
      icon: UIHelper.renderIcon(AwardIcon),
      action: onWorkerRoles,
      disabled: !accStore.checkPermission(accStore.pn.hrUsersAttachRole)
    },
    {
      label: t('workerRole.updatePassword'),
      key: 'update_password',
      icon: UIHelper.renderIcon(LockAltIcon),
      action: onUpdatePassword,
      disabled: !accStore.checkPermission(accStore.pn.hrWorkersPassword)
    }
  ])
</script>

<template>
  <UIWorkerView ref="previewRef" />

  <WorkerRolesModal />

  <PasswordUpdateModal
    v-model:visible="store.passwordVisible"
    :loading="store.passwordLoading"
    @submit="store._updateWorkerPassword"
  />

  <UITable
    permission-prefix="hr-workers"
    :columns="columns"
    :actions="actions"
    :data="store.list"
    :loading="store.loading"
    :page="store.params.page"
    :per-page="store.params.per_page"
    :total="store.totalItems"
    :selectable="exportStore.isExportingResume"
    :selected-keys="exportStore.resumePayload.worker_ids"
    :all-selected="exportStore.resumePayload.all"
    storage-key="hrm-worker"
    @change-page="changePage"
    @toggle-row="exportStore.toggleResumeWorker"
    @toggle-all="exportStore.toggleAll"
  >
    <template #cell-worker="{ row }">
      <UIUser
        @onClickFullName="onPreview(row)"
        :short="false"
        :highlight="store.searchHighlight"
        :data="{
          photo: row?.worker.photo,
          firstName: row?.worker.first_name,
          middleName: row?.worker.middle_name,
          lastName: row?.worker.last_name,
          position: row?.type?.name
        }"
      />
    </template>

    <!-- Qidiruv mosligi sariq bilan (Tashkilotlar kabi) -->
    <template #[`cell-worker.pin`]="{ row }">
      <UIHighlight :text="row?.worker?.pin" :query="maskedQuery(row?.worker?.pin)" />
    </template>

    <template #[`cell-worker.passport.serial_number`]="{ row }">
      <UIHighlight
        :text="row?.worker?.passport?.serial_number"
        :query="maskedQuery(row?.worker?.passport?.serial_number)"
      />
    </template>

    <template #cell-group="{ row }">
      <n-button secondary size="small" circle>{{ row?.group }}</n-button>
    </template>

    <template #cell-rank="{ row }">
      <n-button secondary size="small" circle>{{ row?.rank }}</n-button>
    </template>

    <template #cell-rate="{ row }">
      <n-button secondary size="small" circle>{{ row?.rate }}</n-button>
    </template>

    <template #[`cell-position_date`]="{ row }">
      {{ Utils.timeOnlyDate(row?.position_date) }}
    </template>

    <template #[`cell-salary`]="{ row }">
      {{ Utils.formatNumberToMoney(row?.salary) }}
    </template>

    <template #[`cell-worker.birthday`]="{ row }">
      {{ Utils.timeOnlyDate(row?.worker?.birthday) }}
    </template>

    <template #[`cell-worker.sex`]="{ row }">
      <UIGender :sex="row?.worker?.sex" />
    </template>

    <template #[`cell-worker.marital_status`]="{ row }">
      {{ maritalStatusName(row?.worker?.marital_status) }}
    </template>

    <template #[`cell-worker.phones`]="{ row }">
      <UIPhoneNumber :phone="row?.worker?.phones?.[0]?.phone" />
    </template>

    <template #[`cell-worker.passport.from_date`]="{ row }">
      {{ Utils.timeOnlyDate(row?.worker?.passport?.from_date) }}
    </template>

    <template #[`cell-worker.passport.to_date`]="{ row }">
      {{ Utils.timeOnlyDate(row?.worker?.passport?.to_date) }}
    </template>
  </UITable>
</template>
