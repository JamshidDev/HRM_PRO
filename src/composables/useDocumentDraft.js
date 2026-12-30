import { ArrowUndo20Regular, Drafts16Regular, Send20Regular } from '@vicons/fluent'
import { useAccountStore } from '@/store/modules/index.js'
import { confirmDialog } from '@/components/notify/alertDialog.js'
import { useNotify } from '@/composables/useNotify.js'
import Utils from '@/utils/Utils.js'
import UIHelper from '@/utils/UIHelper.js'
import i18n from '@/i18n/index.js'
import { Events, eventBus } from '@/utils/eventBus.js'

// Qoralama (6): HR tahrirlaydi, imzolovchilar ko'rmaydi; tasdiqlanmagan hujjat istalgan payt qoralamaga olinadi.
export const DRAFT_STATUS = 6
const RETURNABLE = [1, 4, 7]

export const isDraftRow = (row) => row?.confirmation?.id === DRAFT_STATUS

// Holat chipi: qoralamada — «Drafts» ikonkasi (umumiy ro'yxatda 6 = «Aktiv» nuqtasi).
export const confirmationChip = (row) =>
  isDraftRow(row) ? { ...row.confirmation, icon: Drafts16Regular } : row?.confirmation

// Qoralama bo'la oladigan modellar.
export const isDraftModel = (model) =>
  [Utils.documentModels.command, Utils.documentModels.contract, Utils.documentModels.adContract].includes(
    model
  )

// Umumiy hujjatlardan qoralama bilan ishlaydigan turlar (documents.type).
const DRAFT_DOCUMENT_TYPES = ['vacation-schedule']

// Hujjat qoralama oqimidami: buyruq/shartnoma/QK yoki ta'til grafigi hujjati.
export const isDraftDoc = (model, doc) =>
  isDraftModel(model) || (model === Utils.documentModels.documents && DRAFT_DOCUMENT_TYPES.includes(doc?.kind ?? doc?.type))

// Hujjatni yozish ruxsati: ta'til jadvali hujjatida — o'ziniki, qolganida — model bo'yicha.
export const docWritePerm = (pn, model, doc) => {
  if (model === Utils.documentModels.documents && isDraftDoc(model, doc)) return pn.hrVacationScheduleDocsWrite
  return {
    [Utils.documentModels.command]: pn.hrCommandsWrite,
    [Utils.documentModels.contract]: pn.hrContractsWrite,
    [Utils.documentModels.adContract]: pn.hrContractAdditionalWrite,
    [Utils.documentModels.documents]: pn.hrContractsWrite
  }[model]
}

// Jadval: boshqa joydan (masalan ko'rish oynasidan) qilingan amaldan keyin ro'yxatni yangilash.
export function onDraftChanged(model, cb) {
  const handler = (e) => e?.model === model && cb(e)
  onMounted(() => eventBus.on(Events.DOCUMENT_DRAFT_CHANGED, handler))
  onUnmounted(() => eventBus.off(Events.DOCUMENT_DRAFT_CHANGED, handler))
}

// Buyruq, shartnoma, qo'shimcha kelishuv uchun «Imzolashga yuborish» / «Qoralamaga olish»; model — qiymat yoki getter.
export function useDocumentDraft(model, { onDone, doc } = {}) {
  const { t } = i18n.global
  const accStore = useAccountStore()
  const notify = useNotify()
  const modelOf = () => toValue(model)
  const writePerm = () => docWritePerm(accStore.pn, modelOf(), toValue(doc))
  const canWrite = () => accStore.checkPermission(writePerm())
  const loading = ref(false)

  const call = (api, id, message) => {
    loading.value = true
    return api({ data: { model: modelOf(), document_id: id } })
      .then(() => {
        notify.success(message)
        eventBus.emit(Events.DOCUMENT_DRAFT_CHANGED, { model: modelOf(), id })
        onDone?.(id)
      })
      .finally(() => {
        loading.value = false
      })
  }

  const sendDraft = (id) =>
    confirmDialog({
      type: 'confirm',
      message: t('documentPage.draft.sendConfirm'),
      onConfirm: () =>
        call($ApiService.documentService._draftSend, id, t('documentPage.draft.sent'))
    })

  const toDraft = (id) =>
    confirmDialog({
      type: 'warning',
      message: t('documentPage.draft.toDraftConfirm'),
      onConfirm: () =>
        call($ApiService.documentService._toDraft, id, t('documentPage.draft.returned'))
    })

  // Qoralamaga olib bo'lmaydi: tasdiqlangan/bekor qilingan/eski, yoki shartnoma asosidagi buyruq.
  const returnable = (row) =>
    RETURNABLE.includes(row?.confirmation?.id) &&
    !row?.is_cancelled &&
    !row?.is_legacy &&
    !row?.contract_model_id

  const draftActions = () => [
    {
      label: t('documentPage.draft.send'),
      key: 'draftSend',
      icon: UIHelper.renderIcon(Send20Regular),
      disabled: (row) => !isDraftRow(row) || !canWrite(),
      action: (row) => accStore.checkAction(writePerm()) && sendDraft(row.id)
    },
    {
      label: t('documentPage.draft.toDraft'),
      key: 'toDraft',
      icon: UIHelper.renderIcon(ArrowUndo20Regular),
      disabled: (row) => !returnable(row) || !canWrite(),
      action: (row) => accStore.checkAction(writePerm()) && toDraft(row.id)
    }
  ]

  return { draftActions, sendDraft, toDraft, returnable, canWrite, loading }
}
