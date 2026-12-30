<script setup>
  // Ta'tillar jadvali hujjati: buyruq formasi (CommandForm/CommandFormBody) qolipi va komponentlari bilan.
  import {
    DismissCircle32Filled,
    Eye20Regular,
    FullScreenMaximize24Regular,
    FullScreenMinimize24Regular,
    Save16Regular
  } from '@vicons/fluent'
  import { NAvatar } from 'naive-ui'
  import { filterPerson } from '@/utils/personFilter.js'
  import { viewersLast } from '@/utils/signerRoute.js'
  import {
    UIDayPicker,
    UIDepartmentSelect,
    UIModal,
    UISegmentTabs,
    UISelect,
    SuperSelect,
    UITable,
    UIUser
  } from '@/components/index.js'
  import { useComponentStore, useVacationScheduleStore } from '@/store/modules/index.js'
  import CommandSigners from '@/pages/docFlow/document/command/CommandSigners.vue'
  import { provideCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import VacationNote from '@/pages/docFlow/document/command/ui/vacation/VacationNote.vue'
  import { planMonthLabel } from './vacationScheduleUtils.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const componentStore = useComponentStore()
  const form = computed(() => store.docs.form)
  const r = computed(() => store.docs.readiness)
  const rows = computed(() => store.docs.rows)
  // Bitta hujjatdagi xodimlar chegarasi (backend bilan bir xil).
  const LIMIT = 100
  const people = computed(() => store.docs.people)
  const workers = computed(() => store.docs.workers)
  const byWorkers = computed(() => form.value.mode === 'workers')
  const formRef = ref(null)
  const isFullscreen = ref(false)
  const toggleFullscreen = () => {
    const flip = async () => {
      isFullscreen.value = !isFullscreen.value
      await nextTick()
    }
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduceMotion) return flip()
    document.startViewTransition(flip)
  }

  // Buyruqdagi CommandSigners shu hujjat holati bilan ishlaydi.
  provideCommandFormStore(
    reactive({
      payload: form,
      oneByOne: computed({ get: () => store.docs.oneByOne, set: (v) => (store.docs.oneByOne = v) }),
      sortableConfirmations: computed({
        get: () => store.docs.signers,
        set: (v) => (store.docs.signers = v)
      })
    })
  )

  const required = (type, trigger = ['blur', 'change']) => ({
    required: true,
    type,
    trigger,
    message: t('rules.requiredField')
  })
  const rules = {
    year: required('number'),
    document_date: required('number'),
    // Ro'yxat ichidagi qidiruvga o'tish «blur» beradi — faqat o'zgarishda tekshiriladi.
    ids: required('array', 'change'),
    director_id: required('number')
  }

  const structureCheck = ref([])
  const setIds = (ids) => {
    form.value.ids = ids ?? []
    store._docReadiness()
  }
  // Yil yoki korxona almashsa xodimlar tanlovi boshqa grafikka tegishli bo'lib qoladi.
  const resetWorkers = () => {
    workers.value.search = null
    if (byWorkers.value) {
      setIds([])
      store._docWorkers()
    }
  }
  // Yuklangan ro'yxatda yo'q grafik alohida so'raladi (ro'yxat faqat birinchi 50 tasi).
  const searching = ref(0)
  const loadSchedule = async () => {
    const { organization, year } = form.value
    if (organization && !store.docYearId()) {
      searching.value++
      try {
        await store._findGrafik(organization.id, year)
      } finally {
        searching.value--
      }
      if (form.value.organization?.id !== organization.id || form.value.year !== year) return
    }
    if (byWorkers.value) resetWorkers()
    else store._docReadiness()
  }
  const onChangeStructure = (v) => {
    const org = v?.[0] ? { id: v[0].id, name: v[0].name } : null
    if (org?.id === form.value.organization?.id) return
    form.value.organization = org
    form.value.director_id = null
    onApprovers([])
    store._docPeople()
    setIds([])
    loadSchedule()
  }
  const onYear = (v) => {
    form.value.year = v
    loadSchedule()
  }
  const modeOptions = computed(() => [
    { value: 'departments', label: t('vacationSchedule.docs.forDepartments') },
    { value: 'workers', label: t('vacationSchedule.docs.forWorkers') }
  ])
  const onMode = (v) => {
    if (v === form.value.mode) return
    form.value.mode = v
    setIds([])
    resetWorkers()
    nextTick(() => formRef.value?.restoreValidation())
  }
  const onWorkers = (ids) => {
    if ((ids?.length ?? 0) > LIMIT) $Toast.warning(t('vacationSchedule.docs.limit', { n: LIMIT }))
    setIds((ids ?? []).slice(0, LIMIT))
  }
  const noSchedule = computed(
    () => Boolean(form.value.organization) && !searching.value && !store.docYearId()
  )
  const renderWorker = (option) => [
    h('div', { class: 'flex gap-2 my-1 items-center px-2' }, [
      h(NAvatar, {
        class: 'flex-shrink-0',
        src: option.photo || Utils.noAvailableImage,
        'fallback-src': Utils.noAvailableImage
      }),
      h('div', { class: 'flex flex-col min-w-0' }, [
        h('div', { class: 'text-xs font-medium text-textColor2 !text-wrap' }, option.name),
        h('div', { class: 'text-xs text-textColor3 !text-wrap' }, option.position)
      ])
    ])
  ]

  // Imzolovchilar — buyruqdagi kabi: avval tanlanganlar o'rnida, tanishuvchilar oxirida.
  const approverOptions = computed(() =>
    people.value.filter((v) => v.id !== form.value.director_id)
  )
  const onApprovers = (ids) => {
    form.value.confirmations = ids
    const kept = store.docs.signers.filter((v) => ids.includes(v.id))
    const keptIds = kept.map((v) => v.id)
    const added = approverOptions.value
      .filter((v) => ids.includes(v.id) && !keptIds.includes(v.id))
      .map((v) => ({
        id: v.id,
        role: 'sign',
        data: {
          firstName: v.first_name,
          lastName: v.last_name,
          middleName: v.middle_name,
          photo: v.photo,
          position: v.position || ''
        }
      }))
    store.docs.signers = viewersLast([...kept, ...added])
  }
  const onDirector = (id) => {
    form.value.director_id = id
    onApprovers(form.value.confirmations.filter((v) => v !== id))
  }
  const ACCOUNTANT_KIND = 'accountant'
  const optionFullName = (option) => Utils.combineFullName(option) || option?.label || ''
  const renderLabel = (option) => {
    return [
      h('div', { class: 'flex gap-3 py-2 items-center px-1' }, [
        h(NAvatar, {
          class: 'flex-shrink-0',
          round: true,
          size: 36,
          src: option.photo || Utils.noAvailableImage,
          'fallback-src': Utils.noAvailableImage
        }),
        h('div', { class: 'flex flex-col min-w-0 gap-0.5' }, [
          h(
            'div',
            { class: 'text-sm font-medium text-textColor1 leading-snug !text-wrap' },
            optionFullName(option)
          ),
          // Lavozim va kelishuvchi turi — bitta qatorda.
          h('div', { class: 'text-xs text-textColor3 leading-snug !text-wrap' }, [
            option.position || null,
            option.kind === ACCOUNTANT_KIND
              ? h('span', { class: 'text-primary whitespace-nowrap' }, [
                  option.position ? ' · ' : '',
                  option.kindName
                ])
              : null
          ])
        ])
      ])
    ]
  }
  const renderValue = ({ option }) =>
    h('div', { class: 'flex gap-2 my-1 items-center' }, optionFullName(option))

  // 100 dan oshsa bir nechta hujjat: tab har hujjat xodimlarini ko'rsatadi.
  const docTabs = computed(() =>
    r.value?.missing
      ? []
      : (r.value?.documents ?? []).map((d, i) => ({
          id: i,
          name: t('vacationSchedule.docs.docTab', { n: i + 1, count: d.count })
        }))
  )
  const onDoc = (i) => {
    rows.value.part = Number(i)
    rows.value.page = 1
    store._docRows()
  }
  const onChangePage = (v) => {
    rows.value.page = v.page
    rows.value.per_page = v.per_page
    store._docRows()
  }
  const columns = computed(() => [
    { key: 'worker', title: t('content.worker'), minWidth: 240 },
    { key: 'table_number', title: t('vacationSchedule.docs.colTable'), width: 105 },
    { key: 'period', title: t('vacationSchedule.docs.colPeriod'), width: 195 },
    { key: 'all_days', title: t('vacationSchedule.docs.colDays'), width: 85, align: 'center' },
    { key: 'month', title: t('vacationSchedule.docs.colMonth'), width: 125 }
  ])
  // Grafik yilidagi oy yilsiz, boshqa yilga o'tgani yili bilan.
  const monthLabel = (v) => planMonthLabel(v).replace(` ${form.value.year}`, '')
  const period = (row) =>
    row.period_from
      ? `${Utils.timeOnlyDate(row.period_from)} – ${Utils.timeOnlyDate(row.period_to)}`
      : '—'

  // Bo'sh joy matni: nima tanlash kerakligi yoki nega ro'yxat bo'shligi.
  const emptyText = computed(() => {
    if (noSchedule.value) return t('vacationSchedule.docs.noSchedule', { year: form.value.year })
    if (!form.value.ids.length)
      return byWorkers.value
        ? t('vacationSchedule.docs.pickWorkers', { n: LIMIT })
        : t('vacationSchedule.docs.pickDepartments')
    if (!r.value || r.value.workers) return ''
    return t(
      r.value.in_docs ? 'vacationSchedule.docs.allInDocs' : 'vacationSchedule.docs.noWorkers'
    )
  })
  // Hujjat tuzishga to'siq — formada emas, «Ko'rish»/«Saqlash» bosilganda chiqadi.
  const denyReason = () => {
    const v = r.value
    if (!noSchedule.value && (!form.value.ids.length || !v || v.ready)) return ''
    if (noSchedule.value || !v.workers) return emptyText.value
    // Avval reja, undan o'tsa 100 talik chegara.
    if (v.not_in_schedule) return t('vacationSchedule.docs.needSync', { n: v.not_in_schedule })
    if (v.missing) return t('vacationSchedule.docs.notPlanned', { n: v.missing })
    return t('vacationSchedule.docs.overLimit', { n: v.workers, limit: v.limit })
  }
  const onSubmit = (view) => {
    const reason = denyReason()
    if (reason) return $Toast.error(t('vacationSchedule.docs.notAllowed', { reason }))
    formRef.value
      ?.validate()
      .then(() => (view ? store._previewDoc() : store._createDoc()))
      .catch(() => {})
  }
  watch(
    () => store.docs.visible,
    (v) => {
      if (!v) return
      structureCheck.value = []
      componentStore._structures()
    },
    { immediate: true }
  )
</script>

<template>
  <UIModal
    compact
    v-model:visible="store.docs.visible"
    :width="isFullscreen ? '100vw' : 1200"
    :max-width="isFullscreen ? '100vw' : undefined"
    :height="isFullscreen ? '100dvh' : null"
    :card-class="['command-form', isFullscreen && 'command-form--fullscreen']"
  >
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3">
        <div class="flex min-w-0 items-center gap-3">
          <n-button
            secondary
            class="no-scale shrink-0"
            :title="
              $t(
                isFullscreen
                  ? 'documentPage.command.exitFullscreen'
                  : 'documentPage.command.fullscreen'
              )
            "
            :aria-label="
              $t(
                isFullscreen
                  ? 'documentPage.command.exitFullscreen'
                  : 'documentPage.command.fullscreen'
              )
            "
            :aria-pressed="isFullscreen"
            @click="toggleFullscreen"
          >
            <template #icon>
              <FullScreenMinimize24Regular v-if="isFullscreen" />
              <FullScreenMaximize24Regular v-else />
            </template>
          </n-button>
          <h3 class="truncate text-lg font-medium">
            {{ $t('vacationSchedule.docs.createTitle') }}
          </h3>
        </div>
        <div class="flex items-center gap-2">
          <n-button class="no-scale" type="error" secondary @click="store.docs.visible = false">
            <template #icon><DismissCircle32Filled /></template>
            {{ $t('content.close') }}
          </n-button>
          <n-button
            class="no-scale"
            ghost
            :loading="store.docs.previewing"
            @click="onSubmit(true)"
          >
            <template #icon><Eye20Regular /></template>
            {{ $t('content.view') }}
          </n-button>
          <n-button
            class="no-scale"
            type="primary"
            data-modal-submit
            :loading="store.docs.saving"
            @click="onSubmit(false)"
          >
            <template #icon><Save16Regular /></template>
            {{
              docTabs.length > 1
                ? $t('vacationSchedule.docs.saveMany', { n: docTabs.length })
                : $t('content.save')
            }}
          </n-button>
        </div>
      </div>
    </template>

    <div
      :style="isFullscreen ? null : { height: 'calc(100vh - 76px)' }"
      :class="
        isFullscreen
          ? 'mx-auto max-w-[1760px] px-1'
          : '-mr-2 overflow-y-auto overflow-x-hidden pl-1 pr-3'
      "
    >
      <div class="@container">
        <n-form ref="formRef" :model="form" :rules="rules" class="grid grid-cols-12 gap-x-4">
          <!-- Asosiy qism -->
          <div class="col-span-12 grid grid-cols-12 content-start gap-x-4">
            <div class="col-span-12">
              <div
                class="form-card grid grid-cols-12 items-start gap-2 rounded-md border border-dashed border-surface-line bg-surface-ground px-3 py-2"
              >
                <div class="col-span-6 @xl:col-span-4 @4xl:col-span-2">
                  <n-form-item :label="$t('vacationSchedule.docs.number')" path="number">
                    <n-input
                      v-model:value="form.number"
                      class="w-full"
                      type="text"
                      :maxlength="50"
                    />
                  </n-form-item>
                </div>
                <div class="col-span-6 @xl:col-span-4 @4xl:col-span-2">
                  <n-form-item :label="$t('vacationSchedule.docs.date')" path="document_date">
                    <UIDayPicker v-model:value="form.document_date" class="w-full" mode="day" />
                  </n-form-item>
                </div>
                <div class="col-span-12 @xl:col-span-4 @4xl:col-span-2">
                  <n-form-item :label="$t('vacationSchedule.docs.scheduleYear')" path="year">
                    <n-select
                      :value="form.year"
                      :options="store.docYearOptions"
                      @update:value="onYear"
                    />
                  </n-form-item>
                </div>
                <div class="col-span-12 flex @4xl:col-span-6">
                  <n-form-item class="w-full" :label="$t('documentPage.form.organization')">
                    <UISelect
                      v-model:search="componentStore.structureParams.search"
                      :options="componentStore.structureList"
                      :model-v="form.organization ? [form.organization] : []"
                      :checked-val="structureCheck"
                      :loading="componentStore.structureLoading"
                      :multiple="false"
                      @updateModel="onChangeStructure"
                      @updateCheck="(v) => (structureCheck = v)"
                      @onSearch="componentStore._structures"
                      @defaultValue="() => {}"
                    />
                  </n-form-item>
                </div>
                <div class="col-span-12 @4xl:col-span-4">
                  <n-form-item :label="$t('vacationSchedule.docs.audience')">
                    <n-select :value="form.mode" :options="modeOptions" @update:value="onMode" />
                  </n-form-item>
                </div>
                <div v-if="!byWorkers" class="col-span-12 flex @4xl:col-span-8">
                  <n-form-item
                    class="w-full"
                    :label="$t('vacationSchedule.docs.departments')"
                    path="ids"
                  >
                    <UIDepartmentSelect
                      :model-value="form.ids"
                      :organization="form.organization?.id ?? null"
                      own
                      multiple
                      @update:model-value="setIds"
                    />
                  </n-form-item>
                </div>
                <div v-else class="col-span-12 flex @4xl:col-span-8">
                  <n-form-item
                    class="w-full"
                    :label="$t('vacationSchedule.docs.workersUpTo', { n: LIMIT })"
                    path="ids"
                  >
                    <SuperSelect
                      multiple
                      :max-tag-count="3"
                      :options="workers.list"
                      :total-count="workers.total"
                      :per-page="workers.per_page"
                      :loading="workers.loading"
                      :value="form.ids"
                      v-model:search="workers.search"
                      value-field="id"
                      :render-label="renderWorker"
                      @update:value="onWorkers"
                      @onSearch="store._docWorkers()"
                      @onScrollEv="store._docWorkers(true)"
                    />
                  </n-form-item>
                </div>
                <!-- Xodim kesimi qachon kerakligi haqida izoh -->
                <div v-if="byWorkers" class="col-span-12 mb-1">
                  <VacationNote :text="$t('vacationSchedule.docs.workersInfo')" />
                </div>
              </div>
            </div>
          </div>

          <!-- Xodimlar — balandligi qat'iy, ro'yxat ichida aylanadi -->
          <div class="col-span-12 my-2">
            <div
              class="vs-doc-workers flex flex-col gap-2 rounded-md border border-dashed border-surface-line bg-surface-ground px-3 py-2"
            >
              <div class="flex min-h-7 flex-wrap items-center gap-2">
                <span class="text-sm text-textColor1">{{
                  $t('vacationSchedule.docs.workers')
                }}</span>
                <span v-if="r?.in_docs" class="text-xs text-textColor3">
                  {{ $t('vacationSchedule.docs.inDocs', { n: r.in_docs }) }}
                </span>
                <UISegmentTabs
                  v-if="docTabs.length > 1"
                  class="ml-auto"
                  size="sm"
                  :model-value="rows.part"
                  :tabs="docTabs"
                  @update:model-value="onDoc"
                />
              </div>
              <p v-if="docTabs.length > 1" class="text-xs text-textColor3">
                {{ r.documents[rows.part]?.title }}
              </p>
              <p
                v-if="emptyText"
                class="grid min-h-0 flex-1 place-items-center rounded-xl border border-dashed border-surface-line px-3 text-center text-sm text-textColor3"
              >
                {{ emptyText }}
              </p>
              <div v-else class="min-h-0 flex-1">
                <UITable
                  :columns="columns"
                  :data="rows.list"
                  :loading="rows.loading || store.docs.readinessLoading"
                  :page="rows.page"
                  :per-page="rows.per_page"
                  :total="rows.total"
                  @change-page="onChangePage"
                >
                  <template #cell-worker="{ row }">
                    <UIUser
                      :short="false"
                      :data="{
                        photo: row.photo,
                        firstName: row.first_name,
                        middleName: row.middle_name,
                        lastName: row.last_name,
                        position: row.position
                      }"
                    />
                  </template>
                  <template #cell-table_number="{ row }"
                    ><span class="text-sm tabular-nums">{{
                      row.table_number || '—'
                    }}</span></template
                  >
                  <template #cell-period="{ row }"
                    ><span class="whitespace-nowrap text-sm tabular-nums">{{
                      period(row)
                    }}</span></template
                  >
                  <template #cell-all_days="{ row }"
                    ><span class="text-sm tabular-nums">{{ row.all_days ?? '—' }}</span></template
                  >
                  <template #cell-month="{ row }">
                    <span v-if="row.plan_month" class="text-sm">{{
                      monthLabel(row.plan_month)
                    }}</span>
                    <span v-else class="text-xs font-medium text-fig-text-red">{{
                      $t('vacationSchedule.docs.unplanned')
                    }}</span>
                  </template>
                </UITable>
              </div>
            </div>
          </div>

          <!-- Rahbar va kelishuvchilar — forma oxirida -->
          <div class="col-span-12 mb-2">
            <div
              class="form-card grid grid-cols-12 gap-2 rounded-md border border-dashed border-surface-line bg-surface-ground px-3 py-2"
            >
              <div class="col-span-12 @xl:col-span-6">
                <n-form-item
                  :label="$t('documentPage.command.form.director_id')"
                  path="director_id"
                >
                  <n-select
                    value-field="id"
                    label-field="last_name"
                    :value="form.director_id"
                    :options="people"
                    filterable
                    :filter="filterPerson"
                    :loading="store.docs.peopleLoading"
                    :render-label="renderLabel"
                    :virtual-scroll="false"
                    :render-tag="renderValue"
                    @update:value="onDirector"
                  />
                </n-form-item>
              </div>
              <div class="col-span-12 @xl:col-span-6">
                <n-form-item :label="$t('documentPage.command.form.confirm')">
                  <n-select
                    :disabled="!form.director_id"
                    value-field="id"
                    multiple
                    :value="form.confirmations"
                    :options="approverOptions"
                    filterable
                    :filter="filterPerson"
                    :loading="store.docs.peopleLoading"
                    :render-label="renderLabel"
                    :virtual-scroll="false"
                    :render-tag="renderValue"
                    max-tag-count="responsive"
                    @update:value="onApprovers"
                  />
                </n-form-item>
              </div>
              <div v-if="store.docs.signers.length" class="col-span-12">
                <CommandSigners />
              </div>
            </div>
          </div>
        </n-form>
      </div>
    </div>
  </UIModal>
</template>

<style>
  .vs-doc-workers {
    height: 480px;
  }
  /* UITable'ning ekran balandligiga bog'liq minimumi qat'iy blokdan toshib ketmasin. */
  .vs-doc-workers .ui-table__wrapper {
    min-height: 0;
  }

  .command-form--fullscreen {
    border-radius: 0 !important;
  }
</style>
<style scoped>
  /* Xato matni uchun joy faqat xato chiqqanda ochiladi — karta ixcham turadi. */
  .form-card :deep(.n-form-item-feedback-wrapper) {
    min-height: 0;
    max-height: 0;
    overflow: hidden;
  }
  /* Kechikish: maydondan chiqib tugma bosilganda u kursor ostidan siljib ketmasin. */
  .form-card :deep(.n-form-item-feedback-wrapper:has(.n-form-item-feedback)) {
    max-height: 60px;
    transition: max-height 0.15s ease 0.3s;
  }
  /* Kelishuvchi qatori: chekkasi yuqoridagi input'lar bilan bir chiziqda. */
  .form-card :deep(.signer-row) {
    padding: 4px 12px;
    border-radius: 8px;
  }
</style>
