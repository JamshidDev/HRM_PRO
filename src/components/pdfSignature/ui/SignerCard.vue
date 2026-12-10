<script setup>
  import { UIUser, UIStatus, UIChip } from '@/components/index.js'
  import { NIcon } from 'naive-ui'
  import {
    Link28Filled,
    Chat20Filled,
    MoreVertical20Filled,
    ArrowRepeatAll20Regular,
    Delete20Regular,
    Dismiss16Filled,
    Eye16Filled,
    Person16Filled,
    Edit16Filled
  } from '@vicons/fluent'
  import { STATUS } from '../utils/approvalHistory.js'
  import { signerTone } from '../utils/eventMeta.js'
  import i18n from '@/i18n/index.js'
  import icons from '@/assets/icons'

  const { t } = i18n.global

  const props = defineProps({
    item: { type: Object, required: true },
    isLast: { type: Boolean, default: false },
    isSelf: { type: Boolean, default: false },
    canLink: { type: Boolean, default: false },
    linkLoading: { type: Boolean, default: false },
    // Link tugmasi nofaol: navbati kelmagan, rad etgan yoki hujjat rad etilgan (sababi — `linkReason`).
    linkDisabled: { type: Boolean, default: false },
    // Nofaol link sababi (tooltip): navbat kelmagan / rad etgan / hujjat rad etilgan.
    linkReason: { type: String, default: null },
    // Tartibli marshrut: kelishuvchining navbat raqami (parallelda null).
    step: { type: Number, default: null },
    // Hozir shu kelishuvchining navbati / u hali navbatini kutyapti.
    current: { type: Boolean, default: false },
    waiting: { type: Boolean, default: false },
    // Kutayotgan kartada «Navbat kutmoqda» chipi ko'rinsinmi (ketma-ket marshrutda faqat keyingi navbatdagida).
    waitChip: { type: Boolean, default: true },
    // HR amallari menyusi (qayta kelishuvga yuborish, o'chirish).
    canManage: { type: Boolean, default: false }
  })

  const emit = defineEmits(['link', 'chat', 'action'])

  const menuIcon = (icon, cls) => () => h(NIcon, { class: cls }, { default: () => h(icon) })
  const menuOptions = computed(() => [
    {
      key: 'resend',
      label: t('documentPage.signature.approval.signerMenu.resend'),
      icon: menuIcon(ArrowRepeatAll20Regular)
    },
    {
      key: 'remove',
      // Xavfli amal — qizil.
      label: () =>
        h('span', { class: 'text-fig-text-red' }, t('documentPage.signature.approval.signerMenu.remove')),
      icon: menuIcon(Delete20Regular, 'text-fig-text-red')
    }
  ])

  const tone = computed(() => signerTone(props.item.status?.id))
  // Kartadagi ism: to'liq F.I.O. bitta qatorda; sig'masa «…» bilan kesiladi — to'liq F.I.O. sichqoncha ustida.
  const cardName = computed(() =>
    [props.item.worker?.last_name, props.item.worker?.first_name, props.item.worker?.middle_name]
      .filter(Boolean)
      .join(' ')
  )
  // Timeline tuguni — yonidagi kartaga mos: chegarasi kartaning chegarasi bilan bir xil (rad etilgan — qizil),
  // rangi kartadagi holat chipi bilan bir xil (✓ badge-check yashil, rad etilgan — ✕ qizil, tanishdi — ko'z indigo).
  // Tanishuvchi — ko'z, xodim — odam, imzo kutilayotganda — qalam; navbat kutayotgan — kulrang.
  const node = computed(() => {
    const id = props.item.status?.id
    if (id === STATUS.success)
      return { icon: icons.figBadgeCheck, cls: 'bg-fig-chip-green text-fig-chip-green-text' }
    if (id === STATUS.rejected)
      return { icon: Dismiss16Filled, cls: 'bg-fig-red-50 text-fig-text-red', bold: true }
    if (props.item.type === 'r')
      return id >= STATUS.read
        ? { icon: Eye16Filled, cls: 'bg-fig-chip-indigo text-fig-chip-indigo-text' }
        : { icon: Eye16Filled, cls: 'bg-fig-bg-disable text-fig-text-tertiary' }
    const icon = props.item.type === 'w' ? Person16Filled : Edit16Filled
    // Navbat kutayotgan yoki «Ko'rilgan» — chip kulrang, tugun ham kulrang
    if (props.waiting || id === STATUS.read) return { icon, cls: 'bg-fig-bg-disable text-fig-text-tertiary' }
    // Kartadagi «Jarayonda» chipi bilan bir rang (amber)
    return { icon, cls: 'bg-fig-chip-amber text-fig-chip-amber-text' }
  })
  // Lavozim o'rniga ishtirokchi turi (Rahbar, Kelishuvchi, Yurist...); lavozim — sichqoncha ustida.
  const roleLabel = computed(() => {
    if (props.item.type === 'w') return t('content.worker')
    if (props.item.type === 'r') return t('applicationPage.forward.roleView')
    return props.item.kind_name || props.item.position
  })
  // Hali imzolamagan/rad etmagan kelishuvchi tugunida belgi o'rniga navbat raqami.
  const isDone = computed(() => [STATUS.success, STATUS.rejected].includes(props.item.status?.id))
  const showStep = computed(() => props.step != null && !isDone.value)
</script>

<template>
  <div class="flex gap-1.5">
    <!-- Stepper tuguni va keyingi bosqichga ulovchi chiziq. Tugun kartaning tepa qatoriga tekislangan;
         chap tomonda ortiqcha bo'shliq yo'q (to'lqin kichik — chetda kesilmaydi) -->
    <div class="flex flex-col items-center shrink-0 pt-3 pl-1">
      <div
        class="signer-node relative size-7 rounded-full border flex items-center justify-center"
        :class="current ? 'border-primary bg-primary text-white' : [node.cls, tone.card]"
      >
        <!-- Navbati kelgan kelishuvchi tugunidan tarqaladigan to'lqin (ripple) -->
        <template v-if="current">
          <span class="signer-ripple" aria-hidden="true"></span>
          <span class="signer-ripple signer-ripple--late" aria-hidden="true"></span>
        </template>
        <span v-if="showStep" class="relative text-xs font-bold tabular-nums">{{ step }}</span>
        <n-icon v-else size="16" class="relative" :class="!current && node.bold && 'signer-node__icon--bold'"><component :is="node.icon" /></n-icon>
      </div>
      <div v-if="!isLast && step != null" class="signer-line w-0.5 flex-1 mt-1 rounded-full" :class="tone.line"></div>
    </div>

    <div
      class="signer-card flex-1 min-w-0 mb-1.5 rounded-xl border overflow-hidden shadow-[0_1px_3px_rgb(16_24_40/0.08)]"
      :class="[
        tone.card,
        'bg-surface-section',
        current && 'signer-card--current'
      ]"
    >
      <!-- Chapda: F.I.O. (bitta qator, sig'masa «…»; to'liq F.I.O. sichqoncha ustida) va rol.
           O'ngda: tepada holat chipi, ostida tugmalar (havola, chat, ⋮). Sana kartada yo'q — u «Tarix» da. -->
      <div class="flex items-center gap-2 px-2 py-1.5">
        <UIUser
          class="flex-1 min-w-0"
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
            <div :title="cardName" class="w-full truncate text-xs font-medium text-textColor1 leading-[1.3]">
              {{ cardName }}
            </div>
          </template>
          <template #position>
            <span :title="item.position || ''" class="block w-full truncate leading-[1.3] text-textColor3 text-[11px]">
              {{ roleLabel }}
              <span v-if="isSelf" class="text-primary font-medium">
                · {{ $t('documentPage.signature.approval.you') }}</span>
            </span>
          </template>
        </UIUser>

        <div class="shrink-0 flex flex-col items-end justify-between gap-1 self-stretch">
          <UIChip v-if="current" tone="brand" compact :label="$t('documentPage.signature.approval.nowTurn')" />
          <UIChip
            v-else-if="item.type === 'r'"
            compact
            :tone="item.status?.id >= 2 ? 'indigo' : 'neutral'"
            :label="
              item.status?.id >= 2
                ? $t('applicationPage.forward.viewerRead')
                : $t('applicationPage.forward.viewerWaiting')
            "
          />
          <UIChip
            v-else-if="waiting && waitChip"
            compact
            tone="neutral"
            :label="$t('documentPage.signature.approval.waitingTurn')"
          />
          <UIStatus v-else-if="!waiting" compact :tooltip="false" :status="item.status" />
          <div v-if="canLink || !isSelf || canManage" class="mt-auto flex items-center gap-1">
            <n-tooltip v-if="canLink" trigger="hover">
              <template #trigger>
                <n-button
                  :loading="linkLoading || undefined"
                  :disabled="linkDisabled"
                  circle
                  secondary
                  type="info"
                  size="tiny"
                  :aria-label="$t('documentPage.signature.link')"
                  @click="emit('link', item)"
                >
                  <template #icon><Link28Filled /></template>
                </n-button>
              </template>
              {{ linkDisabled ? linkReason || $t('signature.linkWaitTurn') : $t('documentPage.signature.link') }}
            </n-tooltip>
            <n-tooltip v-if="!isSelf" trigger="hover">
              <template #trigger>
                <n-button
                  circle
                  secondary
                  type="primary"
                  size="tiny"
                  :aria-label="$t('documentPage.signature.approval.chat')"
                  @click="emit('chat', item)"
                >
                  <template #icon>
                    <n-icon size="14"><Chat20Filled /></n-icon>
                  </template>
                </n-button>
              </template>
              {{ $t('documentPage.signature.approval.chat') }}
            </n-tooltip>
            <n-dropdown
              v-if="canManage"
              trigger="click"
              placement="bottom-end"
              :options="menuOptions"
              @select="(key) => emit('action', { key, item })"
            >
              <n-button
                circle
                quaternary
                size="tiny"
                :aria-label="$t('documentPage.signature.approval.signerMenu.title')"
              >
                <template #icon>
                  <n-icon size="14"><MoreVertical20Filled /></n-icon>
                </template>
              </n-button>
            </n-dropdown>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
  /* Navbatdagi kelishuvchi: ko'k chegara + yengil ko'k fon — ro'yxatda birinchi ko'zga tashlanadi */
  .signer-card.signer-card--current {
    border-color: var(--primary-color);
    box-shadow: 0 0 0 1px var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 6%, var(--surface-section));
  }


  /* Rad etilgan tugunidagi ✕ — ingichka chiqardi, chiziq qalinlashtirildi */
  .signer-node__icon--bold :deep(path) {
    stroke: currentColor;
    stroke-width: 1.1px;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  /* Ixcham karta: avatar 40 → 32px */
  .signer-card :deep(.n-avatar) {
    --n-merged-size: 32px !important;
  }




  /* Tugundan tashqariga kengayib, so'nib boradigan halqa; ikkinchisi yarim davr kechikadi */
  .signer-ripple {
    position: absolute;
    inset: -1px;
    border-radius: 9999px;
    background: var(--color-primary);
    opacity: 0;
    pointer-events: none;
    animation: signer-ripple 2s cubic-bezier(0, 0, 0.2, 1) infinite;
  }

  .signer-ripple--late {
    animation-delay: 1s;
  }

  @keyframes signer-ripple {
    0% {
      transform: scale(1);
      opacity: 0.45;
    }
    100% {
      transform: scale(1.3);
      opacity: 0;
    }
  }

  /* Harakatni kamaytirish so'ralgan bo'lsa to'lqin ko'rsatilmaydi */
  @media (prefers-reduced-motion: reduce) {
    .signer-ripple {
      display: none;
    }
  }
</style>
