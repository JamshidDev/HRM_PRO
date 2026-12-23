<script setup>
  import dayjs from 'dayjs'
  import {
    ArrowSyncCircle16Filled,
    Dismiss20Regular,
    DismissCircle20Filled,
    LockClosed20Filled,
    Signature16Filled,
    Dismiss16Filled,
    DismissCircle16Filled,
    ArrowReply16Filled,
    DocumentEdit16Filled,
    Send16Filled,
    PeopleEdit20Filled,
    PeopleAdd16Filled,
    Attach20Regular,
    People20Regular,
    LockClosed20Regular,
  } from '@vicons/fluent'
  import { useMediaQuery } from '@vueuse/core'
  import { useAppBreakpoints } from '@/composables/useBreakpoint.js'
  import { UIUser, UILottieReader, UISegmentTabs } from '@/components/index.js'
  import { confirmDialog } from '@/components/notify/alertDialog.js'
  // Holat kartasi ikonkalari
  import {
    Clock16Filled,
    ClockAlarm16Filled,
    CheckmarkLock16Filled,
    DocumentCheckmark20Filled,
    Eye16Filled,
    CheckmarkCircle20Filled
  } from '@vicons/fluent'
  import icons from '@/assets/icons'
  import CommandDataTab from '@/pages/docFlow/document/command/CommandDataTab.vue'
  import LegacyCommandDataTab from '@/pages/docFlow/document/command/LegacyCommandDataTab.vue'
  import DocumentFormDataTab from '@/pages/docFlow/document/DocumentFormDataTab.vue'
  import AttachmentPreview from './ui/AttachmentPreview.vue'
  import PdfFileIcon from '@/assets/icons/pdfFileIcon.svg'
  import WordFileIcon from '@/assets/icons/wordFileIcon.svg'
  import PrintFileIcon from '@/assets/icons/printFileIcon.svg'
  import { useDocumentDraft, isDraftDoc as isDraftFlowDoc } from '@/composables/useDocumentDraft.js'
  import {
    ArrowDownload20Regular,
    ChevronDown16Regular,
    Edit20Regular
  } from '@vicons/fluent'
  import { NIcon } from 'naive-ui'
  import FileContractIcon from '@/assets/icons/fileContractIcon.svg'
  import generateFile from '@/assets/json/generateFile.json'
  import {
    usePdfViewerStore,
    useSignatureStore,
    useApplicationStore,
    useDocumentRouteStore,
    useAccountStore
  } from '@/store/modules/index.js'
  import { useNotify } from '@/composables/useNotify'
  import i18n from '@/i18n/index.js'
  import { QR_PLACEMENT_ENABLED } from '@/store/modules/app/pdfViewerStore.js'
  const { t } = i18n.global
  import ConfirmationList from './ui/ConfirmationList.vue'
  import { buildApprovalHistory, lastActionDate } from './utils/approvalHistory.js'
  import LeftContent from './ui/LeftContent.vue'
  import DrawerSkeleton from './ui/DrawerSkeleton.vue'
  import ConfirmSignatureModal from './ui/ConfirmSignatureModal.vue'
  import DisagreedSignersModal from './ui/DisagreedSignersModal.vue'
  import Utils from '../../utils/Utils.js'
  import { useRoute } from 'vue-router'
  import PdfViewer from '@/components/pdfSignature/PdfViewer.vue'
  import ConformAndRejectModal from '@/components/pdfSignature/ui/ConformAndRejectModal.vue'
  import ReturnApplicationModal from '@/components/pdfSignature/ui/ReturnApplicationModal.vue'
  import DocumentFileModal from '@/components/pdfSignature/ui/DocumentFileModal.vue'
  import ForwardApplicationModal from '@/components/pdfSignature/ui/ForwardApplicationModal.vue'
  const pdfViewerRef = ref(null)

  const route = useRoute()
  const emits = defineEmits([
    'onClose',
    'onEdit',
    'signatureEv',
    'onUpdate',
    'onIntervalUpdate',
    'onCancelInterval'
  ])

  const store = usePdfViewerStore()
  // Hujjat holati (6 qoralama, 1/2 jarayonda, 3 tasdiqlangan, 4 rad etilgan, 7 muammoli)
  const docStatusId = computed(() => store.document?.document?.confirmation?.id)
  const accountStore = useAccountStore()
  const signatureStore = useSignatureStore()
  const applicationStore = useApplicationStore()
  const documentRouteStore = useDocumentRouteStore()
  const notify = useNotify()

  const confirmSignatureVisible = ref(false)
  const disagreedVisible = ref(false)

  // Yon panellar: o'ng (kelishuvchilar) `lg` dan, chap (biriktirilgan hujjatlar) 1200px dan
  // joyida turadi. Undan tor ekranda markaz siqilmasin — panel header tugmasi orqali
  // yon drawer'da ochiladi (aks holda mobil'da ularga umuman kirib bo'lmasdi).
  const { isDesktop: showRightInline } = useAppBreakpoints()
  // 1200px — chap panel joyida turadigan va header tugmalari matnli bo'ladigan chegara.
  const isWide = useMediaQuery('(min-width: 1200px)')
  const showLeftInline = isWide
  const leftPanelVisible = ref(false)
  const rightPanelVisible = ref(false)
  watch(showLeftInline, (v) => v && (leftPanelVisible.value = false))
  watch(showRightInline, (v) => v && (rightPanelVisible.value = false))
  // Faylni ko'rish uchun tanlanganda drawer yopiladi — preview uning ostida qolmasin.
  watch(
    () => store.previewFile,
    (v) => v && (leftPanelVisible.value = false)
  )
  const signatureInfoVisible = ref(false)
  const resendActionsVisible = ref(false)

  const isSigned = computed(() => store.document?.document?.confirmation?.id === 3)
  const isRejected = computed(() => store.document?.document?.confirmation?.id === 4)
  // Rad etish: backend `document.rejection` (sabab, kim, qachon); eski maydonlar zaxira.
  const rejection = computed(() => store.document?.document?.rejection || null)
  const rejectReason = computed(() => {
    return (
      rejection.value?.reason ||
      store.document?.document?.comment ||
      store.confirmations?.find((v) => v.status?.id === 4)?.comment ||
      null
    )
  })
  const rejectedBy = computed(() => {
    const b = rejection.value?.by
    return b ? [b.last_name, b.first_name].filter(Boolean).join(' ') : null
  })
  const hasDocumentFile = computed(() => !!store.pdfUrl)

  // Buyruq, shartnoma va qo'shimcha kelishuvda header markazida tablar: «Hujjat» va «Ma'lumotlar» (forma).
  const isCommand = computed(() => store.model === Utils.documentModels.command)
  const dataTabKind = computed(
    () =>
      ({
        [Utils.documentModels.contract]: 'contract',
        [Utils.documentModels.adContract]: 'adContract'
      })[store.model] ?? null
  )
  // «Mening hujjatlarim» — faqat ko'rish va imzolash; tahrir va «Ma'lumotlar» faqat Kadrlar boshqaruvida.
  const isMyDocs = computed(() => route.path.startsWith('/docflow'))
  const hasDataTab = computed(() => !isMyDocs.value && (isCommand.value || !!dataTabKind.value))
  // «Ma'lumotlar» faqat HR (o'qish ruxsati) uchun — imzolovchida qulf, forma so'ralmaydi.
  const DATA_READ = {
    [Utils.documentModels.command]: accountStore.pn.hrCommandsRead,
    [Utils.documentModels.contract]: accountStore.pn.hrContractsRead,
    [Utils.documentModels.adContract]: accountStore.pn.hrContractAdditionalRead
  }
  const canViewData = computed(
    () => !isMyDocs.value && accountStore.checkPermission(DATA_READ[store.model])
  )
  const activeTab = computed({
    get: () => (canViewData.value ? store.centerTab : 'document'),
    set: (v) => (store.centerTab = v)
  })
  // «Ma'lumotlar»ga o'tishda chapga, «Hujjat»ga qaytishda o'ngga suriladi.
  const tabTransition = computed(() =>
    activeTab.value === 'data' ? 'tab-slide-left' : 'tab-slide-right'
  )
  const tabs = computed(() => [
    { id: 'document', name: t('documentPage.command.dataTab.tabDocument') },
    {
      id: 'data',
      name: t('documentPage.command.dataTab.tabData'),
      icon: canViewData.value ? undefined : LockClosed20Regular,
      disabled: !canViewData.value
    }
  ])

  // Qayta rasmiylashtirilgach — hujjat yangi PDF bilan qayta ochiladi.
  const onDataSaved = () => {
    activeTab.value = 'document'
    getDocument(store.document_id, store.model)
  }

  // Joriy foydalanuvchining hujjatga nisbatan holati: imzolashi mumkin / imzolagan /
  // rad etgan / hujjat unga imzolashga kelmagan.
  const selfConfirmation = computed(() =>
    store.confirmations?.find((v) => v.worker?.id === accountStore.account?.worker?.id)
  )
  // Ro'yxatdan o'tkazilgan (qog'ozdagi) buyruq — tizimda imzolanmagan.
  const isLegacyDoc = computed(() => !!store.document?.document?.is_legacy)
  // Joriy foydalanuvchining shu hujjatdagi qatori turi (w — hujjat xodimi).
  const mineType = computed(() =>
    store.confirmations?.find((c) => c.id === store.signatureId)?.type
  )
  const signState = computed(() => {
    if (isLegacyDoc.value) return 'registered'
    // Qoralamada HR kelishuvchi bo'lsa ham avval yuboradi, imzolash keyin.
    if (isDraftDoc.value && isDocManager.value) return 'manage'
    // Xodim (`w`) bildirgi/moddiy javobgarlikni rahbar tasdiqlagach imzolaydi — backend flagi hal qiladi.
    // Muddati o'tgan hujjatda imzo ham, rad etish ham yo'q (backend) — faqat holat ko'rsatiladi.
    const expired = docStatusId.value === 7
    if (!expired && store.permissions?.canSignature && (!isSigned.value || mineType.value === 'w')) return 'sign'
    if (selfConfirmation.value?.status?.id === 3) return 'signed'
    if (selfConfirmation.value?.status?.id === 4) return 'rejected'
    // Navbat hali kelmagan (rahbar — kelishuvchilarni, kelishuvchi — oldingilarni kutadi).
    if (!expired && store.permissions?.turnWaiting) return 'waiting'
    // HR (marshrutni boshqaradi, imzolovchi emas) — hujjat jarayoni holati.
    if (isDocManager.value && (expired || !selfConfirmation.value || selfConfirmation.value.type === 'r')) return 'manage'
    return 'none'
  })

  // Hujjat korxonasining HR'i (yozish ruxsati) — tasdiqlangan hujjatda ham holat kartasi.
  const isDocManager = computed(
    () =>
      isRouteDoc.value &&
      accountStore.checkPermission(ROUTE_WRITE[store.model]) &&
      (accountStore.checkPermission(accountStore.pn.systemAdmin) ||
        accountStore.account?.organization?.id === store.document?.document?.organization_id)
  )
  // HR kartasi: kelishuvchi + rahbar bo'yicha holat (xodim va tanishuvchi sanalmaydi).
  const routeProgress = computed(() => {
    const rows = (store.confirmations || []).filter((c) => c.type === 's' || c.type === 'd')
    return {
      n: rows.filter((c) => c.status?.id === 3).length,
      t: rows.length,
      sub: rows.some((c) => c.type === 's' && c.status?.id !== 3)
        ? 'documentPage.signature.approval.manage.waitSigners'
        : 'documentPage.signature.approval.manage.waitDirector'
    }
  })
  // Kim va qachon — «Familiya Ism · DD.MM.YYYY HH:mm».
  const whoWhen = (who, at) =>
    [
      [who?.last_name, who?.first_name].filter(Boolean).join(' '),
      at && dayjs(at).format('DD.MM.YYYY HH:mm')
    ]
      .filter(Boolean)
      .join(' · ')
  // Tasdiqlangan hujjat: rahbar va tasdiqlagan vaqti (tarix bo'lmasa umumiy izoh).
  const approvedMeta = computed(() => {
    const d = store.confirmations?.find((c) => c.type === 'd' && c.status?.id === 3)
    const at = d && lastActionDate(buildApprovalHistory([d]).bySigner[0])
    return {
      icon: icons.figBadgeCheck,
      label: `documentPage.signature.approval.card.${isApplication.value ? 'titleApprovedApp' : 'titleApproved'}`,
      sub: 'documentPage.signature.approval.card.approvedSub',
      subText: at ? whoWhen(d.worker, at) : null,
      text: 'text-fig-chip-green-text'
    }
  })
  const manageMeta = computed(() => {
    const docStatus = docStatusId.value
    const { n, t: total, sub: waitSub } = routeProgress.value
    // Qoralama: HR tasdiqlab kelishuvga yubormaguncha imzolovchilar ko'rmaydi.
    if (docStatus === 6 && draftModel.value)
      return {
        icon: DocumentEdit16Filled,
        label: 'documentPage.signature.approval.card.titleDraft',
        sub: 'documentPage.signature.approval.card.draftSub',
        // Jadvaldagi «Qoralama» chipi bilan bir rang (UIChip neutral) — ikonka ham, pastki chiziq ham
        text: 'text-fig-text-tertiary',
        // Pastki chiziq yengil kulrang — to'q kulrang chiziq karta ostidagi qora soya kabi ko'rinardi
        strip: 'text-surface-line'
      }
    if (docStatus === 3) return approvedMeta.value
    if (docStatus === 4)
      return {
        icon: icons.figFileReject,
        label: isClosedDoc.value ? 'documentPage.signature.approval.card.titleClosed' : 'documentPage.signature.approval.card.rejectedOther',
        sub: isClosedDoc.value
          ? 'documentPage.signature.approval.card.closedSub'
          : 'documentPage.signature.approval.card.rejectedSubNoDraft',
        text: 'text-fig-text-red'
      }
    if (docStatus === 7)
      return {
        icon: ClockAlarm16Filled,
        label: 'documentPage.signature.approval.card.titleProblem',
        sub: canReturnDraft.value ? 'documentPage.signature.approval.card.problemSub' : null,
        args: { n, t: total },
        text: 'text-fig-orange'
      }
    return {
      icon: Clock16Filled,
      label: total
        ? 'documentPage.signature.approval.card.titleInProgress'
        : 'documentPage.signature.approval.card.titleInProgressPlain',
      args: { n, t: total },
      sub: waitSub,
      text: 'text-fig-orange'
    }
  })
  // Rahbar imzolaguncha o'z qarorini bekor qilish (buyruq kelishuvchisi/xodimi).
  const canCancelDecision = computed(
    () =>
      !!store.permissions?.canCancel &&
      ['signed', 'rejected'].includes(signState.value)
  )
  // Hujjat tasdiqlangan — o'z qarori qotgan (ikonka ichida qulf).
  const decisionLocked = computed(
    () =>
      docStatusId.value === 3 &&
      ['signed', 'rejected'].includes(signState.value)
  )
  const stateIcon = computed(() => {
    if (!decisionLocked.value) return signStateMeta.value.icon
    return signState.value === 'signed' ? CheckmarkLock16Filled : LockClosed20Filled
  })
  const cancelLoading = ref(false)
  // «Qarorni bekor qilish» — umumiy $Alert tasdiq oynasi orqali (n-popconfirm o'rniga)
  const askCancelDecision = () =>
    confirmDialog({
      type: 'confirm',
      message: t(
        signState.value === 'rejected'
          ? 'documentPage.signature.decision.confirmRejected'
          : 'documentPage.signature.decision.confirmSigned'
      ),
      confirmText: t('documentPage.signature.decision.confirmYes'),
      cancelText: t('documentPage.signature.decision.confirmNo'),
      onConfirm: onCancelDecision
    })
  const onCancelDecision = () => {
    cancelLoading.value = true
    return $ApiService.documentService
      ._cancelDecision({
        data: { model: store.model, confirmation_id: store.signatureId },
        silentSuccess: true
      })
      .then(() => {
        notify.success(t('documentPage.signature.decision.cancelled'))
        getDocument(store.document_id, store.model)
        emits('signatureEv')
      })
      .finally(() => {
        cancelLoading.value = false
      })
  }

  // O'z harakati vaqti (imzolagan / rad etgan) — backend tarixidan.
  const selfActedAt = computed(() => {
    if (!selfConfirmation.value) return null
    const [events] = buildApprovalHistory([selfConfirmation.value]).bySigner
    return lastActionDate(events)
  })

  // Imzolovchi bo'lmagan / navbat kutayotganlar uchun hujjat holatiga qarab matn (DAS-19178 matritsasi)
  const otherMeta = computed(() => {
    const docStatus = docStatusId.value
    const neutral = { text: 'text-fig-chip-indigo-text' }
    if (selfConfirmation.value?.type === 'r')
      return { ...neutral, icon: Eye16Filled, label: 'documentPage.signature.approval.card.viewerTitle', sub: 'documentPage.signature.approval.card.viewerSub' }
    if (docStatus === 6)
      return { icon: DocumentEdit16Filled, label: 'documentPage.signature.approval.card.titleDraft', sub: 'documentPage.signature.approval.card.draftOtherSub', text: 'text-fig-text-tertiary', strip: 'text-surface-line' }
    if (docStatus === 3) return approvedMeta.value
    if (docStatus === 4)
      return {
        icon: icons.figFileReject,
        label: isClosedDoc.value ? 'documentPage.signature.approval.card.titleClosed' : 'documentPage.signature.approval.card.rejectedOther',
        sub: isClosedDoc.value ? 'documentPage.signature.approval.card.closedOtherSub' : 'documentPage.signature.approval.card.rejectedOtherSub',
        text: 'text-fig-text-red'
      }
    if (docStatus === 7)
      return {
        icon: ClockAlarm16Filled,
        label: 'documentPage.signature.approval.card.titleProblem',
        sub: 'documentPage.signature.approval.card.problemOtherSub',
        text: 'text-fig-orange'
      }
    return null
  })
  // Imzolash navbati izohi — rolga va hujjat holatiga qarab (DAS-19178)
  const signAfterApproved = computed(() => docStatusId.value === 3 && mineType.value === 'w')
  const signTurnSub = computed(() => {
    if (signAfterApproved.value) return 'documentPage.signature.approval.card.signApproved'
    if (mineType.value === 'd') return 'documentPage.signature.approval.card.signDirector'
    if (mineType.value === 'w') return 'documentPage.signature.approval.card.signWorker'
    return 'documentPage.signature.approval.yourTurnSub'
  })
  // O'z qarori: tasdiqlangan hujjatda qotgan, aks holda bekor qilish mumkinligi aytiladi
  const signedSub = computed(() => {
    if (decisionLocked.value) return 'documentPage.signature.approval.card.lockedSub'
    // Hujjat rad etilgan — sarlavha «Hujjat rad etildi», izohda o'z imzosi eslatiladi
    return docStatusId.value === 4 ? 'documentPage.signature.approval.youSigned' : null
  })

  const signStateMeta = computed(() =>
    signState.value === 'manage'
      ? manageMeta.value
      : signState.value === 'none' && otherMeta.value
        ? otherMeta.value
        : ({
        signed: {
          icon: docStatusId.value === 4 ? icons.figFileReject : CheckmarkCircle20Filled,
          label:
            docStatusId.value === 4
              ? 'documentPage.signature.approval.card.rejectedOther'
              : 'documentPage.signature.approval.youSigned',
          sub: signedSub.value,
          text: docStatusId.value === 4 ? 'text-fig-text-red' : 'text-fig-chip-green-text'
        },
        rejected: {
          icon: DismissCircle20Filled,
          label: 'documentPage.signature.approval.youRejected',
          sub: decisionLocked.value
            ? 'documentPage.signature.approval.card.lockedSub'
            : isClosedDoc.value
              ? 'documentPage.signature.approval.card.closedOtherSub'
              : null,
          text: 'text-fig-text-red'
        },
        registered: {
          icon: DocumentCheckmark20Filled,
          label: 'documentPage.signature.approval.card.registeredTitle',
          sub: 'documentPage.signature.approval.card.registeredSub',
          text: 'text-fig-chip-brand-text'
        },
        waiting: {
          icon: Clock16Filled,
          label: 'documentPage.signature.approval.card.waitTitle',
          sub: mineType.value === 'd' ? 'documentPage.signature.approval.card.waitDirector' : 'documentPage.signature.approval.card.waitSigner',
          text: 'text-fig-orange'
        },
        none: {
          icon: Eye16Filled,
          label: 'documentPage.signature.approval.notForYou',
          sub: 'documentPage.signature.approval.notForYouSub',
          text: 'text-fig-chip-indigo-text'
        }
      })[signState.value]
  )

  // Rad etilgan ariza — pastdagi qotgan panelda sabab va keyingi qadam (kim/qachon tarixda).
  const docRejectedPanel = computed(() => isApplication.value && isRejected.value)
  const isClosedDoc = computed(() => !!store.document?.document?.closed)
  // Yopilgan arizada keyingi qadam yo'q — sabab va kim/qachon yetarli.
  const rejectedHint = computed(() => {
    if (isClosedDoc.value) return null
    return `documentPage.signature.rejectedPanel.hint${rejectedOwner.value ? 'Owner' : 'Other'}Pending`
  })
  // Ariza egasiga — «Arizangiz rad etildi», boshqalarga — «Ariza yopildi» / «Kelishilmadi».
  const rejectedOwner = computed(() => selfConfirmation.value?.type === 'w')
  const rejectedTitle = computed(() => {
    if (rejectedOwner.value) return 'documentPage.signature.rejectedPanel.titleOwner'
    return isClosedDoc.value
      ? 'documentPage.signature.rejectedPanel.titleClosed'
      : 'documentPage.signature.rejectedPanel.notAgreed'
  })
  // Kim va qachon rad etgani — bitta kichik qatorda.
  const rejectedMeta = computed(() => whoWhen(rejection.value?.by, rejection.value?.at))
  // Uzun sabab — 1 qatorga qisqartiriladi, «Batafsil» bilan to'liq ochiladi.
  const reasonExpanded = ref(false)
  watch(
    () => store.document_id,
    () => (reasonExpanded.value = false)
  )
  // Rad etilgan marshrutli hujjat: HR kartada sababni ko'radi va qoralamaga oladi (tepadagi banner o'rniga).
  const routeRejectedCard = computed(
    () => isRouteRejected.value && signState.value === 'manage' && cardReturnDraft.value
  )
  // Sababli karta: rad etilgan / tuzatishga qaytarilgan — sarlavha, kim/qachon, sabab.
  const reasonPanel = computed(() => {
    if (signState.value === 'sign' && returnedInfo.value)
      return {
        icon: ArrowReply16Filled,
        tone: 'text-fig-orange',
        title: 'applicationPage.returnedTitle',
        meta: whoWhen(returnedInfo.value.by, returnedInfo.value.at),
        reason: returnedInfo.value.reason
      }
    const rejected = { icon: icons.figFileReject, tone: 'text-fig-text-red', meta: rejectedMeta.value, reason: rejectReason.value }
    if (docRejectedPanel.value) return { ...rejected, title: rejectedTitle.value, hint: rejectedHint.value }
    if (routeRejectedCard.value) return { ...rejected, title: 'documentPage.signature.approval.card.rejectedOther' }
    return null
  })
  const reasonLong = computed(() => (reasonPanel.value?.reason?.length || 0) > 60)

  const onOpenConfirmSignature = () => {
    confirmSignatureVisible.value = true
  }

  const onConfirmSignature = () => {
    confirmSignatureVisible.value = false
    onSaveSignature()
  }

  // Buyruq rahbari: kelishmagan kelishuvchi/xodim bo'lsa — avval ogohlantirish oynasi.
  const onSaveSignature = (force = false) => {
    if (force !== true && store.permissions?.disagreed?.length) {
      disagreedVisible.value = true
      return
    }
    disagreedVisible.value = false
    signatureStore.confirmationId = store.signatureId
    signatureStore.documentType = store.model
    signatureStore._signatureDocument(
      signatureStore.signatureTypes.contract,
      store.document_id,
      onSuccess
    )
  }

  const onSuccess = () => {
    signatureStore.visible = false
    notify.success(t('documentPage.signature.confirmedNotification'))
    emits('signatureEv')
  }

  const onClose = () => {
    store.visible = false
    emits('onClose')
  }

  const onEdit = () => {
    store.visible = false
    emits('onEdit')
  }

  const showSignature = computed(() => {
    const rejects = [
      '/hrm/contract',
      '/hrm/command',
      '/hrm/ad-contract',
      '/hrm/application',
      '/hrm/structure-report',
      '/hrm/archive'
    ]
    return !rejects.includes(route.path)
  })

  // HR: «Jarayonda» va hali yo'naltirilmagan ariza (rahbar qatori yo'q) — imzolash/yo'naltirish.
  const isApplication = computed(() => store.model === Utils.documentModels.workerApplication)
  const hasDirector = computed(() => store.confirmations?.some((c) => c.type === 'd'))
  const hrSigned = computed(() =>
    store.confirmations?.some((c) => c.type === 's' && c.order === 2 && c.status?.id === 3)
  )
  // Backend bilan bir xil: yo'naltirilgan = HR imzolagan va rahbar qatori bor.
  const isForwarded = computed(() => hasDirector.value && hrSigned.value)
  // Eski tartib: rahbar yaratishda qo'shilgan, HR marshruti yo'q — faqat yopish mumkin.
  const isLegacy = computed(() => hasDirector.value && !hrSigned.value)
  // HR paneli: yangi (imzolash/qaytarish) / jarayonda (o'zgartirish) — HR yopmagan bo'lsa.
  const docConfirmation = computed(() => store.document?.document?.confirmation?.id)
  // Xodimning qoralama arizasi (6): imzolab tasdiqlagach kadrlar bo'limiga yuboriladi.
  const isOwnDraftApplication = computed(() => isApplication.value && docConfirmation.value === 6)
  const hrStage = computed(() => {
    // Arizalar sahifasida buyruq PDF'i ham ochiladi — HR paneli faqat arizaga.
    if (route.path !== '/hrm/application' || !isApplication.value || store.document?.document?.closed) return null
    if (isLegacy.value && [1, 4].includes(docConfirmation.value)) return 'legacy'
    if (docConfirmation.value === 1) return isForwarded.value ? 'process' : 'new'
    return null
  })
  const showConfirmButtons = computed(() => hrStage.value !== null)
  // HR rahbar tasdiqlamaguncha istalgan vaqt rad etadi (kelishuvchi roziligi to'smaydi).
  const canClose = computed(() => hrStage.value !== null && docConfirmation.value !== 3)
  // Qaytarish — Tekshiruv yoki Jarayonda (rahbar tasdiqlamaguncha).
  const canReturn = computed(() => ['new', 'process'].includes(hrStage.value))
  const hrPanelTone = computed(() =>
    hrStage.value === 'process' ? 'text-fig-orange' : 'text-fig-chip-brand-text'
  )
  const hrPanelTitle = computed(
    () =>
      ({
        new: 'documentPage.signature.approval.yourTurn',
        process: 'documentPage.signature.approval.card.titleInProgress',
        legacy: 'applicationPage.forward.panelLegacyTitle'
      })[hrStage.value]
  )
  const hrPanelSub = computed(
    () =>
      ({
        new: 'applicationPage.forward.panelSub',
        process: routeProgress.value.sub,
        legacy: 'applicationPage.forward.panelLegacy'
      })[hrStage.value]
  )
  const hrDirector = () => ({
    ...store.confirmations?.find((c) => c.type === 'd')?.worker,
    worker_id: store.confirmations?.find((c) => c.type === 'd')?.worker?.id,
    position: store.confirmations?.find((c) => c.type === 'd')?.position,
    kind_name: store.confirmations?.find((c) => c.type === 'd')?.kind_name
  })
  const hrPrimaryIcon = computed(() =>
    hrStage.value === 'process' ? PeopleEdit20Filled : hrSigned.value ? PeopleAdd16Filled : Signature16Filled
  )
  const onHrPrimary = () => {
    if (hrStage.value === 'new') return openConfirmModal(true)
    applicationStore._openRoute(
      store.document_id,
      'edit',
      hrDirector()
    )
  }

  const showEditButton = computed(() => {
    const rejects = ['/docflow/conf-report']
    return !rejects.includes(route.path)
  })

  const openRejectModal = () => {
    store.documentComment = null
    store.documentVisible = true
  }

  const MIN_LOADING_TIME = 1000

  const getDocument = async (document_id, model) => {
    store.document_id = document_id
    store.model = model
    store._resetForm()
    resendActionsVisible.value = false
    leftPanelVisible.value = false
    rightPanelVisible.value = false
    activeTab.value = 'document'

    store.visible = true
    store.loading = true
    store.viewerLoading = false
    const startedAt = Date.now()
    let shouldLoadPdf = false
    $ApiService.documentService
      ._openDocument({ params: { model, document_id } })
      .then((res) => {
        const v = res.data.data
        const key = v.document.generate
        store.confirmations = v.confirmations
        store.document = v
        store.document.document.file_name = Utils.fileNameFromUrl(v.document?.doc_url)
        store.pdfUrl = v.document.url
        store.docxUrl = v.document?.doc_url
        const isSystemAdmin = accountStore.checkPermission(accountStore.pn.systemAdmin)
        const accountOrgId = accountStore?.account?.organization?.id
        const documentOrgId = v.document.organization_id

        // Rad etilgan ariza yakuniy — tahrirlanmaydi.
        const appRejected =
          model === Utils.documentModels.workerApplication &&
          (v.document.confirmation.id === 4 || v.document.closed)
        store.permissions.canEdit =
          !v.document.is_legacy &&
          !appRejected &&
          v.document.confirmation.id !== 3 &&
          (isSystemAdmin || accountOrgId === documentOrgId)
        store.permissions.canSignature = v.signature.signature
        store.permissions.turnWaiting = !!v.signature.turn_waiting
        store.permissions.disagreed = v.signature.disagreed || []
        store.permissions.canCancel = !!v.signature.can_cancel
        // Hujjatlar ro'yxatidan ochilganda signatureId kelmaydi — o'z confirmation'im javobdan olinadi.
        if (!v.confirmations?.some((c) => c.id === store.signatureId)) {
          store.signatureId = v.signature?.current_user?.id ?? null
        }

        // Ariza rahbar imzosi bilan kuchga kiradi — tanishuvchi/kelishuvchiga ham rahbar ko'rsatiladi.
        const signer =
          model === Utils.documentModels.workerApplication
            ? v.confirmations?.find((c) => c.type === 'd') || v.signature?.current_user
            : v.signature?.current_user
        const worker = signer?.worker
        store.signatureMan = {
          photo: worker?.photo,
          lastName: worker?.last_name,
          firstName: worker?.first_name,
          middleName: worker?.middle_name,
          position: signer?.position
        }

        if ([1, 4].includes(key)) {
          store.permissions.canSignature = false
          // Ilgari oyna indamay yopilardi — «Ko'rish» ishlamayotgandek tuyulardi (DAS-14209).
          notify.warning(
            t(
              key === 4
                ? 'documentPage.signature.generateFailed'
                : 'documentPage.signature.notGenerated'
            )
          )
          autoClose()
        } else if (v.document.is_legacy && !store.pdfUrl) {
          // Ro'yxatga olingan buyruq hujjatsiz saqlangan — «Hujjat fayli yuklanmagan» ko'rinadi.
          store.permissions.canSignature = false
          store.permissions.canEdit = false
        } else if (key === 2 || !store.pdfUrl) {
          store.viewerLoading = true
          store.permissions.canSignature = false
          store.permissions.canEdit = false
        } else {
          shouldLoadPdf = true
        }
        // Rahbar (d) imzolashdan oldin QR joyini preview'da tanlaydi.
        const myConf = v.confirmations?.find((c) => c.id === store.signatureId)
        store.qrEditable =
          QR_PLACEMENT_ENABLED &&
          !!store.permissions.canSignature &&
          myConf?.type === 'd' &&
          myConf?.status?.id !== 3
        store.qrPosition = null
      })
      .catch((e) => {
        console.error('[pdfSignature] getDocument', e)
        autoClose()
      })
      .finally(() => {
        const finish = () => {
          store.loading = false
          if (shouldLoadPdf) {
            nextTick(() => store.loadPdf())
          }
        }
        const remaining = MIN_LOADING_TIME - (Date.now() - startedAt)
        if (remaining > 0) {
          setTimeout(finish, remaining)
        } else {
          finish()
        }
      })
  }

  // Yuklab olish turlari: PDF, Word va buyruq uchun QR'siz chop etish nusxasi.
  const downloading = ref(null)
  const icon = (c) => () => h(NIcon, { size: 16 }, { default: () => h(c) })
  const downloadOptions = computed(() =>
    [
      store.pdfUrl && { key: 'pdf', label: t('documentPage.signature.downloadPdf'), icon: icon(PdfFileIcon) },
      store.docxUrl && { key: 'docx', label: t('documentPage.signature.downloadWord'), icon: icon(WordFileIcon) },
      store.docxUrl &&
        store.model === Utils.documentModels.command && {
          key: 'print',
          label: t('documentPage.signature.downloadPrint'),
          icon: icon(PrintFileIcon)
        }
    ].filter(Boolean)
  )
  const saveLink = (href, name) => {
    const link = document.createElement('a')
    link.href = href
    link.rel = 'noopener'
    if (name) link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
  const onDownload = (format) => {
    if (downloading.value) return
    downloading.value = format
    const params = {
      model: store.model,
      document_id: store.document_id,
      name: store.title || undefined
    }
    const request =
      format === 'print'
        ? $ApiService.documentService._printDocx({ params }).then((res) => {
            const url = URL.createObjectURL(res.data)
            saveLink(url, `${store.title || store.document_id}.docx`)
            setTimeout(() => URL.revokeObjectURL(url), 10000)
          })
        : $ApiService.documentService
            ._downloadUrl({ params: { ...params, format } })
            .then((res) => saveLink(res.data.data.url))
    request.finally(() => {
      downloading.value = null
    })
  }

  const autoClose = () => {
    setTimeout(() => {
      store.visible = false
    }, 200)
  }

  const onRefresh = () => {
    if (!store.document_id) return
    getDocument(store.document_id, store.model)
  }

  // const clearInterval = () => {
  //   emits('onCancelInterval')
  // }

  const onWheelEv = async (event) => {
    if (!store.isCtrlPressed) return
    event.preventDefault()
    const delta = event.deltaY
    const step = 0.1
    if (delta < 0) {
      store.scale = Math.min(3, store.scale + step)
    } else if (delta > 0) {
      store.scale = Math.max(1.2, store.scale - step)
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Control') {
      store.isCtrlPressed = true
    }
  }

  const handleKeyUp = (event) => {
    if (event.key === 'Control') {
      store.isCtrlPressed = false
    }
  }

  const openConfirmModal = (v) => {
    store.appButtonType = v
    store.applicationComment = null
    store.applicationVisible = !v
    if (v) onHrSign()
  }

  // HR imzolaydi (imzolagan bo'lsa o'tkazib yuboriladi), so'ng kelishuvchilar modali ochiladi.
  const onHrSign = () => {
    applicationStore._signStart(store.document_id, (res) => {
      if (res.signed) return applicationStore._openForwardWithPrevious(store.document_id, res.director)
      signatureStore.confirmationId = res.confirmation_id
      signatureStore.documentType = store.model
      signatureStore._signatureDocument(
        signatureStore.signatureTypes.contract,
        store.document_id,
        () => {
          signatureStore.visible = false
          notify.success(t('documentPage.signature.confirmedNotification'))
          getDocument(store.document_id, store.model)
          applicationStore._openForwardWithPrevious(store.document_id, res.director)
        }
      )
    })
  }

  const onRejected = () => {
    emits('signatureEv')
  }

  // HR qaytargan qoralama — sabab xodimga ko'rinadi.
  const returnedInfo = computed(() =>
    isOwnDraftApplication.value ? store.document?.document?.returned || null : null
  )

  // Buyruq / shartnoma / qo'shimcha kelishuv: kelishuvchilar marshruti (parallel / ketma-ket).
  const isRouteDoc = computed(() =>
    [
      Utils.documentModels.command,
      Utils.documentModels.contract,
      Utils.documentModels.adContract,
      Utils.documentModels.documents
    ].includes(store.model)
  )
  // Marshrutni faqat hujjat turining yozish ruxsati bor (HR) o'zgartiradi — computed'da checkPermission (checkAction modal chiqaradi).
  const ROUTE_WRITE = {
    [Utils.documentModels.command]: accountStore.pn.hrCommandsWrite,
    [Utils.documentModels.contract]: accountStore.pn.hrContractsWrite,
    [Utils.documentModels.adContract]: accountStore.pn.hrContractAdditionalWrite,
    [Utils.documentModels.documents]: accountStore.pn.hrContractsWrite
  }
  const isRouteRejected = computed(() => isRejected.value && isRouteDoc.value)
  // Buyruqda kelishuvchilar «Ma'lumotlar» tabida tahrirlanadi, boshqalarda — marshrut oynasida.
  const onResendRoute = () => (isCommand.value ? (activeTab.value = 'data') : openDocumentRoute())
  // Qoralama: HR yuboradi / qoralamaga oladi; oyna amaldan keyin yangilanadi.
  const draft = useDocumentDraft(() => store.model, {
    onDone: () => getDocument(store.document_id, store.model)
  })
  const draftModel = computed(() => isDraftFlowDoc(store.model, store.document?.document))
  const isDraftDoc = computed(
    () => draftModel.value && docStatusId.value === 6
  )
  const canReturnDraft = computed(
    () =>
      draftModel.value &&
      [1, 4, 7].includes(docStatusId.value) &&
      !store.document?.document?.is_legacy
  )
  const canRoute = computed(
    () =>
      !isMyDocs.value &&
      isRouteDoc.value &&
      store.permissions.canEdit &&
      accountStore.checkPermission(ROUTE_WRITE[store.model])
  )
  // Holat kartasidagi «Kelishuvga yuborish» — faqat HR (marshrut huquqi) va qoralamada.
  const cardSendDraft = computed(
    () => signState.value === 'manage' && isDraftDoc.value && canRoute.value
  )
  // Faqat HR kartasida: hujjatni boshqaruvchi imzolovchi bo'lmaydi (backend) — «Qarorni bekor qilish» bilan birga chiqmaydi
  const cardReturnDraft = computed(
    () =>
      (signState.value === 'manage' ||
        (['signed', 'waiting'].includes(signState.value) && isDocManager.value)) &&
      canReturnDraft.value &&
      canRoute.value
  )
  // HR o'zi kelishuvchi bo'lsa — imzolash panelida ham qoralamaga qaytaradi.
  const signReturnDraft = computed(
    () => signState.value === 'sign' && isDocManager.value && canReturnDraft.value && canRoute.value
  )
  // Hujjat matnini (OnlyOffice) tahrirlash: buyruq/shartnomada HR yozish ruxsati bilan, arizada yo'q (qaytariladi).
  const canEditDoc = computed(
    () =>
      !isApplication.value &&
      !isMyDocs.value &&
      !store.document?.document?.card_only &&
      store.permissions.canEdit &&
      (!isRouteDoc.value || accountStore.checkPermission(ROUTE_WRITE[store.model]))
  )
  const openDocumentRoute = () =>
    documentRouteStore._openRoute(store.model, store.document_id, hrDirector(), (block) =>
      notify.warning(t(`documentPage.command.dataTab.locked.${block}`))
    )
  // Muvaffaqiyat xabarini backend javobi o'zi chiqaradi.
  const onRouteSaved = () => {
    getDocument(store.document_id, store.model)
    emits('signatureEv')
  }

  const onForwarded = () => {
    notify.success(t('applicationPage.forward.done'))
    emits('signatureEv')
  }

  defineExpose({
    getDocument
  })

  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('keyup', handleKeyUp)
  })
</script>

<template>
  <div>
    <n-drawer
      :close-on-esc="false"
      class="ui__onlyOffice-drawer"
      height="100vh"
      v-model:show="store.visible"
      placement="bottom"
    >
      <n-drawer-content class="h-screen">
        <div
          class="w-full h-screen overflow-hidden flex flex-col relative gap-3 pb-3 bg-gradient-to-b from-surface-ground to-surface-section"
        >
          <!-- Mobil'da tablar ikkinchi qatorga tushadi; `md` dan header markazida turadi.
               Tugma matnlari 1200px dan ko'rinadi, undan torda faqat ikonka. -->
          <div
            class="relative w-full shrink-0 border-b border-surface-line flex flex-wrap md:flex-nowrap items-center justify-between gap-y-2 px-3 py-2.5 md:px-4 md:py-0 md:h-[60px] bg-surface-section"
          >
            <div class="flex items-center gap-x-3 min-w-0">
              <n-button
                @click="onClose()"
                quaternary
                circle
                size="large"
                class="bg-surface-ground!"
              >
                <template #icon>
                  <n-icon size="20">
                    <Dismiss20Regular />
                  </n-icon>
                </template>
              </n-button>
              <div v-if="store.loading" class="hidden min-[1200px]:flex flex-col gap-1.5">
                <n-skeleton width="220px" height="16px" :sharp="false" class="rounded-md" />
                <n-skeleton width="80px" height="11px" :sharp="false" class="rounded-md" />
              </div>
              <div v-else class="hidden min-[1200px]:block min-w-0">
                <div
                  class="text-sm font-semibold text-textColor1 leading-tight truncate max-w-[280px]"
                  :title="store.title || store.document?.document?.file_name"
                >
                  {{ store.title || store.document?.document?.file_name }}
                </div>
                <div class="text-xs text-gray-400 tabular-nums">
                  {{ Utils.timeOnlyDate(store?.document?.document?.created) }}
                  {{ Utils.timeOnlyHour(store?.document?.document?.created) }}
                </div>
              </div>
            </div>
            <div
              v-if="hasDataTab && !store.loading"
              class="order-last w-full flex justify-center md:order-none md:w-auto md:absolute md:left-1/2 md:-translate-x-1/2"
            >
              <UISegmentTabs v-model="activeTab" :tabs="tabs" variant="surface" />
            </div>
            <div v-if="store.loading" class="hidden md:flex gap-3">
              <n-skeleton width="110px" height="34px" :sharp="false" class="rounded-md" />
              <n-skeleton width="110px" height="34px" :sharp="false" class="rounded-md" />
              <n-skeleton width="110px" height="34px" :sharp="false" class="rounded-md" />
            </div>
            <div v-else class="flex items-center gap-2 md:gap-3">
              <n-button
                v-if="canRoute && showEditButton && !isCommand"
                :loading="documentRouteStore.routeLoading"
                @click="openDocumentRoute"
                tertiary
                :title="$t('documentPage.command.form.confirm')"
              >
                <template v-if="isWide">{{ $t('documentPage.command.form.confirm') }}</template>
                <template #icon>
                  <n-icon size="16">
                    <People20Regular />
                  </n-icon>
                </template>
              </n-button>
              <!-- Qoralamaga yuborish / qaytarish — faqat hujjat ustidagi holat kartasida (sarlavhada takrorlanmaydi). -->
              <n-button
                v-if="canEditDoc && showEditButton && (!draftModel || isDraftDoc)"
                @click="onEdit"
                secondary
                :title="$t('content.edit')"
              >
                <template v-if="isWide">{{ $t('content.edit') }}</template>
                <template #icon>
                  <n-icon size="16">
                    <Edit20Regular />
                  </n-icon>
                </template>
              </n-button>
              <n-dropdown
                v-if="!showSignature && downloadOptions.length && !store.viewerLoading"
                trigger="click"
                :options="downloadOptions"
                @select="onDownload"
              >
                <n-button
                  type="primary"
                  :loading="!!downloading"
                  :title="$t('documentPage.signature.download')"
                >
                  <div class="flex items-center gap-2">
                    <n-icon size="16"><ArrowDownload20Regular /></n-icon>
                    <span v-if="isWide">{{ $t('documentPage.signature.download') }}</span>
                    <n-icon size="14"><ChevronDown16Regular /></n-icon>
                  </div>
                </n-button>
              </n-dropdown>
              <n-button
                v-if="!showLeftInline"
                secondary
                :title="$t('documentPage.signature.attachedDocuments')"
                @click="leftPanelVisible = true"
              >
                <template #icon>
                  <n-icon size="18"><Attach20Regular /></n-icon>
                </template>
              </n-button>
              <n-button
                v-if="!showRightInline"
                secondary
                :title="$t('documentPage.signature.approval.title')"
                @click="rightPanelVisible = true"
              >
                <template #icon>
                  <n-icon size="18"><People20Regular /></n-icon>
                </template>
              </n-button>
            </div>
          </div>

          <DrawerSkeleton v-if="store.loading" class="px-3" />
          <div v-else class="w-full flex-1 min-h-0 flex gap-3 px-2 md:px-3">
            <div
              v-if="showLeftInline"
              class="flex flex-col w-[280px] xl:w-[300px] shrink-0 h-full gap-3 relative"
            >
              <div class="w-full flex-1 min-h-0">
                <LeftContent />
              </div>
            </div>

            <!-- Faqat markaziy qism almashadi; yon panellar joyida qoladi -->
            <div class="flex-1 min-w-0 h-full flex flex-col relative overflow-hidden">
              <Transition :name="tabTransition" mode="out-in">
                <div
                  v-if="hasDataTab && canViewData && activeTab === 'data'"
                  key="data"
                  class="h-full flex flex-col"
                >
                  <LegacyCommandDataTab v-if="isLegacyDoc" />
                  <CommandDataTab
                    v-else-if="isCommand"
                    :command-id="store.document_id"
                    :can-edit-signers="canRoute && showEditButton"
                    @saved="onDataSaved"
                    @open-source="(v) => getDocument(v.id, v.model)"
                  />
                  <DocumentFormDataTab
                    v-else
                    :key="`${dataTabKind}-${store.document_id}`"
                    :document-id="store.document_id"
                    :kind="dataTabKind"
                    @saved="onDataSaved"
                  />
                </div>
                <div v-else key="document" class="relative h-full flex flex-col">
                  <!-- Biriktirilgan fayl — buyruq PDF'i ustida; PDF ko'ruvchisi fonda saqlanadi -->
                  <AttachmentPreview
                    v-if="store.previewFile"
                    class="absolute inset-0 z-20"
                    :file="store.previewFile"
                    @close="store.previewFile = null"
                  />
                  <div
                    v-if="isSigned && showSignature"
                    class="w-full shrink-0 rounded-2xl bg-surface-section px-4 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-3"
                  >
                    <div class="min-w-0">
                      <div class="font-semibold text-textColor1 truncate">
                        {{ $t('documentPage.signature.confirmed') }}
                      </div>
                      <div class="text-xs text-gray-400 truncate">
                        {{ Utils.timeOnlyDate(store.document?.document?.created) }} ·
                        {{ $t('documentPage.signature.confirmedWithSignature') }}
                        <template v-if="store.signatureMan?.lastName">
                          ·
                          {{
                            Utils.shortFio(
                              store.signatureMan.lastName,
                              store.signatureMan.firstName,
                              store.signatureMan.middleName
                            )
                          }}
                        </template>
                      </div>
                    </div>
                    <n-popover
                      trigger="click"
                      placement="bottom-end"
                      v-model:show="signatureInfoVisible"
                    >
                      <template #trigger>
                        <n-button tertiary class="shrink-0">
                          {{ $t('documentPage.signature.signatureInfo') }}
                        </n-button>
                      </template>
                      <div class="w-[240px]">
                        <UIUser :short="false" :data="store.signatureMan" />
                      </div>
                    </n-popover>
                  </div>

                  <div
                    v-else-if="isRejected && !isApplication && !routeRejectedCard && (isRouteRejected ? canRoute : showSignature)"
                    class="w-full shrink-0 rounded-2xl border border-fig-br-error bg-fig-red-50 px-4 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-3"
                  >
                    <div class="min-w-0 flex items-start gap-3">
                      <n-icon size="20" class="text-fig-text-red mt-0.5 shrink-0">
                        <DismissCircle20Filled />
                      </n-icon>
                      <div class="min-w-0">
                        <div class="font-semibold text-fig-text-red">
                          {{ $t('documentPage.signature.rejected') }}
                        </div>
                        <div v-if="rejectReason" class="text-sm text-textColor1 mt-0.5">
                          {{ $t('documentPage.signature.rejectedReason') }}: {{ rejectReason }}
                        </div>
                        <div class="text-xs text-fig-text-secondary mt-0.5">
                          <template v-if="rejectedBy">{{ rejectedBy }} · </template>
                          {{
                            Utils.timeOnlyDate(rejection?.at || store.document?.document?.created)
                          }}
                        </div>
                      </div>
                    </div>
                    <!-- Arizani qayta yuborish — faqat HR panelidan (pastda); hujjat xodimiga ko'rinmaydi -->
                    <template v-if="isApplication || mineType === 'w'" />
                    <!-- Marshrutli hujjat: banner faqat HR'ga — marshrutni tahrirlab qayta yuboradi -->
                    <!-- Buyruq/shartnoma/QK: qoralamaga olib tuzatiladi, keyin qayta yuboriladi -->
                    <n-button
                      v-else-if="isRouteRejected && draftModel"
                      type="primary"
                      class="shrink-0"
                      :loading="draft.loading.value"
                      @click="draft.toDraft(store.document_id)"
                    >
                      {{ $t('documentPage.draft.toDraft') }}
                    </n-button>
                    <n-button
                      v-else-if="isRouteRejected"
                      type="success"
                      class="shrink-0"
                      :loading="documentRouteStore.routeLoading"
                      @click="onResendRoute"
                    >
                      {{ $t('documentPage.signature.resend') }}
                    </n-button>
                    <n-button
                      v-else-if="!resendActionsVisible"
                      type="success"
                      class="shrink-0"
                      @click="resendActionsVisible = true"
                    >
                      {{ $t('documentPage.signature.resend') }}
                    </n-button>
                    <div v-else class="flex items-center gap-2 shrink-0">
                      <n-button
                        quaternary
                        circle
                        size="small"
                        @click="resendActionsVisible = false"
                      >
                        <template #icon>
                          <n-icon size="16">
                            <Dismiss20Regular />
                          </n-icon>
                        </template>
                      </n-button>
                      <n-button type="error" ghost @click="openRejectModal">
                        {{ $t('content.cancel') }}
                      </n-button>
                      <n-button type="success" @click="onOpenConfirmSignature">
                        {{ $t('content.confirm') }}
                      </n-button>
                    </div>
                  </div>

                  <div @wheel="onWheelEv" class="flex-1 min-h-0 overflow-auto pb-20">
                    <template v-if="store.viewerLoading">
                      <div class="w-full flex justify-center items-center">
                        <div>
                          <UILottieReader
                            style="height: calc(100vh - 160px)"
                            :file-url="generateFile"
                            :auto-run="true"
                          />
                          <h2
                            class="-mt-28 text-2xl text-center text-gray-400 font-medium animate-bounce"
                          >
                            {{ $t('content.preparingDocument') }}
                          </h2>
                          <div class="w-full flex justify-center mt-2">
                            <n-button size="medium" round @click="() => emits('onUpdate')">
                              <template #icon>
                                <n-icon size="32">
                                  <ArrowSyncCircle16Filled />
                                </n-icon>
                              </template>
                              {{ $t('documentPage.signature.checkDocument') }}
                            </n-button>
                          </div>
                        </div>
                      </div>
                    </template>
                    <template v-else-if="!hasDocumentFile || store.loadError">
                      <div
                        class="w-full h-full flex flex-col items-center justify-center text-center px-8"
                      >
                        <div
                          class="w-14 h-14 rounded-2xl bg-fig-chip-brand flex items-center justify-center mb-4"
                        >
                          <n-icon size="26" class="text-primary">
                            <FileContractIcon />
                          </n-icon>
                        </div>
                        <h3 class="text-lg font-semibold text-textColor1 mb-2">
                          {{
                            store.loadError
                              ? $t('documentPage.signature.loadErrorTitle')
                              : isLegacyDoc
                                ? $t('documentPage.signature.noFileTitle')
                                : $t('documentPage.signature.emptyFilesTitle')
                          }}
                        </h3>
                        <p class="text-sm text-gray-400 max-w-[360px] mb-3 text-pretty">
                          {{
                            store.loadError
                              ? $t('documentPage.signature.loadErrorDesc')
                              : isLegacyDoc
                                ? $t('documentPage.signature.noFileDesc')
                                : $t('documentPage.signature.emptyFilesDesc')
                          }}
                        </p>
                        <n-button v-if="store.loadError" @click="onRefresh" tertiary size="small">
                          <template #icon>
                            <n-icon size="16">
                              <ArrowSyncCircle16Filled />
                            </n-icon>
                          </template>
                          {{ $t('content.refresh') }}
                        </n-button>
                        <span
                          v-else-if="store.permissions?.canSignature && showSignature"
                          @click="
                            () => {
                              store.workerApplications = []
                              store.attachFiles = []
                              store.attachVisible = true
                            }
                          "
                          class="text-primary text-sm font-medium cursor-pointer"
                        >
                          + {{ $t('documentPage.signature.attachDocument') }}
                        </span>
                      </div>
                    </template>
                    <template v-else>
                      <PdfViewer ref="pdfViewerRef" :container="false" />
                    </template>
                  </div>

                  <!-- Imzolash paneli: hujjat ustida pastda, markazda suzuvchi karta -->
                  <div
                    class="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3"
                  >
                    <div
                      class="pointer-events-auto floating-sign-panel"
                      :class="!showConfirmButtons && reasonPanel && 'rejected-panel'"
                    >
                      <!-- Pastki chetdagi holat rangi chizig'i (rang = jadvaldagi holat chipi) -->
                      <span
                        class="floating-sign-panel__strip"
                        :class="
                          showConfirmButtons
                            ? hrPanelTone
                            : reasonPanel
                              ? reasonPanel.tone
                              : signState === 'sign'
                                ? 'text-fig-chip-brand-text'
                                : signStateMeta.strip || signStateMeta.text
                        "
                      />
                      <!-- HR: arizani rad etish yoki imzolab kelishuvchilarga yo'naltirish (buyruqlardagi kabi) -->
                      <div v-if="showConfirmButtons" class="flex items-center gap-3 sm:pl-1">
                        <div
                          class="panel-icon w-8 h-8 flex items-center justify-center shrink-0"
                          :class="hrPanelTone"
                        >
                          <n-icon size="18"><component :is="hrStage === 'process' ? Clock16Filled : Signature16Filled" /></n-icon>
                        </div>
                        <div class="hidden sm:block min-w-0 leading-tight mr-2">
                          <div class="text-[14px] font-semibold text-textColor0 whitespace-nowrap">
                            {{ $t(hrPanelTitle, routeProgress) }}
                          </div>
                          <div class="text-[12px] text-textColor3 mt-0.5 whitespace-nowrap">
                            {{ $t(hrPanelSub) }}
                          </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          <!-- Xodimga tuzatish uchun qaytarish — rahbar tasdiqlamaguncha. -->
                          <n-button
                            v-if="canReturn"
                            secondary
                            class="panel-btn"
                            :disabled="
                              applicationStore.modalLoading || applicationStore.signStartLoading
                            "
                            @click="store.returnVisible = true"
                          >
                            <template #icon>
                              <n-icon><ArrowReply16Filled /></n-icon>
                            </template>
                            {{ $t('applicationPage.returnBtn') }}
                          </n-button>
                          <n-button
                            v-if="canClose"
                            type="error"
                            secondary
                            class="panel-btn"
                            :loading="applicationStore.modalLoading"
                            :disabled="
                              applicationStore.modalLoading || applicationStore.signStartLoading
                            "
                            @click="openConfirmModal(false)"
                          >
                            <template #icon>
                              <n-icon><Dismiss16Filled /></n-icon>
                            </template>
                            {{ $t('documentPage.signature.rejectSubmit') }}
                          </n-button>
                          <n-button
                            v-if="hrStage !== 'legacy'"
                            type="primary"
                            class="panel-btn panel-btn--main"
                            :loading="
                              applicationStore.signStartLoading ||
                              applicationStore.routeLoading ||
                              signatureStore.loading
                            "
                            :disabled="applicationStore.modalLoading"
                            @click="onHrPrimary"
                          >
                            <template #icon>
                              <n-icon><component :is="hrPrimaryIcon" /></n-icon>
                            </template>
                            {{
                              hrStage === 'process'
                                ? $t('applicationPage.forward.approversBtn')
                                : hrSigned
                                  ? $t('applicationPage.forward.approversBtn')
                                  : $t('documentPage.signature.approval.sign')
                            }}
                          </n-button>
                        </div>
                      </div>
                      <!-- Imzolash navbati: chapda izoh, o'ngda amallar — holat kartochkasi bilan bir uslubda -->
                      <div v-else-if="signState === 'sign' && !reasonPanel" class="flex items-center gap-3 sm:pl-1">
                        <div
                          class="panel-icon w-8 h-8 flex items-center justify-center shrink-0 text-fig-chip-brand-text"
                        >
                          <n-icon size="18"><Signature16Filled /></n-icon>
                        </div>
                        <div class="hidden sm:block min-w-0 leading-tight mr-2">
                          <div
                            class="text-[14px] font-semibold whitespace-nowrap"
                          >
                            {{
                              $t(
                                isOwnDraftApplication
                                  ? 'applicationPage.draftBarTitle'
                                  : 'documentPage.signature.approval.yourTurn'
                              )
                            }}
                          </div>
                          <div class="text-[12px] text-textColor3 mt-0.5 whitespace-nowrap">
                            {{ $t(isOwnDraftApplication ? 'applicationPage.draftBarSub' : signTurnSub) }}
                          </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          <n-button
                            v-if="signReturnDraft"
                            secondary
                            class="panel-btn"
                            :loading="draft.loading.value"
                            @click="draft.toDraft(store.document_id)"
                          >
                            <template #icon>
                              <n-icon><DocumentEdit16Filled /></n-icon>
                            </template>
                            {{ $t('documentPage.draft.toDraft') }}
                          </n-button>
                          <!-- Ariza egasi rad etmaydi — faqat tasdiqlaydi. -->
                          <n-button
                            v-if="!isOwnDraftApplication && !signAfterApproved"
                            type="error"
                            secondary
                            class="panel-btn"
                            :disabled="signatureStore.loading"
                            @click="openRejectModal"
                          >
                            <template #icon>
                              <n-icon><Dismiss16Filled /></n-icon>
                            </template>
                            {{ $t('documentPage.signature.rejectSubmit') }}
                          </n-button>
                          <n-button
                            type="primary"
                            class="panel-btn panel-btn--main"
                            :loading="signatureStore.loading"
                            @click="onSaveSignature()"
                          >
                            <template #icon>
                              <n-icon><Signature16Filled /></n-icon>
                            </template>
                            {{ $t('documentPage.signature.approval.sign') }}
                          </n-button>
                        </div>
                      </div>
                      <!-- Rad etilgan ariza: sabab + keyingi qadam (qotgan, har doim ko'rinadi) -->
                      <div
                        v-else-if="reasonPanel"
                        class="flex gap-2.5"
                        :class="reasonExpanded ? 'items-start' : 'items-center'"
                      >
                        <div
                          class="panel-icon w-8 h-8 flex items-center justify-center shrink-0"
                          :class="reasonPanel.tone"
                        >
                          <n-icon size="18"><component :is="reasonPanel.icon" /></n-icon>
                        </div>
                        <div class="min-w-0 flex-1 leading-tight">
                          <div class="flex flex-wrap items-baseline justify-between gap-x-6">
                            <span class="text-[14px] font-semibold text-textColor0">{{
                              $t(reasonPanel.title)
                            }}</span>
                            <span v-if="reasonPanel.meta" class="text-[12px] text-textColor3 tabular-nums">{{
                              reasonPanel.meta
                            }}</span>
                          </div>
                          <div v-if="reasonPanel.reason" class="flex items-baseline gap-2 mt-0.5">
                            <div
                              class="min-w-0 flex-1 text-[12px] text-textColor1"
                              :class="
                                reasonExpanded
                                  ? 'max-h-32 overflow-y-auto whitespace-pre-line break-words'
                                  : 'truncate'
                              "
                            >
                              <span class="font-medium" :class="reasonPanel.tone"
                                >{{ $t('documentPage.signature.rejectedPanel.reason') }}:</span
                              >
                              {{ reasonPanel.reason }}
                            </div>
                            <button
                              v-if="reasonLong"
                              type="button"
                              class="shrink-0 text-[12px] font-medium text-primary hover:underline"
                              @click="reasonExpanded = !reasonExpanded"
                            >
                              {{
                                $t(
                                  reasonExpanded
                                    ? 'documentPage.signature.rejectedPanel.less'
                                    : 'documentPage.signature.rejectedPanel.more'
                                )
                              }}
                            </button>
                          </div>
                          <div v-if="reasonPanel.hint" class="text-[12px] text-fig-text-secondary mt-0.5">
                            {{ $t(reasonPanel.hint) }}
                          </div>
                        </div>
                        <n-button
                          v-if="routeRejectedCard"
                          secondary
                          class="panel-btn shrink-0"
                          :loading="draft.loading.value"
                          @click="draft.toDraft(store.document_id)"
                        >
                          <template #icon>
                            <n-icon><DocumentEdit16Filled /></n-icon>
                          </template>
                          {{ $t('documentPage.draft.toDraft') }}
                        </n-button>
                        <n-button
                          v-else-if="signState === 'sign'"
                          type="primary"
                          class="panel-btn shrink-0"
                          :loading="signatureStore.loading"
                          @click="onSaveSignature()"
                        >
                          <template #icon>
                            <n-icon><Signature16Filled /></n-icon>
                          </template>
                          {{ $t('documentPage.signature.approval.sign') }}
                        </n-button>
                      </div>
                      <!-- Holat kartochkasi: rangli ikonka doirasi + sarlavha va izoh (vaqt) -->
                      <div
                        v-else
                        class="flex items-center gap-2.5 pl-1 py-0.5"
                        :class="canCancelDecision || cardSendDraft || cardReturnDraft ? 'pr-1' : 'pr-4'"
                      >
                        <div
                          class="panel-icon w-8 h-8 flex items-center justify-center shrink-0"
                          :class="signStateMeta.text"
                          :title="decisionLocked ? $t('documentPage.signature.decision.locked') : undefined"
                        >
                          <n-icon size="18"
                            ><component :is="stateIcon"
                          /></n-icon>
                        </div>
                        <div class="min-w-0 leading-tight">
                          <div class="text-[14px] font-semibold text-textColor0">
                            {{ $t(signStateMeta.label, signStateMeta.args || {}) }}
                          </div>
                          <div
                            v-if="signStateMeta.sub || selfActedAt"
                            class="text-[12px] text-textColor3 tabular-nums mt-0.5"
                          >
                            <template v-if="signStateMeta.sub">{{
                              signStateMeta.subText || $t(signStateMeta.sub, signStateMeta.args || {})
                            }}</template>
                            <template v-if="signStateMeta.sub && selfActedAt"> · </template>
                            <template v-if="selfActedAt">{{
                              selfActedAt.format('DD.MM.YYYY HH:mm')
                            }}</template>
                          </div>
                        </div>
                        <n-button
                          v-if="canCancelDecision"
                          :title="$t('documentPage.signature.approval.card.signedSub')"
                          secondary
                          class="panel-btn ml-3 shrink-0"
                          :loading="cancelLoading"
                          @click="askCancelDecision"
                        >
                          <template #icon>
                            <n-icon><DismissCircle16Filled /></n-icon>
                          </template>
                          {{ $t('documentPage.signature.decision.cancel') }}
                        </n-button>
                        <!-- Qoralama kartasi: HR shu yerdan kelishuvga yuboradi -->
                        <!-- Asosiy amal — panelning «Imzolash» tugmasi kabi brend ko'k -->
                        <n-button
                          v-if="cardSendDraft"
                          type="primary"
                          class="panel-btn ml-3 shrink-0"
                          :loading="draft.loading.value"
                          @click="draft.sendDraft(store.document_id)"
                        >
                          <template #icon>
                            <n-icon><Send16Filled /></n-icon>
                          </template>
                          {{ $t('documentPage.draft.send') }}
                        </n-button>
                        <!-- Kelishuvda: HR tasdiqlanmaguncha qoralamaga qaytaradi -->
                        <n-button
                          v-if="cardReturnDraft"
                          secondary
                          class="panel-btn ml-3 shrink-0"
                          :loading="draft.loading.value"
                          @click="draft.toDraft(store.document_id)"
                        >
                          <template #icon>
                            <n-icon><DocumentEdit16Filled /></n-icon>
                          </template>
                          {{ $t('documentPage.draft.toDraft') }}
                        </n-button>
                      </div>
                    </div>
                  </div>
                </div>
              </Transition>
            </div>

            <div
              v-if="showRightInline"
              class="flex flex-col w-[320px] xl:w-[360px] shrink-0 h-full relative"
            >
              <ConfirmationList />
            </div>
          </div>
        </div>
      </n-drawer-content>
    </n-drawer>
    <!-- Tor ekranda yon panellar shu drawer'larda ochiladi -->
    <n-drawer
      v-if="!showLeftInline"
      v-model:show="leftPanelVisible"
      placement="left"
      width="min(320px, 88vw)"
    >
      <div class="h-full flex flex-col p-2 bg-surface-ground">
        <LeftContent />
      </div>
    </n-drawer>
    <n-drawer
      v-if="!showRightInline"
      v-model:show="rightPanelVisible"
      placement="right"
      width="min(380px, 92vw)"
    >
      <div class="h-full flex flex-col p-2 bg-surface-ground">
        <ConfirmationList />
      </div>
    </n-drawer>
    <ConformAndRejectModal @rejected="onRejected" />
    <ReturnApplicationModal @returned="onRejected" />
    <ForwardApplicationModal @forwarded="onForwarded" />
    <ForwardApplicationModal
      v-if="isRouteDoc"
      :route-store="documentRouteStore"
      @forwarded="onRouteSaved"
    />
    <DocumentFileModal />
    <ConfirmSignatureModal
      v-model:visible="confirmSignatureVisible"
      @onConfirm="onConfirmSignature"
    />
    <DisagreedSignersModal v-model:visible="disagreedVisible" @onConfirm="onSaveSignature(true)" />
  </div>
</template>

<style scoped>
  .vertical-text {
    writing-mode: vertical-rl;
  }
  /* Holat kartasi: oq karta, pastda holat rangidagi chiziq, qolgani neytral */
  .floating-sign-panel {
    position: relative;
    overflow: hidden;
    padding: 8px 8px 11px 10px;
    border-radius: 12px;
    border: 1px solid var(--surface-line);
    background-color: var(--surface-section);
    box-shadow: 0 8px 24px rgb(16 24 40 / 0.12);
  }
  /* Panel ichidagi tugmalar karta burchagiga mos, pill emas */
  .floating-sign-panel .panel-btn {
    height: 32px;
    padding: 0 12px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
  }
  .floating-sign-panel .panel-btn--main {
    padding: 0 18px;
    font-weight: 600;
  }
  .floating-sign-panel .panel-btn :deep(.n-button__icon) {
    width: 18px;
    height: 18px;
    font-size: 18px;
  }
  /* Holat ikonkasi — o'z rangidagi yumshoq kvadrat ichida (tugma bilan bir shaklda) */
  .panel-icon {
    border-radius: 8px;
    background: color-mix(in srgb, currentColor 12%, transparent);
  }
  .floating-sign-panel__strip {
    position: absolute;
    inset: auto 0 0 0;
    height: 3px;
    background: currentColor;
  }
  /* Rad etilgan ariza — ko'p qatorli karta, pastdan chiqadi */
  .floating-sign-panel.rejected-panel {
    width: min(600px, 100%);
    padding: 8px 10px 11px 10px;
    animation: rejected-panel-in 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes rejected-panel-in {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .floating-sign-panel.rejected-panel {
      animation: none;
    }
  }
  .tab-slide-left-enter-active,
  .tab-slide-left-leave-active,
  .tab-slide-right-enter-active,
  .tab-slide-right-leave-active {
    transition:
      opacity 0.22s ease,
      transform 0.22s ease;
  }
  .tab-slide-left-enter-from,
  .tab-slide-right-leave-to {
    opacity: 0;
    transform: translateX(40px);
  }
  .tab-slide-left-leave-to,
  .tab-slide-right-enter-from {
    opacity: 0;
    transform: translateX(-40px);
  }
</style>
