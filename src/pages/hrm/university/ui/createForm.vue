<script setup>
  import { UIDayPicker } from '@/components/index.js'
  import validationRules from '@/utils/validationRules.js'
  import { CloudLink16Regular } from '@vicons/fluent'
  import { useComponentStore, useUniversityStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import UIHelper from "@utils/UIHelper.js"

  const store = useUniversityStore()
  const componentStore = useComponentStore()
  // Backend `university_degrees` ni bermasa (eski versiya), daraja va diplom raqami ko'rinmaydi va yuborilmaydi
  const hasDegrees = computed(() => componentStore.universityDegrees.length > 0)
  const formRef = ref(null)
  const inputFileRef = ref(null)

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (!error) {
        const formData = new FormData()
        formData.append('uuid', store.uuid)
        formData.append('university_id', store.payload.university_id)
        formData.append('speciality_id', store.payload.speciality_id)
        if (hasDegrees.value) {
          formData.append('degree', store.payload.degree)
          formData.append('number', store.payload.number?.trim() ?? '')
        }
        formData.append('from_date', Utils.timeToZone(store.payload.from_date))
        formData.append('to_date', Utils.timeToZone(store.payload.to_date))

        store.saveLoading = true
        if (store.visibleType) {
          formData.append('file', store.payload.file ?? '')
          store._create(formData)
        } else {
          formData.append('file', store.payload.file?.size ? store.payload.file : '')
          store._update(formData)
        }
      }
    })
  }

  const onUpload = async (v) => {
    store.payload.file = v.target.files[0]
  }
  const onFile = (v) => {
    inputFileRef.value.click()
  }

  onMounted(() => {
    if (!hasDegrees.value && !componentStore.enumLoading) componentStore._enums()
  })

  const onFocusUniversity = () => {
    if (store.visibleType || store.universityList.length > 1) return
    store.payload.university_id = null
    store.universityParam.page = 1
    store._getUniversityList()
  }

  const onFocusSpecial = (v) => {
    if (store.visibleType || store.specialityList.length > 1) return
    store.payload.speciality_id = null
    store.specialParam.page = 1
    store._getSpeciality()
  }
</script>

<template>
  <div style="height: calc(100vh - 120px)" class="overflow-y-auto">
    <n-form :autofocus="false" ref="formRef" :rules="validationRules.common" :model="store.payload">
      <n-form-item
        v-if="hasDegrees"
        :label="$t(`universityPage.form.degree`)"
        path="degree"
        :rule-path="validationRules.rulesNames.requiredNumberField"
      >
        <n-select
          v-model:value="store.payload.degree"
          :options="componentStore.universityDegrees"
          label-field="name"
          value-field="id"
        />
      </n-form-item>
      <n-form-item
        :autofocus="false"
        :label="$t(`universityPage.form.university_id`)"
        path="university_id"
        :rule-path="validationRules.rulesNames.requiredNumberField"
      >
        <n-select
          @click="onFocusUniversity"
          v-model:value="store.payload.university_id"
          filterable
          :filter="() => true"
          clearable
          :options="store.universityList"
          label-field="name"
          value-field="id"
          :loading="store.universityLoading"
          @search="store.onSearchUniversity"
          @scroll="store.onScrollUniversity"
          :reset-menu-on-options-change="false"
          :render-label="UIHelper.selectRender.label"
        />
      </n-form-item>
      <n-form-item
        :label="$t(`universityPage.form.speciality_id`)"
        path="speciality_id"
        :rule-path="validationRules.rulesNames.requiredNumberField"
      >
        <n-select
          @focus="onFocusSpecial"
          v-model:value="store.payload.speciality_id"
          filterable
          :filter="() => true"
          :options="store.specialityList"
          label-field="name"
          value-field="id"
          clearable
          :loading="store.specialityLoading"
          @search="store.onSearchSpecial"
          @scroll="store.onScrollSpecial"
          :reset-menu-on-options-change="false"
          :render-label="UIHelper.selectRender.label"
        />
      </n-form-item>
      <n-form-item
        :label="$t(`universityPage.form.from_date`)"
        path="from_date"
        :rule-path="validationRules.rulesNames.requiredDateTimeField"
      >
        <UIDayPicker
          class="w-full"
          v-model:value="store.payload.from_date"
          mode="day"
        />
      </n-form-item>
      <n-form-item
        :label="$t(`universityPage.form.to_date`)"
        path="to_date"
        :rule-path="validationRules.rulesNames.requiredDateTimeField"
      >
        <UIDayPicker
          class="w-full"
          v-model:value="store.payload.to_date"
          mode="day"
        />
      </n-form-item>
      <!-- Eski diplom raqamida kirill harfi bo'lishi mumkin -->
      <n-form-item v-if="hasDegrees" :label="$t(`universityPage.form.number`)" path="number">
        <n-input v-model:value="store.payload.number" class="skip-format" :maxlength="20" clearable />
      </n-form-item>
      <n-form-item :label="$t(`content.file`)" path="file">
        <n-button @click="onFile" style="width: 100%">
          <template #icon>
            <CloudLink16Regular />
          </template>
          {{
            store.payload.file?.name
              ? store.payload.file?.size
                ? store.payload.file?.name
                : Utils.fileNameFromUrl(store.payload.file?.name)
              : $t('universityPage.form.file')
          }}
        </n-button>
        <input @change="onUpload" type="file" v-show="false" ref="inputFileRef" />
      </n-form-item>
    </n-form>
  </div>
  <div class="grid grid-cols-2 gap-2">
    <n-button @click="store.openVisible(false)" type="error" ghost>
      {{ $t('content.cancel') }}
    </n-button>
    <n-button @click="onSubmit" :loading="store.saveLoading" type="primary">
      {{ $t('content.save') }}
    </n-button>
  </div>
</template>

<style scoped></style>
