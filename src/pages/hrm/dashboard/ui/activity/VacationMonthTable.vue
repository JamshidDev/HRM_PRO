<script setup>
  // Ta'tilga chiqqan xodimlar jadvali — karta va «Batafsil» oynasi uchun bitta.
  import { UITable, UIUser } from '@/components/index.js'
  import { CalendarCancel20Regular, ErrorCircle20Regular, Search20Regular } from '@vicons/fluent'
  import { AppPaths } from '@/utils/index.js'
  import i18n from '@/i18n/index.js'
  import { formatCount } from './utils.js'
  import { dateText, periodInfo, spanText, STATE_CLASS, TYPE_TOKENS } from './vacationMonth.js'

  const props = defineProps({
    data: { type: Object, default: null },
    loading: Boolean,
    highlight: { type: String, default: '' },
    // Berilsa pastda sahifalash chiqadi.
    paged: Boolean,
    page: { type: Number, default: 1 },
    perPage: { type: Number, default: 20 }
  })
  const emit = defineEmits(['change-page', 'leave'])

  const { t } = i18n.global
  const router = useRouter()

  const columns = computed(() => [
    { key: 'worker', title: t('content.worker'), minWidth: 228 },
    { key: 'department', title: t('content.department'), minWidth: 95, ellipsis: true },
    { key: 'type', title: t('dashboardPage.vacationMonth.type'), minWidth: 165 },
    { key: 'state', title: t('dashboardPage.vacationMonth.state'), width: 135 },
    { key: 'period', title: t('dashboardPage.vacationMonth.period'), width: 190 },
    { key: 'days', title: t('dashboardPage.vacationMonth.duration'), width: 105, align: 'center' }
  ])
  const rows = computed(() =>
    (props.data?.items || []).map((r) => ({
      ...r,
      fromText: dateText(r.from),
      toText: dateText(r.to),
      span: spanText(r.from, r.to),
      ...periodInfo(r, props.data.today)
    }))
  )

  // Bo'sh holat: yuklanmadi / qidiruv topmadi / bu oyda ta'til yo'q.
  const empty = computed(() => {
    if (!props.data) return { key: 'failed', icon: ErrorCircle20Regular }
    if (props.highlight) return { key: 'notFound', icon: Search20Regular }
    return { key: 'empty', icon: CalendarCancel20Regular }
  })

  const openProfile = (row) => {
    emit('leave')
    router.push({ path: `${AppPaths.Hrm}${AppPaths.WorkerProfile}`, query: { id: row.uuid } })
  }
</script>

<template>
  <UITable
    :columns="columns"
    :data="rows"
    :loading="loading"
    :show-index="!paged"
    :page="page"
    :per-page="perPage"
    :total="paged ? (data?.pagination?.total ?? 0) : null"
    :bottom-gap="0"
    @change-page="$emit('change-page', $event)"
  >
    <template #empty>
      <div
        class="flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl bg-fig-bg-secondary px-4 py-6 text-center"
      >
        <span
          class="mb-1 flex size-10 items-center justify-center rounded-full bg-fig-bg-tertiary text-fig-text-tertiary"
        >
          <n-icon :size="20" :component="empty.icon" />
        </span>
        <span class="text-[14px] leading-5 font-semibold text-fig-text-secondary">
          {{ $t(`dashboardPage.vacationMonth.${empty.key}`) }}
        </span>
        <span class="text-[12px] leading-4 text-fig-text-tertiary">
          {{ $t(`dashboardPage.vacationMonth.${empty.key}Hint`) }}
        </span>
      </div>
    </template>
    <template #cell-worker="{ row }">
      <UIUser
        :short="false"
        :highlight="highlight"
        :data="{
          photo: row.photo,
          lastName: row.last_name,
          firstName: row.first_name,
          middleName: row.middle_name,
          position: row.position
        }"
        @on-click-full-name="openProfile(row)"
      />
    </template>
    <template #cell-department="{ row }">
      <span class="text-[13px]">{{ row.department }}</span>
    </template>
    <template #cell-type="{ row }">
      <span class="flex items-start gap-2 text-[13px] leading-[18px] text-fig-text-secondary">
        <span
          class="mt-[5px] size-2 shrink-0 rounded-full"
          :style="{ background: `var(${TYPE_TOKENS[row.type.id]})` }"
        />
        {{ row.type.name }}
      </span>
    </template>
    <template #cell-state="{ row }">
      <span
        class="inline-block rounded-full px-2 py-0.5 text-[12px] leading-4 whitespace-nowrap"
        :class="STATE_CLASS[row.state].chip"
      >
        {{ $t(`dashboardPage.vacationMonth.states.${row.state}`) }}
      </span>
    </template>
    <template #cell-period="{ row }">
      <!-- Boshlanish va tugash sanasi ustma-ust; chapdagi chiziq — o'tgan qismi. -->
      <div class="flex items-center gap-2 whitespace-nowrap">
        <span
          class="h-8 w-1 shrink-0 overflow-hidden rounded-full bg-fig-bg-tertiary"
          aria-hidden="true"
        >
          <span
            class="block w-full rounded-full"
            :class="STATE_CLASS[row.state].bar"
            :style="{ height: `${row.percent}%` }"
          />
        </span>
        <span
          class="flex flex-col text-[13px] leading-[18px] tabular-nums text-fig-text-primary"
        >
          <span>{{ row.fromText }}</span>
          <span>{{ row.toText }}</span>
        </span>
        <span class="text-[12px] leading-4 text-fig-text-tertiary">{{ row.note }}</span>
      </div>
    </template>
    <template #cell-days="{ row }">
      <div class="flex flex-col items-center gap-0.5 whitespace-nowrap">
        <span
          class="min-w-[68px] rounded-lg border border-fig-br-disable bg-fig-block px-2 py-0.5 text-center text-[13px] leading-[18px] text-fig-text-tertiary"
        >
          <span class="font-semibold tabular-nums text-fig-text-primary">{{ formatCount(row.days) }}</span>
          {{ $t('dashboardPage.vacationMonth.dayUnit') }}
        </span>
        <span v-if="row.span" class="text-[12px] leading-4 text-fig-text-tertiary">{{ row.span }}</span>
      </div>
    </template>
  </UITable>
</template>
