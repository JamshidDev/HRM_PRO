<script setup>
  import { useRoute } from 'vue-router'
  import {
    useAccountStore,
    useCommandStore,
    useComponentStore,
    useDocxEditorStore,
    usePdfViewerStore
  } from '@/store/modules/index.js'
  import {
    UIOfficeApp,
    UIPageContent,
    UIDocxEditorDrawer
  } from '@/components/index.js'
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

  const docxEditorStore = useDocxEditorStore()
  const pdfViewerStore = usePdfViewerStore()

  // Ko'rish oynasi sarlavhasi: «№45 — Mehnat ta'tilini berish» (raqam bo'lmasa faqat turi).
  // Fayl nomi UUID bo'lgani uchun sarlavha ro'yxatdagi qatordan olinadi (DAS-14196).
  const commandTitle = (row) => {
    const number = row?.command_number ? `№${row.command_number}` : null
    return [number, row?.type?.name].filter(Boolean).join(' — ') || undefined
  }

  const openCommand = (id) => {
    const row = store.list.find((x) => x.id === id)
    officeAppRef.value.openPdf(id, Utils.documentModels.command, undefined, commandTitle(row))
  }

  // Rad etilgan buyruqni qayta kelishuvga yuborish — oyna «Ma'lumotlar» tabida ochiladi.
  const resendCommand = (id) => {
    openCommand(id)
    pdfViewerStore.centerTab = 'data'
  }

  // Tahrirlash v2 (docx-editor.dev) — OnlyOffice oqimiga tegmaydi, yonma-yon.
  const openEditorV2 = (id) => {
    docxEditorStore._open(id, Utils.documentModels.command)
  }

  // Muharrirdagi "Imzolash" — saqlangandan keyin mavjud imzolash oynasini ochadi
  // (imzo PDF ustiga qo'yiladi, E-IMZO oqimi o'sha yerda).
  const onEditorSign = ({ documentId }) => {
    openCommand(documentId)
  }

  // Saqlangach ro'yxatdagi hujjat holati yangilanadi (PDF qayta generatsiya bo'ldi).
  const onEditorSaved = ({ documentId }) => {
    updateDocument({ documentId })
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
    <Table @openOffice="openCommand" @openEditorV2="openEditorV2" @resend="resendCommand" />
    <CommandForm />
    <UIOfficeApp ref="officeAppRef" />
    <UIDocxEditorDrawer @onSign="onEditorSign" @onSaved="onEditorSaved" />
  </UIPageContent>
</template>
