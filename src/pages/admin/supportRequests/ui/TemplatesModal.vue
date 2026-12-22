<script setup>
  import { Add20Regular, Delete20Regular, Edit20Regular } from '@vicons/fluent'
  import { UIDeleteConfirm, UIModal } from '@/components/index.js'
  import { useSupportRequestStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const store = useSupportRequestStore()

  const formRef = ref(null)
  const editing = ref(false)
  const editId = ref(null)
  const form = reactive({ title: '', text: '' })

  const required = (label) => ({
    required: true,
    validator: (_, v) => !!v?.trim() || new Error(t('supportRequestsPage.requiredField', { name: t(label) })),
    trigger: ['input', 'blur']
  })
  const rules = {
    title: required('supportRequestsPage.templateTitle'),
    text: required('supportRequestsPage.templateText')
  }

  const openForm = (item = null) => {
    editId.value = item?.id ?? null
    form.title = item?.title ?? ''
    form.text = item?.text ?? ''
    editing.value = true
  }

  const onSave = async () => {
    try {
      await formRef.value?.validate()
    } catch {
      return
    }
    if (await store._saveTemplate(editId.value, { ...form })) editing.value = false
  }

  const deleteItem = ref(null)
  const deleteVisible = computed({
    get: () => !!deleteItem.value,
    set: (v) => !v && (deleteItem.value = null)
  })
  const onDelete = async () => {
    if (await store._deleteTemplate(deleteItem.value.id)) deleteItem.value = null
  }

  watch(
    () => store.templatesVisible,
    (v) => v && (editing.value = false)
  )
</script>

<template>
  <UIModal
    v-model:visible="store.templatesVisible"
    :width="600"
    :title="$t('supportRequestsPage.templates')"
  >
    <n-form v-if="editing" ref="formRef" class="p-2" :model="form" :rules="rules">
      <n-form-item :label="$t('supportRequestsPage.templateTitle')" path="title">
        <n-input v-model:value="form.title" :maxlength="150" />
      </n-form-item>
      <n-form-item :label="$t('supportRequestsPage.templateText')" path="text">
        <n-input
          v-model:value="form.text"
          type="textarea"
          :maxlength="5000"
          :autosize="{ minRows: 5, maxRows: 14 }"
        />
      </n-form-item>
      <div class="grid grid-cols-2 gap-2">
        <n-button :disabled="store.templateSaving" @click="editing = false">
          {{ $t('content.cancel') }}
        </n-button>
        <n-button type="primary" :loading="store.templateSaving" @click="onSave">
          {{ $t('content.save') }}
        </n-button>
      </div>
    </n-form>

    <div v-else class="flex flex-col gap-3 p-2">
      <n-spin :show="store.templatesLoading">
        <div class="flex max-h-[55vh] min-h-24 flex-col gap-2 overflow-y-auto">
          <span v-if="!store.templates.length" class="py-8 text-center text-sm text-textColor3">
            {{ $t('supportRequestsPage.templatesEmpty') }}
          </span>
          <div
            v-for="item in store.templates"
            :key="item.id"
            class="flex shrink-0 items-start gap-2 rounded-xl border border-surface-line px-3 py-2"
          >
            <div class="min-w-0 flex-1">
              <div class="text-sm font-medium break-words text-textColor1">{{ item.title }}</div>
              <div class="line-clamp-3 text-xs break-words whitespace-pre-wrap text-textColor2">{{ item.text }}</div>
            </div>
            <n-button quaternary circle :aria-label="$t('content.edit')" @click="openForm(item)">
              <template #icon><Edit20Regular /></template>
            </n-button>
            <n-button
              quaternary
              circle
              type="error"
              :aria-label="$t('content.delete')"
              @click="deleteItem = item"
            >
              <template #icon><Delete20Regular /></template>
            </n-button>
          </div>
        </div>
      </n-spin>
      <n-button type="primary" @click="openForm()">
        <template #icon><Add20Regular /></template>
        {{ $t('content.add') }}
      </n-button>
    </div>
  </UIModal>

  <UIDeleteConfirm
    v-model:visible="deleteVisible"
    :title="deleteItem?.title"
    :loading="store.templateDeleting"
    @confirm="onDelete"
  />
</template>
