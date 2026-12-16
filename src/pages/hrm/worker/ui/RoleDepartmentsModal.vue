<script setup>
  import { UIModal } from '@components'
  import RoleDepartmentsField from './RoleDepartmentsField.vue'
  import { Building16Regular, CalendarLtr16Regular, PeopleTeam16Regular } from '@vicons/fluent'
  import { SCOPE_ASSISTANT, confirmTransfer, departmentsPayload, departmentsValid } from './roleDepartments.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global

  // Mavjud HR yordamchisi / tabelchi rolining bo'limlarini tahrirlash (rolni qayta bermasdan).
  const props = defineProps({
    visible: { type: Boolean, default: false },
    userUuid: { type: String, default: null },
    selfWorkerUuid: { type: String, default: null },
    role: { type: String, default: null },
    scope: { type: String, default: null },
    roleLabel: { type: String, default: null },
    organization: { type: Object, default: null },
    value: { type: Object, default: null },
    // Boshqa endpoint orqali saqlash (masalan Admin): (bo'limlar maydonlari) => Promise.
    // Backend'ning «Rol biriktirildi» xabari chiqmasin — so'rov `silentSuccess` bilan yuborilsin.
    saver: { type: Function, default: null }
  })
  const emits = defineEmits(['update:visible', 'saved'])

  const model = ref({ whole: false, departments: [] })
  const conflicts = ref([])
  const saving = ref(false)

  watch(
    () => props.visible,
    (v) => {
      if (!v) return
      model.value = {
        whole: !!props.value?.whole,
        departments: (props.value?.departments ?? []).map((d) => d.id)
      }
    }
  )

  const canSave = computed(() => departmentsValid(props.scope, model.value))

  const save = (transfer) => {
    saving.value = true
    const fields = { ...departmentsPayload(props.scope, model.value), transfer }
    const request = props.saver
      ? props.saver(fields)
      : $ApiService.workerService._userRoleDepartments({
          data: { uuid: props.userUuid, role: props.role, organization_id: props.organization?.id, ...fields },
          silentSuccess: true
        })
    request
      .then(() => {
        $Toast.success(t('workerRole.dept.saved'))
        emits('saved')
        emits('update:visible', false)
      })
      .finally(() => (saving.value = false))
  }

  const onSave = () => canSave.value && confirmTransfer(conflicts.value, save)
</script>

<template>
  <UIModal
    :width="520"
    :visible="visible"
    :title="$t('workerRole.dept.editTitle')"
    @update:visible="(v) => emits('update:visible', v)"
  >
    <div class="flex flex-col gap-4 text-sm">
      <div class="flex items-center gap-3 rounded-xl border border-surface-line px-3 py-2.5">
        <span
          class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fig-chip-amber text-fig-chip-amber-text"
        >
          <n-icon size="20">
            <PeopleTeam16Regular v-if="scope === SCOPE_ASSISTANT" />
            <CalendarLtr16Regular v-else />
          </n-icon>
        </span>
        <div class="flex min-w-0 flex-col gap-0.5">
          <span class="truncate text-sm font-semibold text-textColor0">{{ roleLabel || role }}</span>
          <span class="flex min-w-0 items-center gap-1 text-xs text-textColor2">
            <n-icon size="12" class="shrink-0"><Building16Regular /></n-icon>
            <n-ellipsis>{{ organization?.name }}</n-ellipsis>
          </span>
        </div>
      </div>
      <RoleDepartmentsField
        v-model="model"
        :scope="scope"
        :organization-id="organization?.id"
        :self-worker-uuid="selfWorkerUuid"
        @conflicts="(v) => (conflicts = v)"
      />
      <div class="flex justify-end gap-3 pt-2">
        <n-button type="error" secondary @click="emits('update:visible', false)">
          {{ $t('content.cancel') }}
        </n-button>
        <n-button type="primary" :disabled="!canSave" :loading="saving" @click="onSave">
          {{ $t('content.save') }}
        </n-button>
      </div>
    </div>
  </UIModal>
</template>
