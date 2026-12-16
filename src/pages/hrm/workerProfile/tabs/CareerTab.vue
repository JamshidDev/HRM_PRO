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
  import createForm from '@/pages/hrm/oldCareer/ui/createForm.vue'
  import { useServerCountdown } from '@/composables/useServerCountdown.js'
  import { CAREER_EDIT_DEADLINE } from '@/utils/careerEditDeadline.js'

  /** Figma "Ish faoliyati" bobi (node 2667:253173) */
  const { t } = i18n.global
  const route = useRoute()
  const store = useWorkerProfileStore()
  const careerStore = useOldCareerStore()

  // Tahrirlash muddati (DAS-20909): taymer paneli butun ilova tepasida (CareerDeadlineBar);
  // bu yerda muddat tugagach qo'shish / tahrirlash / o'chirish yashiriladi. Vaqt — server soati bo'yicha.
  const { expired: deadlineOver } = useServerCountdown(CAREER_EDIT_DEADLINE)
  const canEditCareer = computed(() => !deadlineOver.value)

  // Muddat forma ochiq turganda tugasa — forma yopiladi.
  watch(deadlineOver, (v) => {
    if (v) careerStore.visible = false
  })

  // FXSH (shartnoma turi 2) — lavozim kartasi ko'rsatilmaydi, unda shtat yo'q
  const positions = computed(() =>
    (store.positionList ?? []).filter((v) => v.contract?.type?.id !== 2)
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

  // Qator staji sanalardan: «1 yil 3 oy 12 kun»; tugash sanasi yo'q bo'lsa — bugungacha.
  const diffYmd = (from, to) => {
    let a = dayjs(from).startOf('day')
    const b = (to ? dayjs(to) : dayjs()).startOf('day')
    if (!from || !a.isValid() || !b.isValid() || b.isBefore(a)) return null
    const y = b.diff(a, 'year')
    a = a.add(y, 'year')
    const m = b.diff(a, 'month')
    const d = b.diff(a.add(m, 'month'), 'day')
    return { y, m, d }
  }

  const formatYmd = (v) => {
    if (!v) return ''
    const parts = []
    if (v.y) parts.push(t('oldCareerPage.years', { n: v.y }))
    if (v.m) parts.push(t('oldCareerPage.months', { n: v.m }))
    if (v.d || !parts.length) parts.push(t('oldCareerPage.days', { n: v.d }))
    return parts.join(' ')
  }

  const duration = (from, to) => formatYmd(diffYmd(from, to))

  // Umumiy staj: ustma-ust davrlar bir marta hisoblanadi; 30 kun = 1 oy, 12 oy = 1 yil.
  const totalStaj = computed(() => {
    const spans = careerStore.unifiedList
      .filter((r) => r.in_staj && r.from_date)
      .map((r) => [dayjs(r.from_date).startOf('day'), (r.to_date ? dayjs(r.to_date) : dayjs()).startOf('day')])
      .filter(([a, b]) => !b.isBefore(a))
      .sort((x, y) => x[0].valueOf() - y[0].valueOf())
    const merged = []
    for (const [a, b] of spans) {
      const last = merged[merged.length - 1]
      if (last && !a.isAfter(last[1])) {
        if (b.isAfter(last[1])) last[1] = b
      } else merged.push([a, b])
    }
    if (!merged.length) return null
    const sum = merged.reduce(
      (acc, [a, b]) => {
        const v = diffYmd(a, b)
        return { y: acc.y + v.y, m: acc.m + v.m, d: acc.d + v.d }
      },
      { y: 0, m: 0, d: 0 }
    )
    sum.m += Math.floor(sum.d / 30)
    sum.d %= 30
    sum.y += Math.floor(sum.m / 12)
    sum.m %= 12
    return sum
  })

  const commandText = (c) =>
    c
      ? [c.number ? `№ ${c.number}` : null, c.date ? Utils.timeOnlyDate(c.date) : null]
          .filter(Boolean)
          .join(' · ')
      : ''

  // Xodim darajasidagi stajlar — jadval ustida ikki kartada.
  const stajCards = computed(() => {
    const cards = []
    if (totalStaj.value) {
      // Eng birinchi ishga kirgan sana — umumiy staj shundan.
      const first = careerStore.unifiedList
        .filter((r) => r.in_staj && r.from_date)
        .map((r) => r.from_date)
        .sort()[0]
      cards.push({
        key: 'total',
        title: t('oldCareerPage.totalStajTitle'),
        value: formatYmd(totalStaj.value),
        hint: first ? t('oldCareerPage.continuousSince', { date: Utils.timeOnlyDate(first) }) : null
      })
    }
    if (store.data?.experience_date) {
      cards.push({
        key: 'continuous',
        title: t('oldCareerPage.continuousStajTitle'),
        value: duration(store.data.experience_date),
        hint: t('oldCareerPage.continuousSince', { date: Utils.timeOnlyDate(store.data.experience_date) })
      })
    }
    return cards
  })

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
    <div v-if="stajCards.length" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div
        v-for="c in stajCards"
        :key="c.key"
        class="flex items-end justify-between gap-3 rounded-xl border border-surface-line bg-white px-4 py-3"
      >
        <div class="flex min-w-0 flex-col gap-1">
          <span class="text-xs leading-4 text-fig-text-secondary">{{ c.title }}</span>
          <span class="text-lg font-semibold leading-6 text-fig-text-primary">{{ c.value }}</span>
        </div>
        <span v-if="c.hint" class="shrink-0 text-right text-xs leading-5 text-fig-text-secondary">{{ c.hint }}</span>
      </div>
    </div>
    <PositionBlock v-for="item in positions" :key="item.id" :item="item" />

    <UIProfileSection :title="$t('oldCareerPage.title')" :addable="canEditCareer" @add="onAdd">
      <UITable
        auto-height
        :columns="columns"
        :actions="actions"
        :data="careerStore.unifiedList"
        :loading="careerStore.loading"
        :per-page="careerStore.unifiedList.length || 1"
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
