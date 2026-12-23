<script setup>
  /**
   * «Imzolash jarayoni» ro'yxatidagi bitta odam. Qatorda tugma yo'q: bosilsa tanlanadi,
   * amallar (havola, chat, HR) panel pastidagi `SignerDock` da chiqadi.
   */
  import { UIUser } from '@/components/index.js'
  import {
    Checkmark16Filled,
    Dismiss16Filled,
    Eye16Filled,
    Person16Filled,
    Edit16Filled,
    Clock16Regular
  } from '@vicons/fluent'
  import { STATUS } from '../utils/approvalHistory.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global

  const props = defineProps({
    item: { type: Object, required: true },
    selected: { type: Boolean, default: false },
    isSelf: { type: Boolean, default: false },
    // Tartibli marshrut: kelishuvchining navbat raqami (parallelda null).
    step: { type: Number, default: null },
    // Hozir shu odamning navbati / u hali navbatini kutyapti (kelishuvchi, rahbar).
    current: { type: Boolean, default: false },
    waiting: { type: Boolean, default: false },
    // «Navbat kutmoqda» matni (rahbar yopgan hujjatda navbat boshqa kelmaydi — yozilmaydi).
    waitText: { type: Boolean, default: true },
    // Hujjat muddati o'tgan, bu odam esa hali imzolamagan.
    overdue: { type: Boolean, default: false }
  })

  const emit = defineEmits(['select'])

  const fullName = computed(() =>
    [props.item.worker?.last_name, props.item.worker?.first_name, props.item.worker?.middle_name]
      .filter(Boolean)
      .join(' ')
  )

  // Lavozim o'rniga ishtirokchi turi (Rahbar, Kelishuvchi, Yurist...); lavozim — sichqoncha ustida.
  const roleLabel = computed(() => {
    if (props.item.type === 'w') return t('content.worker')
    if (props.item.type === 'r') return t('applicationPage.forward.roleView')
    return props.item.kind_name || props.item.position
  })

  const TONES = {
    brand: 'text-primary',
    green: 'text-fig-chip-green-text',
    amber: 'text-fig-chip-amber-text',
    indigo: 'text-fig-chip-indigo-text',
    red: 'text-fig-text-red',
    neutral: 'text-textColor3'
  }

  // Holat: rol yonidagi matn va avatar burchagidagi belgi bir xil rangda.
  const state = computed(() => {
    const { item } = props
    const id = item.status?.id
    if (item.type === 'r') {
      return id >= STATUS.read
        ? { tone: 'indigo', icon: Eye16Filled, text: t('applicationPage.forward.viewerRead') }
        : { tone: 'neutral', icon: Eye16Filled, text: t('applicationPage.forward.viewerWaiting') }
    }
    if (id === STATUS.success)
      return { tone: 'green', icon: Checkmark16Filled, text: item.status?.name }
    if (id === STATUS.rejected)
      return { tone: 'red', icon: Dismiss16Filled, text: item.status?.name }
    const icon = item.type === 'w' ? Person16Filled : Edit16Filled
    if (props.current)
      return { tone: 'brand', icon, text: t('documentPage.signature.approval.nowTurn') }
    if (props.waiting) {
      const text = props.waitText ? t('documentPage.signature.approval.waitingTurn') : null
      return { tone: 'neutral', icon, text }
    }
    return { tone: id === STATUS.read ? 'neutral' : 'amber', icon, text: item.status?.name }
  })

  // Hali imzolamagan/rad etmagan kelishuvchida belgi o'rniga navbat raqami.
  const showStep = computed(
    () =>
      props.step != null && ![STATUS.success, STATUS.rejected].includes(props.item.status?.id)
  )
</script>

<template>
  <div
    role="button"
    tabindex="0"
    class="signer-row rounded-xl px-2 py-1.5 cursor-pointer"
    :class="selected && 'signer-row--selected'"
    :aria-pressed="selected"
    @click="emit('select')"
    @keydown.enter.self="emit('select')"
    @keydown.space.self.prevent="emit('select')"
  >
    <div class="relative">
      <UIUser
        :short="false"
        :data="{
          photo: item.worker?.photo,
          lastName: item.worker?.last_name,
          firstName: item.worker?.first_name,
          middleName: item.worker?.middle_name,
          position: ''
        }"
      >
        <template #name>
          <div
            :title="fullName"
            class="w-full truncate text-[13px] font-semibold text-textColor1 leading-[1.35]"
          >
            {{ fullName }}
          </div>
        </template>
        <template #position>
          <div class="w-full truncate text-[11px] leading-[1.35] text-textColor3">
            <span :title="item.position || ''">{{ roleLabel }}</span>
            <span v-if="isSelf" class="text-primary font-medium">
              · {{ $t('documentPage.signature.approval.you') }}</span>
            <template v-if="state.text">
              · <span class="font-semibold" :class="TONES[state.tone]">{{ state.text }}</span>
            </template>
          </div>
          <div
            v-if="overdue"
            class="flex items-center gap-1 text-[11px] leading-[1.35] font-semibold text-fig-text-red"
          >
            <n-icon size="12"><Clock16Regular /></n-icon>
            {{ $t('documentPage.signature.approval.manage.problem') }}
          </div>
        </template>
      </UIUser>
      <!-- Avatar (36px) burchagidagi holat belgisi: navbat raqami yoki ikonka -->
      <span class="signer-row__badge" :class="TONES[state.tone]" aria-hidden="true">
        <span v-if="showStep" class="signer-row__badge-in text-[10px] font-bold tabular-nums">{{
          step
        }}</span>
        <n-icon v-else size="11" class="signer-row__badge-in"><component :is="state.icon" /></n-icon>
      </span>
    </div>
  </div>
</template>

<style scoped>
  .signer-row {
    --row-bg: var(--surface-section);
  }

  .signer-row:hover {
    --row-bg: var(--surface-ground);
    background: var(--row-bg);
  }

  /* Tanlangan qator foni va chegarasini ro'yxatdagi siljuvchi `.signer-marker` chizadi */
  .signer-row.signer-row--selected {
    --row-bg: color-mix(in srgb, var(--primary-color) 9%, var(--surface-section));
    background: transparent;
  }

  .signer-row:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }

  .signer-row :deep(.n-avatar) {
    --n-merged-size: 36px !important;
  }

  /* Ro'yxatda avatar sichqoncha ustida kattalashmaydi */
  .signer-row :deep(.n-avatar:hover) {
    transform: none;
  }

  /* Umumiy uslub rasmga qat'iy 40×52px beradi — kichik doirada o'ngi va pasti kesilib qolardi */
  .signer-row :deep(.n-avatar img) {
    width: 100%;
    height: 100%;
  }

  /* Fon — holat rangi (currentColor), atrofida qator fonidagi halqa */
  .signer-row__badge {
    position: absolute;
    left: 22px;
    top: calc(50% + 3px);
    display: flex;
    align-items: center;
    justify-content: center;
    width: 17px;
    height: 17px;
    border-radius: 9999px;
    background: currentColor;
    box-shadow: 0 0 0 2px var(--row-bg);
    pointer-events: none;
  }

  .signer-row__badge-in {
    color: var(--surface-section);
    line-height: 1;
  }
</style>
