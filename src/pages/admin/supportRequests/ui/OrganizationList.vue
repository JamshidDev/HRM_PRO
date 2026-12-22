<script setup>
  import { useSupportRequestStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const store = useSupportRequestStore()

  // 0 — korxonasiz murojaatlar (backend shartnomasi), null — barchasi.
  const items = computed(() => {
    const orgs = store.organizations.map((v) => ({
      id: v.organization_id ?? 0,
      name: v.name || t('supportRequestsPage.noOrganization'),
      total: v.total,
      fresh: v.new_count
    }))
    const sum = (key) => orgs.reduce((a, v) => a + v[key], 0)
    return [
      { id: null, name: t('supportRequestsPage.allOrganizations'), total: sum('total'), fresh: sum('fresh') },
      ...orgs
    ]
  })

  const options = computed(() =>
    items.value.map((v) => ({
      value: v.id ?? -1,
      label: v.fresh ? `${v.name} (${v.fresh})` : v.name
    }))
  )
</script>

<template>
  <!-- Telefonda ro'yxat o'rniga tanlagich — joy murojaatlarga qoladi. -->
  <n-select
    class="lg:hidden!"
    :value="store.params.organization_id ?? -1"
    :options="options"
    :loading="store.orgLoading"
    filterable
    @update:value="(v) => store.selectOrganization(v === -1 ? null : v)"
  />
  <div class="hidden h-full min-h-0 flex-col gap-1 overflow-y-auto p-2 lg:flex">
    <button
      v-for="item in items"
      :key="item.id ?? 'all'"
      type="button"
      class="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary"
      :class="
        store.params.organization_id === item.id ? 'bg-fig-chip-brand' : 'hover:bg-surface-ground'
      "
      :aria-pressed="store.params.organization_id === item.id"
      @click="store.selectOrganization(item.id)"
    >
      <span class="line-clamp-2 min-w-0 flex-1 text-sm text-textColor1">{{ item.name }}</span>
      <span
        v-if="item.fresh"
        class="shrink-0 rounded-full bg-primary px-2 text-xs leading-5 font-semibold text-white"
        :title="$t('supportRequestsPage.status.new')"
      >{{ item.fresh }}</span>
      <span class="shrink-0 text-xs text-textColor3">{{ item.total }}</span>
    </button>
  </div>
</template>
