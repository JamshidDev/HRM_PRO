<script setup>
  import { useRoute } from 'vue-router'
  import { useAccountStore, useCommandStore, useComponentStore } from '@/store/modules/index.js'
  import { UIOfficeApp, UIPageContent } from '@/components/index.js'
  import Table from './Table.vue'
  import CommandForm from './CommandForm.vue'
  import { UIModal } from '@/components/index.js'
  import Utils from '@/utils/Utils.js'
  import Filter from './ui/Filter.vue'
  import { Events, eventBus } from '@utils'

  const route = useRoute()
  const officeAppRef = ref(null)
  const store = useCommandStore()
  const componentStore = useComponentStore()
  const accStore = useAccountStore()
  const emits = defineEmits(['openOffice'])

  // Ko'rish oynasi sarlavhasi: «№45: Mehnat ta'tilini berish» (raqam bo'lmasa faqat turi).
  // Fayl nomi UUID bo'lgani uchun sarlavha ro'yxatdagi qatordan olinadi (DAS-14196).
  const commandTitle = (row) => {
    const number = row?.command_number ? `№${row.command_number}` : null
    return [number, row?.type?.name].filter(Boolean).join(': ') || undefined
  }

  const openCommand = (id, tab) => {
    const row = store.list.find((x) => x.id === id)
    officeAppRef.value.openPdf(id, Utils.documentModels.command, undefined, commandTitle(row), tab)
  }

  const updateDocument = (v) => {
    const index = store.list.findIndex((x) => x.id === v.documentId)
    if (index === -1) return
    store.list[index].generate = 3
  }

  onMounted(() => {
    eventBus.on(Events.COMMAND_GENERATED, updateDocument)
    if (!accStore.checkAction(accStore.pn.hrCommandsRead)) return
    if (route.query.confirmation) {
      store.params.confirmation = Number(route.query.confirmation)
    }
    store._index()
  })

  onUnmounted(() => {
    eventBus.off(Events.COMMAND_GENERATED, updateDocument)
    componentStore.clearCache()
  })
</script>

<template>
  <UIPageContent>
    <Filter />
    <Table @openOffice="openCommand" />
    <CommandForm />
    <UIOfficeApp ref="officeAppRef" />
  </UIPageContent>
</template>
