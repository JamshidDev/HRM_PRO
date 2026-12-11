<script setup>
  import {
    UIStatus,
    UITable,
    UITableNameCell,
    UIUser,
    UIUserGroup,
    UIElectronicNumber
  } from '@/components/index.js'
  import { useAccountStore, useCommandStore } from '@/store/modules/index.js'
  import {
    Delete20Regular,
    Edit32Regular,
    Eye16Regular,
    DocumentEdit20Regular
  } from '@vicons/fluent'
  import {
    useDocumentDraft,
    isDraftRow,
    onDraftChanged,
    confirmationChip
  } from '@/composables/useDocumentDraft.js'
  import Utils from '@/utils/Utils.js'
  import UIHelper from '@/utils/UIHelper.js'
  import i18n from '@/i18n/index.js'
  import { OWNER_USER_ID } from '@/utils/privileged.js'

  const { t } = i18n.global

  const store = useCommandStore()
  const accStore = useAccountStore()

  const emits = defineEmits(['openOffice', 'openEditorV2'])

  const onOpenFile = (v) => {
    emits('openOffice', v)
  }

  // Tahrirlash v2 — docx-editor.dev muharriri. Tasdiqlangan (SUCCESS) hujjat
  // tahrirlanmaydi; backend ham imzo qo'yilgan bo'lsa rad etadi.
  // Bekor qilingan buyruq DB'da hamon SUCCESS — `is_cancelled` ham tahrirni yopadi.
  const isApproved = (row) => row?.confirmation?.id === 3 || row?.is_cancelled
  const isOwner = computed(() => accStore.account?.id === OWNER_USER_ID)

  const onEditV2 = (row) => {
    if (!accStore.checkAction(accStore.pn.hrCommandsWrite)) return
    emits('openEditorV2', row.id)
  }

  // PDF'ni backend yaratadi; qolgan `${…}` backendda bo'sh satrga aylanadi.
  const onView = (row) => {
    if (!accStore.checkAction(accStore.pn.hrCommandsRead)) return
    onOpenFile(row.id)
  }

  // Qoralama: imzolashga yuborish / qoralamaga olish (rad etilgan ham shu orqali tuzatiladi).
  const { draftActions } = useDocumentDraft(Utils.documentModels.command)
  onDraftChanged(Utils.documentModels.command, () => store._index())

  const onDelete = (row) => {
    if (!accStore.checkAction(accStore.pn.hrCommandsWrite)) return
    store.elementId = row.id
    store._delete()
  }

  /**
   * Maketdagi ism ko'rinishi: familiya + ism/otasining ismi bosh harflari
   * ("Boboqulov J.X"). To'liq ism tooltipda qoladi.
   */
  const shortName = (worker) => {
    const initials = [worker?.first_name, worker?.middle_name]
      .filter(Boolean)
      .map((part) => part[0].toUpperCase())
      .join('.')

    return [worker?.last_name, initials].filter(Boolean).join(' ')
  }

  const changePage = (v) => {
    store.params.page = v.page
    store.params.per_page = v.per_page
    store._index()
  }

  // Sana ustunlari bo'yicha saralash (sahifa 1 dan qayta yuklanadi).
  const onSort = (key) => {
    store._sort(key)
  }

  /**
   * Ustunlar tartibi va kengliklari maketdan (node 2511:18100): № 40,
   * Turi / Xodim / Korxona / Holati / Hujjat — qolgan joyni teng bo'lishadi
   * (~163px), Raqami 90, Sana 100, amallar 50. "Xodim" maketda "Raqami" dan
   * OLDIN turadi.
   */
  const columns = computed(() => [
    {
      key: 'type',
      title: t('content.type'),
      minWidth: 160
    },
    {
      key: 'workers',
      title: t('content.worker'),
      minWidth: 160
    },
    {
      key: 'command_number',
      title: t('confirmation.contract.form.number'),
      width: 90
    },
    {
      key: 'electronic_number',
      title: t('documentSettings.electronicNumber'),
      width: 130
    },
    {
      key: 'organization.name',
      title: t('confirmation.contract.form.organization'),
      minWidth: 160
    },
    {
      key: 'confirmation',
      title: t('content.status'),
      width: 172
    },
    {
      key: 'generate',
      title: t('content.document'),
      width: 120
    },
    {
      key: 'command_date',
      title: t('content.date'),
      width: 100,
      sortable: true
    },
    {
      key: 'created_at',
      title: t('content.createdDate'),
      width: 120,
      sortable: true
    }
  ])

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
      // Eski (ro'yxatga olingan) buyruq tahrirlanmaydi; aniq `disabled` avtomatik ruxsat tekshiruvini almashtiradi.
      // Tahrir faqat qoralamada.
      disabled: (row) =>
        Boolean(row?.is_legacy) ||
        !isDraftRow(row) ||
        !accStore.checkPermission(accStore.pn.hrCommandsWrite)
    },
    {
      label: t('docxEditor.title'),
      key: Utils.ActionTypes.editV2,
      icon: UIHelper.renderIcon(DocumentEdit20Regular),
      disabled: (row) =>
        isApproved(row) ||
        row?.is_legacy ||
        !isDraftRow(row) ||
        !accStore.checkPermission(accStore.pn.hrCommandsWrite),
      action: onEditV2
    },
    {
      label: t('content.delete'),
      key: Utils.ActionTypes.delete,
      icon: UIHelper.renderIcon(Delete20Regular),
      // Tasdiqlangan buyruqni faqat tizim egasi o'chiradi (backend bilan bir xil).
      disabled: (row) =>
        (isApproved(row) && !isOwner.value) ||
        !accStore.checkPermission(accStore.pn.hrCommandsDelete),
      action: onDelete
    }
  ])
</script>

<template>
  <UITable
    permission-prefix="hr-commands"
    :columns="columns"
    :actions="actions"
    :data="store.list"
    :loading="store.loading"
    :page="store.params.page"
    :per-page="store.params.per_page"
    :total="store.totalItems"
    storage-key="hrm-command-v2"
    :sort-by="store.params.sort_by"
    :sort-order="store.params.sort_dir === 'asc' ? 1 : -1"
    @change-page="changePage"
    @sort="onSort"
  >
    <!-- Tur nomi ostida yaratilgan sana — shartnoma/qo'sh.kelishuv/ariza jadvallari bilan bir xil. -->
    <template #cell-type="{ row }">
      <div class="flex items-start gap-2 min-w-0">
        <UITableNameCell
          class="min-w-0"
          :name="row?.type?.name"
          :created-at="row.created_at"
          @click="onOpenFile(row.id)"
        />
      </div>
    </template>

    <!-- Maketda raqam chip'siz, oddiy matn ko'rinishida va chapga tekislangan. -->
    <template #cell-electronic_number="{ row }">
      <UIElectronicNumber :value="row?.electronic_number" />
    </template>

    <template #cell-command_number="{ row }">
      <span class="text-sm leading-5 text-fig-text-secondary">
        {{ row?.command_number }}
      </span>
    </template>

    <template #cell-workers="{ row }">
      <!-- Maketda ism qisqartmasi "Boboqulov J.X" ko'rinishida va ism ostida
           ikkinchi qator yo'q. `UIUser` ning o'z qisqartmasi bo'sh maydonlarda
           "undefined" chiqargani uchun matn `shortName()` da yig'iladi. -->
      <UIUser v-if="row.workers.length === 1" :data="{ photo: row.workers[0].worker?.photo }">
        <template #name>
          <n-tooltip trigger="hover">
            <template #trigger>
              <span class="w-full truncate text-sm leading-5 text-fig-text-primary">
                {{ shortName(row.workers[0].worker) }}
              </span>
            </template>
            <span>{{ Utils.combineFullName(row.workers[0].worker) }}</span>
          </n-tooltip>
        </template>
        <template #position><span></span></template>
      </UIUser>
      <UIUserGroup
        v-else
        class="relative"
        :has-more="row.workers.length > 4 ? row.workers.length - 4 : 0"
        :data="
          row.workers.map((v) => ({
            photo: v?.worker?.photo,
            fullName: [v?.worker?.last_name, v?.worker?.first_name].filter(Boolean).join(' ')
          }))
        "
      />
    </template>

    <template #cell-confirmation="{ row }">
      <!-- UIStatus'ning umumiy ro'yxatida id 6 = «Active» (yashil) — bekor qilingan
           buyruq yashil chiqmasligi uchun rang majburlanadi. -->
      <UIStatus
        :status="confirmationChip(row)"
        fig
        :tone="row?.is_cancelled ? 'red' : row?.is_legacy ? 'brand' : isDraftRow(row) ? 'neutral' : null"
      />
    </template>

    <!-- Maketda tayyor hujjat BREND (ko'k) chipda, semantik yashilda emas —
         "Hujjat" ustuni holat emas, hujjat mavjudligini bildiradi. Qolgan
         holatlar (jarayonda / xato / yaratilmagan) semantik rangda qoladi. -->
    <template #cell-generate="{ row }">
      <UIStatus
        :status="Utils.documentStatus[row?.generate]"
        :tone="row?.generate === 3 ? 'brand' : null"
        fig
      />
    </template>

    <template #cell-command_date="{ row }">
      <span class="text-sm leading-5 text-fig-text-secondary">
        {{ Utils.timeOnlyDate(row?.command_date) }}
      </span>
    </template>

    <template #cell-created_at="{ row }">
      <span class="text-sm leading-5 text-fig-text-secondary">
        {{ Utils.timeOnlyDate(row?.created_at) }}
      </span>
    </template>
  </UITable>
</template>
