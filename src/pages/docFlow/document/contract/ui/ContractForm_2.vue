<script setup>
  import { useContractFormStore } from '../contractFormStore.js'
  import Utils from '@/utils/Utils.js'
  import { UISelect, UIFigField } from '@/components/index.js'
  import UIDepartmentSelect from '@/components/ui/UIDepartmentSelect.vue'
  import { useComponentStore } from '@/store/modules/index.js'
  import UIHelper from '@utils/UIHelper.js'

  const store = useContractFormStore()
  const componentStore = useComponentStore()

  // Buyruq bilan ochilgan lavozim profil kartasidan o'zgarmaydi — maydonlar faqat ko'rinadi.
  const locked = computed(
    () => store.staffEdit?.position_editable === false && !store.payload.command_status
  )
  const rule = (path) => (locked.value ? undefined : path)

  const onChangeDepartment = (v) => {
    store.payload.department_id = v
    componentStore.departmentPositionList = []
    store.payload.department_position_id = null
    if (v.length === 0) return
    componentStore._departmentPosition(v[0].id)
  }

  const onChangeStructure = (v) => {
    store.payload.organization_id = v
    store.payload.department_id = []
    componentStore.depParams.search = null

    componentStore.departmentPositionList = []
    store.payload.department_position_id = null

    if (v.length === 0) return
    componentStore.depParams.organizations = v[0].id
  }

  onMounted(() => {
    if (!store.staffEdit) componentStore._structures()
  })
</script>

<template>
  <!-- FXSH (turi 2): tashkilot ham 1-qadamga (ContractForm_1) ko'chirilgan —
       2-qadam FXSH'da bo'sh qoladi. -->
  <section v-if="store.payload.type !== 2" class="form-section">
    <span class="form-section__title">{{ $t('contractPage.step.stepTwo') }}</span>
    <div class="fig-grid">
      <UIFigField
        editing
        class="fig-grid__full"
        :label="$t('documentPage.form.organization')"
        path="organization_id"
      >
        <!-- Ishlab turgan xodimning korxonasi o'zgarmaydi. -->
        <n-input v-if="store.staffEdit" disabled :value="store.payload.organization_id[0]?.name" />
        <UISelect
          v-else
          :multiple="false"
          :auto-select="true"
          :checked-val="store.structureCheck"
          :loading="componentStore.structureLoading"
          :options="componentStore.structureList"
          :model-v="store.payload.organization_id"
          @updateModel="onChangeStructure"
          @updateCheck="(v) => (store.structureCheck = v)"
          @onSearch="componentStore._structures"
          v-model:search="componentStore.structureParams.search"
        />
      </UIFigField>

      <UIFigField
        editing
        class="fig-grid__wide"
        :label="$t('documentPage.form.department')"
        :path="rule('department_id')"
      >
        <!-- own: HRAsistent faqat o'z bo'limlarini ko'radi; HR — butun korxona. -->
        <UIDepartmentSelect
          :disabled="locked"
          :model-value="store.payload.department_id"
          @update:model-value="onChangeDepartment"
          :organization="store.payload.organization_id"
          own
          return-object
        />
      </UIFigField>

      <UIFigField editing :label="$t('documentPage.form.position')" :path="rule('department_position_id')">
        <n-select
          :disabled="locked || !store.payload.department_id.length"
          v-model:value="store.payload.department_position_id"
          filterable
          :options="componentStore.departmentPositionList"
          label-field="name"
          value-field="id"
          :loading="componentStore.departmentPositionLoading"
          :render-tag="UIHelper.selectRender.value"
          :render-label="UIHelper.selectRender.labelColor"
        />
      </UIFigField>

      <UIFigField editing :label="$t('documentPage.form.group')" :path="rule('group')">
        <n-select
          v-model:value="store.payload.group"
          :disabled="locked"
          filterable
          :options="componentStore.groupList"
          label-field="name"
          value-field="id"
          :loading="componentStore.enumLoading"
        />
      </UIFigField>

      <UIFigField editing :label="$t('documentPage.form.rank')" :path="rule('rank')">
        <n-select
          v-model:value="store.payload.rank"
          :disabled="locked"
          filterable
          :options="componentStore.rankList"
          label-field="name"
          value-field="id"
          :loading="componentStore.enumLoading"
          clearable
        />
      </UIFigField>

      <UIFigField
        editing
        :label="$t('documentPage.form.rate')"
        :path="rule(store.payload.position_status && store.payload.type === 2 ? 'rate_no' : 'rate')"
      >
        <n-input-number
          :max="1"
          :min="0.1"
          :step="0.1"
          :show-button="false"
          class="w-full"
          type="text"
          :allow-input="Utils.onlyAllowNumber"
          v-model:value="store.payload.rate"
          :disabled="locked"
        />
      </UIFigField>

      <UIFigField editing :label="$t('documentPage.form.salary')" :path="rule('salary')">
        <n-input
          class="w-full"
          type="text"
          :allow-input="Utils.onlyAllowNumber"
          v-model:value="store.payload.salary"
          :disabled="locked"
        >
          <template #suffix>
            {{ $t('content.sum') }}
          </template>
        </n-input>
      </UIFigField>

      <UIFigField editing :label="$t('documentPage.form.tableNumber')" path="table_number">
        <n-input
          class="w-full"
          type="text"
          :allow-input="Utils.onlyAllowNumber"
          v-model:value="store.payload.table_number"
        />
      </UIFigField>
    </div>
  </section>
</template>
