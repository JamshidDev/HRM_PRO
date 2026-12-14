<script setup>
  import { UITable, UIUser } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import { useAccountStore, useNotificationRecipientStore } from '@/store/modules/index.js'
  import UIHelper from '@/utils/UIHelper.js'
  import Utils from '@/utils/Utils.js'
  import { Delete20Regular, Edit32Regular, Warning16Regular } from '@vicons/fluent'

  const { t } = i18n.global
  const accStore = useAccountStore()
  const store = useNotificationRecipientStore()

  const onEdit = (row) => {
    if (!accStore.checkAction(accStore.pn.hrLeadersWrite)) return
    store.resetForm()
    store.elementId = row.id
    store.editRow = row
    store.payload.types = row.types.map((x) => x.id)
    store.visibleType = false
    store.visible = true
  }

  const onDelete = (row) => {
    if (!accStore.checkAction(accStore.pn.hrLeadersDelete)) return
    store.elementId = row.id
    store._delete()
  }

  const changePage = (v) => {
    store.params.page = v.page
    store.params.per_page = v.per_page
    store._index()
  }

  // Xabar yetib bormaydigan holat — ogohlantirish matni.
  const warning = (row) => {
    if (!row.active) return t('organizationLeaderPage.notification.inactive')
    if (!row.has_account) return t('organizationLeaderPage.notification.noAccount')
    return null
  }

  const columns = computed(() => [
    { key: 'worker', title: t('content.worker'), width: 300, minWidth: 220, maxWidth: 520 },
    { key: 'organization.name', title: t('content.organization'), width: 260 },
    { key: 'types', title: t('organizationLeaderPage.notification.types'), width: 320 }
  ])

  const actions = computed(() => [
    {
      label: t('content.edit'),
      key: Utils.ActionTypes.edit,
      icon: UIHelper.renderIcon(Edit32Regular),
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
    permission-prefix="hr-leaders"
    :columns="columns"
    :actions="actions"
    :data="store.list"
    :loading="store.loading"
    :page="store.params.page"
    :per-page="store.params.per_page"
    :total="store.totalItems"
    storage-key="hrm-notification-recipients-v1"
    @change-page="changePage"
  >
    <template #cell-worker="{ row }">
      <div class="flex items-center gap-2 min-w-0">
        <UIUser
          class="min-w-0"
          :data="{
            photo: row?.worker?.photo,
            lastName: row?.worker?.last_name,
            firstName: row?.worker?.first_name,
            middleName: row?.worker?.middle_name,
            position: row?.post_short_name
          }"
        />
        <n-tooltip v-if="warning(row)">
          <template #trigger>
            <n-icon :component="Warning16Regular" class="text-warning shrink-0" size="18" />
          </template>
          {{ warning(row) }}
        </n-tooltip>
      </div>
    </template>

    <template #cell-types="{ row }">
      <div class="flex flex-wrap gap-1">
        <n-tag v-for="tp in row.types" :key="tp.id" size="small" type="info" :bordered="false">
          {{ tp.name }}
        </n-tag>
      </div>
    </template>
  </UITable>
</template>
