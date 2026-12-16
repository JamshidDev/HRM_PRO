<script setup>
  import { UIDepartmentSelect, UISegmentTabs } from '@/components/index.js'
  import { Warning16Regular } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'
  import { SCOPE_ASSISTANT, SCOPE_TIMESHEET, canWhole, timekeeperConflicts } from './roleDepartments.js'

  // Rol doirasiga qarab bo'lim tanlash: HR yordamchisi — butun korxona yoki tanlangan bo'limlar,
  // tabelchi — faqat tanlangan bo'limlar (band bo'lim ogohlantirishi bilan).
  const props = defineProps({
    scope: { type: String, default: null },
    organizationId: { type: Number, default: null },
    modelValue: { type: Object, default: () => ({ whole: false, departments: [] }) },
    selfWorkerUuid: { type: String, default: null }
  })
  const emits = defineEmits(['update:modelValue', 'conflicts'])

  const holders = ref([])
  const nodes = ref({})

  const { t } = i18n.global
  const set = (patch) => emits('update:modelValue', { ...props.modelValue, ...patch })

  const modeTabs = computed(() => [
    { id: 'whole', name: t('workerRole.dept.whole') },
    { id: 'partial', name: t('workerRole.dept.selected') }
  ])
  const whole = computed(() => canWhole(props.scope) && !!props.modelValue.whole)
  const mode = computed({
    get: () => (whole.value ? 'whole' : 'partial'),
    set: (v) => set({ whole: v === 'whole' })
  })

  const loadHolders = async () => {
    holders.value = []
    if (props.scope !== SCOPE_TIMESHEET || !props.organizationId) return
    const res = await $ApiService.workerService._timekeepers({ params: { organization_id: props.organizationId } })
    holders.value = res.data.data ?? []
  }
  watch(() => [props.scope, props.organizationId], loadHolders, { immediate: true })

  const onNodes = (list) => list.forEach((n) => (nodes.value[n.id] = n))

  const conflicts = computed(() =>
    props.scope === SCOPE_TIMESHEET
      ? timekeeperConflicts(props.modelValue.departments ?? [], holders.value, nodes.value, props.selfWorkerUuid)
      : []
  )
  watch(conflicts, (v) => emits('conflicts', v), { immediate: true })
</script>

<template>
  <div v-if="scope" class="flex flex-col gap-2">
    <label class="text-xs text-textColor3">{{ $t('workerRole.dept.title') }}</label>

    <UISegmentTabs v-if="canWhole(scope)" v-model="mode" :tabs="modeTabs" />

    <UIDepartmentSelect
      v-if="!whole"
      :model-value="modelValue.departments ?? []"
      :organization="organizationId"
      multiple
      own
      @update:model-value="(v) => set({ departments: v })"
      @change="onNodes"
    />
    <div class="text-xs text-textColor3">
      {{
        whole
          ? $t('workerRole.dept.wholeHint')
          : scope === SCOPE_ASSISTANT
            ? $t('workerRole.dept.assistantHint')
            : $t('workerRole.dept.timekeeperHint')
      }}
    </div>
    <!-- «Butun korxona» da select joyi bo'sh turadi: oyna tablar almashganda o'lchamini o'zgartirmaydi. -->
    <div v-if="whole" class="h-[34px]" aria-hidden="true" />

    <div v-if="conflicts.length" class="flex gap-2 rounded-lg border border-surface-line bg-fig-chip-amber px-3 py-2 text-xs">
      <n-icon size="16" class="mt-px shrink-0 text-fig-chip-amber-text"><Warning16Regular /></n-icon>
      <div class="flex min-w-0 flex-col gap-1">
        <span class="font-medium text-fig-chip-amber-text">{{ $t('workerRole.dept.transferTitle') }}</span>
        <div v-for="c in conflicts" :key="c.id" class="text-textColor1">
          <span class="font-medium">{{ c.name }}</span>
          <span class="text-textColor2">: {{ c.holders }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
