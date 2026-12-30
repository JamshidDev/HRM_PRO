<script setup>
  // 43 — mehnat ta'tilini uzaytirish: bitta buyruqda bir nechta xodim.
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import VacationExtendCard from './VacationExtendCard.vue'
  import { extendRow } from './vacationExtend.js'

  const props = defineProps({
    // Tasdiqlangan buyruq — saqlangan holat ko'rsatiladi, so'rov yuborilmaydi.
    readonly: { type: Boolean, default: false }
  })
  const store = useCommandFormStore()
  const { t } = i18n.global

  // Birinchisidan keyin qo'shilganlar yig'iq turadi — ro'yxat cho'zilib ketmaydi.
  const prepare = () =>
    store.vacations.forEach(
      (v, i) => (v.extend ??= { ...extendRow(), collapsed: !props.readonly && i > 0 })
    )
  watch(() => store.vacations, prepare, { immediate: true, flush: 'sync' })
  const rows = computed(() => store.vacations.filter((v) => v.extend))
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
      ._extendable({ data: { worker_positions: need } })
      .then((res) => {
        const { workers, holidays } = res.data.data
        const byId = new Map(workers.map((v) => [v.worker_position_id, v]))
        need.forEach((id) => {
          const v = byId.get(id)
          sources[id] = { female: v?.female ?? false, leaves: v?.leaves ?? [], busy: v?.busy ?? [], holidays }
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
  const onSubmit = (mainData) => {
    const list = rows.value.map((item) => ({ name: nameOf(item), ...cards.get(item.id)?.submit() }))
    const blocked = list.filter((v) => v.block)
    const missing = list.filter((v) => !v.block && !v.data)
    if (!list.length || blocked.length || missing.length) {
      const names = (rest) => rest.map((v) => v.name).join(', ')
      const text = [
        blocked.length && t('commandPage.vacation_extend.blocked', { names: names(blocked) }),
        missing.length && t('commandPage.form_41.not_ready', { names: names(missing) })
      ].filter(Boolean)
      if (text.length) $Alert.warning(text.join('. '))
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
    <VacationExtendCard
      v-for="(item, i) in rows"
      :id="item.id"
      :key="item.id"
      :ref="(el) => setCard(item.id, el)"
      :form="item.extend"
      :name="nameOf(item)"
      :source="sources[item.id]"
      :index="i"
      :many="rows.length > 1"
      :readonly="readonly"
      @remove="onRemove(item.id)"
    />
  </div>
</template>
