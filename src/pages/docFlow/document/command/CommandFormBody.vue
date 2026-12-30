<script setup>
  import { useDocumentDateLimit } from '@/composables/useDocumentDateLimit.js'
  import validationRules from '@/utils/validationRules.js'
  import { isFormValidationRejection } from '@/utils/formValidationRejection.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import { useCommandFormStore } from './commandFormStore.js'
  import { NAvatar, NSwitch } from 'naive-ui'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import { filterPerson } from '@/utils/personFilter.js'
  import { signersToRequest, viewersLast } from '@/utils/signerRoute.js'
  import ApiService from '@/service/ApiService.js'
  import VacationGrantForm from '@/pages/docFlow/document/command/ui/vacation/VacationGrantForm.vue'
  import VacationRecallForm from '@/pages/docFlow/document/command/ui/vacation/VacationRecallForm.vue'
  import VacationExtendForm from '@/pages/docFlow/document/command/ui/vacation/VacationExtendForm.vue'
  import { EXTEND_TYPE, extendItems } from '@/pages/docFlow/document/command/ui/vacation/vacationExtend.js'
  import { RECALL_TYPE, recallItems } from '@/pages/docFlow/document/command/ui/vacation/vacationRecall.js'
  import { FULL_TYPE, GRANT_TYPES, LEFTOVER_TYPE, PART_TYPE } from '@/pages/docFlow/document/command/ui/vacation/vacationGrant.js'
  import VacationForm_41 from '@/pages/docFlow/document/command/ui/VacationForm_41.vue'
  import { UIDayPicker, UISelect, SuperSelect } from '@/components/index.js'
  import EmptyForm from '@/pages/docFlow/document/command/ui/EmptyForm.vue'
  import CancelForm_32 from '@/pages/docFlow/document/command/ui/CancelForm_32.vue'
  import CancelCommandForm_34 from '@/pages/docFlow/document/command/ui/CancelCommandForm_34.vue'
  import VacationForm_44 from '@/pages/docFlow/document/command/ui/VacationForm_44.vue'
  import VacationForm_43 from '@/pages/docFlow/document/command/ui/VacationForm_43.vue'
  import VacationForm_45 from '@/pages/docFlow/document/command/ui/VacationForm_45.vue'
  import CommandForm_46 from '@/pages/docFlow/document/command/ui/CommandForm_46.vue'
  import VacationForm_49 from '@/pages/docFlow/document/command/ui/VacationForm49.vue'
  import VacationForm_48 from '@/pages/docFlow/document/command/ui/VacationForm_48.vue'
  import VacationForm_55 from '@/pages/docFlow/document/command/ui/VacationForm_55.vue'
  import VacationForm_62 from '@/pages/docFlow/document/command/ui/VacationForm_62.vue'
  import CommandFrom_51 from './ui/CommandForm_51.vue'
  import CommandForm_71 from './ui/CommandForm_71.vue'
  import CommandForm_72 from './ui/CommandForm_72.vue'
  import CommandForm_73 from './ui/CommandForm_73.vue'
  import CommandForm_81 from './ui/CommandForm_81.vue'
  import CommandForm_50 from './ui/CommandForm_50.vue'
  import CommandForm_47 from './ui/CommandForm_47.vue'
  import CommandForm_74 from './ui/CommandForm_74.vue'
  import CommandForm_56 from './ui/CommandForm_56.vue'
  import CommandForm_57 from './ui/CommandForm_57.vue'
  import CommandForm_58 from './ui/CommandForm_58.vue'
  import CommandForm_59 from './ui/CommandForm_59.vue'
  import CommandForm_60 from './ui/CommandForm_60.vue'
  import CommandForm_76 from './ui/CommandForm_76.vue'
  import CommandForm_79 from './ui/CommandForm_79.vue'
  import CommandForm_82 from './ui/CommandForm_82.vue'
  import CommandForm_86 from './ui/CommandForm_86.vue'
  import CommandForm_87 from './ui/CommandForm_87.vue'
  import CommandForm_88 from './ui/CommandForm_88.vue'
  import CommandForm_89 from './ui/CommandForm_89.vue'
  import CommandForm_ExtraDuty from './ui/CommandForm_ExtraDuty.vue'
  import CommandForm_80 from './ui/CommandForm_80.vue'
  import CommandForm_26 from './ui/CommandForm_26.vue'
  import CommandForm_75 from './ui/CommandForm_75.vue'
  import CommandForm_90 from './ui/CommandForm_90.vue'
  import CommandForm_5 from './ui/CommandForm_5.vue'
  import CommandForm_8 from './ui/CommandForm_8.vue'
  import CommandSigners from './CommandSigners.vue'
  import CommandBasisField from './CommandBasisField.vue'
  import CommandSignersSummary from './CommandSignersSummary.vue'
  import { Checkmark16Regular } from '@vicons/fluent'

  // create — yaratish modali; edit — hujjat drawer'idagi «Ma'lumotlar» tabi.
  // Hujjat sanasi: yaratishda sozlamadagi oyna, tahrirda o'zgarmaydi.
  const { isCommandDateDisabled } = useDocumentDateLimit()
  const props = defineProps({
    mode: { type: String, default: 'create' },
    readonly: { type: Boolean, default: false },
    // To'liq ekran: keng ekranda imzolovchilar o'ng ustunga chiqadi.
    wide: { type: Boolean, default: false },
    // Tahrirda: kelishuvchilarni o'zgartirish (qalam tugmasi) mumkinmi.
    canEditSigners: { type: Boolean, default: false }
  })
  const isEdit = computed(() => props.mode === 'edit')
  // Ariza asosidagi buyruq: korxona, tur va xodim arizadan — o'zgartirilmaydi.
  const lockedByApplication = computed(() => !!store.fromApplication)
  // «Ma'lumotlar»da kelishuvchilar odatda faqat ko'rinadi; qalam bosilganda shu joyning o'zida
  // yaratishdagi muharrir ochiladi. O'zgarishlar tabning «Saqlash» tugmasi bilan yuboriladi.
  const editingSigners = ref(false)
  // Signer muharriri ochiq — yaratishda doim, tahrirda faqat qalam bosilganda.
  const signerEditorOpen = computed(() => !isEdit.value || editingSigners.value)
  const isWide = computed(() => props.wide && !isEdit.value)

  const { t } = i18n.global
  const store = useCommandFormStore()
  const componentStore = useComponentStore()

  // Buyruqni bekor qilish — xodim EMAS, bekor qilinadigan buyruq tanlanadi.
  const CANCEL_COMMAND_TYPE = 75

  // Grafiksiz saqlangan eski mehnat ta'tili — o'z eski formasida ochiladi (tiklangan holat bo'yicha).
  const isLegacyVacation =
    isEdit.value &&
    (store.payload.command_type === PART_TYPE
      ? Boolean(store.payload.worker)
      : store.payload.command_type === FULL_TYPE && !store.vacations.some((v) => v.full))
  // Bitta xodimli eski «Chaqirib olish» — eski formasida ochiladi.
  const isLegacyRecall = isEdit.value && store.payload.command_type === RECALL_TYPE && Boolean(store.payload.worker)
  const isVacationRecall = computed(() => !isLegacyRecall && store.payload.command_type === RECALL_TYPE)
  // Bitta xodimli eski «Uzaytirish» — eski formasida ochiladi.
  const isLegacyExtend = isEdit.value && store.payload.command_type === EXTEND_TYPE && Boolean(store.payload.worker)
  const isVacationExtend = computed(() => !isLegacyExtend && store.payload.command_type === EXTEND_TYPE)
  // Mehnat ta'tili (41 va 46) ro'yxatda bitta tur, varianti forma ichida tanlanadi.
  const isVacationGrant = computed(() => !isLegacyVacation && GRANT_TYPES.includes(store.payload.command_type))
  const typeValue = computed(() => (isVacationGrant.value ? FULL_TYPE : store.payload.command_type))
  const typeOptions = computed(() =>
    componentStore.commandTypeList
      .filter((v) => ![PART_TYPE, LEFTOVER_TYPE].includes(v.id) || v.id === typeValue.value)
      .map((v) => (v.id === FULL_TYPE && !isLegacyVacation ? { ...v, name: `${v.id} - ${t('commandPage.vacation.type')}` } : v))
  )
  const onPickType = (v) => {
    store.payload.command_type = v
    onChangeCommandType()
  }
  // Variant almashsa xodimlar va kiritilgan ma'lumot joyida qoladi.
  const onVacationVariant = (v) => {
    store.payload.command_type = v
    store.payload.basis = null
    prevCommandType = v
  }

  // command ids of only a single select
  const commandIdList = [32, 33, 34, 35, 36, 37, 38, 39]
  const singleSelectCommands = [
    32, 33, 34, 35, 36, 37, 38, 39, 45, 47, 49, 48, 50, 51, 52, 53, 54, 74, 56, 57, 58,
    59, 60, 76, 77, 78, 79, 80, 82, 83, 84, 85, 86, 89,
    ...(isLegacyVacation ? [PART_TYPE] : []),
    ...(isLegacyRecall ? [RECALL_TYPE] : []),
    ...(isLegacyExtend ? [EXTEND_TYPE] : [])
  ]

  // 75 da xodim select'i ko'rsatilmaydi — xodim bekor qilinayotgan buyruqdan olinadi.
  const isCancelCommand = computed(() => store.payload.command_type === CANCEL_COMMAND_TYPE)
  // 5 — Lavozimga kirishganlik: xodim PINFL bilan (CommandForm_5), korxona xodimlari select'i yo'q.
  const POSITION_COMMENCEMENT_TYPE = 5
  const isPositionCommencement = computed(
    () => store.payload.command_type === POSITION_COMMENCEMENT_TYPE
  )
  // 8 — Ishga tiklash: bo'shatilgan xodim PINFL bilan (CommandForm_8), korxona xodimlari select'i yo'q.
  const REINSTATEMENT_TYPE = 8
  const isReinstatement = computed(() => store.payload.command_type === REINSTATEMENT_TYPE)
  // 90 — Erkin buyruq: faqat nom va mazmun; korxona (foydalanuvchiniki), xodim, buxgalter yo'q.
  const FREE_COMMAND_TYPE = 90
  const isFreeCommand = computed(() => store.payload.command_type === FREE_COMMAND_TYPE)

  // 75 select'i: «123 NOK - 12.04.2026» + ostida buyruq turi.
  const renderCancelCommandLabel = (option) => [
    h('div', { class: 'flex flex-col my-1 px-2' }, [
      h('div', { class: 'text-xs font-medium text-gray-500 leading-[1.2]' }, option.name),
      h('div', { class: 'text-xs text-primary leading-[1.2] !text-wrap' }, option.type?.name)
    ])
  ]
  const renderCancelCommandTag = ({ option }) => option?.name ?? ''
  const onSearchCancelCommand = (v) => {
    store.cancelCommandParams.search = v || null
    store.cancelCommandParams.page = 1
    store._cancelCommands()
  }
  const onScrollCancelCommand = () => {
    store.cancelCommandParams.page += 1
    store._cancelCommands(true)
  }

  const formRef = ref(null)
  const rootRef = ref(null)
  const confirmationList = ref([])

  const cancelForm_32 = ref(null)
  const cancelCommandForm_34 = ref(null)
  const vacationForm_41 = ref(null)
  const vacationGrant = ref(null)
  const vacationRecall = ref(null)
  const vacationExtend = ref(null)
  const vacationForm_43 = ref(null)
  const vacationForm_44 = ref(null)
  const vacationForm_45 = ref(null)
  const commandForm_46 = ref(null)
  const vacationForm_48 = ref(null)
  const vacationForm_49 = ref(null)
  const commandForm_47 = ref(null)
  const commandForm_50 = ref(null)
  const vacationForm_55 = ref(null)
  const vacationForm_62 = ref(null)
  const vacationForm_51 = ref(null)
  const vacationForm_71 = ref(null)
  const commandForm_26 = ref(null)
  const vacationForm_72 = ref(null)
  const vacationForm_73 = ref(null)
  const commandForm_81 = ref(null)
  const commandForm_74 = ref(null)
  const commandForm_56 = ref(null)
  const commandForm_57 = ref(null)
  const commandForm_58 = ref(null)
  const commandForm_59 = ref(null)
  const commandForm_60 = ref(null)
  const commandForm_76 = ref(null)
  const commandForm_79 = ref(null)
  const commandForm_82 = ref(null)
  const commandForm_86 = ref(null)
  const commandForm_87 = ref(null)
  const commandForm_88 = ref(null)
  const commandForm_89 = ref(null)
  // 83–85 — qo'shimcha ish (bitta umumiy forma).
  const EXTRA_DUTY_TYPES = [83, 84, 85]
  const commandFormExtraDuty = ref(null)
  const commandForm_80 = ref(null)
  const commandForm_75 = ref(null)
  const commandForm_90 = ref(null)
  const commandForm_5 = ref(null)
  const commandForm_8 = ref(null)

  // Rahbar / buxgalter / kelishuvchi varianti: to'liq ism va lavozim, o'qiladigan o'lchamda.
  // Variant balandligi o'zgaruvchan — shuning uchun bu select'larda virtual skroll o'chirilgan.
  const renderLabel = (option) => {
    return [
      h('div', { class: 'flex gap-3 py-2 items-center px-1' }, [
        h(NAvatar, {
          class: 'flex-shrink-0',
          round: true,
          size: 36,
          src: option.photo || Utils.noAvailableImage,
          'fallback-src': Utils.noAvailableImage
        }),
        h('div', { class: 'flex flex-col min-w-0 gap-0.5' }, [
          h(
            'div',
            { class: 'text-sm font-medium text-textColor1 leading-snug !text-wrap' },
            optionFullName(option)
          ),
          // Lavozim va kelishuvchi turi — bitta qatorda.
          h('div', { class: 'text-xs text-textColor3 leading-snug !text-wrap' }, [
            option.position || null,
            option.kind === ACCOUNTANT_KIND
              ? h('span', { class: 'text-primary whitespace-nowrap' }, [
                  option.position ? ' · ' : '',
                  option.kindName
                ])
              : null
          ])
        ])
      ])
    ]
  }
  // Xodim/pensioner select'i uchun ALOHIDA renderer.
  // ⚠️ Yuqoridagi `renderLabel` bu yerga YARAMAYDI: u `option.last_name[0]` va
  // `option.middle_name[0]` ni o'qiydi (director/finance option shakli). Xodim
  // option'ida ism `option.worker.*` ichида, pensionerda esa `middle_name` bo'sh
  // bo'lishi mumkin → `undefined[0]` TypeError berib BUTUN ro'yxatni yo'q qilardi.
  // Bu yerda ikkala rejimda ham mavjud `name`/`position`/`photo` ishlatiladi.
  const renderRecipientLabel = (option) => {
    return [
      h('div', { class: 'flex gap-2 my-1 items-center px-2' }, [
        // ⚠️ `flex-shrink-0` SHART: pensioner ismi/lavozimi uzun bo'lganda
        // (masalan "Тилеубергенова Палымжан Суйиндыковна") avatar flex ichida
        // nolga siqilib ko'rinmay qolardi. Matn esa `!text-wrap` bilan o'raladi.
        h(NAvatar, {
          class: 'flex-shrink-0',
          src: option.photo || Utils.noAvailableImage,
          'fallback-src': Utils.noAvailableImage
        }),
        h('div', { class: 'flex flex-col min-w-0' }, [
          h('div', { class: 'text-xs font-medium text-textColor2 !text-wrap' }, [
            option.name || '',
            option.positionMeta
              ? h('span', { class: 'ml-1' }, `(${option.positionMeta})`)
              : null
          ]),
          // FXSH xodimida lavozim yo'q (position_id NULL) — o'sha o'ringa shartnoma turi.
          h(
            'div',
            {
              class: option.position
                ? 'text-xs text-textColor3 !text-wrap'
                : 'text-xs text-primary !text-wrap'
            },
            option.position || option.contractType || ''
          )
        ])
      ])
    ]
  }

  // Tanlangan qiymat variantlar ro'yxatida bo'lmasa (masalan, tasdiqlangan hujjatdagi
  // kelishuvchi endi ro'yxatda yo'q) naive-ui faqat `id` li option beradi — ism
  // `form_state` dan tiklangan `sortableConfirmations` dan olinadi.
  const optionFullName = (option) => {
    if (option?.last_name) {
      return [option.last_name, option.first_name, option.middle_name].filter(Boolean).join(' ')
    }
    const id = option?.id ?? option?.value
    const saved = store.sortableConfirmations.find((v) => v.id === id)?.data
    if (saved) return [saved.lastName, saved.firstName, saved.middleName].filter(Boolean).join(' ')
    return option?.label ?? String(id ?? '')
  }

  const renderValue = ({ option }) => {
    return [
      h(
        'div',
        {
          class: 'flex gap-2 my-1 items-center'
        },
        optionFullName(option)
      )
    ]
  }
  // Bitta buyruqda ko'pi bilan 30 xodim; 26-turning o'z chegarasi bor (CommandForm_26).
  const MAX_WORKERS = 30
  const ORG_TRANSFER_TYPE = 26
  const limitWorkers = () => {
    const { command_type, workers } = store.payload
    if (!command_type || command_type === ORG_TRANSFER_TYPE || workers.length <= MAX_WORKERS) return
    // Avval tanlanganlar (ma'lumoti kiritilgan) qoladi, ro'yxat yangilari bilan to'ldiriladi.
    const known = new Set(store.vacations.map((v) => v.id))
    store.payload.workers = [
      ...workers.filter((id) => known.has(id)),
      ...workers.filter((id) => !known.has(id))
    ].slice(0, MAX_WORKERS)
    $Alert.warning(t('commandPage.form_26.max_workers', { max: MAX_WORKERS }))
  }

  // Tanlangan har bir xodimga qator: borlari saqlanadi, yangilari qo'shiladi, olib tashlanganlari o'chadi.
  const syncRows = (rows, makeRow) => {
    const ids = store.payload.workers
    const old = new Set(rows.map((v) => v.id))
    const added = ids.filter((id) => !old.has(id))
    const kept = rows.filter((v) => ids.includes(v.id))
    if (!added.length && kept.length === rows.length) return rows
    return [...kept, ...added.map(makeRow)]
  }

  const onChangeWorkers = () => {
    limitWorkers()
    generationVacation55()
    generationVacation()
    generationVacation62()
    generationData()
  }

  // Moddiy yordam (73) xodimga YOKI pensionerga beriladi. Select bitta —
  // switch faqat manbani almashtiradi (qidiruv/scroll o'zgarmaydi), label ham
  // mos ravishda yangilanadi.
  const recipientLabelKey = computed(() =>
    store.payload.command_type === 73 && store.recipientType === 'pensioner'
      ? 'documentPage.form.pensioner'
      : 'documentPage.form.worker'
  )

  const onToggleRecipient = (isPensioner) => {
    store.recipientType = isPensioner ? 'pensioner' : 'worker'
    // Bitta buyruq = bitta tur: almashganda tanlangan ro'yxat ham, qatorlar ham
    // tozalanadi (aks holda aralash `worker_positions` yuborilardi).
    store.payload.workers = []
    store.workerData = []
    store.workerList = []
    // Pensioner va xodim id'lari boshqa-boshqa — aralashmasin.
    store.knownWorkers = {}
    store.totalWorker = 0
    store.workerParams.page = 1
    store.workerParams.search = null
    if (store.payload.organization_id.length > 0) store._workers()
  }

  const onChangeWorker = () => {
    store.resetAdditional()
  }

  // Saqlash o'tmasa — birinchi qizil (bo'sh/xato) maydonga olib boradi.
  const scrollToFirstError = async () => {
    await nextTick()
    const el = rootRef.value?.querySelector('.n-form-item-blank--error')
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.querySelector('input, textarea')?.focus({ preventScroll: true })
  }

  const submit = async () => {
    const res = await validateAll()
    if (!res.isValid) scrollToFirstError()
    else if (showBasis.value && store.payload.basis != null && !basisField.value?.isUntouched()) {
      res.data = { ...res.data, basis: store.payload.basis.trim() }
    }
    return res
  }

  // «Asos» faqat erkin buyruqdan (90) boshqa turlarda; standart matn uchun forma ma'lumoti.
  // Qisman mehnat ta'tilida asos har xodimning kartasida.
  const showBasis = computed(
    () =>
      Boolean(store.payload.command_type) &&
      !isFreeCommand.value &&
      !(isVacationGrant.value && store.payload.command_type === PART_TYPE)
  )
  // Ko'rishda «Asos» bo'sh bo'lsa — shablondagi standart matn bilan to'ldiriladi.
  const basisField = ref(null)
  const fillDefaultBasis = async (data) => {
    if (!showBasis.value) return
    const res = await $ApiService.commandService._basisDefault({ data: { ...data, basis: undefined } }).catch(() => null)
    const basis = res?.data?.data?.basis
    basisField.value?.rememberDefault(basis)
  }
  // Forma chala bo'lsa ham standart asos olinadi — xatolar ko'rsatilmaydi.
  const basisData = async () => {
    const res = await validateAll()
    if (res.isValid) return res.data
    formRef.value?.restoreValidation()
    const p = store.payload
    return {
      ...p,
      organization_id: p.organization_id?.[0]?.id,
      workers: p.worker ? [p.worker] : p.workers,
      worker_position_id: p.worker || undefined,
      worker_positions: recallItems(store) ?? extendItems(store)
    }
  }

  // Forma + turga xos blok validatsiyasi; natija — backendga yuboriladigan data.
  const validateAll = () =>
    new Promise((resolve) => {
      const run = async (error) => {
        validationComponent()
        accountantTouched.value = true
        if (accountantMissing.value) {
          editingSigners.value = true
          resolve({ isValid: false })
          return
        }
        if (!error) {
          const mainData = {
            command_date: Utils.timeToZone(store.payload.command_date),
            director_id: store.payload.director_id,
            finance_id: store.payload.finance_id || undefined,
            organization_id: store.payload.organization_id?.[0]?.id,
            confirmations: signersToRequest(store.sortableConfirmations, store.oneByOne),
            command_number: store.payload.command_number,
            command_type: store.payload.command_type,
            workers: store.payload.worker ? [store.payload.worker] : store.payload.workers,
            worker_position_id: store.payload.worker || undefined
          }
          let validate = null

          if (isVacationGrant.value) {
            validate = vacationGrant.value?.onSubmit(mainData)
          } else if (isVacationRecall.value) {
            validate = vacationRecall.value?.onSubmit(mainData)
          } else if (isVacationExtend.value) {
            validate = vacationExtend.value?.onSubmit(mainData)
          } else if ([34, 35, 39].includes(store.payload.command_type)) {
            validate = await cancelCommandForm_34.value?.onSubmit(mainData)
          } else if (commandIdList.includes(store.payload.command_type)) {
            validate = await cancelForm_32.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 41) {
            validate = vacationForm_41.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 44) {
            validate = await vacationForm_44.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 43) {
            validate = await vacationForm_43.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 45) {
            validate = await vacationForm_45.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 46) {
            validate = await commandForm_46.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 49) {
            validate = await vacationForm_49.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 48) {
            validate = await vacationForm_48.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 47) {
            validate = await commandForm_47.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 50) {
            validate = await commandForm_50.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 55) {
            validate = await vacationForm_55.value?.onSubmit(mainData)
          } else if ([61, 62].includes(store.payload.command_type)) {
            validate = await vacationForm_62.value?.onSubmit(mainData)
          } else if ([51, 52, 53, 54].includes(store.payload.command_type)) {
            validate = await vacationForm_51.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 26) {
            validate = await commandForm_26.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 71) {
            validate = await vacationForm_71.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 72) {
            validate = await vacationForm_72.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 73) {
            validate = await vacationForm_73.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 81) {
            validate = await commandForm_81.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 74) {
            validate = await commandForm_74.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 56) {
            validate = await commandForm_56.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 57) {
            validate = await commandForm_57.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 58) {
            validate = await commandForm_58.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 59) {
            validate = await commandForm_59.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 60) {
            validate = await commandForm_60.value?.onSubmit(mainData)
          } else if ([76, 77, 78].includes(store.payload.command_type)) {
            validate = await commandForm_76.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 79) {
            validate = await commandForm_79.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 82) {
            validate = await commandForm_82.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 86) {
            validate = await commandForm_86.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 87) {
            validate = await commandForm_87.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 88) {
            validate = await commandForm_88.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 89) {
            validate = await commandForm_89.value?.onSubmit(mainData)
          } else if (EXTRA_DUTY_TYPES.includes(store.payload.command_type)) {
            validate = await commandFormExtraDuty.value?.onSubmit(mainData)
          } else if (store.payload.command_type === 80) {
            validate = await commandForm_80.value?.onSubmit(mainData)
          } else if (store.payload.command_type === CANCEL_COMMAND_TYPE) {
            validate = await commandForm_75.value?.onSubmit(mainData)
          } else if (isFreeCommand.value) {
            validate = await commandForm_90.value?.onSubmit(mainData)
          } else if (isPositionCommencement.value) {
            validate = await commandForm_5.value?.onSubmit(mainData)
          } else if (isReinstatement.value) {
            validate = await commandForm_8.value?.onSubmit(mainData)
          }

          resolve(validate?.isValid ? { isValid: true, data: validate.data } : { isValid: false })
        } else {
          resolve({ isValid: false })
        }
      }
      // Ichki forma `validate()` xato maydonda REJECT qiladi — javobsiz qolmasin, aks holda
      // «Asos» cheksiz yuklanadi va birinchi xatoga o'tish ishlamaydi.
      formRef.value?.validate((error) =>
        run(error).catch((e) => {
          resolve({ isValid: false })
          if (!isFormValidationRejection(e)) throw e
        })
      )
    })
  const validationComponent = () => {
    if (store.payload.command_type === 44) {
      vacationForm_44.value?.validateForm()
    } else if (store.payload.command_type === 43) {
      vacationForm_43.value?.validateForm()
    } else if (store.payload.command_type === 45) {
      vacationForm_45.value?.validateForm()
    } else if (store.payload.command_type === 46) {
      commandForm_46.value?.validateForm()
    } else if (store.payload.command_type === 48) {
      vacationForm_48.value?.validateForm()
    } else if (store.payload.command_type === 49) {
      vacationForm_49.value?.validateForm()
    } else if (store.payload.command_type === 50) {
      commandForm_50.value?.validateForm()
    } else if (store.payload.command_type === 47) {
      commandForm_47.value?.validateForm()
    } else if (store.payload.command_type === 74) {
      commandForm_74.value?.validateForm()
    } else if (store.payload.command_type === 56) {
      commandForm_56.value?.validateForm()
    } else if (store.payload.command_type === 57) {
      commandForm_57.value?.validateForm()
    } else if (store.payload.command_type === 58) {
      commandForm_58.value?.validateForm()
    } else if (store.payload.command_type === 59) {
      commandForm_59.value?.validateForm()
    } else if (store.payload.command_type === 60) {
      commandForm_60.value?.validateForm()
    } else if ([76, 77, 78].includes(store.payload.command_type)) {
      commandForm_76.value?.validateForm()
    } else if (store.payload.command_type === 79) {
      commandForm_79.value?.validateForm()
    } else if (store.payload.command_type === 82) {
      commandForm_82.value?.validateForm()
    } else if (store.payload.command_type === 86) {
      commandForm_86.value?.validateForm()
    } else if (store.payload.command_type === 87) {
      commandForm_87.value?.validateForm()
    } else if (store.payload.command_type === 88) {
      commandForm_88.value?.validateForm()
    } else if (store.payload.command_type === 89) {
      commandForm_89.value?.validateForm()
    } else if (EXTRA_DUTY_TYPES.includes(store.payload.command_type)) {
      commandFormExtraDuty.value?.validateForm()
    } else if (store.payload.command_type === 80) {
      commandForm_80.value?.validateForm()
    } else if (store.payload.command_type === CANCEL_COMMAND_TYPE) {
      commandForm_75.value?.validateForm()
    } else if (isFreeCommand.value) {
      commandForm_90.value?.validateForm()
    } else if (isPositionCommencement.value) {
      commandForm_5.value?.validateForm()
    } else if (isReinstatement.value) {
      commandForm_8.value?.validateForm()
    }
  }

  const onChangeStructure = (v) => {
    // Yagona korxona avto-tanlanib qayta kelsa — tanlangan xodimlar (arizadan/tahrirdan) tozalanmasin.
    const ids = (list) => (list || []).map((o) => o.id).join(',')
    if (v?.length && ids(v) === ids(store.payload.organization_id)) return
    store.payload.organization_id = v
    store.workerList = []
    store.workers = []
    store.payload.worker = null
    store.payload.workers = []
    store.workerParams.page = 1
    if (v.length > 0) {
      fillVacation()
      fillVacation55()
      fillVacation62()
      generationData(true)

      store.workerParams.organization_id = v[0].id
      store._workers()
    }

    // 75 — buyruq select'i tanlangan korxonaga bog'liq: eski tanlov bekor qilinadi.
    if (isCancelCommand.value) {
      store.payload.cancel_command_id = null
      store.cancelCommandList = []
      store.cancelCommandParams.organization_id = v?.[0]?.id ?? null
      store.cancelCommandParams.page = 1
      store.cancelCommandParams.search = null
      if (v.length > 0) store._cancelCommands()
    }
  }
  // 80 (faqat FXSH) ga kirish/chiqishda xodim ro'yxati boshqa filtr bilan qayta yuklanadi.
  let prevCommandType = store.payload.command_type ?? null
  const CIVIL_CANCEL_TYPE = 80
  // Bir nechta tur bitta formani (yoki maydonni) ishlatadi, lekin ma'nosi har turda boshqa —
  // oldingi turdan qolgan qiymat yangi buyruqqa o'tib ketmasin.
  const MED_COMMAND_TYPE = 38
  const clearSharedFields = (from, to) => {
    // 34 / 35 / 39 — sabablar ro'yxati (va id'lari) har birida boshqa.
    store.form_34.reason = null
    store.form_34.reasonId = null
    // 51 — «Asos xati», 52–54 — «Sababi».
    store.form_51.reason = null
    // 71 / 73 / 81 — umumiy «Asos» (81 uni o'zi to'ldiradi).
    store.commandBase = null
    // 38 — tibbiy xulosa raqami / sanasi, qolganlarida — ogohlantirish xatiniki.
    if (from === MED_COMMAND_TYPE || to === MED_COMMAND_TYPE) {
      store.form_32.warning_number = null
      store.form_32.warning_date = Date.now()
    }
  }
  // Bitta xodimli turdan chiqqanda eslab qolinadi: qaytganda boshqa xodim bo'lsa «Qo'shimchalar» tozalanadi.
  let lastSingleWorker = null
  const onChangeCommandType = () => {
    const commandId = store.payload.command_type
    if (commandId !== prevCommandType) clearSharedFields(prevCommandType, commandId)
    const civilSwitched = (prevCommandType === CIVIL_CANCEL_TYPE) !== (commandId === CIVIL_CANCEL_TYPE)
    prevCommandType = commandId
    if (civilSwitched) {
      store.payload.worker = null
      store.payload.workers = []
      store.workerParams.page = 1
      store.workerParams.search = null
      if (store.workerParams.organization_id) store._workers()
    }
    // Pensioner rejimi FAQAT 73 uchun. Boshqa turga o'tilsa xodimga qaytariladi,
    // aks holda select pensionerlarni yuklashda davom etardi.
    if (commandId !== 73 && store.recipientType !== 'worker') {
      onToggleRecipient(false)
    }
    if (commandIdList.includes(commandId)) {
      componentStore._enums()
    }
    // Tanlangan xodim yangi turning o'z maydoniga o'tadi: `worker` (bitta) yoki `workers` (ko'p).
    if (singleSelectCommands.includes(commandId)) {
      if (store.payload.workers.length > 0) {
        store.payload.worker = store.workerById(store.payload.workers[0])?.id ?? null
        store.payload.workers = []
        if (store.payload.worker !== lastSingleWorker) onChangeWorker()
      }
    } else if (store.payload.worker) {
      lastSingleWorker = store.payload.worker
      store.payload.workers = [store.payload.worker]
      store.payload.worker = null
    }

    limitWorkers()

    if (store.payload.command_type === 41) {
      fillVacation()
    } else if (store.payload.command_type === 55) {
      fillVacation55()
    } else if (store.payload.command_type === 62) {
      fillVacation62()
    } else if (store.payload.command_type === 61) {
      generationVacation62()
    } else if ([71, 72, 73, 81].includes(store.payload.command_type)) {
      generationData(true)
    }

    if ([48, 58, CANCEL_COMMAND_TYPE].includes(store.payload.command_type)) {
      componentStore.reasonTypes = []
      componentStore._reasonTypes(store.payload.command_type)
    }

    // Buyruq 75 — asos select'i + bekor qilinadigan buyruqlar ro'yxati.
    if (store.payload.command_type === CANCEL_COMMAND_TYPE) {
      componentStore.baseTypes = []
      componentStore._baseTypes(CANCEL_COMMAND_TYPE)
      store.payload.cancel_command_id = null
      store.cancelCommandList = []
      store.cancelCommandParams.organization_id = store.payload.organization_id?.[0]?.id ?? null
      store.cancelCommandParams.page = 1
      store.cancelCommandParams.search = null
      if (store.payload.organization_id?.length) store._cancelCommands()
    }
  }

  watch(
    () => store.payload.command_type,
    (v) => {
      store.isSingleSelect = singleSelectCommands.includes(v)
    },
    { immediate: true }
  )

  // vacation 41
  const vacationRow = (id) => ({
    worker: store.workerById(id),
    id,
    from: null,
    main_day: '21',
    second_day: '0',
    additional: null,
    addList: [],
    result: null,
    lastVacation: null
  })
  const generationVacation = () => {
    store.vacations = syncRows(store.vacations, vacationRow)
  }
  const fillVacation = () => {
    store.vacations = store.payload.workers.map(vacationRow)
  }

  // vacation 55
  const vacationRow55 = (id) => ({
    worker: store.workerById(id),
    id,
    from: null,
    to: null,
    from_time: null,
    to_time: null,
    lastVacation: null,
    group: 1,
    work_day: null
  })
  const generationVacation55 = () => {
    store.vacations55 = syncRows(store.vacations55, vacationRow55)
  }
  const fillVacation55 = () => {
    store.vacations55 = store.payload.workers.map(vacationRow55)
  }

  const vacationRow62 = (id) => ({
    worker: store.workerById(id),
    id,
    from: null,
    to: null,
    reason: null,
    department_id: [],
    work_place_id: [],
    orgCheck: [],
    depCheck: [],
    to_organization: null,
    organizationType: 1,
    departmentList: [],
    loading: false,
    lastVacation: null
  })
  const generationVacation62 = () => {
    store.vacations62 = syncRows(store.vacations62, vacationRow62)
  }
  const fillVacation62 = () => {
    store.vacations62 = store.payload.workers.map(vacationRow62)
  }

  const DATA_FIELDS = {
    71: {
      by_whom: null,
      reason: 'Ishdagi yutuqlari uchun',
      gift: null,
      gift_type: null,
      award_id: null
    },
    72: {
      reason: null,
      fine: null,
      fine_type: null
    },
    73: {
      reason: null,
      type: null,
      amount: null,
      base: null
    },
    81: {
      experience_year: null,
      experience_month: null
    }
  }
  const generationData = (isFill = false) => {
    if (!store.payload.command_type) return
    const fields = DATA_FIELDS[store.payload.command_type]
    const makeRow = (id) => ({ worker: store.workerById(id), id, ...fields })
    store.workerData = isFill
      ? store.payload.workers.map(makeRow)
      : syncRows(store.workerData, makeRow)
  }

  const onScrollEv = () => {
    store.workerParams.page += 1
    store._workers(true)
  }

  const onSearchEv = (v) => {
    store.workerParams.page = 1
    store.workerParams.search = v
    store._workers()
  }

  const fetchConfirmation = () => {
    if (componentStore.confirmationList.length > 0) return
    componentStore._confirmations()
  }
  const onChangeConfirmation = () => {
    fillSortableConfirmations()
    syncConfirmationEv()
  }
  // Joriy foydalanuvchining mas'ul xodimlari + (tahrirda) hujjat tashkilotiniki — aks holda boshqa
  // tashkilot buyrug'ida rahbar/buxgalter ismi o'rniga raqami (id) chiqib qolardi.
  const allConfirmations = computed(() => {
    const ids = new Set(componentStore.confirmationList.map((v) => v.id))
    return [
      ...componentStore.confirmationList,
      ...(store.extraConfirmations || []).filter((v) => !ids.has(v.id))
    ]
  })
  // 5-turda rahbar select'iga PINFL'dagi odam ham qo'shiladi (faqat shu buyruq uchun).
  const directorOptions = computed(() =>
    isPositionCommencement.value && store.pinDirector
      ? [store.pinDirector, ...allConfirmations.value]
      : allConfirmations.value
  )
  const syncConfirmationEv = () => {
    confirmationList.value = allConfirmations.value.filter((v) => v.id !== store.payload.director_id)
    onRemoveEv(store.payload.director_id)
    ensureAccountant()
  }

  // Shablon talab qilsa buxgalter marshrutda bo'lishi shart — kelishuvchi yoki tanishuvchi.
  const ACCOUNTANT_KIND = 'accountant'
  const accountantRequired = ref(false)
  const accountantTouched = ref(false)
  const accountantIds = computed(
    () => new Set(allConfirmations.value.filter((v) => v.kind === ACCOUNTANT_KIND).map((v) => v.id))
  )
  const accountantMissing = computed(
    () =>
      accountantRequired.value &&
      !store.sortableConfirmations.some((v) => accountantIds.value.has(v.id))
  )
  // Yangi buyruqda korxona buxgalteri tanishuvchi bo'lib oldindan qo'shiladi.
  const ensureAccountant = () => {
    if (isEdit.value || !accountantMissing.value) return
    const acc = confirmationList.value.find((v) => v.kind === ACCOUNTANT_KIND)
    if (!acc || store.payload.confirmations.includes(acc.id)) return
    store.payload.confirmations = [...store.payload.confirmations, acc.id]
    fillSortableConfirmations('view')
  }
  watch(
    () => store.payload.command_type,
    async (type) => {
      accountantRequired.value = false
      accountantTouched.value = false
      if (!type) return
      const res = await ApiService.commandService
        ._accountantRequired({ params: { command_type: type } })
        .catch(() => null)
      if (store.payload.command_type !== type) return
      accountantRequired.value = !!res?.data?.data?.required
      ensureAccountant()
    },
    { immediate: true }
  )
  // Avval tanlanganlar o'z o'rni va roli bilan qoladi, yangilari kelishuvchilar oxiriga qo'shiladi.
  // Ilgari ro'yxat har safar qaytadan tuzilib, sudrab berilgan tartib yo'qolardi.
  const fillSortableConfirmations = (role = 'sign') => {
    const selected = store.payload.confirmations
    const kept = store.sortableConfirmations.filter((v) => selected.includes(v.id))
    const keptIds = kept.map((v) => v.id)
    const added = confirmationList.value
      .filter((v) => selected.includes(v.id) && !keptIds.includes(v.id))
      .map((v) => ({
        id: v.id,
        role,
        data: {
          firstName: v.first_name,
          lastName: v.last_name,
          middleName: v.middle_name,
          photo: v.photo,
          position: v?.position || ''
        }
      }))
    // Tanishuvchilar doim oxirida turadi.
    store.sortableConfirmations = viewersLast([...kept, ...added])
  }
  const onRemoveEv = (id) => {
    store.sortableConfirmations = store.sortableConfirmations.filter((v) => v.id !== id)
    store.payload.confirmations = store.payload.confirmations.filter((v) => v !== id)
  }

  const loadLists = () => {
    componentStore._commandTypes()
    componentStore._structures()
    fetchConfirmation()
    syncConfirmationEv()
  }

  // Modal kontenti ochilganda mount bo'ladi — shuning uchun immediate.
  watch(
    () => store.visible,
    (val) => {
      if (val && !isEdit.value) loadLists()
    },
    { immediate: true }
  )

  // Kelishuvchilar ro'yxati kech yuklansa, direktor/moliya chiqarib tashlangan variantlar qayta hisoblanadi.
  watch(
    () => [componentStore.confirmationList, store.extraConfirmations],
    () => syncConfirmationEv()
  )

  onMounted(() => {
    if (isEdit.value) loadLists()
  })

  defineExpose({ submit, fillDefaultBasis })
</script>

<template>
  <div ref="rootRef" class="command-form-body @container" :class="{ 'is-readonly': readonly }">
    <n-form
      ref="formRef"
      :model="store.payload"
      :rules="validationRules.commandFrom"
      :disabled="readonly"
      class="grid grid-cols-12 gap-x-4"
      :class="{ '@7xl:gap-x-6': isWide }"
    >
      <!-- Asosiy qism: buyruq, xodimlar va turga xos maydonlar. To'liq ekranda — chap ustun. -->
      <div
        class="col-span-12 grid grid-cols-12 gap-x-4 content-start"
        :class="{ '@7xl:col-span-7': isWide }"
      >
        <div v-if="store.fromApplication" class="col-span-12 mb-4">
          <n-alert type="info" :show-icon="true">
            <template #header>
              {{
                $t('applicationCommand.basedOn', {
                  number: store.fromApplication.number,
                  electronic: store.fromApplication.electronic_number,
                  type: store.fromApplication.type_name
                })
              }}
            </template>
            {{ $t('applicationCommand.locked') }}
          </n-alert>
        </div>
        <!--      Command header-->
        <div class="col-span-12">
          <div
            class="form-card grid grid-cols-12 gap-2 border border-surface-line border-dashed px-3 py-2 rounded-md bg-surface-ground"
          >
            <div class="col-span-6 @4xl:col-span-2">
              <n-form-item
                :label="$t(`documentPage.command.form.command_number`)"
                path="command_number"
              >
                <n-input class="w-full" type="text" v-model:value="store.payload.command_number" />
              </n-form-item>
            </div>
            <div class="col-span-6 @4xl:col-span-2">
              <n-form-item :label="$t(`documentPage.command.form.command_date`)" path="command_date">
                <UIDayPicker
                  class="w-full"
                  v-model:value="store.payload.command_date"
                  mode="day"
                  :is-date-disabled="isCommandDateDisabled"
                  :disabled="isEdit"
                />
              </n-form-item>
            </div>
            <div class="col-span-12 @4xl:col-span-8">
              <n-form-item :label="$t(`documentPage.command.form.type`)" path="command_type">
                <n-select
                  :value="typeValue"
                  :disabled="isEdit || lockedByApplication"
                  filterable
                  :options="typeOptions"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.commandTypeLoading"
                  @update:value="onPickType"
                />
              </n-form-item>
            </div>
          </div>
        </div>

        <div v-if="!isFreeCommand" class="col-span-12">
          <div
            class="mt-2 form-card grid grid-cols-12 gap-2 border border-surface-line border-dashed px-3 py-2 rounded-md bg-surface-ground"
          >
            <div
              class="col-span-12 @xl:col-span-6 flex"
              :class="{ 'pointer-events-none opacity-70': lockedByApplication }"
              :aria-disabled="lockedByApplication || undefined"
            >
              <n-form-item
                class="w-full"
                :label="$t(`documentPage.form.organization`)"
                path="organization_id"
              >
                <UISelect
                  :options="componentStore.structureList"
                  :modelV="store.payload.organization_id"
                  @updateModel="onChangeStructure"
                  :checkedVal="store.structureCheck"
                  @updateCheck="(v) => (store.structureCheck = v)"
                  v-model:search="componentStore.structureParams.search"
                  @onSearch="componentStore._structures"
                  :loading="componentStore.structureLoading"
                  :multiple="false"
                  :auto-select="true"
                />
              </n-form-item>
            </div>
            <div class="col-span-12 @xl:col-span-6 flex" v-if="isCancelCommand">
              <n-form-item
                class="w-full"
                :label="$t(`commandPage.form_75.cancel_command_id`)"
                path="cancel_command_id"
              >
                <SuperSelect
                  :disabled="store.payload.organization_id.length === 0"
                  :options="store.cancelCommandList"
                  :loading="store.cancelCommandLoading"
                  :total-count="store.totalCancelCommand"
                  :per-page="store.cancelCommandParams.per_page"
                  v-model:value="store.payload.cancel_command_id"
                  v-model:search="store.cancelCommandParams.search"
                  value-field="id"
                  :render-label="renderCancelCommandLabel"
                  :render-tag="renderCancelCommandTag"
                  @onSearch="onSearchCancelCommand"
                  @onScrollEv="onScrollCancelCommand"
                />
              </n-form-item>
            </div>
            <div class="col-span-12 @xl:col-span-6 flex" v-else-if="!isPositionCommencement && !isReinstatement">
              <template v-if="store.isSingleSelect">
                <n-form-item class="w-full" :label="$t(`documentPage.form.worker`)" path="worker">
                  <SuperSelect
                    :disabled="store.payload.organization_id.length === 0"
                    :max-tag-count="1"
                    :options="store.workerList"
                    :loading="store.workerLoading"
                    :total-count="store.totalWorker"
                    :per-page="store.workerParams.per_page"
                    v-model:value="store.payload.worker"
                    v-model:search="store.workerParams.search"
                    value-field="id"
                    @update:value="onChangeWorker"
                    @onSearch="onSearchEv"
                    @onScrollEv="onScrollEv"
                  />
                </n-form-item>
              </template>
              <template v-else>
                <n-form-item class="w-full" :label="$t(recipientLabelKey)" path="workers">
                  <div class="flex items-center gap-2 w-full">
                    <SuperSelect
                      class="flex-1 min-w-0"
                      multiple
                      :disabled="store.payload.organization_id.length === 0 || lockedByApplication"
                      :max-tag-count="1"
                      :options="store.workerList"
                      :loading="store.workerLoading"
                      :total-count="store.totalWorker"
                      :per-page="store.workerParams.per_page"
                      v-model:value="store.payload.workers"
                      v-model:search="store.workerParams.search"
                      value-field="id"
                      :render-label="renderRecipientLabel"
                      @update:value="onChangeWorkers"
                      @onSearch="onSearchEv"
                      @onScrollEv="onScrollEv"
                    />
                    <!-- Moddiy yordam (73): xodim ↔ pensioner almashtirgich.
                           Matnsiz — joriy rejim select LABELIDA ko'rinadi.
                           Pensionerda foto yo'q — render fallback avatar qo'yadi. -->
                    <n-switch
                      v-if="store.payload.command_type === 73 && !lockedByApplication"
                      :value="store.recipientType === 'pensioner'"
                      :disabled="store.payload.organization_id.length === 0"
                      @update:value="onToggleRecipient"
                    />
                  </div>
                </n-form-item>
              </template>
            </div>
          </div>
        </div>
        <div class="col-span-12 mt-2">
          <template v-if="isVacationGrant">
            <VacationGrantForm ref="vacationGrant" :readonly="readonly" :locked="isEdit" @type="onVacationVariant" />
          </template>
          <template v-else-if="isVacationRecall">
            <VacationRecallForm ref="vacationRecall" :readonly="readonly" />
          </template>
          <template v-else-if="isVacationExtend">
            <VacationExtendForm ref="vacationExtend" :readonly="readonly" />
          </template>
          <template v-else-if="store.payload.command_type === 41">
            <VacationForm_41 ref="vacationForm_41" />
          </template>
          <template v-else-if="[34, 35, 39].includes(store.payload.command_type)">
            <CancelCommandForm_34 ref="cancelCommandForm_34" />
          </template>
          <template v-else-if="commandIdList.includes(store.payload.command_type)">
            <CancelForm_32 ref="cancelForm_32" />
          </template>
          <template v-else-if="store.payload.command_type === 44">
            <VacationForm_44 ref="vacationForm_44" />
          </template>
          <template v-else-if="store.payload.command_type === 43">
            <VacationForm_43 ref="vacationForm_43" />
          </template>
          <template v-else-if="store.payload.command_type === 45">
            <VacationForm_45 ref="vacationForm_45" />
          </template>
          <template v-else-if="store.payload.command_type === 46">
            <CommandForm_46 ref="commandForm_46" />
          </template>
          <template v-else-if="store.payload.command_type === 48">
            <VacationForm_48 ref="vacationForm_48" />
          </template>
          <template v-else-if="store.payload.command_type === 49">
            <VacationForm_49 ref="vacationForm_49" />
          </template>
          <template v-else-if="store.payload.command_type === 47">
            <CommandForm_47 ref="commandForm_47" />
          </template>
          <template v-else-if="store.payload.command_type === 50">
            <CommandForm_50 ref="commandForm_50" />
          </template>
          <template v-else-if="store.payload.command_type === 55">
            <VacationForm_55 ref="vacationForm_55" />
          </template>
          <template
            v-else-if="store.payload.command_type === 62 || store.payload.command_type === 61"
          >
            <VacationForm_62 ref="vacationForm_62" />
          </template>

          <template v-else-if="[51, 52, 53, 54].includes(store.payload.command_type)">
            <CommandFrom_51 ref="vacationForm_51" />
          </template>
          <template v-else-if="store.payload.command_type === 26">
            <CommandForm_26 ref="commandForm_26" />
          </template>
          <template v-else-if="store.payload.command_type === 71">
            <CommandForm_71 ref="vacationForm_71" />
          </template>
          <template v-else-if="store.payload.command_type === 72">
            <CommandForm_72 ref="vacationForm_72" />
          </template>
          <template v-else-if="store.payload.command_type === 73">
            <CommandForm_73 ref="vacationForm_73" />
          </template>
          <template v-else-if="store.payload.command_type === 81">
            <CommandForm_81 ref="commandForm_81" />
          </template>
          <template v-else-if="store.payload.command_type === 74">
            <CommandForm_74 ref="commandForm_74" />
          </template>
          <template v-else-if="store.payload.command_type === 56">
            <CommandForm_56 ref="commandForm_56" />
          </template>
          <template v-else-if="store.payload.command_type === 57">
            <CommandForm_57 ref="commandForm_57" />
          </template>
          <template v-else-if="store.payload.command_type === 58">
            <CommandForm_58 ref="commandForm_58" />
          </template>
          <template v-else-if="store.payload.command_type === 59">
            <CommandForm_59 ref="commandForm_59" />
          </template>
          <template v-else-if="store.payload.command_type === 60">
            <CommandForm_60 ref="commandForm_60" />
          </template>
          <template v-else-if="[76, 77, 78].includes(store.payload.command_type)">
            <CommandForm_76 ref="commandForm_76" />
          </template>
          <template v-else-if="store.payload.command_type === 79">
            <CommandForm_79 ref="commandForm_79" />
          </template>
          <template v-else-if="store.payload.command_type === 82">
            <CommandForm_82 ref="commandForm_82" />
          </template>
          <template v-else-if="store.payload.command_type === 86">
            <CommandForm_86 ref="commandForm_86" />
          </template>
          <template v-else-if="store.payload.command_type === 87">
            <CommandForm_87 ref="commandForm_87" />
          </template>
          <template v-else-if="store.payload.command_type === 88">
            <CommandForm_88 ref="commandForm_88" />
          </template>
          <template v-else-if="store.payload.command_type === 89">
            <CommandForm_89 ref="commandForm_89" />
          </template>
          <template v-else-if="EXTRA_DUTY_TYPES.includes(store.payload.command_type)">
            <CommandForm_ExtraDuty
              :key="store.payload.command_type"
              ref="commandFormExtraDuty"
              :type="store.payload.command_type"
            />
          </template>
          <template v-else-if="store.payload.command_type === 80">
            <CommandForm_80 ref="commandForm_80" />
          </template>
          <template v-else-if="isCancelCommand">
            <CommandForm_75 ref="commandForm_75" />
          </template>
          <template v-else-if="isFreeCommand">
            <CommandForm_90 ref="commandForm_90" />
          </template>
          <template v-else-if="isPositionCommencement">
            <CommandForm_5 ref="commandForm_5" />
          </template>
          <template v-else-if="isReinstatement">
            <CommandForm_8 ref="commandForm_8" />
          </template>

          <template v-else>
            <EmptyForm />
          </template>
          <div
            v-if="showBasis"
            class="form-card grid grid-cols-12 gap-2 border border-surface-line border-dashed px-3 py-2 rounded-md bg-surface-ground mt-2 first:mt-0"
          >
            <CommandBasisField ref="basisField" :get-data="basisData" />
          </div>
        </div>
      </div>
      <!-- Imzolovchilar. To'liq ekranda — o'ng ustun, skrollda yopishib turadi. -->
      <div
        class="col-span-12 mt-2"
        :class="{
          'mb-2': !isEdit,
          '@7xl:col-span-5 @7xl:mt-0 @7xl:self-start @7xl:sticky @7xl:top-0 @7xl:max-h-[calc(100dvh-110px)] @7xl:overflow-y-auto @7xl:overflow-x-hidden @7xl:mb-0':
            isWide
        }"
      >
        <div
          v-if="isWide"
          class="hidden @7xl:flex items-center gap-2 mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-textColor3"
        >
          {{ $t('documentPage.command.dataTab.sectionSigners') }}
        </div>
        <div
          class="form-card grid grid-cols-12 gap-2 border border-surface-line border-dashed px-3 py-2 rounded-md bg-surface-ground"
        >
          <div class="col-span-12">
            <n-form-item :label="$t(`documentPage.command.form.director_id`)" path="director_id">
              <n-select
                value-field="id"
                label-field="last_name"
                v-model:value="store.payload.director_id"
                :options="directorOptions"
                filterable
                :filter="filterPerson"
                :loading="componentStore.confirmationLoading"
                :render-label="renderLabel"
                :virtual-scroll="false"
                :render-tag="renderValue"
                @update:value="syncConfirmationEv"
              />
            </n-form-item>
          </div>
          <!-- Tahrirda kelishuvchilar faqat ko'rinadi; qalam bosilsa — shu yerda tahrirlanadi. -->
          <div v-if="!signerEditorOpen" class="col-span-12">
            <CommandSignersSummary
              :can-edit="canEditSigners && !readonly"
              @edit="editingSigners = true"
            />
          </div>
          <div v-if="signerEditorOpen" class="col-span-12">
            <!-- Tahrirda: xulosadagi kabi sarlavha qatori — chapda nom, o'ngda tahrirni yopish (✓).
                 O'zgarishlar «Saqlash» bosilguncha shu yerda qoladi. -->
            <div v-if="isEdit" class="flex items-center gap-3 mb-2">
              <span class="text-sm text-textColor1">{{ $t('documentPage.command.form.confirm') }}</span>
              <div class="ml-auto">
                <n-button
                  size="small"
                  circle
                  secondary
                  type="primary"
                  :title="$t('documentPage.command.dataTab.signers.done')"
                  :aria-label="$t('documentPage.command.dataTab.signers.done')"
                  @click="editingSigners = false"
                >
                  <template #icon>
                    <n-icon><Checkmark16Regular /></n-icon>
                  </template>
                </n-button>
              </div>
            </div>
            <n-form-item
              :label="$t(`documentPage.command.form.confirm`)"
              :show-label="!isEdit"
              path="confirmations"
              :validation-status="accountantTouched && accountantMissing ? 'error' : undefined"
              :feedback="accountantTouched && accountantMissing ? $t('documentPage.command.form.accountantRequired') : undefined"
            >
              <n-select
                :disabled="!store.payload.director_id"
                value-field="id"
                multiple
                v-model:value="store.payload.confirmations"
                :options="confirmationList"
                filterable
                :filter="filterPerson"
                :loading="componentStore.confirmationLoading"
                :render-label="renderLabel"
                :virtual-scroll="false"
                :render-tag="renderValue"
                @update:value="onChangeConfirmation"
                :max-tag-count="1"
              />
            </n-form-item>
          </div>
          <div v-if="signerEditorOpen && store.sortableConfirmations?.length" class="col-span-12">
            <CommandSigners />
          </div>
        </div>
      </div>
    </n-form>
  </div>
</template>

<style scoped>
  /* Faqat ko'rish rejimi — maydonlar o'qiladi, lekin o'zgartirilmaydi. */
  .command-form-body.is-readonly :deep(form) {
    pointer-events: none;
  }
  /* Xato matni uchun joy faqat xato chiqqanda ochiladi — karta ixcham turadi. */
  .form-card :deep(.n-form-item-feedback-wrapper) {
    min-height: 0;
    max-height: 0;
    overflow: hidden;
  }
  /* Kechikish: maydondan chiqib tugma bosilganda u kursor ostidan siljib ketmasin. */
  .form-card :deep(.n-form-item-feedback-wrapper:has(.n-form-item-feedback)) {
    max-height: 60px;
    transition: max-height 0.15s ease 0.3s;
  }
  /* Kelishuvchi qatori: chekkasi yuqoridagi input'lar bilan bir chiziqda. */
  .form-card :deep(.signer-row) {
    padding: 4px 12px;
    border-radius: 8px;
  }
</style>
