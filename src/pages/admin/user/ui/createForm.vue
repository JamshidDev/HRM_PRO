<script setup>
  import validationRules from '@/utils/validationRules.js'
  const formRef = ref(null)
  import { useUserStore, useComponentStore, useAccountStore } from '@/store/modules/index.js'
  import { UIChip, UIMenuButton, UISelect, UISegmentTabs, UIUser } from '@/components/index.js'
  import icons from '@/assets/icons'
  import {
    Globe16Regular,
    Building16Regular,
    ShieldKeyhole16Regular,
    PeopleTeam16Regular
  } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'
  import Utils from '@/utils/Utils.js'
  import {
    renderRoleLabel,
    renderRoleTag,
    sortRolesByScope,
    emptyDepartments,
    departmentsValid,
    SCOPE_ASSISTANT,
    SCOPE_TIMESHEET
  } from '@pages/hrm/worker/ui/roleDepartments.js'
  import RoleDepartmentsField from '@/pages/hrm/worker/ui/RoleDepartmentsField.vue'
  import RoleDepartmentsModal from '@/pages/hrm/worker/ui/RoleDepartmentsModal.vue'
  import { departmentsCount, departmentsLabel } from '@pages/hrm/worker/ui/roleDepartments.js'
  import { useRoleTitleStore } from '@/store/modules/index.js'

  const componentStore = useComponentStore()
  const store = useUserStore()
  const accStore = useAccountStore()
  const roleTitles = useRoleTitleStore()
  roleTitles.ensure()

  const roleOptions = computed(() =>
    sortRolesByScope(store.roleList.filter((r) => !r.is_default)).map((r) => ({
      ...r,
      key: r.key ?? r.name,
      name: roleTitles.label(r)
    }))
  )

  // «Global qilish» — faqat tarkibi bilan ko'radigan (global) rol va faqat Admin uchun.
  const selectedRole = computed(() => store.roleList.find((r) => r.id === store.payload.role_id))
  const canGlobal = computed(
    () =>
      selectedRole.value?.scope_type === 'tree' &&
      accStore.checkPermission(accStore.pn.organizationAdmin)
  )
  watch(canGlobal, (v) => {
    if (!v) store.payload.is_global = false
  })

  // Bo'lim doirali rol (ruxsatidan) — bo'limlar rol bilan birga tanlanadi.
  const deptScope = computed(() => {
    const names = (selectedRole.value?.permissions ?? []).map((p) => p.name)
    if (names.includes('scope-departments')) return SCOPE_ASSISTANT
    if (names.includes('scope-timesheet-departments')) return SCOPE_TIMESHEET
    return null
  })
  const orgIdSelected = computed(() => Number(store.payload.organization_id?.[0]?.id) || null)
  const dept = ref(emptyDepartments())
  watch(
    () => [store.payload.role_id, orgIdSelected.value],
    () => (dept.value = emptyDepartments())
  )
  watch(
    () => [deptScope.value, dept.value],
    () =>
      (store.payload.departments =
        deptScope.value && !store.payload.is_global ? dept.value.departments : null),
    { deep: true }
  )
  const deptValid = computed(
    () => store.payload.is_global || departmentsValid(deptScope.value, dept.value)
  )

  const { t } = i18n.global

  // Kimga rol berilayotgani — xodim kartasi (qisqa ism + telefon).
  const person = computed(() => {
    const row = store.list.find((r) => r.uuid === store.elementId)
    const w = row?.worker
    return {
      photo: w?.photo,
      firstName: w?.first_name,
      middleName: w?.middle_name,
      lastName: w?.last_name,
      position: row?.phone ? Utils.formatPhoneDisplay(row.phone) : null
    }
  })
  const modeTabs = computed(() => [
    { id: 'org', name: t('userPage.assignToOrg') },
    { id: 'global', name: t('userPage.assignGlobal') }
  ])
  const mode = computed({
    get: () => (store.payload.is_global ? 'global' : 'org'),
    set: (v) => (store.payload.is_global = v === 'global')
  })

  // Global tanlansa korxona majburiy emas.
  // Rol maydoni blur'da tekshirilmaydi — ro'yxatdagi tugmalar bosilganda bo'sh maydon qizarmasin.
  const roleRule = { ...validationRules.userForm.role_id, trigger: ['input', 'change'] }
  const rules = computed(() =>
    store.payload.is_global
      ? { role_id: roleRule }
      : { ...validationRules.userForm, role_id: roleRule }
  )

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (!error && deptValid.value) {
        store.saveLoading = true
        if (store.visibleType) {
          store._create()
        } else {
          store._update()
        }
      }
    })
  }

  const getRoles = () => {
    if (store.roleList.length === 0) {
      store._roles()
    }
  }

  // Biriktirilgan bo'lim doirali rolning bo'limlari: qisqa yorliq va tahrirlash oynasi.
  const deptShort = (v) =>
    v?.whole ? t('workerRole.dept.whole') : t('workerRole.dept.count', { n: departmentsCount(v) })
  const deptEdit = ref({ visible: false, item: null })
  const onEditDepartments = (item) => (deptEdit.value = { visible: true, item })
  // Admin «assign-role» mavjud rol + korxona uchun faqat bo'limlarni yangilaydi.
  const saveDepartments = (fields) =>
    $ApiService.userService._create({
      data: {
        uuid: store.elementId,
        role_id: deptEdit.value.item.id,
        organization_id: deptEdit.value.item.organization.id,
        is_global: false,
        ...fields
      }
    })

  const DEPT_ACTION = 'departments'
  const roleMenuExtra = (item) => [
    {
      label: t('workerRole.dept.editTitle'),
      key: DEPT_ACTION,
      icon: PeopleTeam16Regular,
      visible: !!item.department_scope && !item.is_global
    }
  ]

  const onSelect = (v) => {
    if (v.key === DEPT_ACTION) return onEditDepartments(v.data)
    if (v.key === Utils.ActionTypes.delete) {
      store.payload.role_id = v.data.id
      store.payload.organization_id = [v.data.organization]
      store._update()
    }
  }

  onMounted(() => {
    getRoles()
    if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }
  })
</script>

<template>
  <n-form ref="formRef" :rules="rules" :model="store.payload">
    <!-- Tugmalar drawer pastida turishi uchun kontent kamida ekran balandligida. -->
    <div style="min-height: calc(100vh - 150px)">
      <div
        v-if="store.elementId"
        class="mb-4 rounded-xl border border-surface-line bg-surface-ground px-3 py-2.5"
      >
        <UIUser :data="person" :short="false" />
      </div>
      <n-form-item :label="$t(`userRole.form.name`)" path="role_id">
        <n-select
          v-model:value="store.payload.role_id"
          filterable
          :options="roleOptions"
          :render-label="renderRoleLabel"
          :render-tag="renderRoleTag"
          :menu-props="{ class: 'role-select-menu' }"
          label-field="name"
          value-field="id"
          :loading="store.roleLoading"
          @focus="getRoles"
        />
      </n-form-item>

      <n-form-item
        v-if="canGlobal"
        :label="$t('userPage.assignMode')"
        :show-feedback="false"
        class="mb-5"
      >
        <UISegmentTabs v-model="mode" :tabs="modeTabs" />
      </n-form-item>

      <n-form-item
        v-if="!store.payload.is_global"
        class="w-full"
        :label="$t(`documentPage.form.organization`)"
        path="organization_id"
      >
        <UISelect
          :options="componentStore.structureList"
          :modelV="store.payload.organization_id"
          @updateModel="(v) => (store.payload.organization_id = v)"
          @defaultValue="(v) => (store.payload.organization_id = v)"
          :checkedVal="store.structureCheck"
          @updateCheck="(v) => (store.structureCheck = v)"
          v-model:search="componentStore.structureParams.search"
          @onSearch="componentStore._structures"
          :loading="componentStore.structureLoading"
          :multiple="false"
        />
      </n-form-item>
      <RoleDepartmentsField
        v-if="deptScope && !store.payload.is_global && orgIdSelected"
        v-model="dept"
        :scope="deptScope"
        :organization-id="orgIdSelected"
      />
      <div
        v-if="store.payload.is_global"
        class="mb-6 flex items-center gap-2 rounded-xl bg-fig-chip-brand px-3 py-2.5 text-sm text-fig-chip-brand-text"
      >
        <n-icon size="16"><Globe16Regular /></n-icon>
        {{ $t('userPage.globalHint') }}
      </div>

      <div class="mb-2 mt-4 flex items-center gap-1.5">
        <span class="text-[11px] font-medium uppercase text-textColor2">
          {{ $t('userPage.assignedRoles') }}
        </span>
        <span
          v-if="store.myRoleList.length"
          class="rounded-full bg-surface-ground px-1.5 text-[11px] font-medium text-textColor1"
        >
          {{ store.myRoleList.length }}
        </span>
      </div>
      <n-spin class="min-h-[120px] w-full" :show="store.myRoleLoading">
        <div class="flex flex-col gap-2">
          <div
            v-for="(item, idx) in store.myRoleList"
            :key="idx"
            class="flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors"
            :class="
              item.is_active
                ? 'border-success/40 bg-success/5'
                : 'border-surface-line hover:bg-surface-ground'
            "
          >
            <span
              class="flex size-10 shrink-0 items-center justify-center rounded-lg"
              :class="
                item.is_active
                  ? 'bg-fig-chip-green text-fig-chip-green-text'
                  : item.is_global
                    ? 'bg-fig-chip-brand text-fig-chip-brand-text'
                    : 'bg-fig-chip-indigo text-fig-chip-indigo-text'
              "
            >
              <n-icon size="20">
                <Globe16Regular v-if="item.is_global" />
                <ShieldKeyhole16Regular v-else />
              </n-icon>
            </span>
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <div class="flex min-w-0 items-center gap-2">
                <span class="truncate text-sm font-semibold text-textColor0">{{
                  roleTitles.label(item.name)
                }}</span>
                <UIChip v-if="item.is_active" tone="success" :icon="icons.figBadgeCheck" compact>
                  {{ $t('content.active') }}
                </UIChip>
              </div>
              <span v-if="item.is_global" class="text-xs font-medium text-fig-chip-brand-text">
                {{ $t('userPage.globalBadge') }}
              </span>
              <span v-else class="flex min-w-0 items-center gap-1 text-xs text-textColor2">
                <n-icon size="12" class="shrink-0"><Building16Regular /></n-icon>
                <n-ellipsis>{{ item.organization.name }}</n-ellipsis>
              </span>
              <n-tooltip v-if="item.department_scope && item.departments" trigger="hover">
                <template #trigger>
                  <span
                    class="self-start rounded-full bg-fig-chip-amber px-2 py-0.5 text-[11px] font-medium text-fig-chip-amber-text"
                  >
                    {{ deptShort(item.departments) }}
                  </span>
                </template>
                {{ departmentsLabel(item.departments) }}
              </n-tooltip>
            </div>
            <UIMenuButton
              v-if="!item.locked"
              :data="item"
              :extra-options="roleMenuExtra(item)"
              extra-first
              @selectEv="onSelect"
            />
          </div>
        </div>
        <div
          v-if="store.myRoleList.length === 0 && !store.myRoleLoading"
          class="rounded-xl border border-dashed border-surface-line py-6 text-center text-xs text-textColor2"
        >
          {{ $t('userPage.no-roles') }}
        </div>
      </n-spin>
    </div>

    <div
      class="sticky bottom-0 -mx-4 -mb-3 mt-4 grid grid-cols-2 gap-2 border-t border-surface-line bg-surface-section px-4 py-3"
    >
      <n-button @click="store.openVisible(false)" type="error" ghost>
        {{ $t('content.cancel') }}
      </n-button>
      <n-button
        @click="onSubmit"
        :loading="store.saveLoading"
        :disabled="!deptValid"
        type="primary"
      >
        {{ $t('content.save') }}
      </n-button>
    </div>
  </n-form>

  <RoleDepartmentsModal
    v-model:visible="deptEdit.visible"
    :role="deptEdit.item?.name"
    :scope="deptEdit.item?.department_scope"
    :role-label="roleTitles.label(deptEdit.item?.name)"
    :organization="deptEdit.item?.organization"
    :value="deptEdit.item?.departments"
    :saver="saveDepartments"
    @saved="store._myRoles()"
  />
</template>

<style scoped></style>
