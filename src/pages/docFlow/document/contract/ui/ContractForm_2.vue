<script setup>
  import { useContractFormStore } from '../contractFormStore.js'
  import Utils from '@/utils/Utils.js'
  import { UIDayPicker, UISelect, UIFigField } from '@/components/index.js'
  import UIDepartmentSelect from '@/components/ui/UIDepartmentSelect.vue'
  import { useComponentStore } from '@/store/modules/index.js'
  import UIHelper from '@utils/UIHelper.js'

  const store = useContractFormStore()
  const componentStore = useComponentStore()

  // Buyruq bilan ochilgan lavozim profil kartasidan o'zgarmaydi — maydonlar faqat ko'rinadi.
  const locked = computed(
    () => store.staffEdit?.position_editable === false && !store.payload.command_status
  )
  // Eski lavozim shtatda qolmagan — nomi qo'lda yoziladi (faqat profil kartasidan tuzatishda).
  const M = 'workerProfile.position.edit'
  const manual = computed(() => Boolean(store.staffEdit && store.payload.manual_position))
  const needsCurrentDate = computed(() => manual.value && store.staffEdit.needs_current_date)
  const dateDisabled = (ts) =>
    ts > Date.now() || (store.payload.position_date && ts <= store.payload.position_date)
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
    <div class="form-section__head">
      <span class="form-section__title">{{ $t('contractPage.step.stepTwo') }}</span>
      <!-- Faqat profil kartasidan tuzatishda: eski bo'lim/lavozim qo'lda yoziladi. -->
      <n-tooltip v-if="store.staffEdit" placement="bottom-end" :style="{ maxWidth: '320px' }">
        <template #trigger>
          <div
            class="manual-switch"
            :class="locked && 'manual-switch--disabled'"
            @click="!locked && (store.payload.manual_position = !store.payload.manual_position)"
          >
            <n-switch
              v-model:value="store.payload.manual_position"
              :disabled="locked"
              size="small"
              @click.stop
            />
            <span>{{ $t(`${M}.manual`) }}</span>
          </div>
        </template>
        {{ $t(`${M}.manualHint`) }}
      </n-tooltip>
    </div>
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

      <template v-if="manual">
        <div class="fig-grid__full manual-names">
          <UIFigField
            editing
            :label="$t('documentPage.form.department')"
            :path="rule('manual_department_name')"
          >
            <n-input
              v-model:value="store.payload.manual_department_name"
              :disabled="locked"
              :maxlength="255"
            />
          </UIFigField>
          <UIFigField
            editing
            :label="$t('documentPage.form.position')"
            :path="rule('manual_position_name')"
          >
            <n-input
              v-model:value="store.payload.manual_position_name"
              :disabled="locked"
              :maxlength="255"
            />
          </UIFigField>
        </div>
        <div v-if="needsCurrentDate" class="fig-grid__full current-date">
          <div class="current-date__text">
            <span class="current-date__title">{{ $t(`${M}.currentDate`) }}</span>
            <span class="current-date__hint">{{ $t(`${M}.currentDateHint`) }}</span>
          </div>
          <UIFigField editing class="current-date__field" :path="rule('current_position_date')">
            <UIDayPicker
              class="w-full"
              v-model:value="store.payload.current_position_date"
              mode="day"
              :disabled="locked"
              :is-date-disabled="dateDisabled"
            />
          </UIFigField>
        </div>
      </template>

      <UIFigField
        editing
        v-if="!manual"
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

      <UIFigField
        v-if="!manual"
        editing
        :label="$t('documentPage.form.position')"
        :path="rule('department_position_id')"
      >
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

<style lang="scss" scoped>
  .manual-switch {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
    color: var(--fig-text-brand);
  }

  .manual-switch--disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .manual-names {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    column-gap: 11px;
  }

  .current-date {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 24px;
    margin-bottom: 20px;
    padding: 12px;
    border: 1px solid color-mix(in srgb, var(--fig-text-brand) 25%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, var(--fig-text-brand) 7%, transparent);
  }

  .current-date__text {
    display: flex;
    flex: 1 1 280px;
    flex-direction: column;
    gap: 2px;
  }

  .current-date__title {
    font-size: 13px;
    font-weight: 600;
    line-height: 18px;
    color: var(--fig-text-primary);
  }

  .current-date__hint {
    font-size: 12px;
    line-height: 16px;
    color: var(--fig-text-secondary);
  }

  .current-date .current-date__field {
    flex: 0 1 280px;

    // Xato matni chiqmaguncha joy band qilinmaydi — sana qatorda o'rtada turadi.
    :deep(.n-form-item-feedback-wrapper) {
      min-height: 0;
    }
  }
</style>
