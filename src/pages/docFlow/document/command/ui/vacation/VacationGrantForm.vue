<script setup>
  // Mehnat ta'tili: bitta buyruq, ichida ikki variant — to'liq (41) va qisman (46) berish.
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import VacationFull from './VacationFull.vue'
  import VacationPart from './VacationPart.vue'
  import { FULL_TYPE, PART_TYPE, SPLIT_REASON } from './vacationGrant.js'
  import { clearVacationRequests, lastAnnual, schedulePeriods } from './vacationRequests.js'

  const props = defineProps({
    // Tasdiqlangan buyruq — saqlangan holat ko'rsatiladi, so'rov yuborilmaydi.
    readonly: { type: Boolean, default: false },
    // Tahrirda variant almashmaydi: buyruq turi o'zgarmas.
    locked: { type: Boolean, default: false }
  })
  const emit = defineEmits(['type'])
  const store = useCommandFormStore()
  const componentStore = useComponentStore()
  const { t } = i18n.global

  const OPTIONS = [
    { type: FULL_TYPE, key: 'full' },
    { type: PART_TYPE, key: 'part' }
  ]
  const isPart = computed(() => store.payload.command_type === PART_TYPE)
  const variant = computed(() => (isPart.value ? 'part' : 'full'))
  const pick = (type) => {
    if (!props.locked && !props.readonly && type !== store.payload.command_type) emit('type', type)
  }

  // Har variantning kiritilgani alohida saqlanadi — almashganda yo'qolmaydi.
  const dates = () => ({ from: null, to: null, work_day: null, days_off: null, period: null, collapsed: false })
  const FORMS = {
    full: () => ({ ...dates(), with_social: false }),
    part: () => ({ ...dates(), reason: SPLIT_REASON, now: {}, basis: '', basis_edited: false, rest: 'move', comp: null, month: null })
  }
  const prepare = () => {
    store.vacations.forEach((v) => {
      v[variant.value] ??= FORMS[variant.value]()
    })
  }
  watch([() => store.vacations, variant], prepare, { immediate: true, flush: 'sync' })
  const rows = computed(() => store.vacations.filter((v) => v[variant.value]))
  const nameOf = (item) => Utils.combineFullName(item.worker?.worker)

  // Grafik davrlari va oxirgi ta'til: birin-ketin tanlansa ham bitta so'rovga yig'iladi.
  const LOAD_DELAY = 400
  const periods = reactive({})
  const last = reactive({})
  const failed = ref(false)
  let timer = null
  const byPeriod = (a, b) => b.period_from.localeCompare(a.period_from)
  const load = () => {
    failed.value = false
    const ids = store.vacations.map((v) => v.id)
    const needPeriods = ids.filter((id) => !periods[id])
    if (needPeriods.length)
      schedulePeriods(needPeriods)
        .then((list) => {
          const byId = new Map(list.map((v) => [v.worker_position_id, v.periods]))
          needPeriods.forEach((id) => (periods[id] = [...(byId.get(id) ?? [])].sort(byPeriod)))
        })
        .catch(() => (failed.value = true))
    const needLast = ids.filter((id) => !(id in last))
    if (needLast.length)
      lastAnnual(needLast)
        .then((list) => {
          const byId = new Map(list.map((v) => [v.worker_position_id, v]))
          needLast.forEach((id) => (last[id] = byId.get(id) ?? null))
        })
        .catch(() => {})
  }
  watch(
    () => store.vacations.map((v) => v.id).join(),
    (ids) => {
      clearTimeout(timer)
      if (ids && !props.readonly) timer = setTimeout(load, LOAD_DELAY)
    },
    { immediate: true }
  )

  const onRemove = (id) => {
    store.vacations = store.vacations.filter((v) => v.id !== id)
    store.payload.workers = store.payload.workers.filter((v) => v !== id)
  }

  const cards = new Map()
  const setCard = (id, el) => (el ? cards.set(id, el) : cards.delete(id))
  const onSubmit = (mainData) => {
    const list = rows.value.map((item) => ({ item, data: cards.get(item.id)?.submit() }))
    const missing = list.filter((v) => !v.data)
    if (!list.length || missing.length) {
      if (missing.length)
        $Alert.warning(t('commandPage.form_41.not_ready', { names: missing.map((v) => nameOf(v.item)).join(', ') }))
      return { data: null, isValid: false }
    }
    return {
      data: { ...mainData, worker_positions: list.map((v) => ({ id: v.item.id, ...v.data })) },
      isValid: true
    }
  }
  defineExpose({ onSubmit })

  onMounted(() => componentStore._enums())
  onBeforeUnmount(() => {
    clearTimeout(timer)
    clearVacationRequests()
  })
</script>

<template>
  <div class="mb-2 flex flex-col gap-2">
    <div class="grid grid-cols-1 gap-2 md:grid-cols-2" role="radiogroup">
      <button
        v-for="o in OPTIONS"
        :key="o.type"
        type="button"
        role="radio"
        :aria-checked="variant === o.key"
        :disabled="variant !== o.key && (locked || readonly)"
        class="cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        :class="variant === o.key ? 'border-primary bg-fig-bg-brand-surface' : 'border-surface-line bg-surface-ground'"
        @click="pick(o.type)"
      >
        <span class="block text-sm font-semibold" :class="variant === o.key ? 'text-primary' : 'text-textColor1'">
          {{ $t(`commandPage.vacation.${o.key}`) }}
        </span>
        <span class="block text-xs text-textColor2">{{ $t(`commandPage.vacation.${o.key}_hint`) }}</span>
      </button>
    </div>
    <div v-if="failed" class="flex items-center gap-2">
      <span class="text-xs text-danger">{{ $t('commandPage.form_46.load_failed') }}</span>
      <n-button size="tiny" secondary @click="load">{{ $t('commandPage.form_89.retry') }}</n-button>
    </div>
    <component
      :is="isPart ? VacationPart : VacationFull"
      v-for="(item, i) in rows"
      :key="`${variant}-${item.id}`"
      :ref="(el) => setCard(item.id, el)"
      :form="item[variant]"
      :name="nameOf(item)"
      :periods="periods[item.id]"
      :last="last[item.id]"
      :index="i"
      :many="rows.length > 1"
      :readonly="readonly"
      @remove="onRemove(item.id)"
    />
  </div>
</template>
