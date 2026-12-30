<script setup>
  // 44 — mehnat ta'tilidan chaqirib olish: bitta buyruqda bir nechta xodim.
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useNotify } from '@/composables/useNotify'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import VacationRecallCard from './VacationRecallCard.vue'
  import { recallRow } from './vacationRecall.js'

  const props = defineProps({
    // Tasdiqlangan buyruq — saqlangan holat ko'rsatiladi, so'rov yuborilmaydi.
    readonly: { type: Boolean, default: false }
  })
  const store = useCommandFormStore()
  const notify = useNotify()
  const { t } = i18n.global

  // Birinchisidan keyin qo'shilganlar yig'iq turadi — ro'yxat cho'zilib ketmaydi.
  const prepare = () =>
    store.vacations.forEach(
      (v, i) => (v.recall ??= { ...recallRow(), collapsed: !props.readonly && i > 0 })
    )
  watch(() => store.vacations, prepare, { immediate: true, flush: 'sync' })
  const rows = computed(() => store.vacations.filter((v) => v.recall))
  const nameOf = (item) => Utils.combineFullName(item.worker?.worker)

  // Birin-ketin tanlansa ham bitta so'rovga yig'iladi.
  const LOAD_DELAY = 400
  const sources = reactive({})
  const failed = ref(false)
  let timer = null
  const load = () => {
    failed.value = false
    const need = store.vacations.map((v) => v.id).filter((id) => !sources[id])
    if (!need.length) return
    window.$ApiService.vacationService
      ._recallable({ data: { worker_positions: need } })
      .then((res) => {
        const { workers, holidays } = res.data.data
        const byId = new Map(workers.map((v) => [v.worker_position_id, v]))
        // Bayramlar ta'til bilan birga saqlanadi — tasdiqlangan buyruqda so'rovsiz hisoblanadi.
        const withDays = (l) => ({
          ...l,
          holidays: holidays.filter((h) => h.date >= l.from && h.date <= l.to)
        })
        need.forEach((id) => {
          const v = byId.get(id)
          sources[id] = { caution: v?.caution ?? null, leaves: (v?.leaves ?? []).map(withDays) }
        })
      })
      .catch(() => (failed.value = true))
  }
  watch(
    () => store.vacations.map((v) => v.id).join(),
    (ids) => {
      clearTimeout(timer)
      if (ids && !props.readonly) timer = setTimeout(load, LOAD_DELAY)
    },
    { immediate: true }
  )
  onBeforeUnmount(() => clearTimeout(timer))

  const onRemove = (id) => {
    store.vacations = store.vacations.filter((v) => v.id !== id)
    store.payload.workers = store.payload.workers.filter((v) => v !== id)
  }

  const cards = new Map()
  const setCard = (id, el) => (el ? cards.set(id, el) : cards.delete(id))
  const names = (list) => list.map(nameOf).join(', ')
  const applyAll = (from, src) => {
    // Ta'tilda bo'lmaganlarga qo'llanmaydi.
    const rest = rows.value.filter(
      (v) => v.id !== from && (sources[v.id]?.leaves.length || v.recall.leave)
    )
    const missing = rest.filter((v) => !cards.get(v.id).apply(src))
    missing.forEach((v) => (v.recall.collapsed = false))
    const note = src.consent ? `. ${t('commandPage.vacation_recall.consent_note')}` : ''
    const done = t('commandPage.vacation_recall.applied', { n: rest.length - missing.length })
    if (!missing.length) return notify.success(`${done}${note}`)
    $Alert.warning(
      `${done}. ${t('commandPage.vacation_recall.apply_missing', { names: names(missing) })}${note}`
    )
  }

  const onSubmit = (mainData) => {
    const list = rows.value.map((item) => ({ item, data: cards.get(item.id)?.submit() }))
    const missing = list.filter((v) => !v.data).map((v) => v.item)
    if (!list.length || missing.length) {
      if (missing.length)
        $Alert.warning(t('commandPage.form_41.not_ready', { names: names(missing) }))
      return { data: null, isValid: false }
    }
    return { data: { ...mainData, worker_positions: list.map((v) => v.data) }, isValid: true }
  }
  defineExpose({ onSubmit })
</script>

<template>
  <div class="mb-2 flex flex-col gap-2">
    <div v-if="failed" class="flex items-center gap-2">
      <span class="text-xs text-danger">{{ $t('commandPage.vacation_recall.load_failed') }}</span>
      <n-button size="tiny" secondary @click="load">{{ $t('commandPage.form_89.retry') }}</n-button>
    </div>
    <VacationRecallCard
      v-for="(item, i) in rows"
      :id="item.id"
      :key="item.id"
      :ref="(el) => setCard(item.id, el)"
      :form="item.recall"
      :name="nameOf(item)"
      :source="sources[item.id]"
      :index="i"
      :many="rows.length > 1"
      :readonly="readonly"
      @remove="onRemove(item.id)"
      @apply="(src) => applyAll(item.id, src)"
    />
  </div>
</template>
