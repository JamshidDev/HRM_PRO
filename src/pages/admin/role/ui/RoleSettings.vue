<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useUserRoleStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import ScopePanel from './ScopePanel.vue'
  import ChoiceCards from './ChoiceCards.vue'
  import { fromApiRole, isRoleKeyInvalid } from '../roleScope.js'
  import { Person20Regular, PlugConnected20Regular } from '@vicons/fluent'

  // 1-qadam: uch bo'lim — asosiy ma'lumotlar, ko'rinish doirasi, rolni berish.
  // Har bo'lim: raqamli sarlavha, ostida maydonlar (bitta ustun, ortiqcha izohsiz).
  const { t } = i18n.global
  const store = useUserRoleStore()

  const guardOptions = computed(() => [
    {
      value: 'sanctum',
      label: t('userRole.form.typeSanctum'),
      desc: t('userRole.form.typeSanctumDesc'),
      icon: Person20Regular
    },
    {
      value: 'integration',
      label: t('userRole.form.typeIntegration'),
      desc: t('userRole.form.typeIntegrationDesc'),
      icon: PlugConnected20Regular
    }
  ])
  const guard = computed({
    get: () => store.payload.guard_name,
    set: (v) => {
      if (!store.visibleType || v === store.payload.guard_name) return
      store.payload.guard_name = v
      store.onGuardChange()
    }
  })
  const isUserRole = computed(() => store.payload.guard_name === 'sanctum')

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
  <div class="flex justify-center py-3">
    <div class="role-settings w-full max-w-[720px] px-2">
      <!-- 1. Asosiy ma'lumotlar -->
      <section class="rs-section">
        <h4 class="rs-section__title"><span class="rs-section__num">1</span>{{ $t('userRole.form.sectionMain') }}</h4>
        <n-form-item :label="$t('userRole.form.type')" :show-feedback="false" class="mb-4">
          <ChoiceCards v-model:value="guard" :options="guardOptions" :disabled="!store.visibleType" />
        </n-form-item>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
          <n-form-item :label="$t('userRole.form.displayName')" required :show-feedback="false" class="mb-4">
            <n-input v-model:value="store.payload.name" :placeholder="$t('userRole.form.displayNamePlaceholder')" />
          </n-form-item>
          <n-form-item
            :label="$t('userRole.form.key')"
            required
            :validation-status="keyError ? 'error' : undefined"
            :feedback="keyError"
            :show-feedback="!!keyError"
            :class="{ 'mb-4': !keyError }"
          >
            <n-input
              :value="store.payload.key"
              :placeholder="$t('userRole.form.keyPlaceholder')"
              :disabled="!store.visibleType"
              :title="store.visibleType ? $t('userRole.form.keyHint') : $t('userRole.form.keyLocked')"
              @update:value="(v) => (store.payload.key = (v || '').trim() || null)"
            />
          </n-form-item>
          <n-form-item :label="$t('userRole.form.displayNameRu')" :show-feedback="false">
            <n-input v-model:value="store.payload.name_ru" :placeholder="$t('userRole.form.displayNameOptional')" />
          </n-form-item>
          <n-form-item :label="$t('userRole.form.displayNameEn')" :show-feedback="false">
            <n-input v-model:value="store.payload.name_en" :placeholder="$t('userRole.form.displayNameOptional')" />
          </n-form-item>
        </div>
      </section>

      <!-- 2. Ko'rinish doirasi (integration — izoh bilan o'chiq) -->
      <section class="rs-section">
        <h4 class="rs-section__title"><span class="rs-section__num">2</span>{{ $t('userRole.form.sectionScope') }}</h4>
        <ScopePanel :disabled="!isUserRole" />
      </section>

      <!-- 3. Rolni berish — faqat foydalanuvchi rollari -->
      <section v-if="isUserRole" class="rs-section">
        <h4 class="rs-section__title"><span class="rs-section__num">3</span>{{ $t('userRole.form.sectionGrant') }}</h4>
        <label class="rs-toggle mb-4">
          <div class="flex flex-col">
            <span class="text-sm font-medium">{{ $t('userRole.form.isDefault') }}</span>
            <span class="text-xs text-textColor3">{{ $t('userRole.form.isDefaultHint') }}</span>
          </div>
          <n-switch v-model:value="store.payload.is_default" />
        </label>
        <n-form-item :label="$t('userRole.form.grantableRoles')" :show-feedback="false">
          <n-select
            v-model:value="store.payload.grantable_roles"
            :options="grantableOptions"
            multiple
            filterable
            clearable
            max-tag-count="responsive"
            :placeholder="$t('userRole.form.grantableRolesPlaceholder')"
          />
        </n-form-item>
      </section>
    </div>
  </div>
</template>

<style scoped>
  .rs-section {
    padding: 0 0 18px;
  }
  .rs-section + .rs-section {
    padding-top: 18px;
    border-top: 1px solid var(--surface-line);
  }
  .rs-section__title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 10px;
    font-size: 15px;
    font-weight: 700;
    color: var(--textColor0);
  }
  .rs-section__num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    background: var(--fig-chip-brand-bg);
    color: var(--primary-color);
  }
  .rs-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 14px;
    border: 1px solid var(--surface-line);
    border-radius: 10px;
    cursor: pointer;
  }
</style>
