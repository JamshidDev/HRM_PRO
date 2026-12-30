<script setup>
  // 42 — ta'tillar grafigidagi oyni ko'chirish: HR sabab va yangi oyni tanlaydi.
  import { UIDayPicker } from '@/components/index.js'
  import { dmy, isoDay, periodLabel } from '@/pages/docFlow/document/command/ui/vacation/vacationGrant.js'
  import VacationCard from '@/pages/docFlow/document/command/ui/vacation/VacationCard.vue'
  import VacationNote from '@/pages/docFlow/document/command/ui/vacation/VacationNote.vue'
  import StepBlock from '../extend/StepBlock.vue'
  import { Dismiss16Regular } from '@vicons/fluent'
  import { burnedDays, endsInMonth, isNextYear, monthLabel, monthsFor, plus } from './moveRules.js'
  import { REASONS } from './data.js'

  const props = defineProps({
    worker: { type: Object, required: true },
    index: { type: Number, default: 0 },
    many: { type: Boolean, default: false }
  })
  const emit = defineEmits(['doc', 'blocked', 'remove'])

  const form = reactive({ plan: null, reason: null, doc: '', letter: null, month: null, collapsed: false })
  const touched = ref(false)
  if (props.worker.plans.length === 1) form.plan = props.worker.plans[0].id
  const plan = computed(() => props.worker.plans.find((v) => v.id === form.plan) ?? null)
  const planOptions = computed(() =>
    props.worker.plans.map((v) => ({ value: v.id, label: `${periodLabel(v)} · ${monthLabel(v.month)} · ${v.all_days} kun` }))
  )
  const reasonOptions = computed(() => REASONS.filter((r) => !r.sex || r.sex === props.worker.sex))
  const reason = computed(() => REASONS.find((r) => r.value === form.reason) ?? null)
  const monthOptions = computed(() => (plan.value ? monthsFor(plan.value, isoDay(Date.now())).map((v) => ({ value: v, label: monthLabel(v) })) : []))
  const letterOff = (ts) => ts > Date.now()
  watch(() => form.plan, () => (form.month = null))

  const block = computed(() => {
    if (!props.worker.plans.length) return "Ta'tillar grafigida xodimga oy belgilanmagan"
    const v = plan.value
    if (v?.draft) return `${v.year}-yil ta'tillar grafigi tasdiqlanmagan`
    return v?.used ? `Bu davrdan ${v.used} kun ta'til berilgan (№ ${v.order.number})` : ''
  })
  const warns = computed(() => {
    const v = plan.value
    if (!v || !form.month) return []
    const end = dmy(plus(v.period_to, -1))
    if (endsInMonth(v, form.month)) return [v.social ? `Ish yili ${end} da tugaydi, undan keyin ${v.social} kun ijtimoiy ta'til berilmaydi (MK 401)` : `Ish yili ${end} da tugaydi`]
    if (!isNextYear(v, form.month)) return []
    const out = [`Ish yili ${end} da tugaydi, tanlangan oy undan keyin`]
    const burned = burnedDays(v, form.month)
    if (burned) out.push(`${burned} kun ijtimoiy ta'til keyingi ish yiliga o'tmaydi (MK 401)`)
    return out
  })
  watchEffect(() => emit('blocked', !block.value ? '' : !plan.value ? 'none' : plan.value.draft ? 'draft' : 'given'))

  const info = computed(() => [
    { label: 'Grafikdagi oy', value: monthLabel(plan.value.month) },
    { label: 'Ish yili', value: periodLabel(plan.value) },
    { label: "Ta'til kunlari", value: `${plan.value.all_days} kun` },
    { label: 'Shundan ijtimoiy', value: `${plan.value.social ?? 0} kun` }
  ])
  const ready = computed(() => Boolean(plan.value && !block.value && form.reason && form.letter && form.month))
  watchEffect(() =>
    emit(
      'doc',
      ready.value
        ? {
            name: props.worker.name, post: props.worker.post, plan: plan.value, reason: reason.value, month: form.month,
            doc: form.doc.trim(), letter: form.letter ? isoDay(form.letter) : null
          }
        : null
    )
  )
  const fill = async () => {
    const v = props.worker.fill
    if (!v) return
    if (v.plan) form.plan = v.plan
    await nextTick()
    Object.assign(form, { reason: v.reason, doc: v.doc ?? '', month: v.month, letter: new Date(2026, 11, 28).getTime() })
  }
  // Namuna: forma ochilganda to'ldirilgan holda chiqadi.
  onMounted(fill)
  // Boshqa sababga oldingi hujjat raqami to'g'ri kelmaydi.
  const onReason = (v) => Object.assign(form, { reason: v, doc: '' })
  const card = computed(() => ({
    collapsed: form.collapsed, period: plan.value,
    from: plan.value && monthLabel(plan.value.month), to: form.month && monthLabel(form.month), work_day: null
  }))
  const check = () => {
    touched.value = true
    if (!ready.value) form.collapsed = false
  }
  const setCollapsed = (v) => (form.collapsed = v)
  defineExpose({ check, fill, setCollapsed })
</script>

<template>
  <VacationCard :name="worker.name" :form="card" :ready="ready" :days="0" :index="index" :many="many" :off-days="false" readonly @toggle="form.collapsed = !form.collapsed">
    <template #status>
      <span v-if="block" class="rounded-full bg-fig-red-50 px-2 py-0.5 text-xs font-semibold text-fig-text-red">Buyruq chiqmaydi</span>
      <span v-else-if="warns.length" class="rounded-full bg-fig-chip-amber px-2 py-0.5 text-xs font-semibold text-fig-chip-amber-text">{{ warns.length }} ta ogohlantirish</span>
      <n-button v-if="many" size="tiny" type="error" secondary circle title="Xodimni olib tashlash" aria-label="Xodimni olib tashlash" @click="$emit('remove')">
        <template #icon><n-icon><Dismiss16Regular /></n-icon></template>
      </n-button>
    </template>
    <div class="flex flex-col gap-2 pt-1">
      <label v-if="worker.plans.length > 1" class="block">
        <span class="mb-0.5 block text-xs text-textColor2">Qaysi davr ko'chiriladi <span class="text-fig-text-red">*</span></span>
        <n-select v-model:value="form.plan" :options="planOptions" placeholder="Davrni tanlang" :status="touched && !form.plan ? 'error' : undefined" />
      </label>
      <dl v-if="plan" class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-surface-line bg-surface-line md:grid-cols-4">
        <div v-for="v in info" :key="v.label" class="bg-surface-section px-3 py-1.5">
          <dt class="text-xs text-textColor2">{{ v.label }}</dt>
          <dd class="text-sm font-semibold text-textColor1">{{ v.value }}</dd>
        </div>
      </dl>
      <VacationNote v-if="block" :text="block" danger small />
      <template v-else-if="plan">
        <StepBlock title="Ko'chirish sababi" :error="touched && !form.reason ? 'Sabab tanlanmagan' : touched && !form.letter ? 'Ariza sanasi kiritilmagan' : ''">
          <div class="grid grid-cols-1 gap-2 md:grid-cols-4">
            <label class="block md:col-span-2">
              <span class="mb-0.5 block text-xs text-textColor2">Sabab <span class="text-fig-text-red">*</span></span>
              <n-select :consistent-menu-width="false" :value="form.reason" :options="reasonOptions" placeholder="Sababni tanlang" :status="touched && !form.reason ? 'error' : undefined" @update:value="onReason" />
            </label>
            <label v-if="reason?.doc" class="block">
              <span class="mb-0.5 block text-xs text-textColor2">{{ reason.doc }}</span>
              <n-input v-model:value="form.doc" :maxlength="50" placeholder="Raqamini kiriting" />
            </label>
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">Xodim arizasi sanasi <span class="text-fig-text-red">*</span></span>
              <UIDayPicker v-model:value="form.letter" class="w-full" mode="day" :quick="false" :is-date-disabled="letterOff" :status="touched && !form.letter ? 'error' : undefined" />
            </label>
          </div>
        </StepBlock>
        <StepBlock title="Yangi oy" :error="touched && !form.month ? 'Oy tanlanmagan' : ''">
          <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
            <label class="block">
              <span class="mb-0.5 block text-xs text-textColor2">Qaysi oyga ko'chiriladi <span class="text-fig-text-red">*</span></span>
              <n-select v-model:value="form.month" :options="monthOptions" placeholder="Oyni tanlang" :status="touched && !form.month ? 'error' : undefined" />
            </label>
          </div>
          <VacationNote v-for="w in warns" :key="w" :text="w" small />
        </StepBlock>
      </template>
    </div>
  </VacationCard>
</template>
