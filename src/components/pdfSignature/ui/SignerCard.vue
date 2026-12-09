<script setup>
  import { UIUser, UIStatus, UIChip } from '@/components/index.js'
  import { NIcon } from 'naive-ui'
  import {
    Link28Filled,
    Chat20Filled,
    MoreVertical20Filled,
    ArrowRepeatAll20Regular,
    Delete20Regular,
    Checkmark16Filled,
    Dismiss16Filled,
    Eye16Filled,
    Person16Filled,
    Edit16Filled
  } from '@vicons/fluent'
  import { STATUS, lastActionDate } from '../utils/approvalHistory.js'
  import { signerTone } from '../utils/eventMeta.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global

  const props = defineProps({
    item: { type: Object, required: true },
    isLast: { type: Boolean, default: false },
    isSelf: { type: Boolean, default: false },
    events: { type: Array, default: () => [] },
    canLink: { type: Boolean, default: false },
    linkLoading: { type: Boolean, default: false },
    // Ketma-ket marshrutda navbati kelmagan — link tugmasi nofaol.
    linkDisabled: { type: Boolean, default: false },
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
  // Kartadagi ism: familiya + ism (bitta qator). Otasining ismi — faqat tooltip'dagi to'liq F.I.O. da.
  const cardName = computed(() =>
    [props.item.worker?.last_name, props.item.worker?.first_name].filter(Boolean).join(' ')
  )
  // Timeline tuguni: holatga qarab rang va belgi (soat o'rniga) — imzoladi ✓ yashil, rad etdi ✕ qizil,
  // tanishuvchi ko'z, xodim odam, imzo kutilayotganda qalam (to'ldirilgan, qalinroq); navbat kutayotgan — kulrang.
  const node = computed(() => {
    const id = props.item.status?.id
    if (id === STATUS.success)
      return { icon: Checkmark16Filled, cls: 'bg-fig-chip-green text-fig-chip-green-text border-transparent' }
    if (id === STATUS.rejected)
      return { icon: Dismiss16Filled, cls: 'bg-fig-red-100 text-fig-text-red border-transparent' }
    if (props.item.type === 'r')
      return { icon: Eye16Filled, cls: 'bg-fig-chip-indigo text-fig-chip-indigo-text border-transparent' }
    const icon = props.item.type === 'w' ? Person16Filled : Edit16Filled
    if (props.waiting) return { icon, cls: 'bg-surface-ground text-textColor3 border-surface-line' }
    // Kartadagi «Jarayonda» chipi bilan bir rang (amber)
    return { icon, cls: 'bg-fig-chip-amber text-fig-chip-amber-text border-transparent' }
  })
  const isRejected = computed(() => props.item.status?.id === STATUS.rejected)
  // Lavozim o'rniga ishtirokchi turi (Rahbar, Kelishuvchi, Yurist...); lavozim — sichqoncha ustida.
  const roleLabel = computed(() => {
    if (props.item.type === 'w') return t('content.worker')
    if (props.item.type === 'r') return t('applicationPage.forward.roleView')
    return props.item.kind_name || props.item.position
  })
  // Hali imzolamagan/rad etmagan kelishuvchi tugunida belgi o'rniga navbat raqami.
  const isDone = computed(() => [STATUS.success, STATUS.rejected].includes(props.item.status?.id))
  const showStep = computed(() => props.step != null && !isDone.value)
  const actedAt = computed(() => lastActionDate(props.events))
  const actedLabel = computed(() => {
    if (props.item.status?.id === STATUS.success)
      return t('documentPage.signature.approval.events.approved')
    if (isRejected.value) return t('documentPage.signature.approval.events.rejected')
    return null
  })
</script>

<template>
  <div class="flex gap-2">
    <!-- Stepper tuguni va keyingi bosqichga ulovchi chiziq.
         `pl-2`: navbatdagi tugun to'lqini ro'yxatning `overflow-x: clip` chetida kesilmasin -->
    <div class="flex flex-col items-center shrink-0 pt-1.5 pl-2">
      <div
        class="signer-node relative size-7 rounded-full border flex items-center justify-center"
        :class="current ? 'border-primary bg-primary text-white' : node.cls"
      >
        <!-- Navbati kelgan kelishuvchi tugunidan tarqaladigan to'lqin (ripple) -->
        <template v-if="current">
          <span class="signer-ripple" aria-hidden="true"></span>
          <span class="signer-ripple signer-ripple--late" aria-hidden="true"></span>
        </template>
        <span v-if="showStep" class="relative text-xs font-bold tabular-nums">{{ step }}</span>
        <n-icon v-else size="16" class="relative"><component :is="node.icon" /></n-icon>
      </div>
      <div v-if="!isLast && step != null" class="signer-line w-0.5 flex-1 mt-1 rounded-full" :class="tone.line"></div>
    </div>

    <div
      class="signer-card flex-1 min-w-0 mb-1.5 rounded-xl border overflow-hidden shadow-[0_1px_2px_rgb(16_24_40/0.04)]"
      :class="[
        tone.card,
        'bg-surface-section',
        isSelf && !current && 'ring-1 ring-fig-blue-300',
        current && 'signer-card--current'
      ]"
    >
      <!-- Bitta blok: chapda ism (2 qatorgacha), lavozim va harakat vaqti | o'ngda holat va tugmalar -->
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
          <!-- Ism bitta qatorda: familiya + ism (otasining ismi ikkinchi qatorga tushib, qator «sinib» ko'rinardi).
               To'liq F.I.O. sichqoncha ustida -->
          <template #name="{ title }">
            <div :title="title" class="w-full truncate text-xs font-medium text-textColor1 leading-[1.3]">
              {{ cardName }}
            </div>
          </template>
          <template #position>
            <n-ellipsis
              :tooltip="false"
              :title="item.position || ''"
              class="w-full leading-[1.3] text-textColor3 text-[11px]"
            >
              {{ roleLabel }}
              <span v-if="isSelf" class="text-primary font-medium">
                · {{ $t('documentPage.signature.approval.you') }}</span>
            </n-ellipsis>
            <div v-if="actedAt && actedLabel" class="mt-0.5 text-[11px] leading-[1.3] text-textColor3 tabular-nums truncate">
              {{ actedLabel }} · {{ actedAt.format('DD.MM.YYYY HH:mm') }}
            </div>
          </template>
        </UIUser>

        <!-- O'ng ustun: tepada holat chipi, ostida tugmalar (havola, chat, ⋮) — alohida pastki qator yo'q -->
        <div class="shrink-0 flex flex-col items-end justify-between gap-1 self-stretch">
          <UIChip v-if="current" tone="brand" compact :label="$t('documentPage.signature.approval.nowTurn')" />
          <UIChip
            v-else-if="item.type === 'r'"
            compact
            :tone="item.status?.id >= 2 ? 'green' : 'neutral'"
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
              {{ linkDisabled ? $t('signature.linkWaitTurn') : $t('documentPage.signature.link') }}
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
      transform: scale(1.6);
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
