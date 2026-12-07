<script setup>
  import i18n from '@/i18n/index.js'
  import { validationRules } from '@utils'
  import { useDepartmentStore, useComponentStore } from '@stores'
  import { UIDepartmentSelect, UIMultipleLangItems, UISelect } from '@components'
  import { Info16Regular } from '@vicons/fluent'

  const store = useDepartmentStore()
  const componentStore = useComponentStore()
  const formRef = ref(null)
  // i18n `legacy: true` — `useI18n()` bu yerda ishlamaydi («Not available in legacy mode»)
  const { t } = i18n.global

  const selectedOrg = ref([])
  const structureCheck = ref([])
  const orgItemRef = ref(null)

  // Bo'linma nomi — backend 255 belgidan uzunini 422 bilan qaytaradi
  const NAME_MAX = 255

  // Nomlash yo'riqnomasi (popover): qoidalar va to'liq lavozim misoli.
  const nameHelpRules = [1, 2, 3, 4].map((i) => `departmentPage.form.nameHelpRule${i}`)

  // «Boshqaruv xodimlari» (daraja 1) turidagi bo'linma nomi to'liq lavozimga qo'shilmaydi.
  const CENTER_LEVEL = 1
  const isCenterLevel = computed(() => store.payload.level === CENTER_LEVEL)
  const nameHelpExample = {
    good: "Mulkiy munosabatlar bo'limi",
    bad: "Korporativ boshqarma, mulkiy bo'lim (3 shtat)",
    result: "… Korporativ munosabatlar boshqarmasi Mulkiy munosabatlar bo'limi mutaxassisi"
  }

  // Tashkilot majburiy: tanlanmasa backend bo'linmani bosh tashkilotga («O'zbekiston temir
  // yo'llari» AJ) biriktirib yuboradi (DAS-14220). UISelect Naive input emas — shuning uchun
  // tanlangach xato matnini qo'lda qayta tekshiramiz.
  const orgRule = {
    type: 'number',
    required: true,
    message: t('rules.requiredField'),
    trigger: ['change']
  }

  const onDefaultOrg = (v) => {
    selectedOrg.value = v
    store.payload.organization_id = v[0]?.id ?? null
  }

  // Tahrirlashda tashkilotni almashtirish mumkin (DAS-14221); backend lavozimli bo'limni rad etadi.
  const isEdit = computed(() => !store.visibleType && !store.parentElement)
  const originalOrgId = ref(null)

  const onChangeOrg = (v) => {
    selectedOrg.value = v
    store.payload.organization_id = v[0]?.id ?? null
    orgItemRef.value?.validate({ trigger: 'change' }).catch(() => {})
    if (!isEdit.value) return
    // Ota-bo'lim yangi tashkilotdan bo'lishi shart — eski tanlov tozalanadi.
    if (store.payload.organization_id !== originalOrgId.value) {
      store.showParent = false
      store.payload.parent_id = null
    }
  }

  const initEditOrg = () => {
    const org = store.fixedOrganization
    if (!isEdit.value || !org?.id) return
    originalOrgId.value = org.id
    selectedOrg.value = [org]
    store.payload.organization_id = org.id
    componentStore._structures()
  }

  const resetOrg = () => {
    selectedOrg.value = []
    structureCheck.value = []
    originalOrgId.value = null
  }

  // Bo'limlar sahifasi `store.visible`, Hisobot sahifasi o'z modalini ishlatadi — elementId bo'yicha ham kuzatiladi.
  watch(() => [store.elementId, store.fixedOrganization?.id], initEditOrg, { immediate: true })
  watch(
    () => store.visible,
    (v) => (v ? initEditOrg() : resetOrg())
  )
  onBeforeUnmount(resetOrg)

  const props = defineProps({
    callback: {
      type: Function,
      default: null
    }
  })

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (!error) {
        store.saveLoading = true
        if (store.visibleType) {
          store._create(props.callback)
        } else {
          store._update(props.callback)
        }
      }
    })
  }

  // Tugmalar modal `#footer` da turadi (DepartmentPage.vue, report/ui/DepartmentModal.vue) —
  // saqlashni tashqaridan chaqirish uchun yagona yo'l.
  defineExpose({ submit: onSubmit })
</script>

<template>
  <n-form ref="formRef" :rules="validationRules.common" :model="store.payload">
    <div>
      <div
        v-if="store.parentElement"
        class="w-full text-sm px-2 py-2 border rounded-xl border-surface-line mb-4 flex flex-col cursor-pointer"
      >
        <span class="text-xs text-gray-500">{{ $t(`organizationPage.selectedOrg`) }}</span>
        <span class="text-primary font-bold">{{ store.parentElement?.name }}</span>
      </div>
      <!-- Ichki bo'lim qo'shishda tashkilot ota-bo'limniki bo'lishi shart — tanlab bo'lmaydi -->
      <n-form-item
        v-if="isEdit || (store.visibleType && !store.parentElement && !store.fixedOrganization)"
        ref="orgItemRef"
        :label="$t('content.organization')"
        path="organization_id"
        :rule="orgRule"
      >
        <UISelect
          :multiple="false"
          :options="componentStore.structureList"
          :model-v="selectedOrg"
          :checked-val="structureCheck"
          @updateModel="onChangeOrg"
          @defaultValue="onDefaultOrg"
          @updateCheck="(v) => (structureCheck = v)"
          :loading="componentStore.structureLoading"
          v-model:search="componentStore.structureParams.search"
          @onSearch="componentStore._structures"
        />
      </n-form-item>
      <!-- Hisobot sahifasidan qo'shishda tashkilot sahifadan olinadi — faqat ko'rsatiladi -->
      <n-form-item
        v-else-if="store.fixedOrganization"
        :label="$t('content.organization')"
      >
        <n-input :value="store.fixedOrganization?.name ?? ''" disabled />
      </n-form-item>

      <!-- 2-qator: Bo'lim nomi | Bo'lim turi — yonma-yon (telefonda ustma-ust) -->
      <div class="grid grid-cols-12 gap-x-4">
        <n-form-item
          class="col-span-12 md:col-span-6"
          :label="$t(`departmentPage.form.name`)"
          path="name"
          :rule-path="validationRules.rulesNames.requiredStringField"
        >
          <template #label>
            <span class="inline-flex items-center gap-1">
              {{ $t('departmentPage.form.name') }}
              <n-popover trigger="hover" placement="bottom-start" :delay="100" style="max-width: 360px">
                <template #trigger>
                  <n-icon size="16" class="cursor-help text-primary" :aria-label="$t('departmentPage.form.nameHelpTitle')">
                    <Info16Regular />
                  </n-icon>
                </template>
                <div class="name-help">
                  <div class="name-help__title">{{ $t('departmentPage.form.nameHelpTitle') }}</div>
                  <p class="name-help__muted">{{ $t('departmentPage.form.nameHelpIntro') }}</p>
                  <ol class="name-help__rules">
                    <li v-for="k in nameHelpRules" :key="k">{{ $t(k) }}</li>
                  </ol>
                  <div class="name-help__ex is-good">
                    <span class="name-help__tag">{{ $t('departmentPage.form.nameHelpGood') }}</span>
                    {{ nameHelpExample.good }}
                  </div>
                  <div class="name-help__ex is-bad">
                    <span class="name-help__tag">{{ $t('departmentPage.form.nameHelpBad') }}</span>
                    {{ nameHelpExample.bad }}
                  </div>
                  <div class="name-help__muted mt-2">
                    {{ $t('departmentPage.form.nameHelpResult') }}: <b>{{ nameHelpExample.result }}</b>
                  </div>
                </div>
              </n-popover>
            </span>
          </template>
          <UIMultipleLangItems>
            <template #uz-content>
              <n-input type="text" v-model:value="store.payload.name" :maxlength="NAME_MAX" />
            </template>
            <template #ru-content>
              <n-input class="skip-format" type="text" v-model:value="store.payload.name_ru" :maxlength="NAME_MAX" />
            </template>
            <template #en-content>
              <n-input type="text" v-model:value="store.payload.name_en" :maxlength="NAME_MAX" />
            </template>
          </UIMultipleLangItems>
        </n-form-item>
        <n-form-item
          class="col-span-12 md:col-span-6"
          :label="$t(`departmentPage.form.level`)"
          path="level"
          :rule-path="validationRules.rulesNames.requiredNumberField"
        >
          <n-select
            v-model:value="store.payload.level"
            filterable
            :options="store.levelList"
            label-field="name"
            value-field="id"
            :loading="store.levelLoading"
          />
        </n-form-item>
      </div>
      <div v-if="isCenterLevel" class="center-level-note">
        <n-icon size="16" class="mt-px shrink-0"><Info16Regular /></n-icon>
        <span>{{ $t('departmentPage.form.centerLevelInfo') }}</span>
      </div>
      <template v-if="!Boolean(store.parentElement)">
        <n-checkbox
          class="border border-surface-line w-full px-2 py-1 rounded-lg mb-4"
          v-model:checked="store.showParent"
          >{{ $t(`departmentPage.form.attachmentParent`) }}</n-checkbox
        >
        <template v-if="store.showParent">
          <n-form-item :label="$t(`departmentPage.form.parent_id`)" path="parent_id">
            <UIDepartmentSelect
              v-model="store.payload.parent_id"
              :organization="store.payload.organization_id"
              :exclude-id="store.elementId"
            />
          </n-form-item>
        </template>
      </template>

      <n-form-item :label="$t(`content.comment`)">
        <n-input :rows="2" type="textarea" v-model:value="store.payload.comment" />
      </n-form-item>

      <!-- Backend `city_id` ni majburiy qiladi (422), Tuman esa Viloyatsiz tanlanmaydi —
           shuning uchun ikkalasi ham shu yerda majburiy. Viloyat | Tuman — yonma-yon. -->
      <div class="grid grid-cols-12 gap-x-4">
        <n-form-item
          class="col-span-12 md:col-span-6"
          :label="$t(`departmentPage.form.region`)"
          path="region_id"
          :rule-path="validationRules.rulesNames.requiredNumberField"
        >
          <n-select
            v-model:value="store.payload.region_id"
            @update:value="store.changeRegion"
            filterable
            clearable
            :options="componentStore.regionList"
            label-field="name"
            value-field="id"
            :loading="componentStore.regionLoading"
          />
        </n-form-item>
        <n-form-item
          class="col-span-12 md:col-span-6"
          :label="$t(`departmentPage.form.city`)"
          path="city_id"
          :rule-path="validationRules.rulesNames.requiredNumberField"
        >
          <n-select
            :disabled="!store.payload.region_id"
            v-model:value="store.payload.city_id"
            filterable
            clearable
            :options="store.districtList"
            label-field="name"
            value-field="id"
            :loading="store.districtLoading"
          />
        </n-form-item>
      </div>
    </div>
  </n-form>
</template>

<style scoped>
  .name-help {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
    line-height: 1.45;
  }
  .name-help__title {
    font-weight: 600;
    font-size: 14px;
  }
  .name-help__muted {
    margin: 0;
    color: var(--textColor3);
  }
  .name-help__rules {
    margin: 0;
    padding-left: 18px;
    list-style: decimal;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .name-help__ex {
    padding: 6px 10px;
    border-radius: 8px;
  }
  .name-help__ex.is-good {
    color: #16a34a;
    background: rgba(22, 163, 74, 0.1);
  }
  .name-help__ex.is-bad {
    color: #d92d20;
    background: rgba(217, 45, 32, 0.1);
  }
  .center-level-note {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: -8px 0 16px;
    padding: 8px 12px;
    border-radius: 10px;
    font-size: 13px;
    line-height: 1.4;
    color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 8%, transparent);
  }
  .name-help__tag {
    font-weight: 600;
    margin-right: 6px;
  }
</style>
