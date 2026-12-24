<script setup>
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import { UIDayPicker, SuperSelect, UIDepartmentSelect } from '@/components/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import validationRules from '@/utils/validationRules.js'
  import ApiService from '@/service/ApiService.js'

  // 87 — Amaliy yordam ko'rsatish: bir nechta xodim, bitta yordam oluvchi va muddat.
  const { t } = i18n.global
  const store = useCommandFormStore()
  const componentStore = useComponentStore()
  const formRef = ref(null)

  const supervisors = reactive({ list: [], total: 0, loading: false, search: null, page: 1, reqId: 0 })
  const perPage = 100

  const rules = {
    ...validationRules.form_87,
    to: [
      validationRules.form_87.to,
      {
        type: 'number',
        validator: (_r, v) => !v || !store.form_87.from || v >= store.form_87.from,
        message: t('commandPage.form_87.period_invalid'),
        trigger: ['change', 'blur']
      }
    ]
  }

  // Nazoratchi yordam ko'rsatuvchi xodimlardan biri bo'lolmaydi.
  const supervisorOptions = computed(() => {
    const picked = store.form_87.supervisor_option
    const list = picked ? [picked, ...supervisors.list.filter((v) => v.id !== picked.id)] : supervisors.list
    return list.filter((v) => !store.payload.workers.includes(v.id))
  })

  const loadSupervisors = (infinity = false) => {
    const organizationId = store.workerParams.organization_id
    if (!organizationId) return
    const reqId = ++supervisors.reqId
    supervisors.loading = true
    ApiService.workerService
      ._search({
        params: {
          organization_id: organizationId,
          page: supervisors.page,
          per_page: perPage,
          search: supervisors.search
        }
      })
      .then((res) => {
        if (reqId !== supervisors.reqId) return
        const data = res.data.data.data.map((v) => ({
          id: v.id,
          name: `${v.worker.last_name} ${v.worker.first_name} ${v.worker.middle_name}`,
          position: v.position?.name || v?.post_name,
          photo: v.worker?.photo
        }))
        supervisors.total = res.data.data.total
        supervisors.list = infinity ? [...supervisors.list, ...data] : data
      })
      .finally(() => {
        if (reqId === supervisors.reqId) supervisors.loading = false
      })
  }

  const onSearchSupervisor = (v) => {
    supervisors.page = 1
    supervisors.search = v
    loadSupervisors()
  }
  const onScrollSupervisor = () => {
    supervisors.page += 1
    loadSupervisors(true)
  }
  const onChangeSupervisor = (id) => {
    store.form_87.supervisor_option = supervisorOptions.value.find((v) => v.id === id) ?? null
  }
  const clearSupervisor = () => {
    store.form_87.supervisor_position_id = null
    store.form_87.supervisor_option = null
  }

  watch(
    () => store.workerParams.organization_id,
    (v, old) => {
      if (old !== undefined && v !== old) clearSupervisor()
      supervisors.page = 1
      supervisors.search = null
      loadSupervisors()
    },
    { immediate: true }
  )

  watch(
    () => store.payload.workers.join(','),
    () => {
      if (store.payload.workers.includes(store.form_87.supervisor_position_id)) clearSupervisor()
    }
  )

  const onChangeTargetOrg = () => {
    store.form_87.target_department_id = null
  }
  const toggleManual = () => {
    store.form_87.recipient_manual = !store.form_87.recipient_manual
    formRef.value?.restoreValidation()
  }

  const onSubmit = async (mainData) => {
    let data = null
    const form = store.form_87
    await formRef.value?.validate((error) => {
      if (error) return
      data = {
        ...mainData,
        worker_positions: store.payload.workers.map((id) => ({ id })),
        ...(form.recipient_manual
          ? { help_recipient_name: form.recipient_name?.trim() }
          : {
              target_organization_id: form.target_organization_id,
              target_department_id: form.target_department_id || undefined
            }),
        from: Utils.timeToZone(form.from),
        to: Utils.timeToZone(form.to),
        supervisor_position_id: form.supervisor_position_id,
        basis_document: form.basis_document?.trim(),
        reference_date: Utils.timeToZone(form.reference_date),
        reference_number: form.reference_number?.trim()
      }
    })
    return { data, isValid: Boolean(data) }
  }

  const validateForm = async () => {
    await formRef.value?.validate()
  }

  defineExpose({ onSubmit, validateForm })

  onMounted(() => {
    if (!componentStore.allStructureList.length) componentStore._allStructures()
  })
</script>

<template>
  <n-form
    ref="formRef"
    :model="store.form_87"
    :rules="rules"
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <div v-if="store.form_87.recipient_manual" class="col-span-12">
      <n-form-item :label="$t('commandPage.form_87.recipient_name')" path="recipient_name">
        <n-input
          v-model:value="store.form_87.recipient_name"
          :maxlength="255"
          :placeholder="$t('commandPage.form_87.recipient_name_ph')"
        />
      </n-form-item>
    </div>
    <template v-else>
      <div class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_87.target_organization')" path="target_organization_id">
          <n-tree-select
            v-model:value="store.form_87.target_organization_id"
            :options="componentStore.allStructureList"
            key-field="id"
            label-field="name"
            children-field="children"
            filterable
            :loading="componentStore.allStructureLoading"
            @update:value="onChangeTargetOrg"
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_87.target_department')" path="target_department_id">
          <UIDepartmentSelect
            v-model="store.form_87.target_department_id"
            :organization="store.form_87.target_organization_id"
            source="all"
            :placeholder="$t('commandPage.form_87.target_department_ph')"
          />
        </n-form-item>
      </div>
    </template>
    <div class="col-span-12 mb-3">
      <n-button text type="primary" size="small" @click="toggleManual">
        {{ $t(`commandPage.form_87.${store.form_87.recipient_manual ? 'pick_from_list' : 'write_manually'}`) }}
      </n-button>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t('commandPage.form_87.from')" path="from">
        <UIDayPicker class="w-full" v-model:value="store.form_87.from" mode="day" />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t('commandPage.form_87.to')" path="to">
        <UIDayPicker class="w-full" v-model:value="store.form_87.to" mode="day" />
      </n-form-item>
    </div>
    <div class="col-span-12 @4xl:col-span-6">
      <n-form-item :label="$t('commandPage.form_87.supervisor')" path="supervisor_position_id">
        <SuperSelect
          :disabled="!store.workerParams.organization_id"
          :options="supervisorOptions"
          :loading="supervisors.loading"
          :total-count="supervisors.total"
          :per-page="perPage"
          v-model:value="store.form_87.supervisor_position_id"
          v-model:search="supervisors.search"
          value-field="id"
          @update:value="onChangeSupervisor"
          @onSearch="onSearchSupervisor"
          @onScrollEv="onScrollSupervisor"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @4xl:col-span-6">
      <n-form-item :label="$t('commandPage.form_87.basis_document')" path="basis_document">
        <n-input
          v-model:value="store.form_87.basis_document"
          :maxlength="255"
          :placeholder="$t('commandPage.form_87.basis_document_ph')"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t('commandPage.form_87.reference_date')" path="reference_date">
        <UIDayPicker class="w-full" v-model:value="store.form_87.reference_date" mode="day" />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t('commandPage.form_87.reference_number')" path="reference_number">
        <n-input v-model:value="store.form_87.reference_number" :maxlength="50" />
      </n-form-item>
    </div>
  </n-form>
</template>
