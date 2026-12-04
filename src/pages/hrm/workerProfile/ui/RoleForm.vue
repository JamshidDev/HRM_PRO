<script setup>
  import { UIChip, UIMenuButton, UISelect, UIUser } from '@/components/index.js'
  import { useAccountStore, useComponentStore, useWorkerProfileStore } from '@/store/modules/index.js'
  import { useRoute } from 'vue-router'
  import {
    Building16Regular,
    CalendarLtr16Regular,
    CheckmarkCircle20Regular,
    Edit20Regular,
    PeopleTeam16Regular,
    ShieldKeyhole16Regular
  } from '@vicons/fluent'
  import icons from '@/assets/icons'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import RoleDepartmentsField from '@/pages/hrm/worker/ui/RoleDepartmentsField.vue'
  import RoleDepartmentsModal from '@/pages/hrm/worker/ui/RoleDepartmentsModal.vue'
  import {
    SCOPE_ASSISTANT,
    SCOPE_TIMESHEET,
    confirmTransfer,
    departmentsPayload,
    departmentsValid,
    emptyDepartments,
    scopeOfRole
  } from '@/pages/hrm/worker/ui/roleDepartments.js'

  // Rol berish drawer'i (Admin → Foydalanuvchilar uslubida): «Foydalanuvchilar» va xodim profili uchun bitta.
  const { t } = i18n.global
  const route = useRoute()
  const formRef = ref(null)
  const store = useWorkerProfileStore()
  const componentStore = useComponentStore()
  const accStore = useAccountStore()

  // «Foydalanuvchilar» qatori — user uuid bilan, aks holda profil (route'dagi xodim).
  const userMode = computed(() => !!store.roleWorkerPositionId)
  const userUuid = computed(() =>
    userMode.value ? store.roleWorkerPositionId : store.data?.profile?.uuid
  )

  // Kimga rol berilayotgani — xodim kartasi (qisqa ism + telefon).
  const userRow = computed(() =>
    userMode.value ? store.userRoleList.find((r) => r.uuid === store.roleWorkerPositionId) : null
  )
  const person = computed(() => {
    const w = userMode.value ? userRow.value?.worker : store.data
    const phone = userMode.value ? userRow.value?.phone : store.data?.profile?.phone
    return {
      photo: w?.photo,
      firstName: w?.first_name,
      middleName: w?.middle_name,
      lastName: w?.last_name,
      position: phone ? Utils.formatPhoneDisplay(phone) : null
    }
  })
  // Xato faqat «Saqlash»da chiqadi (drawer ochilganda select fokus oladi, blur xato bermasin).
  const rules = {
    role: { required: true, message: t('rules.requiredField'), trigger: [] },
    organization_id: { type: 'array', required: true, message: t('rules.requiredField'), trigger: [] }
  }
  // Rol tozalanganda (ochilish yoki saqlashdan keyin) qizil xato chiqmasin.
  watch(
    () => store.rolePayload.role,
    (v) => v == null && nextTick(() => formRef.value?.restoreValidation())
  )

  const scope = computed(() => scopeOfRole(componentStore.roles, store.rolePayload.role))
  const dept = ref(emptyDepartments())
  const conflicts = ref([])
  const orgIdSelected = computed(() => Number(store.rolePayload.organization_id?.[0]?.id) || null)
  watch(
    () => [store.rolePayload.role, orgIdSelected.value],
    () => (dept.value = emptyDepartments())
  )
  const deptValid = computed(() => departmentsValid(scope.value, dept.value))
  const selfWorkerUuid = computed(() => store.roleSelfWorkerUuid || route.query.id || null)

  // Biriktirilgan rollar — (rol, korxona) juftliklari.
  const sourceRoles = computed(() =>
    userMode.value ? (userRow.value?.roles ?? []) : (store.data?.profile?.roles ?? [])
  )
  const items = computed(() =>
    sourceRoles.value.flatMap((r) =>
      (r.organizations ?? []).map((o) => ({
        key: `${r.id}-${o.id}`,
        roleId: r.id,
        roleKey: r.key ?? r.name,
        roleName: r.name,
        roleScope: r.department_scope,
        org: { id: o.id, name: o.name },
        active: !!o.active,
        departments: o.departments
      }))
    )
  )

  // Karta ko'rinishi: bo'lim doirali rollar alohida ikonka/rangda, faol rol yashil.
  const DEPT_SHOWN = 3
  const iconOf = (item) =>
    item.roleScope === SCOPE_ASSISTANT
      ? PeopleTeam16Regular
      : item.roleScope === SCOPE_TIMESHEET
        ? CalendarLtr16Regular
        : ShieldKeyhole16Regular
  const toneOf = (item) =>
    item.active
      ? 'bg-fig-chip-green text-fig-chip-green-text'
      : item.roleScope
        ? 'bg-fig-chip-amber text-fig-chip-amber-text'
        : 'bg-fig-chip-indigo text-fig-chip-indigo-text'
  const deptChips = (v) => {
    if (v?.whole) return { names: [t('workerRole.dept.whole')], more: 0 }
    const names = (v?.departments ?? []).map((d) => d.name)
    if (!names.length) return { names: [t('workerRole.dept.none')], more: 0 }
    return { names: names.slice(0, DEPT_SHOWN), more: Math.max(0, names.length - DEPT_SHOWN) }
  }

  const can = (perm) => accStore.checkPermission(perm)
  const canDetach = computed(() =>
    can(userMode.value ? accStore.pn.hrUsersDetachRole : accStore.pn.hrWorkersWrite)
  )
  const canActive = computed(() =>
    can(userMode.value ? accStore.pn.hrUsersActiveRole : accStore.pn.hrWorkersWrite)
  )
  const canDept = computed(() =>
    can(userMode.value ? accStore.pn.hrUsersAttachRole : accStore.pn.hrWorkersWrite)
  )

  const menuOptions = (item) => [
    {
      label: t('workerProfile.roles.setActive'),
      key: 'set_active',
      icon: CheckmarkCircle20Regular,
      visible: !item.active,
      disabled: !canActive.value
    },
    {
      label: t('workerRole.dept.editTitle'),
      key: 'edit_departments',
      icon: Edit20Regular,
      visible: !!item.departments,
      disabled: !canDept.value
    }
  ]

  const edit = ref({ visible: false, item: null })
  const reload = () => (userMode.value ? store._userRole() : store._index())

  const onMenu = ({ key, data: item }) => {
    const body = { organization_id: item.org.id, role_id: item.roleId }
    if (key === Utils.ActionTypes.delete) {
      if (userMode.value)
        store._detachUserRole({ uuid: userUuid.value, role: item.roleKey, ...body })
      else store._deleteRole(body, route.query.id)
    } else if (key === 'set_active') {
      if (userMode.value) store._setActiveUserRole({ uuid: userUuid.value, ...body })
      else store._setActiveRole(body, route.query.id)
    } else if (key === 'edit_departments') {
      edit.value = { visible: true, item }
    }
  }

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (!error && deptValid.value) confirmTransfer(conflicts.value, submit)
    })
  }

  const submit = (transfer) => {
    const orgId = store.rolePayload.organization_id[0].id
    const roleId = store.rolePayload.role
    const extra = scope.value ? { ...departmentsPayload(scope.value, dept.value), transfer } : {}

    if (userMode.value) {
      const roleName = componentStore.roles.find((r) => r.id === roleId)?.name
      store._attachUserRole({
        uuid: store.roleWorkerPositionId,
        role_id: roleId,
        role: roleName || roleId,
        organization_id: Number(orgId),
        ...extra
      })
    } else if (route.query.id) {
      store._storeRole({ organization_id: orgId, role: roleId, ...extra }, route.query.id)
    }
  }

  onMounted(() => {
    if (componentStore.roles.length === 0) componentStore._enums()
    if (componentStore.structureList.length === 0) componentStore._structures()
  })
</script>

<template>
  <n-form ref="formRef" :rules="rules" :model="store.rolePayload">
    <div style="min-height: calc(100vh - 150px)">
      <div class="mb-4 rounded-xl border border-surface-line bg-surface-ground px-3 py-2.5">
        <UIUser :data="person" :short="true" />
      </div>
      <n-form-item
        :label="$t('userRole.form.name')"
        path="role"
      >
        <n-select
          v-model:value="store.rolePayload.role"
          filterable
          :options="componentStore.roles"
          :loading="componentStore.enumLoading"
          label-field="name"
          value-field="id"
        />
      </n-form-item>
      <n-form-item
        class="w-full"
        :label="$t('documentPage.form.organization')"
        path="organization_id"
      >
        <UISelect
          :options="componentStore.structureList"
          :model-v="store.rolePayload.organization_id"
          @defaultValue="(v) => (store.rolePayload.organization_id = v)"
          @updateModel="(v) => (store.rolePayload.organization_id = v)"
          :checked-val="store.structureCheck"
          @updateCheck="(v) => (store.structureCheck = v)"
          :loading="componentStore.structureLoading"
          v-model:search="componentStore.structureParams.search"
          @onSearch="componentStore._structures"
          :multiple="false"
        />
      </n-form-item>
      <RoleDepartmentsField
        v-if="scope"
        v-model="dept"
        :scope="scope"
        :organization-id="orgIdSelected"
        :self-worker-uuid="selfWorkerUuid"
        @conflicts="(v) => (conflicts = v)"
      />

      <div class="mb-2 mt-4 flex items-center gap-1.5">
        <span class="text-[11px] font-medium uppercase text-textColor2">
          {{ $t('userPage.assignedRoles') }}
        </span>
        <span
          v-if="items.length"
          class="rounded-full bg-surface-ground px-1.5 text-[11px] font-medium text-textColor1"
        >
          {{ items.length }}
        </span>
      </div>
      <div class="flex flex-col gap-2">
        <div
          v-for="item in items"
          :key="item.key"
          class="flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors"
          :class="
            item.active
              ? 'border-success/40 bg-success/5'
              : 'border-surface-line hover:bg-surface-ground'
          "
        >
          <span
            class="flex size-10 shrink-0 items-center justify-center rounded-lg"
            :class="toneOf(item)"
          >
            <n-icon size="20"><component :is="iconOf(item)" /></n-icon>
          </span>
          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <div class="flex min-w-0 items-center gap-2">
              <span class="truncate text-sm font-semibold text-textColor0">{{ item.roleName }}</span>
              <UIChip v-if="item.active" tone="success" :icon="icons.figBadgeCheck" compact>
                {{ $t('content.active') }}
              </UIChip>
            </div>
            <span class="flex min-w-0 items-center gap-1 text-xs text-textColor2">
              <n-icon size="12" class="shrink-0"><Building16Regular /></n-icon>
              <n-ellipsis>{{ item.org.name }}</n-ellipsis>
            </span>
            <div v-if="item.departments" class="flex flex-wrap items-center gap-1">
              <span
                v-for="(name, i) in deptChips(item.departments).names"
                :key="i"
                class="max-w-[220px] truncate rounded-md bg-surface-ground px-1.5 py-0.5 text-[11px] text-textColor1"
                :title="name"
              >
                {{ name }}
              </span>
              <span
                v-if="deptChips(item.departments).more"
                class="rounded-md bg-surface-ground px-1.5 py-0.5 text-[11px] font-medium text-textColor2"
              >
                +{{ deptChips(item.departments).more }}
              </span>
            </div>
          </div>
          <UIMenuButton
            :data="item"
            :show-delete="canDetach"
            :delete-warning="item.departments ? t('workerRole.dept.detachWarn') : null"
            :extra-options="menuOptions(item)"
            @selectEv="onMenu"
          />
        </div>
      </div>
      <div
        v-if="!items.length"
        class="rounded-xl border border-dashed border-surface-line py-6 text-center text-xs text-textColor2"
      >
        {{ $t('userPage.no-roles') }}
      </div>
    </div>

    <div
      class="sticky bottom-0 -mx-4 -mb-3 mt-4 grid grid-cols-2 gap-2 border-t border-surface-line bg-surface-section px-4 py-3"
    >
      <n-button @click="() => (store.roleVisible = false)" type="error" ghost>
        {{ $t('content.cancel') }}
      </n-button>
      <n-button @click="onSubmit" :loading="store.roleLoading" :disabled="!deptValid" type="primary">
        {{ $t('content.save') }}
      </n-button>
    </div>
  </n-form>

  <RoleDepartmentsModal
    v-model:visible="edit.visible"
    :user-uuid="userUuid"
    :self-worker-uuid="selfWorkerUuid"
    :role="edit.item?.roleKey"
    :scope="edit.item?.roleScope"
    :role-label="edit.item?.roleName"
    :organization="edit.item?.org"
    :value="edit.item?.departments"
    @saved="reload"
  />
</template>
