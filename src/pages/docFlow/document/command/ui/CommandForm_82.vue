<script setup>
  import { UIDayPicker } from '@/components/index.js'
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import Utils from '@/utils/Utils.js'
  import validationRules from '@/utils/validationRules.js'
  import i18n from '@/i18n/index.js'

  // 82 — Qo'shimcha dam olish kuni (MK 399): kun + erkin «Asos»; oy/yil backendda kundan olinadi.
  const store = useCommandFormStore()
  const formRef = ref(null)

  const onSubmit = async (mainData) => {
    let data = null
    await formRef.value?.validate(async (error) => {
      if (!error) {
        data = {
          ...mainData,
          day_off_date: Utils.timeToZone(store.form_82.day_off_date),
          base: store.form_82.base?.trim()
        }
      } else {
        data = null
      }
    })
    return { data, isValid: Boolean(data) }
  }

  const validateForm = async () => {
    await formRef.value?.validate()
  }

  defineExpose({ onSubmit, validateForm })

  // Hujjat matni doim o'zbekcha — namuna «Asos» uz tilida.
  onMounted(() => {
    if (!store.form_82.base) store.form_82.base = i18n.global.t('commandPage.form_82.base_default', 'uz')
  })
</script>

<template>
  <n-form
    ref="formRef"
    :model="store.form_82"
    :rules="validationRules.form_82"
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-4">
      <n-form-item :label="$t(`commandPage.form_82.day_off_date`)" path="day_off_date">
        <UIDayPicker class="w-full" v-model:value="store.form_82.day_off_date" mode="day" />
      </n-form-item>
    </div>
    <div class="col-span-12">
      <n-form-item :label="$t(`documentPage.command.form.base`)" path="base">
        <n-input
          class="w-full"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 6 }"
          :maxlength="1000"
          v-model:value="store.form_82.base"
        />
      </n-form-item>
    </div>
  </n-form>
</template>
