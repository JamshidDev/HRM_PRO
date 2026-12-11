<script setup>
  import {
    useAccountStore,
    useComponentStore,
    useNotificationRecipientStore
  } from '@/store/modules/index.js'
  import { UIModal, UIPageContent } from '@/components/index.js'
  import Filter from './Filter.vue'
  import Table from './Table.vue'
  import Form from './Form.vue'

  const store = useNotificationRecipientStore()
  const accStore = useAccountStore()
  const componentStore = useComponentStore()
  const formRef = ref(null)
  // Har ochilishda forma qaytadan yaratiladi — eski validatsiya xatolari qolmasin.
  const formKey = ref(0)
  watch(
    () => store.visible,
    (v) => {
      if (v) formKey.value++
    }
  )

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.hrLeadersRead)) return
    store._types()
    store.params.page = 1
    store.params.search = null
    store._index()
  })

  onUnmounted(() => {
    componentStore.clearCache()
  })
</script>

<template>
  <UIPageContent>
    <Filter />
    <Table />
    <UIModal
      v-model:visible="store.visible"
      :title="
        $t(
          store.visibleType
            ? 'organizationLeaderPage.notification.add'
            : 'organizationLeaderPage.notification.edit'
        )
      "
      width="min(640px, calc(100vw - 32px))"
    >
      <Form ref="formRef" :key="formKey" />

      <template #footer>
        <div class="flex justify-end gap-2 px-4 pb-2">
          <n-button type="error" ghost class="w-[130px]" @click="store.visible = false">
            {{ $t('content.cancel') }}
          </n-button>
          <n-button
            type="primary"
            class="w-[130px]"
            :loading="store.saveLoading"
            @click="formRef?.submit()"
          >
            {{ $t('content.save') }}
          </n-button>
        </div>
      </template>
    </UIModal>
  </UIPageContent>
</template>
