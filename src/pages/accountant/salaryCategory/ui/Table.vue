<script setup>
  import { NoDataPicture, UIMenuButton } from '@/components/index.js'
  import { useAccountStore, useSalaryCategoryStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import SalarySheet from './SalarySheet.vue'

  const store = useSalaryCategoryStore()
  const accStore = useAccountStore()

  const onSelect = (v) => {
    store.elementId = v.data.data.id
    if (v.key === Utils.ActionTypes.edit) {
      for (const key in store.payload) {
        store.payload[key] = v.data.data[key]
      }
      store.visibleType = false
      store.visible = true
    } else if (v.key === Utils.ActionTypes.delete) {
      store._delete()
    }
  }

  // Oy qatorlari: ma'lumoti yo'q oy xira ko'rinadi.
  const rows = computed(() =>
    store.list.map((item, idx) => ({
      id: idx,
      // Oy nomi API'dan kichik harf bilan keladi — holat qatorida ham bosh harf bilan chiqsin.
      label: item.month ? item.month.charAt(0).toUpperCase() + item.month.slice(1) : '',
      data: item.data,
      muted: !item.data,
      item
    }))
  )

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.economistWorkerCategoriesRead)) return
    if (store.list.length === 0) {
      store.resetParams()
      store._index()
    }
  })
</script>

<template>
  <n-spin :show="store.loading">
    <SalarySheet
      v-if="store.list.length > 0"
      :rows="rows"
      :label-title="$t('content.month')"
      :label-width="130"
      with-actions
    >
      <template #actions="{ row }">
        <UIMenuButton v-if="row.data" @selectEv="onSelect" show-edit :data="row.item" />
      </template>
    </SalarySheet>
    <NoDataPicture v-else-if="!store.loading" />
  </n-spin>
</template>
