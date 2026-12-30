<script setup>
  // 43 — ta'tilni uzaytirish: HR sabab va uning davrini kiritadi, qolganini tizim hisoblaydi.
  import { UIDayPicker } from '@/components/index.js'
  import { dmy, isoDay, periodLabel, toMs } from '@/pages/docFlow/document/command/ui/vacation/vacationGrant.js'
  import VacationCard from '@/pages/docFlow/document/command/ui/vacation/VacationCard.vue'
  import StepBlock from './StepBlock.vue'
  import { Dismiss16Regular, ErrorCircle16Regular, Warning16Regular } from '@vicons/fluent'
  import { extendLeave, plus } from './extendRules.js'
  import { EXTRA_OFF, HOLIDAYS, REASONS } from './data.js'

  const props = defineProps({
    worker: { type: Object, required: true },
    index: { type: Number, default: 0 },
    many: { type: Boolean, default: false }
  })
  const emit = defineEmits(['doc', 'blocked', 'remove'])

  const form = reactive({ leave: null, reason: null, from: null, to: null, doc: '', letter: null, back: null, collapsed: false })
  const touched = ref(false)
  if (props.worker.leaves.length === 1) form.leave = props.worker.leaves[0].id
  const leave = computed(() => props.worker.leaves.find((v) => v.id === form.leave) ?? null)
  const leaveOptions = computed(() =>
    props.worker.leaves.map((v) => ({ value: v.id, label: `${dmy(v.from)} – ${dmy(v.to)} · ${v.all_day} kun · № ${v.order.number}` }))
  )
  const reasonOptions = computed(() => REASONS.filter((r) => !r.sex || r.sex === props.worker.sex))
  const reason = computed(() => REASONS.find((r) => r.value === form.reason) ?? null)

  const result = computed(() =>
    leave.value && form.from && form.to
      ? extendLeave({ leave: leave.value, from: isoDay(form.from), to: isoDay(form.to), holidays: HOLIDAYS, extraOff: EXTRA_OFF })
      : null
  )
  // Ta'tildan tashqarida boshlangan yoki tugagan davrni ham kiritish mumkin, lekin ta'tilga tegishi shart.
  const fromOff = (ts) => !leave.value || ts > toMs(leave.value.to)
  const toOff = (ts) => !leave.value || ts < Math.max(form.from ?? 0, toMs(leave.value.from))
  const backOff = (ts) => {
    const d = isoDay(ts)
    return !result.value || d <= result.value.end || d > plus(result.value.end, 10) || Boolean(HOLIDAYS[d]) || EXTRA_OFF.includes(d)
  }
  const letterOff = (ts) => ts > Date.now()
  watch(() => form.leave, () => Object.assign(form, { from: null, to: null }))
  watch(() => form.from, (v) => v && form.to && form.to < v && (form.to = null))
  // Tizim taklif qilgan kun; smenali xodimda HR o'zgartira oladi.
  watch(() => result.value?.back, (v) => (form.back = v ? toMs(v) : null))

  const warns = computed(() => {
    const r = result.value
    if (!r) return []
    const out = []
    if (leave.value.social) out.push(`Ta'tilning ${leave.value.social} kuni ijtimoiy ta'til, MK 229 faqat mehnat ta'tilini uzaytirishni nazarda tutadi`)
    return out
  })
  // Uzaytirilgan muddat boshqa ta'til yoki safar bilan ustma-ust tushsa, buyruq chiqmaydi.
  const conflict = computed(() => {
    const r = result.value
    const next = props.worker.next
    if (!r || !next || next.from > r.end || next.to < r.start) return ''
    const from = next.from > r.start ? next.from : r.start
    const to = next.to < r.end ? next.to : r.end
    const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1
    const name = next.trip ? 'xizmat safari' : "ta'tili"
    return `Xodimning ${dmy(next.from)} – ${dmy(next.to)} kunlarida ${name} bor (№ ${next.number}), ${days} kun ustma-ust tushadi`
  })
  // Ta'tildan oldin chiqqan sabab uzaytirishga asos emas (MK 229).
  const early = computed(() =>
    result.value && isoDay(form.from) < leave.value.from
      ? `Sabab ${dmy(isoDay(form.from))} da, ta'til boshlanishidan (${dmy(leave.value.from)}) oldin yuzaga kelgan (MK 229)`
      : ''
  )
  const blocks = computed(() => [early.value, conflict.value].filter(Boolean))
  watchEffect(() => emit('blocked', !props.worker.leaves.length ? 'none' : early.value ? 'early' : conflict.value ? 'overlap' : ''))

  const info = computed(() => [
    { label: "Ta'til muddati", value: `${dmy(leave.value.from)} – ${dmy(leave.value.to)}` },
    { label: 'Berilgan kunlar', value: `${leave.value.all_day} kun` },
    { label: 'Ish yili', value: periodLabel(leave.value) },
    { label: "Ta'til buyrug'i", value: `№ ${leave.value.order.number}`, note: dmy(leave.value.order.date) }
  ])
  const totals = computed(() => {
    const r = result.value
    return [
      { label: 'Foydalanilmagan kunlar', value: r ? `${r.days} kun` : '' },
      { label: 'Uzaytirilgan muddat', value: r ? `${dmy(r.start)} – ${dmy(r.end)}` : '' }
    ]
  })
  const steps = computed(() => [Boolean(reason.value && result.value), Boolean(result.value && form.back && !blocks.value.length)])
  const error = computed(() => {
    if (form.from && form.to && !result.value) return "Bu davrda ta'til kuni yo'q, sanalarni tekshiring"
    if (!touched.value) return ''
    if (!form.reason) return 'Sababni tanlang'
    return 'Sabab boshlangan va tugagan sanani kiriting'
  })

  watchEffect(() =>
    emit(
      'doc',
      steps.value.every(Boolean)
        ? {
            name: props.worker.name, post: props.worker.post, leave: leave.value, reason: reason.value, ...result.value,
            from: isoDay(form.from), to: isoDay(form.to), back: isoDay(form.back), doc: form.doc.trim(), letter: form.letter ? isoDay(form.letter) : null
          }
        : null
    )
  )
  const fill = async () => {
    const v = props.worker.fill
    if (!v) return
    if (v.leave) form.leave = v.leave
    await nextTick()
    Object.assign(form, { reason: v.reason, from: toMs(v.from), to: toMs(v.to), doc: v.doc })
  }
  // Namuna: forma ochilganda to'ldirilgan holda chiqadi.
  onMounted(fill)
  // Boshqa sababga oldingi hujjat raqami to'g'ri kelmaydi.
  const onReason = (v) => Object.assign(form, { reason: v, doc: '' })
  const ready = computed(() => Boolean(leave.value) && steps.value.every(Boolean))
  const card = computed(() => ({
    collapsed: form.collapsed, period: leave.value, days_off: null,
    from: result.value?.start, to: result.value?.end, work_day: form.back
  }))
  const check = () => {
    touched.value = true
    if (!ready.value) form.collapsed = false
  }
  const setCollapsed = (v) => (form.collapsed = v)
  defineExpose({ check, fill, setCollapsed })
</script>

<template>
  <VacationCard :name="worker.name" :form="card" :ready="ready" :days="result?.days ?? 0" :last="null" :index="index" :many="many" class="extend-card" readonly @toggle="form.collapsed = !form.collapsed">
    <template #status>
      <span v-if="blocks.length || !worker.leaves.length" class="rounded-full bg-fig-red-50 px-2 py-0.5 text-xs font-semibold text-fig-text-red">Buyruq chiqmaydi</span>
      <span v-else-if="warns.length" class="rounded-full bg-fig-chip-amber px-2 py-0.5 text-xs font-semibold text-fig-chip-amber-text">{{ warns.length }} ta ogohlantirish</span>
      <n-button v-if="many" size="tiny" type="error" secondary circle title="Xodimni olib tashlash" aria-label="Xodimni olib tashlash" @click="$emit('remove')">
        <template #icon><n-icon><Dismiss16Regular /></n-icon></template>
      </n-button>
    </template>
    <p v-if="!worker.leaves.length" role="alert" class="flex items-center gap-1 rounded-md bg-fig-red-50 px-2 py-0.5 text-xs text-fig-text-red">
      <n-icon size="13" class="shrink-0"><ErrorCircle16Regular /></n-icon>
      Xodimda uzaytirish mumkin bo'lgan mehnat ta'tili yo'q
    </p>
    <div v-else class="flex flex-col gap-2 pt-1">
      <label v-if="worker.leaves.length > 1" class="block">
        <span class="mb-0.5 block text-xs text-textColor2">Qaysi ta'til uzaytiriladi</span>
        <n-select v-model:value="form.leave" :options="leaveOptions" placeholder="Ta'tilni tanlang" :status="touched && !form.leave ? 'error' : undefined" />
      </label>
      <template v-if="leave">
        <dl class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-surface-line bg-surface-line md:grid-cols-4">
          <div v-for="v in info" :key="v.label" class="bg-surface-section px-3 py-1.5">
            <dt class="text-xs text-textColor2">{{ v.label }}</dt>
            <dd class="text-sm font-semibold text-textColor1">{{ v.value }}<span v-if="v.note" class="ml-1 text-xs font-normal text-textColor2">{{ v.note }}</span></dd>
          </div>
        </dl>

        <StepBlock :n="1" title="Uzaytirish sababi" :ok="steps[0]" :error="error">
          <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">Sabab</span>
              <n-select 
                :value="form.reason" :options="reasonOptions" placeholder="Sababni tanlang" :status="touched && !form.reason ? 'error' : undefined" @update:value="onReason"
              />
            </label>
            <div class="grid grid-cols-2 gap-2">
              <label class="block">
                <span class="mb-0.5 block text-xs text-textColor2">{{ reason?.period ?? 'Sabab davri' }}, dan</span>
                <UIDayPicker v-model:value="form.from" class="w-full" mode="day" :quick="false" :is-date-disabled="fromOff" :default-calendar-start-time="toMs(leave.from)" />
              </label>
              <label class="block">
                <span class="mb-0.5 block text-xs text-textColor2">gacha (shu kun ham kiradi)</span>
                <UIDayPicker v-model:value="form.to" class="w-full" mode="day" :quick="false" :is-date-disabled="toOff" :default-calendar-start-time="form.from ?? toMs(leave.from)" />
              </label>
            </div>
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ reason?.doc ?? 'Hujjat raqami' }}</span>
              <n-input v-model:value="form.doc" :maxlength="50" placeholder="Raqamini kiriting" />
            </label>
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">Xodim arizasi sanasi</span>
              <UIDayPicker v-model:value="form.letter" class="w-full" mode="day" :quick="false" :is-date-disabled="letterOff" />
            </label>
          </div>
        </StepBlock>

        <StepBlock v-if="result" :n="2" title="Yangi muddat" :ok="steps[1]" :error="touched && !form.back ? 'Ishga chiqish sanasini tanlang' : ''">
          <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
            <label v-for="d in totals" :key="d.label" class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ d.label }}</span>
              <n-input :value="d.value" disabled />
            </label>
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">Ishga chiqish sanasi</span>
              <UIDayPicker v-model:value="form.back" class="w-full" mode="day" :quick="false" :is-date-disabled="backOff" />
            </label>
          </div>
          <p v-for="b in blocks" :key="b" role="alert" class="flex items-center gap-1 rounded-md bg-fig-red-50 px-2 py-0.5 text-xs text-fig-text-red">
            <n-icon size="13" class="shrink-0"><ErrorCircle16Regular /></n-icon>
            {{ b }}
          </p>
          <p v-for="w in warns" :key="w" class="flex items-center gap-1 rounded-md bg-fig-chip-amber px-2 py-0.5 text-xs text-fig-chip-amber-text">
            <n-icon size="13" class="shrink-0"><Warning16Regular /></n-icon>
            {{ w }}
          </p>
        </StepBlock>
      </template>
    </div>
  </VacationCard>
</template>
