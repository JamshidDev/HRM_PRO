<script setup>
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import validationRules from '@/utils/validationRules.js'

  const store = useCommandFormStore()
  const formRef = ref(null)

  // Har bo'sh bo'lmagan qator — alohida xatboshi (raqamni HR o'zi yozadi).
  const toItems = (body) =>
    String(body ?? '')
      .split('\n')
      .map((v) => v.trim())
      .filter(Boolean)

  const onSubmit = async (mainData) => {
    let data = null
    await formRef.value?.validate(async (error) => {
      if (!error) {
        data = {
          ...mainData,
          // Korxona — foydalanuvchining faol korxonasi (backend), xodim va buxgalter yo'q.
          organization_id: undefined,
          finance_id: undefined,
          workers: [],
          worker_position_id: undefined,
          title: String(store.form_90.title ?? '').trim(),
          items: toItems(store.form_90.body)
        }
      }
    })
    return { data, isValid: Boolean(data) }
  }

  const validateForm = async () => {
    await formRef.value?.validate()
  }

  defineExpose({ onSubmit, validateForm })
</script>

<template>
  <n-form
    ref="formRef"
    :model="store.form_90"
    :rules="validationRules.form_90"
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <!-- Erkin buyruq tizimda hech narsani o'zgartirmaydi — mavjud turlar o'rniga ishlatilmasin. -->
    <div class="col-span-12 mb-3">
      <n-alert type="warning" :show-icon="true">
        {{ $t(`commandPage.form_90.warning`) }}
      </n-alert>
    </div>
    <div class="col-span-12">
      <n-form-item :label="$t(`commandPage.form_90.title`)" path="title">
        <n-input
          v-model:value="store.form_90.title"
          type="text"
          maxlength="500"
          show-count
          :placeholder="$t(`commandPage.form_90.titlePlaceholder`)"
        />
      </n-form-item>
    </div>
    <div class="col-span-12">
      <n-form-item :label="$t(`commandPage.form_90.body`)" path="body">
        <n-input
          v-model:value="store.form_90.body"
          type="textarea"
          :autosize="{ minRows: 6, maxRows: 20 }"
        />
      </n-form-item>
    </div>
  </n-form>
</template>
