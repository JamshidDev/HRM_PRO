<script setup>
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import icons from '@/assets/icons'
  import { ArrowUndo20Regular, Edit20Regular } from '@vicons/fluent'
  import { UIBadge, UIConfirm, UIFigBlock, UIFigField } from '@/components/index.js'
  import {
    useAccountStore,
    useContractEditStore,
    useOldCareerStore,
    useWorkerProfileStore
  } from '@/store/modules/index.js'
  import ContractEditModal from './ContractEditModal.vue'

  /** Ishga qabul shartnomasi (`contract`) yoki joriy lavozim (`current`). */
  const props = defineProps({
    item: { type: Object, required: true },
    kind: { type: String, default: 'current' }
  })

  const { t } = i18n.global
  const P = 'workerProfile.position'

  const isContract = computed(() => props.kind === 'contract')
  const contract = computed(() => props.item.contract)
  const accountStore = useAccountStore()
  const editStore = useContractEditStore()
  const opening = ref(false)
  const onEdit = async () => {
    opening.value = true
    try {
      await editStore._openDetails(contract.value.id)
    } catch {
      // Xatoni interceptor ko'rsatadi.
    } finally {
      opening.value = false
    }
  }
  const canWrite = computed(() => accountStore.checkPermission(accountStore.pn.hrContractsWrite))
  const canEdit = computed(
    () => isContract.value && Boolean(contract.value?.can_edit) && canWrite.value
  )

  // Backend nishonni faqat shtat joyi mavjud va vakant bo'lsa beradi.
  const returnTarget = computed(() =>
    !isContract.value && canWrite.value ? contract.value?.return_target : null
  )
  const RETURN_EFFECTS = ['effectCareer', 'effectOrders', 'effectLinked', 'irreversible']
  const returnVisible = ref(false)
  const returning = ref(false)
  const profileStore = useWorkerProfileStore()
  const careerStore = useOldCareerStore()
  const onReturn = async () => {
    returning.value = true
    try {
      await $ApiService.contractService._returnPosition({ id: contract.value.id })
      returnVisible.value = false
      profileStore._index()
      careerStore._unified()
    } catch {
      // Xatoni interceptor ko'rsatadi.
    } finally {
      returning.value = false
    }
  }
  const moved = computed(() => Boolean(props.item.origin?.moved))

  // Muddat yo'q: muayyan (6) shartnomada — kiritilmagan, boshqalarda — muddatsiz.
  const contractToDate = computed(() => {
    const c = contract.value
    if (c?.contract_to_date) return Utils.timeOnlyDate(c.contract_to_date)
    return c?.type?.id === 6 ? t(`${P}.contractToDateMissing`) : t(`${P}.contractIndefinite`)
  })

  const docText = (number, date) =>
    [number ? `№ ${number}` : null, date ? Utils.timeOnlyDate(date) : null]
      .filter(Boolean)
      .join(' · ')

  const basis = computed(() => {
    if (!moved.value) {
      const c = contract.value
      return c ? `${t(`${P}.basisContract`)} ${docText(c.number, c.contract_date)}`.trim() : null
    }
    const a = props.item.origin.agreement
    return a
      ? `${t(`${P}.basisAgreement`)} ${docText(a.number, a.date)}`.trim()
      : t(`${P}.contractToDateMissing`)
  })

  const electronicNumber = computed(() =>
    moved.value ? props.item.origin.agreement?.electronic_number : contract.value?.electronic_number
  )

  const staffFields = computed(() => [
    { label: 'workerProfile.personal.positionGroup', value: props.item.group },
    { label: 'workerProfile.personal.positionRank', value: props.item.rank },
    { label: 'workerProfile.personal.positionRate', value: props.item.rate }
  ])

  const title = computed(() => {
    if (!isContract.value) return props.item.card_name || props.item.post_name || '—'
    return contract.value?.number ? `№ ${contract.value.number}` : '—'
  })

  const fields = computed(() =>
    isContract.value
      ? [
          { label: `${P}.contractDate`, value: Utils.timeOnlyDate(contract.value?.contract_date) },
          {
            label: `${P}.hireDate`,
            value: Utils.timeOnlyDate(props.item.origin?.hired_at ?? contract.value?.contract_date)
          },
          { label: `${P}.contractToDate`, value: contractToDate.value },
          {
            label: 'documentSettings.electronicNumber',
            value: contract.value?.electronic_number
          }
        ]
      : [
          { label: `${P}.currentDate`, value: Utils.timeOnlyDate(props.item.position_date) },
          { label: `${P}.basis`, value: basis.value },
          { label: 'documentSettings.electronicNumber', value: electronicNumber.value },
          ...staffFields.value
        ]
  )
</script>

<template>
  <UIFigBlock
    class="position-block"
    :title="$t(isContract ? `${P}.contractTitle` : `${P}.currentTitle`)"
    :icon="isContract ? icons.figFile : icons.figBriefcase"
    :watermark="false"
  >
    <template v-if="isContract" #trailing>
      <UIBadge
        v-if="contract?.type?.name"
        :label="contract.type.name"
        :type="Utils.colorTypes.info"
        :show-icon="false"
      />
    </template>

    <span class="position-title">{{ title }}</span>

    <div class="position-grid" :class="isContract && 'position-grid--contract'">
      <UIFigField
        v-for="field in fields"
        :key="field.label"
        variant="plain"
        :label="$t(field.label)"
        :value="field.value || null"
      />
    </div>

    <div v-if="canEdit" class="position-note position-note--info">
      <span class="position-note__text">{{ $t(`${P}.edit.cardHint`) }}</span>
      <n-button
        size="small"
        class="shrink-0"
        :loading="opening"
        @click="onEdit"
      >
        <template #icon>
          <n-icon><Edit20Regular /></n-icon>
        </template>
        {{ $t('content.edit') }}
      </n-button>
    </div>
    <div v-if="returnTarget" class="position-note position-note--info">
      <span class="position-note__text">{{ $t(`${P}.return.hint`, { position: returnTarget.position_name }) }}</span>
      <n-button
        size="small"
        class="shrink-0"
        @click="returnVisible = true"
      >
        <template #icon>
          <n-icon><ArrowUndo20Regular /></n-icon>
        </template>
        {{ $t(`${P}.return.button`) }}
      </n-button>
    </div>

    <UIConfirm
      v-model:visible="returnVisible"
      type="warning"
      danger
      :title="$t(`${P}.return.action`)"
      :message="$t(`${P}.return.confirm`)"
      :confirm-text="$t(`${P}.return.submit`)"
      :loading="returning"
      @confirm="onReturn"
    >
      <div class="return-target">
        <span class="return-target__position">{{ returnTarget?.position_name }}</span>
        <span class="return-target__meta">
          {{ returnTarget?.department_name }} ·
          {{ $t(`${P}.return.since`, { date: Utils.timeOnlyDate(returnTarget?.position_date) }) }}
        </span>
      </div>
      <p class="return-effects-title">{{ $t(`${P}.return.effectsTitle`) }}</p>
      <ul class="return-effects">
        <li v-for="key in RETURN_EFFECTS" :key="key">{{ $t(`${P}.return.${key}`) }}</li>
      </ul>
      <p class="return-other">{{ $t(`${P}.return.otherPosition`) }}</p>
    </UIConfirm>
    <ContractEditModal v-if="canEdit" />
  </UIFigBlock>
</template>

<style lang="scss" scoped>
  .position-block {
    height: 100%;
    border-radius: 20px;

    :deep(.fig-block__header) {
      min-height: 32px;
      padding: 4px 12px;
      border-radius: 16px 16px 4px 4px;
    }

    :deep(.fig-block__body) {
      flex: 1;
      gap: 8px;
      padding: 8px 12px;
    }

    :deep(.fig-field--plain) {
      gap: 2px;
    }
  }

  .position-title {
    font-size: 16px;
    font-weight: 600;
    line-height: 22px;
    color: var(--fig-text-primary);
  }

  .position-grid {
    display: grid;
    flex: 1 0 auto;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr) minmax(0, 1fr);
    align-content: start;
    gap: 10px 16px;
    width: 100%;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--fig-bg-secondary);
  }

  .position-grid--contract {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .position-note {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    width: 100%;
    margin-top: auto;
    padding: 8px 12px;
    border: 1px solid transparent;
    border-radius: 12px;
  }

  .position-note__text {
    flex: 1 1 160px;
    font-size: 12px;
    line-height: 16px;
    color: var(--fig-text-primary);
  }

  .return-target {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--fig-bg-secondary);
    text-align: left;
  }

  .return-target__position {
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    color: var(--fig-text-primary);
  }

  .return-target__meta {
    font-size: 12px;
    line-height: 16px;
    color: var(--fig-text-secondary);
  }

  .return-effects-title {
    margin: 12px 0 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
    text-align: left;
    color: var(--fig-text-primary);
  }

  .return-effects {
    margin: 4px 0 0;
    padding-left: 18px;
    list-style: disc;
    font-size: 13px;
    line-height: 20px;
    text-align: left;
    color: var(--fig-text-secondary);

    li:last-child {
      color: var(--fig-text-red);
    }
  }

  .return-other {
    margin: 12px 0 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--fig-text-brand) 7%, transparent);
    font-size: 13px;
    line-height: 18px;
    text-align: left;
    color: var(--fig-text-primary);
  }

  .position-note--info {
    border-color: color-mix(in srgb, var(--fig-text-brand) 25%, transparent);
    background: color-mix(in srgb, var(--fig-text-brand) 7%, transparent);
  }

  @media (max-width: 976px) {
    .position-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
