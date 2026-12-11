<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useUserRoleStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import ScopePanel from './ScopePanel.vue'
  import { fromApiRole, isRoleKeyInvalid } from '../roleScope.js'

  // 1-qadam: kalit, nom, tur va ko'rinish doirasi — oddiy forma.
  const { t } = i18n.global
  const store = useUserRoleStore()

  const guardOptions = computed(() => [
    { value: 'sanctum', label: t('userRole.form.typeSanctum') },
    { value: 'integration', label: t('userRole.form.typeIntegration') }
  ])
  const guard = computed({
    get: () => store.payload.guard_name,
    set: (v) => {
      if (!store.visibleType || v === store.payload.guard_name) return
      store.payload.guard_name = v
      store.onGuardChange()
    }
  })
  // «Bera oladigan rollar» — faqat o'z korxonasi doirasidagi rollar (global rollarni faqat Admin beradi).
  const grantableAll = ref([])
  const grantableOptions = computed(() =>
    grantableAll.value
      .filter((r) => r.id !== store.elementId)
      .map((r) => ({ value: r.id, label: fromApiRole(r).name }))
  )
  onMounted(() => {
    $ApiService.userRoleService
      ._index({ params: { guard: 'sanctum', scope_type: 'local', per_page: 100 } })
      .then((res) => (grantableAll.value = res.data.data.data))
  })
  const keyError = computed(() =>
    isRoleKeyInvalid(store.payload.key, store.visibleType) ? t('userRole.form.keyInvalid') : null
  )
</script>

<template>
  <div class="min-h-full flex items-center justify-center py-4">
    <div
      class="w-full max-w-[560px] rounded-xl border border-surface-line bg-surface-section px-5 pt-5 pb-1"
    >
      <div class="grid grid-cols-1">
        <n-form-item
          :label="$t('userRole.form.key')"
          required
          :validation-status="keyError ? 'error' : undefined"
          :feedback="keyError || ''"
        >
          <n-input
            :value="store.payload.key"
            :placeholder="$t('userRole.form.keyPlaceholder')"
            :disabled="!store.visibleType"
            @update:value="(v) => (store.payload.key = (v || '').trim() || null)"
          />
        </n-form-item>
        <n-form-item :label="$t('userRole.form.displayName')" required>
          <n-input
            v-model:value="store.payload.name"
            :placeholder="$t('userRole.form.displayNamePlaceholder')"
          />
        </n-form-item>
        <div class="grid grid-cols-2 gap-x-3">
          <n-form-item :label="$t('userRole.form.displayNameRu')">
            <n-input v-model:value="store.payload.name_ru" :placeholder="$t('userRole.form.displayNameOptional')" />
          </n-form-item>
          <n-form-item :label="$t('userRole.form.displayNameEn')">
            <n-input v-model:value="store.payload.name_en" :placeholder="$t('userRole.form.displayNameOptional')" />
          </n-form-item>
        </div>
        <n-form-item :label="$t('userRole.form.type')">
          <n-select v-model:value="guard" :options="guardOptions" :disabled="!store.visibleType" />
        </n-form-item>
      </div>

      <!-- Doim ko'rinadi (integration — o'chiq), kartochka o'lchami o'zgarmasin. -->
      <ScopePanel :disabled="store.payload.guard_name !== 'sanctum'" />

      <n-form-item v-if="store.payload.guard_name === 'sanctum'" :show-label="false">
        <div class="flex items-start gap-3">
          <n-switch v-model:value="store.payload.is_default" />
          <div class="flex flex-col">
            <span class="text-sm">{{ $t('userRole.form.isDefault') }}</span>
            <span class="text-xs text-textColor3">{{ $t('userRole.form.isDefaultHint') }}</span>
          </div>
        </div>
      </n-form-item>

      <n-form-item
        v-if="store.payload.guard_name === 'sanctum'"
        :label="$t('userRole.form.grantableRoles')"
        :feedback="$t('userRole.form.grantableRolesHint')"
      >
        <n-select
          v-model:value="store.payload.grantable_roles"
          :options="grantableOptions"
          multiple
          filterable
          clearable
          :placeholder="$t('userRole.form.grantableRolesPlaceholder')"
        />
      </n-form-item>
    </div>
  </div>
</template>
