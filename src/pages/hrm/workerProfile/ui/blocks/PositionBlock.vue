<script setup>
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import icons from '@/assets/icons'
  import { Edit20Regular } from '@vicons/fluent'
  import { UIBadge, UIFigBlock, UIFigField } from '@/components/index.js'
  import { useAccountStore, useContractEditStore } from '@/store/modules/index.js'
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
