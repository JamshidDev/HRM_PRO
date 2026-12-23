<script setup>
  import {
    UIStatus,
    UITable,
    UITableBadgeCell,
    UITableNameCell,
    UIUser,
    UIElectronicNumber
  } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import { useAccountStore, useAdContractStore } from '@/store/modules/index.js'
  import UIHelper from '@/utils/UIHelper.js'
  import Utils from '@/utils/Utils.js'
  import { useNotify } from '@/composables/useNotify'
  import {
    useDocumentDraft,
    isDraftRow,
    onDraftChanged,
    confirmationChip
  } from '@/composables/useDocumentDraft.js'
  import {
    ArrowSyncCheckmark20Filled,
    Delete20Regular,
    DocumentCheckmark24Regular,
    Edit32Regular,
    Eye16Regular,
    ReceiptAdd24Regular
  } from '@vicons/fluent'

  const { t } = i18n.global

  const store = useAdContractStore()
  const accStore = useAccountStore()

  const emits = defineEmits(['openOffice', 'commandEv'])

  const onOpenFile = (v) => {
    emits('openOffice', v)
  }

  const onView = (row) => {
    if (!accStore.checkAction(accStore.pn.hrContractAdditionalRead)) return
    onOpenFile(row.id)
  }

  const notify = useNotify()
  // Tahrir: saqlangan forma tiklanadi; qulflangan bo'lsa sababi ko'rsatiladi.
  const onEdit = (row) => {
    if (!accStore.checkAction(accStore.pn.hrContractAdditionalWrite)) return
    store._openEdit(row.id, (block) => notify.warning(t(`adContractPage.edit.locked.${block}`)))
  }

  const onDelete = (row) => {
    if (!accStore.checkAction(accStore.pn.hrContractAdditionalWrite)) return
    store.elementId = row.id
    store._delete()
  }

  const changePage = (v) => {
    store.params.page = v.page
    store.params.per_page = v.per_page
    store._index()
  }

  const columns = computed(() => [
    {
      key: 'type',
      title: t('contractPage.table.type'),
      minWidth: 200
    },
    {
      key: 'number',
      title: t('contractPage.table.number'),
      width: 120,
      align: 'center'
    },
    {
      key: 'electronic_number',
      title: t('documentSettings.electronicNumber'),
      width: 130
    },
    {
      key: 'worker',
      title: t('contractPage.table.worker'),
      minWidth: 200
    },
    {
      key: 'organization.name',
      title: t('contractPage.table.organization'),
      minWidth: 200
    },
    {
      key: 'command_status',
      title: t('contractPage.table.command'),
      width: 160
    },
    {
      key: 'confirmation',
      title: t('contractPage.table.status'),
      width: 140
    },
    {
      key: 'generate',
      title: t('content.document'),
      width: 120
    },
    {
      key: 'contract_date',
      title: t('contractPage.table.date'),
      width: 120
    }
  ])

  // Qoralama: imzolashga yuborish / qoralamaga olish; tahrir faqat qoralamada.
  const { draftActions } = useDocumentDraft(Utils.documentModels.adContract)
  onDraftChanged(Utils.documentModels.adContract, () => store._index())

  const actions = computed(() => [
    {
      label: t('content.view'),
      key: Utils.ActionTypes.view,
      icon: UIHelper.renderIcon(Eye16Regular),
      action: onView
    },
    ...draftActions(),
    {
      label: t('content.edit'),
      key: Utils.ActionTypes.edit,
      icon: UIHelper.renderIcon(Edit32Regular),
      disabled: (row) =>
        !isDraftRow(row) || !accStore.checkPermission(accStore.pn.hrContractAdditionalWrite),
      action: onEdit
    },
    {
      label: t('content.delete'),
      key: Utils.ActionTypes.delete,
      icon: UIHelper.renderIcon(Delete20Regular),
      action: onDelete
    }
  ])
</script>

<template>
  <UITable
    permission-prefix="hr-contract-additional"
    :columns="columns"
    :actions="actions"
    :data="store.list"
    :loading="store.loading"
    :page="store.params.page"
    :per-page="store.params.per_page"
    :total="store.totalItems"
    storage-key="hrm-ad-contract"
    @change-page="changePage"
  >
    <template #cell-type="{ row }">
      <UITableNameCell
        :name="row?.type?.name"
        :created-at="row.created_at"
        @click="onOpenFile(row.id)"
      />
    </template>

    <template #cell-electronic_number="{ row }">
      <UIElectronicNumber :value="row?.electronic_number" />
    </template>

    <template #cell-number="{ row }">
      <UITableBadgeCell :number="row?.number" type="primary" />
    </template>

    <template #cell-worker="{ row }">
      <UIUser
        :data="{
          photo: row.worker.photo,
          position: row.worker.birthday,
          lastName: row.worker.last_name,
          firstName: row.worker.first_name,
          middleName: row.worker.middle_name
        }"
      />
    </template>

    <template #cell-command_status="{ row }">
      <n-button :type="row?.command_status.id === 1 ? 'primary' : 'default'" size="small">
        <template #icon>
          <ReceiptAdd24Regular v-if="row?.command_status.id === 1" />
          <ArrowSyncCheckmark20Filled v-else-if="row?.command_status.id === 2" />
          <DocumentCheckmark24Regular v-else-if="row?.command_status.id === 3" />
        </template>
        {{ row?.command_status?.name }}
      </n-button>
    </template>

    <template #cell-confirmation="{ row }">
      <UIStatus :status="confirmationChip(row)" :tone="row?.is_cancelled ? 'red' : isDraftRow(row) ? 'neutral' : null" />
    </template>

    <template #cell-generate="{ row }">
      <UIStatus :status="Utils.documentStatus[row?.generate]" />
    </template>

    <template #cell-contract_date="{ row }">
      {{ Utils.timeOnlyDate(row?.contract_date) }}
    </template>
  </UITable>
</template>
