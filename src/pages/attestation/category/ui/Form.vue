<script setup>
  import i18n from '@/i18n/index.js'
  import validationRules from '@/utils/validationRules.js'
  const formRef = ref(null)
  import { useAccountStore, useCategoryStore } from '@/store/modules/index.js'

  const store = useCategoryStore()
  const accStore = useAccountStore()
  // Ruxsatsiz foydalanuvchida scope o'zgarmaydi — to'plam o'z korxonasi uchun.
  const canPublish = computed(() => accStore.checkPermission(accStore.pn.examCategoriesPublic))
  const LANGUAGES = ['uz', 'uz_new', 'uz_kr', 'ru', 'kaa', 'en']
  const languageOptions = LANGUAGES.map((value) => ({
    value,
    label: i18n.global.t(`examLanguages.${value}`)
  }))
  const scopeOptions = [
    { value: 2, label: i18n.global.t('categoryPage.scopeOrganization') },
    { value: 1, label: i18n.global.t('categoryPage.scopePublic') }
  ]

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (!error) {
        store.saveLoading = true
        if (store.visibleType) {
          store._create()
        } else {
          store._update()
        }
      }
    })
  }

  // Saqlash tugmasi modal footer'ida (CategoryPage.vue) turadi.
  defineExpose({ submit: onSubmit })
</script>

<template>
  <n-form ref="formRef" :model="store.payload" :rules="validationRules.common">
    <n-form-item :label="$t(`content.name`)" path="name" rule-path="requiredNameField">
      <n-input
        type="text"
        v-model:value="store.payload.name"
        :placeholder="$t('content.enterField')"
      />
    </n-form-item>
    <n-form-item
      :label="$t('topicDetailsPage.exams.language')"
      path="language"
      rule-path="requiredStringField"
    >
      <n-select
        v-model:value="store.payload.language"
        :options="languageOptions"
        :placeholder="$t('content.choose')"
      />
    </n-form-item>
    <n-form-item :label="$t('categoryPage.scope')" path="scope">
      <n-select
        v-model:value="store.payload.scope"
        :options="scopeOptions"
        :disabled="!canPublish"
      />
    </n-form-item>
  </n-form>
</template>
