<script setup>
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import icons from '@/assets/icons'
  import { UIBadge, UIFigBlock, UIFigField } from '@/components/index.js'

  /** Ishga qabul shartnomasi (`contract`) yoki joriy lavozim (`current`) — faqat ko'rish. */
  const props = defineProps({
    item: { type: Object, required: true },
    kind: { type: String, default: 'current' }
  })

  const { t } = i18n.global
  const P = 'workerProfile.position'

  const isContract = computed(() => props.kind === 'contract')
  const contract = computed(() => props.item.contract)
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

  const command = computed(() => {
    const c = props.item.origin?.command
    return (c && docText(c.number, c.date)) || null
  })

  const badge = computed(() => {
    if (isContract.value) return contract.value?.type?.name
    if (!props.item.origin) return null
    return t(moved.value ? `${P}.moved` : `${P}.unchanged`)
  })

  const staffFields = computed(() => [
    { label: 'workerProfile.personal.positionGroup', value: props.item.group },
    { label: 'workerProfile.personal.positionRank', value: props.item.rank },
    { label: 'workerProfile.personal.positionRate', value: props.item.rate }
  ])

  const fields = computed(() =>
    isContract.value
      ? [
          { label: `${P}.contractNumber`, value: contract.value?.number },
          { label: `${P}.contractDate`, value: Utils.timeOnlyDate(contract.value?.contract_date) },
          { label: `${P}.contractToDate`, value: contractToDate.value },
          {
            label: `${P}.hireDate`,
            value: Utils.timeOnlyDate(props.item.origin?.hired_at ?? contract.value?.contract_date)
          },
          {
            label: 'documentSettings.electronicNumber',
            value: contract.value?.electronic_number
          }
        ]
      : [
          { label: `${P}.currentDate`, value: Utils.timeOnlyDate(props.item.position_date) },
          { label: `${P}.basis`, value: basis.value, wide: true },
          { label: `${P}.command`, value: command.value },
          { label: 'documentSettings.electronicNumber', value: electronicNumber.value },
          ...staffFields.value
        ]
  )
</script>

<template>
  <UIFigBlock
    class="position-block"
    :title="$t(isContract ? `${P}.contractTitle` : `${P}.currentTitle`)"
    :icon="icons.figBriefcase"
    :watermark="false"
  >
    <template v-if="badge" #trailing>
      <UIBadge
        :label="badge"
        :type="!isContract && moved ? Utils.colorTypes.success : Utils.colorTypes.info"
        :show-icon="false"
      />
    </template>

    <span
      v-if="!isContract"
      class="text-sm font-semibold leading-[18px] text-fig-text-primary"
    >
      {{ item.card_name || item.post_name }}
    </span>

    <div class="position-grid" :class="isContract && 'position-grid--contract'">
      <UIFigField
        v-for="field in fields"
        :key="field.label"
        :class="field.wide && 'position-grid__wide'"
        variant="plain"
        :label="$t(field.label)"
        :value="field.value || null"
      />
    </div>
  </UIFigBlock>
</template>

<style lang="scss" scoped>
  .position-block {
    height: 100%;
    border-radius: 20px;

    :deep(.fig-block__header) {
      padding: 4px 12px;
      border-radius: 16px 16px 4px 4px;
    }

    :deep(.fig-block__body) {
      gap: 8px;
      padding: 8px 12px;
    }

    :deep(.fig-field--plain) {
      gap: 2px;
    }
  }

  .position-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px 12px;
    width: 100%;
  }

  .position-grid--contract {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .position-grid__wide {
    grid-column: span 2;
  }

  @media (max-width: 976px) {
    .position-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
