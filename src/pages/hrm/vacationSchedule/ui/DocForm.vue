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
  import {
    ErrorCircle16Filled,
    Info16Regular,
    People20Regular
  } from '@vicons/fluent'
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

  // Yil almashsa — tayyorlik va xodimlar shu yil grafigi bo'yicha qayta tekshiriladi.
  const onYear = (y) => {
    form.value.year = y
    store._docReadiness()
  }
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
    () =>
      Boolean(r.value?.ready) &&
      !store.docs.readinessLoading &&
      Boolean(form.value.year && form.value.document_date && form.value.director_id)
  )
  // Ketma-ket tartib ro'yxati footerda joy oladi — jadval qisqaradi.
  const bodyHeight = computed(() =>
    store.docs.oneByOne && store.docs.signers.length > 1 ? 'h-[calc(100vh-460px)]' : 'h-[calc(100vh-280px)]'
  )
  // Yuborish tugmasi o'chiq bo'lsa — sababi footerda.
  const blockReason = computed(() => {
    if (!form.value.year) return t('vacationSchedule.docs.needYear')
    if (!form.value.department_ids.length) return t('vacationSchedule.docs.pickDepartments')
    if (store.docs.readinessLoading || !r.value) return ''
    if (!r.value.workers) return t('vacationSchedule.docs.noWorkers')
    if (r.value.not_in_schedule) return t('vacationSchedule.docs.needSync', { n: r.value.not_in_schedule })
    if (r.value.over_limit) return t('vacationSchedule.docs.overLimit', { max: r.value.limit, n: r.value.workers })
    if (r.value.busy_departments?.length) return t('vacationSchedule.docs.needFree')
    if (r.value.missing) return t('vacationSchedule.docs.needPlanned', { n: r.value.missing })
    if (!form.value.document_date) return t('vacationSchedule.docs.needDate')
    if (!form.value.director_id) return t('vacationSchedule.docs.needDirector')
    return ''
  })
  // O'ng panel: tanlangan bo'limlar xodimlari, hujjat jadvali ustunlari bilan.
  const rows = computed(() => store.docs.rows)
  const monthName = (m) => (m ? t(`month.${MONTH_KEYS[m - 1]}`) : null)
  const period = (row) =>
    row.period_from ? `${Utils.timeOnlyDate(row.period_from)} – ${Utils.timeOnlyDate(row.period_to)}` : '—'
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
    <div class="flex min-h-[380px] flex-col gap-3" :class="bodyHeight">
      <!-- Sarlavha: raqam, sana, bo'limlar -->
      <div class="grid grid-cols-12 gap-x-4 gap-y-2 rounded-md border border-dashed border-surface-line bg-surface-ground p-2">
        <div class="col-span-12 flex flex-col gap-1 sm:col-span-6 md:col-span-2">
          <div class="text-sm text-textColor1">{{ $t('vacationSchedule.docs.number') }}</div>
          <n-input v-model:value="form.number" :maxlength="50" clearable />
        </div>
        <div class="col-span-12 flex flex-col gap-1 sm:col-span-6 md:col-span-2">
          <div class="text-sm text-textColor1">{{ $t('vacationSchedule.docs.date') }} <span class="text-fig-text-red">*</span></div>
          <UIDayPicker v-model:value="form.document_date" mode="day" />
        </div>
        <div class="col-span-12 flex flex-col gap-1 sm:col-span-6 md:col-span-2">
          <div class="text-sm text-textColor1">{{ $t('content.year') }} <span class="text-fig-text-red">*</span></div>
          <n-select
            :value="form.year"
            :options="store.docYearOptions"
            :placeholder="$t('content.year')"
            @update:value="onYear"
          />
        </div>
        <div class="col-span-12 flex flex-col gap-1 md:col-span-6">
          <div class="text-sm text-textColor1">{{ $t('vacationSchedule.docs.departments') }} <span class="text-fig-text-red">*</span></div>
          <UIDepartmentSelect
            :model-value="form.department_ids"
            :organization="orgId"
            own
            multiple
            :close-on-select="false"
            :max-tag-count="3"
            :placeholder="$t('vacationSchedule.docs.departmentsHint')"
            @update:model-value="onDepartments"
          />
        </div>
      </div>

      <!-- Xodimlar chegaradan oshsa -->
      <div
        v-if="r?.over_limit && !store.docs.readinessLoading"
        class="flex items-start gap-2 rounded-xl bg-fig-red-50 px-3 py-2 text-sm text-fig-text-red"
      >
        <n-icon size="16" class="mt-0.5 shrink-0"><ErrorCircle16Filled /></n-icon>
        <span>{{ $t('vacationSchedule.docs.overLimit', { max: r.limit, n: r.workers }) }}</span>
      </div>

      <!-- Bo'lim band bo'lsa -->
      <div
        v-if="r?.busy_departments?.length && !store.docs.readinessLoading"
        class="flex items-start gap-2 rounded-xl bg-fig-red-50 px-3 py-2 text-sm text-fig-text-red"
      >
        <n-icon size="16" class="mt-0.5 shrink-0"><ErrorCircle16Filled /></n-icon>
        <span>{{ $t('vacationSchedule.docs.busy', { names: r.busy_departments.join(', ') }) }}</span>
      </div>

      <!-- Xodimlar jadvali -->
      <div class="flex min-h-0 flex-1 flex-col gap-3 rounded-xl border border-surface-line bg-surface-ground p-3">
        <div
          v-if="!form.department_ids.length"
          class="flex flex-1 flex-col items-center justify-center gap-3 text-center text-sm text-fig-text-tertiary"
        >
          <div class="flex size-14 items-center justify-center rounded-2xl bg-surface-section">
            <n-icon size="28" class="text-fig-text-secondary"><People20Regular /></n-icon>
          </div>
          {{ $t('vacationSchedule.docs.pickDepartments') }}
        </div>
        <div v-else class="min-h-0 min-w-0 flex-1">
          <UITable
            :columns="rowColumns"
            :data="rows.list"
            :loading="rows.loading || store.docs.readinessLoading"
            :page="rows.page"
            :per-page="rows.per_page"
            :total="rows.total"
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
      <div class="flex flex-col gap-3 px-4 pb-4">
        <!-- Imzolovchilar: rahbar va kelishuvchilar -->
        <div class="grid grid-cols-12 items-end gap-x-4 gap-y-2">
          <div class="col-span-12 flex flex-col gap-1 md:col-span-4">
            <div class="text-sm text-textColor1">{{ $t('documentPage.form.director') }} <span class="text-fig-text-red">*</span></div>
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
          <div class="col-span-12 flex flex-col gap-1 md:col-span-5">
            <div class="text-sm text-textColor1">{{ $t('documentPage.command.form.confirm') }}</div>
            <n-select
              :disabled="!form.director_id"
              value-field="id"
              label-field="last_name"
              multiple
              filterable
              :max-tag-count="2"
              :value="form.confirmations"
              :options="approverOptions"
              :loading="componentStore.confirmationLoading"
              :render-label="renderPerson"
              :render-tag="renderPersonValue"
              :placeholder="$t('employeeDocumentsPage.form.approversHint')"
              @update:value="onApprovers"
            />
          </div>
          <div class="col-span-12 flex md:col-span-3 md:justify-end">
            <UISegmentTabs v-if="store.docs.signers.length > 1" v-model="signMode" :tabs="modeTabs" />
          </div>
        </div>
        <!-- Ketma-ket tartib: ~3 qator ko'rinadi, qolgani aylantiriladi. -->
        <div v-if="store.docs.oneByOne && store.docs.signers.length > 1" class="max-h-[176px] overflow-y-auto pr-1">
          <UISignerList
            :items="store.docs.signers"
            :sequential="true"
            :allow-viewers="false"
            @update:items="onSigners"
          />
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <div v-if="blockReason" class="mr-auto flex min-w-0 items-center gap-1.5 text-xs text-fig-text-secondary">
            <n-icon size="16" class="shrink-0"><Info16Regular /></n-icon>
            <span class="truncate">{{ blockReason }}</span>
          </div>
          <n-button @click="store.docs.visible = false">{{ $t('content.cancel') }}</n-button>
          <n-button :disabled="!canSend" :loading="store.docs.previewing" @click="store._previewDoc()">
            {{ $t('content.view') }}
          </n-button>
          <n-button type="primary" :disabled="!canSend" :loading="store.docs.saving" @click="store._createDoc()">
            {{ $t('content.save') }}
          </n-button>
        </div>
      </div>
    </template>
  </UIModal>
</template>
