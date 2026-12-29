<script setup>
  // 41 — Mehnat ta'tilini berish: kunlar kiritilishi bilan ta'til muddati o'zi hisoblanadi.
  import { UIDayPicker, UIChip } from '@/components/index.js'
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import { Calculator20Regular, CalendarLtr16Regular, Dismiss16Regular, Info16Regular } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'

  const store = useCommandFormStore()
  const componentStore = useComponentStore()
  const { t } = i18n.global

  // «Tarmoq jamoa kelishuvi» kuni alohida input emas — qo'shimchalar ro'yxatidan tanlanadi.
  const SECOND_DAY_ID = 'second_day'
  const MAX_DAYS = 99
  const CALC_DELAY = 600

  const additionalOptions = computed(() => [
    { id: SECOND_DAY_ID, name: t('documentPage.command.form.second_day') },
    ...componentStore.vacationAdditional
  ])
  // Tanlanmaganlari: tanlangani pastda karta bo'lib turadi.
  const freeOptions = (item) =>
    additionalOptions.value
      .filter((o) => !item.addList.some((a) => a.id === o.id))
      .map((o) => ({ label: o.name, value: o.id }))
  // Nom doim joriy tarjimadan (eski qoralamada saqlangan nom emas).
  const itemName = (item) =>
    additionalOptions.value.find((o) => o.id === item.id)?.name ?? item.name

  const getSecondDay = (item) => Number(item.addList.find((v) => v.id === SECOND_DAY_ID)?.day) || 0
  // 0 kunlik qo'shimcha hujjatga tushmaydi.
  const getAdditional = (item) =>
    item.addList
      .filter((v) => v.id !== SECOND_DAY_ID && Number(v.day) > 0)
      .map((v) => ({ id: v.id, value: Number(v.day) }))

  // Holat (id bo'yicha): 'loading' — to'liq hisob, 'dates' — faqat sanalar, 'error' | 'dates_error'.
  const status = reactive({})
  const requests = {}
  const timers = {}

  // Serverga yuk kamaytiriladi: debounce, xodimga bir vaqtda bitta so'rov, kutganidan faqat oxirgisi ketadi.
  const running = {}
  const queued = {}
  const run = (id, task) => {
    if (running[id]) {
      queued[id] = task
      return
    }
    running[id] = true
    task().finally(() => {
      running[id] = false
      const next = queued[id]
      delete queued[id]
      if (next) run(id, next)
    })
  }
  const cancelTask = (id) => {
    clearTimeout(timers[id])
    delete queued[id]
    requests[id] = (requests[id] ?? 0) + 1
  }
  const schedule = (id, task) => {
    timers[id] = setTimeout(() => run(id, task), CALC_DELAY)
  }
  // Bir xil qiymat qayta so'ralmaydi (forma ochiq turguncha).
  const cache = new Map()
  const cached = (payload, request) => {
    const key = JSON.stringify(payload)
    if (cache.has(key)) return Promise.resolve(cache.get(key))
    return request().then((res) => {
      cache.set(key, res.data.data)
      return res.data.data
    })
  }

  const toMs = (v) => (v ? new Date(v).getTime() : null)
  const isReady = (item) => Boolean(item.from && Number(item.main_day) > 0)

  // Hisoblanmagan eski qiymat ko'rinib qolmaydi.
  const onCalcError = (item) => {
    item.result = null
    status[item.id] = 'error'
  }

  const calculate = (item) => {
    const { id } = item
    const request = requests[id]
    const data = {
      worker_positions: [
        {
          id,
          from: Utils.timeToZone(item.from),
          main_day: Number(item.main_day),
          second_day: getSecondDay(item),
          additional: getAdditional(item)
        }
      ]
    }
    return cached(data, () => $ApiService.vacationService._vacationCalculate({ data, silent: true }))
      .then((rows) => {
        if (request !== requests[id]) return
        const v = rows?.[0]
        if (!v) return onCalcError(item)
        const target = store.vacations.find((x) => x.id === id)
        if (!target) return
        target.result = {
          ...v,
          period_from: toMs(v.period_from),
          period_to: toMs(v.period_to),
          to: toMs(v.to),
          work_day: toMs(v.work_day)
        }
        status[id] = null
      })
      .catch(() => {
        if (request === requests[id]) onCalcError(item)
      })
  }

  // Eski natija javobgacha xira turadi (forma sakramaydi); 'loading' paytida yuborib bo'lmaydi.
  const onInput = (item) => {
    const { id } = item
    cancelTask(id)
    if (!isReady(item)) {
      item.result = null
      status[id] = null
      return
    }
    status[id] = 'loading'
    schedule(id, () => calculate(item))
  }

  // «Hisoblash»: qo'lda o'zgartirilgan natija tizim hisobiga qaytadi.
  const onCalculate = (item) => {
    cancelTask(item.id)
    status[item.id] = 'loading'
    run(item.id, () => calculate(item))
  }

  // Jami kun qo'lda o'zgarsa tugash va ishga chiqish sanasi qayta hisoblanadi.
  const onAllDay = (item, days) => {
    const { id } = item
    item.result.all_day = days
    cancelTask(id)
    status[id] = days ? 'dates' : null
    if (!days) return
    const request = requests[id]
    const params = { from: Utils.timeToZone(item.from), days }
    schedule(id, () =>
      cached(params, () => $ApiService.vacationService._vacationDates({ params }))
        .then((v) => {
          if (request !== requests[id] || !item.result) return
          item.result.to = toMs(v.to)
          item.result.work_day = toMs(v.work_day)
          item.result.days_off = v.days_off
          status[id] = null
        })
        .catch(() => {
          if (request !== requests[id] || !item.result) return
          Object.assign(item.result, { to: null, work_day: null, days_off: null })
          status[id] = 'dates_error'
        })
    )
  }
  const isFailed = (item) => ['error', 'dates_error'].includes(status[item.id])
  const onRetry = (item) =>
    status[item.id] === 'dates_error' ? onAllDay(item, item.result.all_day) : onInput(item)
  // Jami kun o'zgarganda faqat tugash va ishga chiqish sanasi qayta hisoblanadi.
  const isFieldLoading = (item, key) =>
    status[item.id] === 'loading' ||
    (status[item.id] === 'dates' && ['to', 'work_day'].includes(key))

  const extraInputId = (item, id) => `form-41-extra-${item.id}-${id}`
  const onAdd = (item, id) => {
    const option = additionalOptions.value.find((v) => v.id === id)
    if (!option) return
    item.addList.push({ ...option, day: null })
    // Ro'yxat yopilgach kursor yangi karta maydoniga tushadi.
    setTimeout(() => document.querySelector(`#${extraInputId(item, id)} input`)?.focus(), 100)
  }
  const onRemove = (item, id) => {
    const had = Number(item.addList.find((v) => v.id === id)?.day) > 0
    item.addList = item.addList.filter((v) => v.id !== id)
    if (had) onInput(item)
  }
  const onRemoveWorker = (id) => {
    cancelTask(id)
    store.vacations = store.vacations.filter((v) => v.id !== id)
    store.payload.workers = store.payload.workers.filter((workerId) => workerId !== id)
  }

  // Oxirgi mehnat ta'tili — tasdiqlangan buyruqdan, xodim tanlanishi bilan o'zi keladi (null — yo'q).
  const lastVacations = reactive({})
  const lastLoading = reactive({})
  // Xodimlar birin-ketin tanlansa ham bitta so'rovga yig'iladi.
  const lastQueue = new Set()
  let lastTimer = null
  const queueLast = () => {
    store.vacations
      .map((v) => v.id)
      .filter((id) => !(id in lastVacations) && !lastLoading[id])
      .forEach((id) => {
        lastQueue.add(id)
        lastLoading[id] = true
      })
    clearTimeout(lastTimer)
    if (lastQueue.size) lastTimer = setTimeout(loadLast, CALC_DELAY)
  }
  const loadLast = () => {
    const ids = [...lastQueue]
    lastQueue.clear()
    $ApiService.vacationService
      ._lastAnnual({ data: { worker_positions: ids } })
      .then((res) => {
        const byId = new Map(res.data.data.map((v) => [v.worker_position_id, v]))
        ids.forEach((id) => (lastVacations[id] = byId.get(id) ?? null))
      })
      .catch(() => {})
      .finally(() => ids.forEach((id) => (lastLoading[id] = false)))
  }
  watch(() => store.vacations.map((v) => v.id).join(), queueLast, { immediate: true })

  // Panel: joriy yilda olingan ta'tillar, bo'lmasa — eng oxirgisi. Tugmada joriy yil kunlari.
  const currentYear = String(new Date().getFullYear())
  const yearItems = (v) => v?.year_items ?? (v?.from?.startsWith(currentYear) ? [v] : [])
  const yearDays = (v) => yearItems(v).reduce((sum, x) => sum + (Number(x.all_day) || 0), 0)
  const lastPanel = (v) => {
    const items = yearItems(v)
    return items.length
      ? { title: t('commandPage.form_41.year_list', { year: currentYear }), items }
      : { title: t('commandPage.form_41.last'), items: v ? [v] : [] }
  }

  // Hisobdan chiqarilgan kunlar: ta'til ichidagi bayram va ta'tildan keyingi dam (ichidagi shanba-yakshanba sanaladi).
  const excludedDays = (item) =>
    (item.result?.days_off ?? []).filter((d) => d.after || d.type === 1)
  // Sana qo'lda o'zgarsa tizim izohi unga mos kelmaydi.
  const onManualDate = (item, key) => {
    if (key === 'to' || key === 'work_day') item.result.days_off = null
  }

  const dmy = (v) => (v ? Utils.timeToZone(v).split('-').reverse().join('.') : '—')

  // Hisoblangan sanalar — input: avtomatik to'ladi, joyida tuzatiladi.
  const DATE_FIELDS = [
    { key: 'to', label: 'documentPage.command.form.to' },
    { key: 'work_day', label: 'documentPage.command.form.work_day' },
    { key: 'period_from', label: 'documentPage.command.form.period_from' },
    { key: 'period_to', label: 'documentPage.command.form.period_to' }
  ]
  const onDate = (item, key, value) => {
    if (!item.result) return
    item.result[key] = value
    onManualDate(item, key)
    // Ikkala sana qo'lda kiritilsa hisob xatosi yopiladi.
    if (status[item.id] === 'dates_error' && item.result.to && item.result.work_day) status[item.id] = null
  }
  const onManualAllDay = (item, days) => {
    if (!item.result) return
    onAllDay(item, days)
  }

  const isComplete = (v) => {
    const r = v.result
    return Boolean(
      r && !status[v.id] && Number(r.all_day) > 0 && r.to && r.work_day && r.period_from && r.period_to
    )
  }

  const onSubmit = (mainData) => {
    const missing = store.vacations.filter((v) => !isComplete(v))
    if (missing.length) {
      const names = missing.map((v) => Utils.combineFullName(v.worker?.worker)).join(', ')
      $Alert.warning(t('commandPage.form_41.not_ready', { names }))
      return { data: null, isValid: false }
    }
    return {
      data: {
        ...mainData,
        worker_positions: store.vacations.map((v) => ({
          id: v.id,
          period_from: Utils.timeToZone(v.result.period_from),
          period_to: Utils.timeToZone(v.result.period_to),
          from: Utils.timeToZone(v.from),
          to: Utils.timeToZone(v.result.to),
          work_day: Utils.timeToZone(v.result.work_day),
          all_day: Number(v.result.all_day),
          main_day: Number(v.main_day),
          second_day: getSecondDay(v),
          additional: getAdditional(v)
        }))
      },
      isValid: true
    }
  }

  defineExpose({ onSubmit })

  onMounted(() => componentStore._enums())
  onBeforeUnmount(() => {
    Object.keys(timers).forEach(cancelTask)
    clearTimeout(lastTimer)
  })
</script>

<template>
  <div v-if="store.vacations.length" class="mb-2 flex flex-col gap-2">
    <div
      v-for="(item, idx) in store.vacations"
      :key="item.id"
      class="flex flex-col gap-1.5 rounded-lg border border-surface-line bg-surface-ground px-3 py-2"
    >
      <!-- Xodim va oxirgi mehnat ta'tili -->
      <div class="flex items-center gap-2">
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <div class="flex min-w-0 flex-1">
            <UIChip tone="brand" tooltip>
              <template v-if="store.vacations.length > 1">{{ idx + 1 }}. </template>
              {{ Utils.combineFullName(item.worker?.worker) }}
            </UIChip>
          </div>
          <!-- Ishga chiqish hisobidan chiqarilgan kunlar -->
          <n-popover
            v-if="excludedDays(item).length"
            trigger="click"
            placement="bottom-end"
            :show-arrow="false"
          >
            <template #trigger>
              <n-button
                secondary
                round
                size="tiny"
                :loading="isFieldLoading(item, 'work_day')"
                :title="$t('commandPage.form_41.off_title')"
              >
                <template #icon><CalendarLtr16Regular /></template>
                {{ $t('commandPage.form_41.off_count', { n: excludedDays(item).length }) }}
              </n-button>
            </template>
            <div class="w-[250px] text-xs">
              <div class="font-semibold text-textColor1">
                {{ $t('commandPage.form_41.off_title') }}
              </div>
              <div class="mt-1 max-h-[180px] overflow-y-auto rounded-md bg-surface-ground px-2 py-1">
                <div
                  v-for="d in excludedDays(item)"
                  :key="d.date"
                  class="flex justify-between gap-3 leading-5"
                >
                  <span class="shrink-0 font-semibold text-textColor1">{{ dmy(d.date) }}</span>
                  <span class="text-right text-textColor2">
                    {{ d.name || $t('commandPage.form_41.off_weekend') }}
                  </span>
                </div>
              </div>
            </div>
          </n-popover>
          <!-- Ko'k — ta'til bor (joriy yil kunlari soni bilan), kulrang — yo'q -->
          <n-popover
            v-if="item.id in lastVacations"
            trigger="click"
            placement="bottom-end"
            :show-arrow="false"
          >
            <template #trigger>
              <n-button
                secondary
                size="tiny"
                :type="lastVacations[item.id] ? 'primary' : 'default'"
                :circle="!yearDays(lastVacations[item.id])"
                :round="yearDays(lastVacations[item.id]) > 0"
                :title="lastPanel(lastVacations[item.id]).title"
                :aria-label="lastPanel(lastVacations[item.id]).title"
              >
                <template #icon><Info16Regular /></template>
                <template v-if="yearDays(lastVacations[item.id])">
                  {{ $t('commandPage.form_41.total', { n: yearDays(lastVacations[item.id]) }) }}
                </template>
              </n-button>
            </template>
            <div class="w-[230px] text-xs">
              <div class="font-semibold text-textColor1">
                {{ lastPanel(lastVacations[item.id]).title }}
              </div>
              <div
                v-if="lastVacations[item.id]"
                class="mt-1 max-h-[140px] overflow-y-auto rounded-md bg-surface-ground px-2 py-1"
              >
                <div
                  v-for="(v, n) in lastPanel(lastVacations[item.id]).items"
                  :key="n"
                  class="flex justify-between gap-3 leading-5"
                >
                  <span class="text-textColor2">{{ dmy(v.from) }} – {{ dmy(v.to) }}</span>
                  <span class="font-semibold text-textColor1">
                    {{ $t('commandPage.form_41.total', { n: v.all_day }) }}
                  </span>
                </div>
              </div>
              <div v-else class="mt-1 rounded-md bg-surface-ground px-2 py-1.5">
                <div class="font-semibold text-textColor1">
                  {{ $t('commandPage.form_41.last_none') }}
                </div>
                <div class="mt-1 text-textColor2">{{ $t('commandPage.form_41.last_none_from') }}</div>
                <div class="mt-1 text-textColor2">{{ $t('commandPage.form_41.last_none_fix') }}</div>
              </div>
            </div>
          </n-popover>
          <n-button v-else-if="lastLoading[item.id]" secondary circle size="tiny" loading />
        </div>
        <n-button
          type="error"
          secondary
          circle
          size="tiny"
          :title="$t('documentPage.command.form.removeWorker')"
          :aria-label="$t('documentPage.command.form.removeWorker')"
          @click="onRemoveWorker(item.id)"
        >
          <template #icon><Dismiss16Regular /></template>
        </n-button>
      </div>

      <!-- 1-qator: kiritiladigan maydonlar -->
      <div class="flex flex-wrap items-end gap-2">
        <div class="w-[165px]">
          <div class="mb-1 truncate text-xs text-textColor2">
            {{ $t('documentPage.command.form.from') }}
          </div>
          <UIDayPicker
            v-model:value="item.from"
            class="w-full"
            mode="day"
            @update:value="onInput(item)"
          />
        </div>
        <div class="w-[110px]">
          <div
            class="mb-1 truncate text-xs text-textColor2"
            :title="$t('documentPage.command.form.main_day')"
          >
            {{ $t('documentPage.command.form.main_day') }}
          </div>
          <n-input-number
            :value="Number(item.main_day) || null"
            :min="1"
            :max="MAX_DAYS"
            :validator="Number.isInteger"
            @update:value="(v) => ((item.main_day = v), onInput(item))"
          />
        </div>
        <div class="min-w-[260px] flex-1">
          <div class="mb-1 text-xs text-textColor2">{{ $t('commandPage.form_41.add_days') }}</div>
          <n-select
            :value="null"
            :options="freeOptions(item)"
            :disabled="!componentStore.enumLoading && !freeOptions(item).length"
            :loading="componentStore.enumLoading"
            :placeholder="$t('content.choose')"
            filterable
            @update:value="(id) => onAdd(item, id)"
          />
        </div>
        <n-button
          type="primary"
          :disabled="!isReady(item)"
          :loading="status[item.id] === 'loading'"
          @click="onCalculate(item)"
        >
          <template #icon><Calculator20Regular /></template>
          {{ $t('commandPage.form_41.calc') }}
        </n-button>
      </div>

      <!-- Qo'shimcha kunlar: kun maydoni nomi yonida, bo'sh qolsa sariq -->
      <div v-if="item.addList.length" class="grid grid-cols-1 gap-1.5 md:grid-cols-2">
        <div
          v-for="sub in item.addList"
          :key="sub.id"
          class="flex h-[34px] min-w-0 items-center gap-2 rounded-lg border border-surface-line bg-surface-section pl-3 pr-1.5"
        >
          <span class="min-w-0 flex-1 truncate text-xs font-semibold text-textColor1" :title="itemName(sub)">
            {{ itemName(sub) }}
          </span>
          <n-input-number
            :id="extraInputId(item, sub.id)"
            v-model:value="sub.day"
            class="w-[88px] shrink-0"
            size="small"
            :min="0"
            :max="MAX_DAYS"
            :validator="Number.isInteger"
            :status="Number(sub.day) > 0 ? undefined : 'warning'"
            :placeholder="$t('commandPage.form_41.days_ph')"
            @update:value="onInput(item)"
          />
          <n-button
            type="error"
            secondary
            circle
            size="tiny"
            :title="$t('content.delete')"
            :aria-label="$t('content.delete')"
            @click="onRemove(item, sub.id)"
          >
            <template #icon><Dismiss16Regular /></template>
          </n-button>
        </div>
      </div>

      <div
        v-else
        class="flex h-[34px] w-full items-center justify-center rounded-lg border border-dashed border-surface-line text-xs text-textColor3"
      >
        {{ $t('commandPage.form_41.no_extra') }}
      </div>

      <!-- 2-qator: natija — kiritilishi bilan o'zi to'ladi, joyida tuzatiladi -->
      <div class="flex flex-wrap items-end gap-2">
        <div class="min-w-[92px] flex-[2]">
          <div class="mb-1 truncate text-xs text-textColor2">
            {{ $t('commandPage.form_41.all_day') }}
          </div>
          <n-input-number
            :value="Number(item.result?.all_day) || null"
            :min="1"
            :max="MAX_DAYS"
            :validator="Number.isInteger"
            :disabled="!item.result || isFieldLoading(item, 'all_day')"
            :loading="isFieldLoading(item, 'all_day')"
            placeholder="—"
            @update:value="(v) => onManualAllDay(item, v)"
          />
        </div>
        <div v-for="field in DATE_FIELDS" :key="field.key" class="min-w-[125px] flex-[3]">
          <div class="mb-1 truncate text-xs text-textColor2" :title="$t(field.label)">
            {{ $t(field.label) }}
          </div>
          <UIDayPicker
            :value="item.result?.[field.key] ?? null"
            class="w-full"
            mode="day"
            :disabled="!item.result"
            :loading="isFieldLoading(item, field.key)"
            :class="{ 'opacity-60': isFieldLoading(item, field.key) }"
            placeholder="—"
            @update:value="(v) => onDate(item, field.key, v)"
          />
        </div>
      </div>
      <div v-if="isFailed(item)" class="flex items-center gap-2">
        <span class="text-xs text-danger">{{ $t('commandPage.form_41.failed') }}</span>
        <n-button size="tiny" secondary @click="onRetry(item)">
          {{ $t('commandPage.form_89.retry') }}
        </n-button>
      </div>
    </div>
  </div>
</template>
