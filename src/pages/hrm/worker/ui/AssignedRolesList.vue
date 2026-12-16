<script setup>
  import { UIChip, UIMenuButton } from '@/components/index.js'
  import icons from '@/assets/icons'
  import {
    Building16Regular,
    CalendarLtr16Regular,
    Globe16Regular,
    PeopleTeam16Regular,
    ShieldKeyhole16Regular
  } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'
  import { SCOPE_ASSISTANT, SCOPE_TIMESHEET, departmentsCount, departmentsLabel } from './roleDepartments.js'

  // Biriktirilgan rollar ro'yxati — Admin «Foydalanuvchilar» va «Qo'shimchalar» rol oynalari uchun BITTA ko'rinish.
  // items: [{ key, name, scope, orgName, global, active, departments, data }]
  //   scope — bo'lim doirasi (assistant | timesheet | null), data — menyu tanlanganda qaytariladigan asl qator.
  defineProps({
    items: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    // (item) => qo'shimcha menyu bandlari (o'chirishdan oldin turadi).
    menuOptions: { type: Function, default: () => [] },
    // (item) => o'chirish bandi chiqadimi.
    canDelete: { type: Function, default: () => true },
    // (item) => menyu tugmasi umuman chiqadimi.
    hasActions: { type: Function, default: () => true }
  })
  const emits = defineEmits(['select'])
  const { t } = i18n.global

  const iconOf = (item) =>
    item.global
      ? Globe16Regular
      : item.scope === SCOPE_ASSISTANT
        ? PeopleTeam16Regular
        : item.scope === SCOPE_TIMESHEET
          ? CalendarLtr16Regular
          : ShieldKeyhole16Regular
  const iconClass = (item) =>
    item.active
      ? 'bg-fig-chip-green text-fig-chip-green-text'
      : item.global
        ? 'bg-fig-chip-brand text-fig-chip-brand-text'
        : 'bg-fig-chip-indigo text-fig-chip-indigo-text'

  // Bo'lim chipi faqat korxona bo'yicha berilgan bo'lim doirali rolda.
  const showDept = (item) => !!item.scope && !!item.departments && !item.global
  const deptShort = (v) =>
    v?.whole ? t('workerRole.dept.whole') : t('workerRole.dept.count', { n: departmentsCount(v) })
</script>

<template>
  <div>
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
    <n-spin class="min-h-[120px] w-full" :show="loading">
      <div class="flex flex-col gap-2">
        <div
          v-for="item in items"
          :key="item.key"
          class="flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors"
          :class="
            item.active ? 'border-success/40 bg-success/5' : 'border-surface-line hover:bg-surface-ground'
          "
        >
          <span class="flex size-10 shrink-0 items-center justify-center rounded-lg" :class="iconClass(item)">
            <n-icon size="20"><component :is="iconOf(item)" /></n-icon>
          </span>
          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <div class="flex min-w-0 items-center gap-2">
              <span class="truncate text-sm font-semibold text-textColor0">{{ item.name }}</span>
              <UIChip v-if="item.active" tone="success" :icon="icons.figBadgeCheck" compact>
                {{ $t('content.active') }}
              </UIChip>
            </div>
            <span v-if="item.global" class="text-xs font-medium text-fig-chip-brand-text">
              {{ $t('userPage.globalBadge') }}
            </span>
            <span v-else class="flex min-w-0 items-center gap-1 text-xs text-textColor2">
              <n-icon size="12" class="shrink-0"><Building16Regular /></n-icon>
              <n-ellipsis>{{ item.orgName }}</n-ellipsis>
            </span>
            <n-tooltip v-if="showDept(item)" trigger="hover">
              <template #trigger>
                <span class="self-start">
                  <UIChip tone="amber" compact>{{ deptShort(item.departments) }}</UIChip>
                </span>
              </template>
              {{ departmentsLabel(item.departments) }}
            </n-tooltip>
          </div>
          <UIMenuButton
            v-if="hasActions(item)"
            :data="item.data"
            :show-delete="canDelete(item)"
            :delete-warning="showDept(item) ? t('workerRole.dept.detachWarn') : null"
            :extra-options="menuOptions(item)"
            extra-first
            @selectEv="(v) => emits('select', v)"
          />
        </div>
      </div>
      <div
        v-if="!items.length && !loading"
        class="rounded-xl border border-dashed border-surface-line py-6 text-center text-xs text-textColor2"
      >
        {{ $t('userPage.no-roles') }}
      </div>
    </n-spin>
  </div>
</template>
