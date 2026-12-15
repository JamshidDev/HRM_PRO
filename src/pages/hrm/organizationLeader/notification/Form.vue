<script setup>
  import validationRules from '@/utils/validationRules.js'
  import Utils from '@/utils/Utils.js'
  import { useComponentStore, useNotificationRecipientStore } from '@/store/modules/index.js'
  import { UISelect } from '@/components/index.js'
  import { NTag } from 'naive-ui'

  const formRef = ref(null)
  const store = useNotificationRecipientStore()
  const componentStore = useComponentStore()

  const editWorker = computed(() => Utils.combineFullName(store.editRow?.worker))

  // Tanlanganlar ham ro'yxatda tursin — qidiruv o'zgarsa nomi yo'qolmasin.
  const workerOptions = computed(() => {
    const ids = new Set(componentStore.workerList.map((w) => w.id))
    return [...store.selectedWorkers.filter((w) => !ids.has(w.id)), ...componentStore.workerList]
  })

  const onWorkersChange = (values, options) => {
    store.payload.worker_position_ids = values
    store.selectedWorkers = (options ?? []).filter(Boolean)
  }

  const changeOrg = (v) => {
    store.payload.organization_id = v ?? []
    store.payload.worker_position_ids = []
    store.selectedWorkers = []
    const orgId = v?.[0]?.id
    if (!orgId) return
    // Umumiy store'da boshqa joydan qolgan qidiruv/bo'lim filtri ro'yxatni toraytirmasin.
    Object.assign(componentStore.workerParams, {
      organization_id: orgId,
      page: 1,
      search: null,
      department_id: null,
      organizations: null
    })
    componentStore._workers()
  }

  const workerRenderLabel = (option) => [
    h('div', { class: 'flex flex-col py-0.5' }, [
      h('div', { class: 'text-sm font-medium text-textColor1' }, option.name),
      h('div', { class: 'text-xs text-textColor3' }, option.position)
    ])
  ]

  // Tegda faqat ism — lavozim ro'yxatda ko'rinadi.
  const workerRenderTag = ({ option, handleClose }) =>
    h(
      NTag,
      { size: 'small', closable: true, onClose: (e) => (e.stopPropagation(), handleClose()) },
      { default: () => option.name }
    )

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (error) return
      if (store.visibleType) store._create()
      else store._update()
    })
  }

  onMounted(() => {
    store._types()
    if (!store.visibleType) return
    if (componentStore.structureParams.search) {
      componentStore.structureParams.search = null
      componentStore._structures()
    } else if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }
  })

  defineExpose({ submit: onSubmit })
</script>

<template>
  <n-form ref="formRef" :model="store.payload" :rules="validationRules.common">
    <div v-if="!store.visibleType && store.editRow" class="mb-4 flex flex-col">
      <span class="text-[15px] font-semibold text-textColor0">{{ editWorker }}</span>
      <span class="text-xs text-textColor3">{{ store.editRow?.organization?.name }}</span>
    </div>

    <n-form-item
      :label="$t('organizationLeaderPage.notification.types')"
      path="types"
      rule-path="requiredMultiSelectField"
    >
      <n-select
        v-model:value="store.payload.types"
        multiple
        :options="store.types"
        label-field="name"
        value-field="id"
        :placeholder="$t('content.choose')"
      />
    </n-form-item>

    <template v-if="store.visibleType">
      <n-form-item
        :label="$t('content.organization')"
        path="organization_id"
        rule-path="requiredMultiSelectField"
      >
        <UISelect
          :options="componentStore.structureList"
          :modelV="store.payload.organization_id"
          :checkedVal="store.structureCheck"
          @updateModel="changeOrg"
          @updateCheck="(v) => (store.structureCheck = v)"
          v-model:search="componentStore.structureParams.search"
          @onSearch="componentStore._structures"
          :loading="componentStore.structureLoading"
          :multiple="false"
          :auto-select="true"
        />
      </n-form-item>

      <n-form-item
        :label="$t('organizationLeaderPage.notification.workers')"
        path="worker_position_ids"
        rule-path="requiredMultiSelectField"
      >
        <n-select
          :disabled="store.payload.organization_id.length === 0"
          :value="store.payload.worker_position_ids"
          multiple
          filterable
          remote
          :placeholder="$t('content.searchWorker')"
          :options="workerOptions"
          label-field="name"
          value-field="id"
          :render-label="workerRenderLabel"
          :render-tag="workerRenderTag"
          :loading="componentStore.workerLoading"
          :reset-menu-on-options-change="false"
          @update:value="onWorkersChange"
          @scroll="componentStore.onScrollWorker"
          @search="componentStore.onSearchWorker"
        />
      </n-form-item>
    </template>
  </n-form>
</template>
