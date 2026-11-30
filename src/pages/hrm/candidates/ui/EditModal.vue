<script setup>
  // Nomzodni tahrirlash: F.I.Sh., JSHSHIR va asosiy telefon — `PATCH /hr/worker-candidates/{id}`.
  import { UIModal } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import { isValidPinfl } from '@/utils/pinfl.js'

  const { t } = i18n.global
  const visible = defineModel('visible', { type: Boolean, default: false })
  const props = defineProps({ row: { type: Object, default: null } })
  const emit = defineEmits(['saved'])

  const formRef = ref(null)
  const formKey = ref(0)
  const saving = ref(false)
  const form = reactive({ last_name: '', first_name: '', middle_name: '', pin: '', phone: '+998' })

  const digits = (v) => String(v ?? '').replace(/\D/g, '')

  // v-mask faqat yozilganda formatlaydi — boshlang'ich qiymat shu yerda mask ko'rinishiga keltiriladi.
  const fill = (src) => {
    form.last_name = src?.last_name ?? ''
    form.first_name = src?.first_name ?? ''
    form.middle_name = src?.middle_name ?? ''
    const n = digits(src?.pin)
    form.pin = [n.slice(0, 4), n.slice(4, 8), n.slice(8, 12), n.slice(12, 14)]
      .filter(Boolean)
      .join('-')
    const p = digits(src?.phone).replace(/^998(?=\d{9}$)/, '')
    const parts = [p.slice(0, 2), p.slice(2, 5), p.slice(5, 7), p.slice(7, 9)].filter(Boolean)
    form.phone = `+998${parts.join('-')}`
  }

  watch(visible, (v) => {
    if (!v || !props.row) return
    formKey.value++
    fill(props.row)
  })

  const required = { required: true, trigger: ['blur', 'input'], message: t('rules.requiredField') }
  const rules = {
    last_name: required,
    first_name: required,
    pin: {
      trigger: ['blur', 'input'],
      validator: (_, v) => {
        if (!digits(v)) return new Error(t('rules.requiredJSHSHIR'))
        if (!isValidPinfl(digits(v))) return new Error(t('rules.unExpectedFormat'))
        return true
      }
    },
    phone: {
      trigger: ['blur', 'input'],
      validator: (_, v) => {
        const p = digits(v).replace(/^998/, '')
        if (!p) return new Error(t('rules.phone'))
        if (p.length !== 9) return new Error(t('rules.unExpectedFormat'))
        return true
      }
    }
  }

  const onSave = () => {
    formRef.value?.validate((errors) => {
      if (errors || !props.row) return
      saving.value = true
      $ApiService.workerService
        ._updateCandidate({
          id: props.row.id,
          data: {
            last_name: form.last_name.trim(),
            first_name: form.first_name.trim(),
            middle_name: form.middle_name?.trim() || null,
            pin: digits(form.pin),
            phone: digits(form.phone).replace(/^998/, '')
          }
        })
        .then(() => {
          emit('saved')
          visible.value = false
        })
        .finally(() => (saving.value = false))
    })
  }
</script>

<template>
  <UIModal
    v-model:visible="visible"
    :title="$t('workerPage.candidates.edit')"
    width="min(700px, calc(100vw - 32px))"
    height="min(85vh, 400px)"
  >
    <n-form :key="formKey" ref="formRef" :model="form" :rules="rules">
      <!-- 1-qator: F.I.Sh. -->
      <div class="grid grid-cols-12 gap-x-4">
        <n-form-item
          class="col-span-12 md:col-span-4"
          :label="$t('createWorkerPage.form.lastName')"
          path="last_name"
        >
          <n-input v-model:value="form.last_name" />
        </n-form-item>
        <n-form-item
          class="col-span-12 md:col-span-4"
          :label="$t('createWorkerPage.form.firstName')"
          path="first_name"
        >
          <n-input v-model:value="form.first_name" />
        </n-form-item>
        <n-form-item
          class="col-span-12 md:col-span-4"
          :label="$t('createWorkerPage.form.middleName')"
          path="middle_name"
        >
          <n-input v-model:value="form.middle_name" />
        </n-form-item>
      </div>
      <!-- 2-qator: JSHSHIR va telefon — yonma-yon -->
      <div class="grid grid-cols-12 gap-x-4">
        <n-form-item
          class="col-span-12 md:col-span-6"
          :label="$t('workerPage.candidates.pin')"
          path="pin"
        >
          <n-input v-model:value="form.pin" v-mask="`####-####-####-##`" />
        </n-form-item>
        <n-form-item
          class="col-span-12 md:col-span-6"
          :label="$t('workerPage.candidates.phone')"
          path="phone"
        >
          <n-input v-model:value="form.phone" v-mask="`+998##-###-##-##`" />
        </n-form-item>
      </div>
    </n-form>

    <template #footer>
      <div class="flex justify-end gap-2 px-4 pb-2">
        <n-button type="error" ghost class="w-[130px]" @click="visible = false">
          {{ $t('content.cancel') }}
        </n-button>
        <n-button type="primary" class="w-[130px]" :loading="saving || undefined" @click="onSave">
          {{ $t('content.save') }}
        </n-button>
      </div>
    </template>
  </UIModal>
</template>
