<script setup>
  // Bo'linma hujjati: bo'limlar → tayyorlik tekshiruvi → sana/raqam → rahbar va kelishuvchilar → imzoga.
  import { NAvatar } from 'naive-ui'
  import {
    UIDayPicker,
    UIDepartmentSelect,
    UIModal,
    UISegmentTabs,
    UISignerList,
    UITable,
    UIUser
  } from '@/components/index.js'
  import { useComponentStore, useVacationScheduleStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import { CheckmarkCircle16Filled, ErrorCircle16Filled, People20Regular, Warning16Filled } from '@vicons/fluent'
  import { MONTH_KEYS } from './vacationScheduleUtils.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const componentStore = useComponentStore()
  const form = computed(() => store.docs.form)
  const r = computed(() => store.docs.readiness)
  // Bo'limlar daraxti — grafik korxonasi bo'yicha.
  const orgId = computed(
    () => store.years.find((v) => v.id === store.activeId)?.organization?.id ?? store.grid.summary?.organization_id ?? null
  )

  const onDepartments = (ids) => {
    form.value.department_ids = ids ?? []
    store._docReadiness()
  }

  // Kelishuvchilar ro'yxatida rahbar bo'lmaydi.
  const approverOptions = computed(() =>
    componentStore.confirmationList.filter((v) => v.id !== form.value.director_id)
  )
  const toSigner = (v) => ({
    id: v.id,
    data: {
      firstName: v.first_name,
      lastName: v.last_name,
      middleName: v.middle_name,
      photo: v.photo,
      position: v?.position || ''
    }
  })
  // Avval tanlanganlar o'z o'rnida qoladi, yangilari oxiriga qo'shiladi.
  const onApprovers = (ids) => {
    form.value.confirmations = ids
    const kept = store.docs.signers.filter((v) => ids.includes(v.id))
    const keptIds = kept.map((v) => v.id)
    const added = componentStore.confirmationList
      .filter((v) => ids.includes(v.id) && !keptIds.includes(v.id))
      .map(toSigner)
    store.docs.signers = [...kept, ...added]
  }
  const onSigners = (items) => {
    store.docs.signers = items
    form.value.confirmations = items.map((v) => v.id)
  }
  const onDirector = (id) => {
    form.value.director_id = id
    onApprovers(form.value.confirmations.filter((v) => v !== id))
  }

  const signMode = computed({
    get: () => (store.docs.oneByOne ? 'sequential' : 'parallel'),
    set: (v) => (store.docs.oneByOne = v === 'sequential')
  })
  const modeTabs = computed(() => [
    { id: 'parallel', name: t('documentPage.command.form.route.parallel') },
    { id: 'sequential', name: t('documentPage.command.form.route.sequential') }
  ])

  const renderPerson = (option) => [
    h('div', { class: 'flex gap-2 my-1 items-center' }, [
      h(NAvatar, { src: option.photo || Utils.noAvailableImage, 'fallback-src': Utils.noAvailableImage }),
      h('div', { class: 'flex flex-col' }, [
        h(
          'div',
          { class: 'text-xs font-medium text-textColor1' },
          Utils.shortFio(option.last_name, option.first_name, option.middle_name)
        ),
        h('div', { class: 'text-xs text-textColor3' }, option.position)
      ])
    ])
  ]
  const renderPersonValue = ({ option }) =>
    h('div', { class: 'flex gap-2 my-1 items-center' }, Utils.combineFullName(option) || option?.label || '')

  // Yuborish faqat tayyor bo'limlar, sana va rahbar bilan.
  const canSend = computed(
    () => Boolean(r.value?.ready) && !store.docs.readinessLoading && Boolean(form.value.document_date && form.value.director_id)
  )
  // O'ng panel: tanlangan bo'limlar xodimlari, hujjat jadvali ustunlari bilan.
  const rows = computed(() => store.docs.rows)
  const monthName = (m) => (m ? t(`month.${MONTH_KEYS[m - 1]}`) : null)
  const period = (row) => `${Utils.timeOnlyDate(row.period_from)} – ${Utils.timeOnlyDate(row.period_to)}`
  const onChangePage = (v) => {
    rows.value.page = v.page
    rows.value.per_page = v.per_page
    store._docRows()
  }
  const rowColumns = computed(() => [
    { key: 'worker', title: t('content.worker'), minWidth: 260 },
    { key: 'table_number', title: t('vacationSchedule.docs.colTable'), width: 110 },
    { key: 'period', title: t('vacationSchedule.docs.colPeriod'), width: 200 },
    { key: 'all_days', title: t('vacationSchedule.docs.colDays'), width: 90, align: 'center' },
    { key: 'month', title: t('vacationSchedule.docs.colMonth'), width: 140 }
  ])
  const rowFilter = computed({
    get: () => (rows.value.missing ? 'missing' : 'all'),
    set: (v) => {
      rows.value.missing = v === 'missing'
      rows.value.page = 1
      store._docRows()
    }
  })
  const rowTabs = computed(() => [
    { id: 'all', name: t('vacationSchedule.docs.allRows') },
    { id: 'missing', name: t('vacationSchedule.docs.missingRows') }
  ])

  onMounted(() => {
    if (componentStore.confirmationList.length === 0) componentStore._confirmations()
  })
</script>

<template>
  <UIModal
    v-model:visible="store.docs.visible"
    :title="$t('vacationSchedule.docs.createTitle')"
    width="min(1320px, calc(100vw - 32px))"
    fullscreen-on-mobile
  >
    <div class="grid h-[calc(100vh-190px)] min-h-[460px] grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
      <!-- Chap: forma -->
      <div class="flex min-h-0 flex-col gap-4 overflow-y-auto pr-1">
        <!-- 1. Bo'limlar va tayyorlik -->
        <div class="flex flex-col gap-2">
          <div class="text-sm font-medium text-textColor1">{{ $t('vacationSchedule.docs.departments') }}</div>
          <UIDepartmentSelect
            :model-value="form.department_ids"
            :organization="orgId"
            own
            multiple
            :close-on-select="false"
            :placeholder="$t('vacationSchedule.docs.departmentsHint')"
            @update:model-value="onDepartments"
          />
          <n-spin v-if="store.docs.readinessLoading" size="small" class="self-start" />
          <template v-else-if="r">
            <div
              v-if="r.ready"
              class="flex items-center gap-2 rounded-lg bg-fig-chip-green px-3 py-2 text-sm text-fig-chip-green-text"
            >
              <n-icon size="16"><CheckmarkCircle16Filled /></n-icon>
              {{ $t('vacationSchedule.docs.ready', { n: r.workers }) }}
            </div>
            <div
              v-if="!r.workers"
              class="flex items-center gap-2 rounded-lg bg-surface-ground px-3 py-2 text-sm text-fig-text-secondary"
            >
              <n-icon size="16"><Warning16Filled /></n-icon>
              {{ $t('vacationSchedule.docs.noWorkers') }}
            </div>
            <div
              v-if="r.busy_departments?.length"
              class="flex items-start gap-2 rounded-lg bg-fig-red-50 px-3 py-2 text-sm text-fig-text-red"
            >
              <n-icon size="16" class="mt-0.5 shrink-0"><ErrorCircle16Filled /></n-icon>
              <span>{{ $t('vacationSchedule.docs.busy', { names: r.busy_departments.join(', ') }) }}</span>
            </div>
            <div v-if="r.missing" class="flex flex-col gap-2 rounded-lg bg-fig-red-50 px-3 py-2 text-sm text-fig-text-red">
              <div class="flex items-center gap-2 font-medium">
                <n-icon size="16"><ErrorCircle16Filled /></n-icon>
                {{ $t('vacationSchedule.docs.notReady', { n: r.missing, t: r.workers }) }}
              </div>
              <div class="text-xs">{{ $t('vacationSchedule.docs.notReadyHint') }}</div>
            </div>
          </template>
        </div>

        <!-- 2. Sana, raqam, imzolovchilar -->
        <div class="grid grid-cols-12 gap-x-4 gap-y-3">
          <div class="col-span-12 flex flex-col gap-1 md:col-span-6">
            <div class="text-sm text-textColor1">{{ $t('vacationSchedule.docs.date') }}</div>
            <UIDayPicker v-model:value="form.document_date" mode="day" />
          </div>
          <div class="col-span-12 flex flex-col gap-1 md:col-span-6">
            <div class="text-sm text-textColor1">{{ $t('vacationSchedule.docs.number') }}</div>
            <n-input v-model:value="form.number" :maxlength="50" clearable />
          </div>
          <div class="col-span-12 flex flex-col gap-1">
            <div class="text-sm text-textColor1">{{ $t('documentPage.form.director') }}</div>
            <n-select
              value-field="id"
              label-field="last_name"
              :value="form.director_id"
              :options="componentStore.confirmationList"
              :loading="componentStore.confirmationLoading"
              :render-label="renderPerson"
              :render-tag="renderPersonValue"
              filterable
              @update:value="onDirector"
            />
          </div>
          <div class="col-span-12 flex flex-col gap-1">
            <div class="text-sm text-textColor1">{{ $t('documentPage.command.form.confirm') }}</div>
            <n-select
              :disabled="!form.director_id"
              value-field="id"
              label-field="last_name"
              multiple
              filterable
              :value="form.confirmations"
              :options="approverOptions"
              :loading="componentStore.confirmationLoading"
              :render-label="renderPerson"
              :render-tag="renderPersonValue"
              :placeholder="$t('employeeDocumentsPage.form.approversHint')"
              @update:value="onApprovers"
            />
          </div>
          <div v-if="store.docs.signers.length" class="col-span-12 flex flex-col gap-2">
            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
              <div class="min-w-0 flex-1 basis-[260px] text-xs leading-snug text-textColor3">
                {{
                  $t(
                    store.docs.oneByOne
                      ? 'documentPage.command.form.route.sequentialHint'
                      : 'documentPage.command.form.route.parallelHint'
                  )
                }}
              </div>
              <UISegmentTabs v-model="signMode" :tabs="modeTabs" class="shrink-0" />
            </div>
            <UISignerList
              :items="store.docs.signers"
              :sequential="store.docs.oneByOne"
              :allow-viewers="false"
              @update:items="onSigners"
            />
          </div>
        </div>
      </div>

      <!-- O'ng: tanlangan bo'limlar xodimlari (hujjat jadvali) -->
      <div class="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-surface-line bg-surface-ground p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 text-sm font-medium text-textColor1">
            <n-icon size="18" class="text-fig-text-secondary"><People20Regular /></n-icon>
            {{ $t('vacationSchedule.docs.workers') }}
            <span class="text-fig-text-secondary tabular-nums">{{ rows.total }}</span>
          </div>
          <UISegmentTabs v-model="rowFilter" :tabs="rowTabs" />
        </div>
        <div v-if="!form.department_ids.length" class="flex flex-1 items-center justify-center text-sm text-fig-text-tertiary">
          {{ $t('vacationSchedule.docs.pickDepartments') }}
        </div>
        <div v-else class="min-h-0 flex-1">
          <UITable
            :columns="rowColumns"
            :data="rows.list"
            :loading="rows.loading"
            :page="rows.page"
            :per-page="rows.per_page"
            :total="rows.total"
            :row-class-name="(row) => (row.kind === 1 && !row.month ? 'vs-doc-missing' : '')"
            storage-key="hrm-vacation-schedule-doc-rows-v1"
            @change-page="onChangePage"
          >
            <template #cell-worker="{ row }">
              <UIUser
                :short="false"
                :data="{
                  photo: row.photo,
                  firstName: row.first_name ?? '',
                  middleName: row.middle_name ?? '',
                  lastName: row.last_name ?? '',
                  position: row.position
                }"
              />
            </template>
            <template #cell-table_number="{ row }">
              <span class="text-sm tabular-nums text-fig-text-primary">{{ row.table_number || '—' }}</span>
            </template>
            <template #cell-period="{ row }">
              <span class="text-sm tabular-nums text-fig-text-primary">{{ period(row) }}</span>
            </template>
            <template #cell-all_days="{ row }">
              <span class="text-sm tabular-nums text-fig-text-primary">{{ row.all_days ?? '—' }}</span>
            </template>
            <template #cell-month="{ row }">
              <span v-if="row.month" class="text-sm text-fig-text-primary">{{ monthName(row.month) }}</span>
              <span v-else class="text-xs font-medium text-fig-text-red">{{ $t('vacationSchedule.list.noMonth') }}</span>
            </template>
          </UITable>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <n-button @click="store.docs.visible = false">{{ $t('content.cancel') }}</n-button>
        <n-button type="primary" :disabled="!canSend" :loading="store.docs.saving" @click="store._createDoc()">
          {{ $t('vacationSchedule.docs.send') }}
        </n-button>
      </div>
    </template>
  </UIModal>
</template>

<style scoped>
  :deep(.vs-doc-missing td) {
    background-color: var(--color-fig-red-50) !important;
  }
</style>
