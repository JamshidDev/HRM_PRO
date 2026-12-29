<script setup>
  import { useRoute } from 'vue-router'
  import dayjs from 'dayjs'
  import { Edit24Regular, Delete24Regular, Info24Filled } from '@vicons/fluent'
  import {
    UITable,
    UIDrawer,
    UIProfileSection,
    UIProfileEmpty
  } from '@/components/index.js'
  import { useOldCareerStore, useWorkerProfileStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import UIHelper from '@/utils/UIHelper.js'
  import i18n from '@/i18n/index.js'
  import PositionBlock from '../ui/blocks/PositionBlock.vue'
  import PositionBlockSkeleton from '../ui/blocks/PositionBlockSkeleton.vue'
  import StajCards from '@/components/worker/ui/shared/StajCards.vue'
  import createForm from '@/pages/hrm/oldCareer/ui/createForm.vue'
  import { useServerCountdown } from '@/composables/useServerCountdown.js'
  import { CAREER_EDIT_DEADLINE } from '@/utils/careerEditDeadline.js'
  import { useDaysOff } from '@/composables/useDaysOff.js'
  import { continuousWarning, diffYmd, formatYmd, stajCards as buildStajCards } from '@/utils/careerStaj.js'

  /** Figma "Ish faoliyati" bobi (node 2667:253173) */
  const { t } = i18n.global
  const route = useRoute()
  const store = useWorkerProfileStore()
  const careerStore = useOldCareerStore()

  // Tahrirlash muddati (DAS-20909): taymer paneli butun ilova tepasida (DeadlineBar);
  // bu yerda muddat tugagach qo'shish / tahrirlash / o'chirish yashiriladi. Vaqt — server soati bo'yicha.
  const { expired: deadlineOver } = useServerCountdown(CAREER_EDIT_DEADLINE)
  const canEditCareer = computed(() => !deadlineOver.value)

  // Muddat forma ochiq turganda tugasa — forma yopiladi.
  watch(deadlineOver, (v) => {
    if (v) careerStore.visible = false
  })

  // Store'da oldingi xodim qolgan bo'lishi mumkin — faqat shu sahifadagi xodim ko'rsatiladi.
  const profileReady = computed(() => store.data?.uuid === route.query.id)
  const profileLoading = computed(() => !profileReady.value && store.loading)
  const stajLoading = computed(
    () => profileLoading.value || (careerStore.loading && !careerStore.unifiedList.length)
  )

  // FXSH (shartnoma turi 2) — lavozim kartasi ko'rsatilmaydi, unda shtat yo'q
  const positions = computed(() =>
    profileReady.value ? (store.positionList ?? []).filter((v) => v.contract?.type?.id !== 2) : []
  )

  // Buyruqdan kelgan qatorni kim/qachon o'zgartirgani.
  const editedHint = (e) =>
    [Utils.timeOnlyDate(e.at) + ' ' + dayjs(e.at).format('HH:mm'), e.by].filter(Boolean).join(' · ')

  const columns = computed(() => [
    { key: 'post_name', title: t('oldCareerPage.form.post_name'), minWidth: 260 },
    { key: 'from_date', title: t('oldCareerPage.form.from_date'), width: 120 },
    { key: 'to_date', title: t('oldCareerPage.form.to_date'), width: 130 },
    { key: 'command', title: t('oldCareerPage.command'), width: 230 },
    { key: 'experience', title: t('oldCareerPage.experience'), width: 150 }
  ])

  const duration = (from, to) => formatYmd(diffYmd(from, to))

  const commandText = (c) =>
    c
      ? [c.number ? `№ ${c.number}` : null, c.date ? Utils.timeOnlyDate(c.date) : null]
          .filter(Boolean)
          .join(' · ')
      : ''

  // Xodim darajasidagi stajlar — jadval ustida ikki kartada.
  const stajCards = computed(() => 
    buildStajCards(
      careerStore.unifiedList,
      profileReady.value ? store.data?.experience_date : null
    )
  )

  const daysOff = useDaysOff()
  const stajAdvice = computed(() =>
    daysOff.value && profileReady.value
      ? continuousWarning(careerStore.unifiedList, store.data?.experience_date, daysOff.value)
      : null
  )

  const onAdd = () => {
    careerStore.visibleType = true
    careerStore.resetForm()
    careerStore.visible = true
  }

  const onEdit = (row) => {
    careerStore.visibleType = false
    careerStore.elementId = row.id
    careerStore.payload.from_date = new Date(row.from_date).getTime()
    careerStore.payload.to_date = new Date(row.to_date).getTime()
    careerStore.payload.post_name = row.post_name
    careerStore.visible = true
  }

  const onDelete = (row) => {
    careerStore.elementId = row.id
    careerStore._delete()
  }

  const actions = computed(() => [
    {
      label: t('content.edit'),
      key: Utils.ActionTypes.edit,
      icon: UIHelper.renderIcon(Edit24Regular),
      action: onEdit,
      visible: (row) => !row.locked && canEditCareer.value
    },
    {
      label: t('content.delete'),
      key: Utils.ActionTypes.delete,
      icon: UIHelper.renderIcon(Delete24Regular),
      action: onDelete,
      visible: (row) => !row.locked && canEditCareer.value
    }
  ])

  onMounted(() => {
    careerStore.uuid = route.query.id
    careerStore.unified = true
    careerStore.unifiedList = []
    careerStore._unified()
  })

  onBeforeUnmount(() => {
    careerStore.unified = false
    careerStore.currentStart = null
  })
</script>

<template>
  <div class="flex flex-col gap-5 w-full">
    <StajCards :cards="stajCards" :loading="stajLoading" :advice="stajAdvice" />
    <div v-if="profileLoading" class="grid grid-cols-1 xl:grid-cols-2 gap-4 w-full">
      <PositionBlockSkeleton kind="contract" />
      <PositionBlockSkeleton kind="current" />
    </div>
    <div
      v-for="item in positions"
      :key="item.id"
      class="grid grid-cols-1 xl:grid-cols-2 gap-4 w-full"
    >
      <PositionBlock v-if="item.contract" :item="item" kind="contract" />
      <PositionBlock :item="item" kind="current" />
    </div>

    <UIProfileSection :title="$t('oldCareerPage.title')" :addable="canEditCareer" @add="onAdd">
      <UITable
        auto-height
        :columns="columns"
        :actions="actions"
        :data="careerStore.unifiedList"
        :loading="careerStore.loading"
        :per-page="careerStore.unifiedList.length || 4"
      >
        <template #empty><UIProfileEmpty /></template>
        <template #cell-from_date="{ row }">{{ Utils.timeOnlyDate(row.from_date) }}</template>
        <template #cell-to_date="{ row }">
          <span v-if="row.to_date">{{ Utils.timeOnlyDate(row.to_date) }}</span>
          <span
            v-else
            class="inline-flex items-center gap-1 text-primary"
            :title="$t('oldCareerPage.lockedHint')"
          >
            {{ $t('oldCareerPage.untilNow') }}
          </span>
        </template>
        <template #cell-command="{ row }">
          <div v-if="row.start_command || row.end_command || row.edited" class="flex items-center gap-2">
            <div class="flex flex-col whitespace-nowrap text-xs leading-5">
              <span v-if="row.start_command">
                <span class="text-fig-text-secondary">{{ $t('oldCareerPage.commandIn') }}:</span>
                {{ commandText(row.start_command) }}
              </span>
              <span v-if="row.end_command">
                <span class="text-fig-text-secondary">{{ $t('oldCareerPage.commandOut') }}:</span>
                {{ commandText(row.end_command) }}
              </span>
            </div>
            <n-tooltip v-if="row.edited" trigger="hover">
              <template #trigger>
                <n-icon size="20" class="shrink-0 cursor-help text-primary"><Info24Filled /></n-icon>
              </template>
              {{ $t('oldCareerPage.edited') }} · {{ editedHint(row.edited) }}
            </n-tooltip>
          </div>
          <span v-else class="text-xs text-fig-text-secondary">
            {{ row.source === 1 ? $t('oldCareerPage.manualRow') : '—' }}
          </span>
        </template>
        <template #cell-experience="{ row }">
          <span
            :class="{ 'text-fig-text-secondary line-through': !row.in_staj }"
            :title="row.in_staj ? '' : $t('oldCareerPage.notInStaj')"
          >
            {{ duration(row.from_date, row.to_date) }}
          </span>
        </template>
      </UITable>
    </UIProfileSection>

    <UIDrawer
      :visible="careerStore.visible"
      @update:visible="(v) => (careerStore.visible = v)"
      :title="
        careerStore.visibleType ? $t('oldCareerPage.createTitle') : $t('oldCareerPage.updateTitle')
      "
    >
      <template #content>
        <createForm />
      </template>
    </UIDrawer>

  </div>
</template>
