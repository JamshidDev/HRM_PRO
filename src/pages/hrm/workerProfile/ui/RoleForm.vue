<script setup>
  import { UISelect, UIUser } from '@/components/index.js'
  import {
    useAccountStore,
    useComponentStore,
    useRoleTitleStore,
    useWorkerProfileStore
  } from '@/store/modules/index.js'
  import { useRoute } from 'vue-router'
  import { CheckmarkCircle20Regular, PeopleTeam16Regular } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import RoleDepartmentsField from '@/pages/hrm/worker/ui/RoleDepartmentsField.vue'
  import RoleDepartmentsModal from '@/pages/hrm/worker/ui/RoleDepartmentsModal.vue'
  import AssignedRolesList from '@/pages/hrm/worker/ui/AssignedRolesList.vue'
  import {
    confirmTransfer,
    renderRoleLabel,
    renderRoleTag,
    sortRolesByScope,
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
  const roleTitles = useRoleTitleStore()
  roleTitles.ensure()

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
  // Rol maydoni blur'da tekshirilmaydi — ro'yxatdagi tugmalar bosilganda bo'sh maydon qizarmasin (Admin bilan bir xil).
  // Korxona — faqat «Saqlash»da.
  const rules = {
    role: { required: true, message: t('rules.requiredField'), trigger: ['input', 'change'] },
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
        // Bazaviy rol — ishga qabul/bo'shatish bilan boshqariladi, qo'lda olinmaydi.
        locked: !!r.locked,
        departments: o.departments
      }))
    )
  )

  // Tanlangan korxonada foydalanuvchida allaqachon bor rollar — select'da «Biriktirilgan» deb belgilanadi.
  const assignedIds = computed(
    () =>
      new Set(
        items.value.filter((i) => i.org.id === orgIdSelected.value).map((i) => Number(i.roleId))
      )
  )
  const roleOptions = computed(() =>
    sortRolesByScope(componentStore.roles.filter((r) => !r.locked)).map((r) => ({
      ...r,
      assigned: assignedIds.value.has(Number(r.role_id))
    }))
  )

  // Biriktirilgan rollar — umumiy ro'yxat ko'rinishiga (Admin bilan bitta komponent).
  const listItems = computed(() =>
    items.value.map((i) => ({
      key: i.key,
      name: roleTitles.label({ key: i.roleKey, name: i.roleName }),
      scope: i.roleScope,
      orgName: i.org.name,
      global: false,
      active: i.active,
      departments: i.departments,
      data: i
    }))
  )

  const can = (perm) => accStore.checkPermission(perm)
  const canDetach = computed(() =>
    can(userMode.value ? accStore.pn.hrUsersDetachRole : accStore.pn.hrWorkersWrite)
  )
  // Faqat o'zi bera oladigan rolni oladi (backend ham tekshiradi).
  const grantableIds = computed(() => new Set(componentStore.roles.map((r) => Number(r.role_id))))
  const canDetachItem = (item) => canDetach.value && !item.locked && grantableIds.value.has(Number(item.roleId))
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
      icon: PeopleTeam16Regular,
      visible: !!item.departments,
      disabled: !canDept.value
    }
  ]

  // Bera olmaydigan rol (masalan, Worker) kartasida amal tugmasi chiqmaydi.
  const hasActions = (item) =>
    grantableIds.value.has(Number(item.roleId)) &&
    (canDetachItem(item) || menuOptions(item).some((o) => o.visible && !o.disabled))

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
        <UIUser :data="person" :short="false" />
      </div>
      <n-form-item
        :label="$t('userRole.form.name')"
        path="role"
      >
        <n-select
          v-model:value="store.rolePayload.role"
          filterable
          :options="roleOptions"
          :render-label="renderRoleLabel"
          :render-tag="renderRoleTag"
          :menu-props="{ class: 'role-select-menu' }"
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

      <AssignedRolesList
        :items="listItems"
        :menu-options="(li) => menuOptions(li.data)"
        :can-delete="(li) => canDetachItem(li.data)"
        :has-actions="(li) => hasActions(li.data)"
        @select="onMenu"
      />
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
