<script setup>
  // «Ochiq davrlar»: eski oyni korxona(lar) yoki barcha uchun switch bilan ochish va yopish.
  import { Add20Filled, Edit32Regular, DocumentBulletList20Regular } from '@vicons/fluent'
  import { useMessage } from 'naive-ui'
  import dayjs from 'dayjs'
  import { UIChip, UIModal, UISelect, UITable, UIProfileButton } from '@/components/index.js'
  import { useAccountStore, useComponentStore } from '@/store/modules/index.js'
  import { confirmDialog } from '@/components/notify/alertDialog.js'
  import UIHelper from '@/utils/UIHelper.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const message = useMessage()
  const accStore = useAccountStore()
  const componentStore = useComponentStore()
  const api = () => $ApiService.documentPeriodUnlockService

  const canWrite = computed(() => accStore.checkPermission(accStore.pn.documentLimitsWrite))
  const MODELS = ['commands', 'contracts', 'contract_additional']
  const modelOptions = computed(() =>
    MODELS.map((m) => ({ value: m, label: t(`documentsMenu.models.${m}`) }))
  )

  const list = ref([])
  const loading = ref(false)
  const togglingId = ref(null)

  const load = async () => {
    loading.value = true
    try {
      list.value = (await api()._list()).data.data ?? []
    } finally {
      loading.value = false
    }
  }

  const fmtMonth = (d) => (d ? dayjs(d).format('MM.YYYY') : '—')
  const fmtTime = (d) => (d ? dayjs(d).format('DD.MM.YYYY HH:mm') : '—')

  const columns = computed(() => [
    { key: 'is_active', title: t('documentsMenu.periods.active'), width: 90, align: 'center' },
    { key: 'from_month', title: t('documentsMenu.periods.fromMonth'), width: 130 },
    { key: 'organizations', title: t('documentsMenu.periods.organizations'), minWidth: 220 },
    { key: 'models', title: t('documentsMenu.periods.models'), minWidth: 200 },
    { key: 'reason', title: t('documentsMenu.periods.reason'), minWidth: 220 },
    {
      key: 'documents_count',
      title: t('documentsMenu.periods.documents'),
      width: 110,
      align: 'center'
    },
    { key: 'author', title: t('documentsMenu.periods.author'), minWidth: 190 }
  ])

  const actions = computed(() => [
    {
      label: t('content.edit'),
      key: 'edit-unlock',
      icon: UIHelper.renderIcon(Edit32Regular),
      visible: () => canWrite.value,
      action: openEdit
    },
    {
      label: t('documentsMenu.periods.documents'),
      key: 'unlock-documents',
      icon: UIHelper.renderIcon(DocumentBulletList20Regular),
      action: openDocuments
    }
  ])

  // Switch: o'chirilganda shu davrda yaratilgan hujjatlar o'z muddatigacha imzolanadi.
  const onToggle = (row, value) => {
    confirmDialog({
      title: value ? t('documentsMenu.periods.openTitle') : t('documentsMenu.periods.closeTitle'),
      message: value ? t('documentsMenu.periods.openText') : t('documentsMenu.periods.closeText'),
      confirmText: t('content.confirm'),
      onConfirm: async () => {
        togglingId.value = row.id
        try {
          await api()._toggle({ id: row.id, is_active: value })
          await load()
        } finally {
          togglingId.value = null
        }
      }
    })
  }

  // Forma
  const showForm = ref(false)
  const saving = ref(false)
  const editId = ref(null)
  const allOrgs = ref(true)
  const formOrgs = ref([])
  const formOrgChecked = ref([])
  const form = ref({ from_month: null, models: [...MODELS], reason: '' })

  const loadStructure = () => {
    if (componentStore.structureList.length === 0) componentStore._structures()
  }

  const openCreate = () => {
    editId.value = null
    allOrgs.value = false
    formOrgs.value = []
    formOrgChecked.value = []
    form.value = {
      from_month: dayjs().subtract(1, 'month').startOf('month').valueOf(),
      models: [...MODELS],
      reason: ''
    }
    loadStructure()
    showForm.value = true
  }

  function openEdit(row) {
    editId.value = row.id
    allOrgs.value = !row.organization_ids?.length
    formOrgs.value = [...(row.organizations ?? [])]
    formOrgChecked.value = formOrgs.value.map((o) => o.id)
    form.value = {
      from_month: dayjs(row.from_month).valueOf(),
      models: [...row.models],
      reason: row.reason
    }
    loadStructure()
    showForm.value = true
  }

  const monthDisabled = (ts) => dayjs(ts).isAfter(dayjs(), 'month')

  const onSubmit = async () => {
    if (!form.value.from_month) return message.error(t('documentsMenu.periods.needMonth'))
    if (!form.value.models.length) return message.error(t('documentsMenu.periods.needModels'))
    if (!allOrgs.value && !formOrgs.value.length)
      return message.error(t('documentsMenu.periods.needOrgs'))
    if ((form.value.reason ?? '').trim().length < 5)
      return message.error(t('documentsMenu.periods.needReason'))
    const data = {
      organization_ids: allOrgs.value ? null : formOrgs.value.map((o) => o.id),
      from_month: dayjs(form.value.from_month).format('YYYY-MM'),
      models: form.value.models,
      reason: form.value.reason.trim()
    }
    saving.value = true
    try {
      if (editId.value) await api()._update({ id: editId.value, data })
      else await api()._create({ data })
      message.success(t('documentsMenu.periods.saved'))
      showForm.value = false
      await load()
    } finally {
      saving.value = false
    }
  }

  // Ruxsat ostida yaratilgan hujjatlar
  const showDocs = ref(false)
  const docs = ref([])
  const docsLoading = ref(false)
  async function openDocuments(row) {
    showDocs.value = true
    docsLoading.value = true
    try {
      docs.value = ((await api()._documents({ id: row.id })).data.data ?? []).map((d) => ({
        ...d,
        key: `${d.model}-${d.id}`
      }))
    } finally {
      docsLoading.value = false
    }
  }
  const docColumns = computed(() => [
    { key: 'model', title: t('documentsMenu.periods.models'), minWidth: 160 },
    { key: 'number', title: '№', width: 110 },
    { key: 'date', title: t('documentsMenu.periods.date'), width: 110 },
    { key: 'organization_name', title: t('documentsMenu.periods.organizations'), minWidth: 220 },
    { key: 'created_at', title: t('documentsMenu.periods.createdAt'), width: 150 }
  ])

  onMounted(load)
</script>

<template>
  <div class="flex flex-col gap-3 flex-1 min-h-0">
    <div class="flex items-center justify-between gap-3">
      <p class="text-xs text-textColor3 max-w-[760px]">{{ $t('documentsMenu.periods.hint') }}</p>
      <UIProfileButton v-if="canWrite" variant="brand" :icon="Add20Filled" @click="openCreate">
        {{ $t('documentsMenu.periods.create') }}
      </UIProfileButton>
    </div>

    <UITable
      :columns="columns"
      :actions="actions"
      :data="list"
      :loading="loading"
      storage-key="admin-document-period-unlocks"
    >
      <template #cell-is_active="{ row }">
        <n-switch
          :value="row.is_active"
          :disabled="!canWrite"
          :loading="togglingId === row.id"
          @update:value="(v) => onToggle(row, v)"
        />
      </template>
      <template #cell-from_month="{ row }">
        <span class="text-sm font-semibold text-textColor0">{{ fmtMonth(row.from_month) }}</span>
        <p class="text-[11px] text-textColor3">{{ $t('documentsMenu.periods.fromHint') }}</p>
      </template>
      <template #cell-organizations="{ row }">
        <UIChip v-if="!row.organization_ids?.length" tone="warning">
          {{ $t('documentsMenu.periods.allOrgs') }}
        </UIChip>
        <div v-else class="flex flex-wrap gap-1">
          <UIChip v-for="o in row.organizations" :key="o.id" compact>{{ o.name }}</UIChip>
        </div>
      </template>
      <template #cell-models="{ row }">
        <div class="flex flex-wrap gap-1">
          <UIChip v-for="m in row.models" :key="m" tone="info" compact>
            {{ $t(`documentsMenu.models.${m}`) }}
          </UIChip>
        </div>
      </template>
      <template #cell-reason="{ row }">
        <span class="text-xs text-textColor1">{{ row.reason }}</span>
      </template>
      <template #cell-author="{ row }">
        <p class="text-xs text-textColor1">
          {{ row.updated_by_name || row.created_by_name || '—' }}
        </p>
        <p class="text-[11px] text-textColor3">
          {{
            row.is_active
              ? $t('documentsMenu.periods.openedAt')
              : $t('documentsMenu.periods.closedAt')
          }}:
          {{ fmtTime(row.is_active ? row.activated_at : row.deactivated_at) }}
        </p>
      </template>
    </UITable>

    <UIModal
      v-model:visible="showForm"
      :title="editId ? $t('documentsMenu.periods.editTitle') : $t('documentsMenu.periods.create')"
      width="560"
    >
      <n-form label-placement="top" class="py-1">
        <div class="grid grid-cols-2 gap-3">
          <n-form-item :label="$t('documentsMenu.periods.fromMonth')" :show-feedback="false">
            <n-date-picker
              v-model:value="form.from_month"
              type="month"
              format="MM.yyyy"
              class="w-full"
              :is-date-disabled="monthDisabled"
            />
          </n-form-item>
          <n-form-item :label="$t('documentsMenu.periods.scope')" :show-feedback="false">
            <n-radio-group v-model:value="allOrgs" class="pt-1.5">
              <n-radio :value="false">{{ $t('documentsMenu.periods.selectedOrgs') }}</n-radio>
              <n-radio :value="true">{{ $t('documentsMenu.periods.allOrgs') }}</n-radio>
            </n-radio-group>
          </n-form-item>
        </div>

        <n-form-item
          v-if="!allOrgs"
          class="!mt-4"
          :label="$t('documentsMenu.periods.organizations')"
          :show-feedback="false"
        >
          <div class="w-full">
            <UISelect
              :options="componentStore.structureList"
              :model-v="formOrgs"
              :checked-val="formOrgChecked"
              :multiple="true"
              :loading="componentStore.structureLoading"
              v-model:search="componentStore.structureParams.search"
              @updateModel="(v) => (formOrgs = v)"
              @updateCheck="(v) => (formOrgChecked = v)"
              @onSearch="componentStore._structures"
            />
          </div>
        </n-form-item>

        <n-form-item
          class="!mt-4"
          :label="$t('documentsMenu.periods.models')"
          :show-feedback="false"
        >
          <n-checkbox-group v-model:value="form.models">
            <div class="flex flex-wrap gap-4">
              <n-checkbox
                v-for="o in modelOptions"
                :key="o.value"
                :value="o.value"
                :label="o.label"
              />
            </div>
          </n-checkbox-group>
        </n-form-item>

        <n-form-item
          class="!mt-4"
          :label="$t('documentsMenu.periods.reason')"
          :show-feedback="false"
        >
          <n-input
            v-model:value="form.reason"
            type="textarea"
            :maxlength="500"
            show-count
            :autosize="{ minRows: 2, maxRows: 4 }"
            :placeholder="$t('documentsMenu.periods.reasonPlaceholder')"
          />
        </n-form-item>
      </n-form>
      <template #footer>
        <div class="grid grid-cols-2 gap-3 pt-2">
          <n-button type="error" ghost :disabled="saving" @click="showForm = false">
            {{ $t('content.cancel') }}
          </n-button>
          <n-button type="primary" :loading="saving" @click="onSubmit">
            {{ $t('content.save') }}
          </n-button>
        </div>
      </template>
    </UIModal>

    <UIModal v-model:visible="showDocs" :title="$t('documentsMenu.periods.documents')" width="860">
      <UITable :columns="docColumns" :data="docs" :loading="docsLoading" auto-height row-key="key">
        <template #cell-model="{ row }">{{ $t(`documentsMenu.models.${row.model}`) }}</template>
        <template #cell-number="{ row }">{{ row.number || row.electronic_number || '—' }}</template>
        <template #cell-date="{ row }">{{
          row.date ? dayjs(row.date).format('DD.MM.YYYY') : '—'
        }}</template>
        <template #cell-created_at="{ row }">{{ fmtTime(row.created_at) }}</template>
      </UITable>
    </UIModal>
  </div>
</template>
