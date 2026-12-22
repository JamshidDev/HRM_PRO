<script setup>
  import { UISearchInput } from '@/components/index.js'
  import { useSupportRequestStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import OrganizationRow from './OrganizationRow.vue'

  const { t } = i18n.global
  const store = useSupportRequestStore()
  const search = ref('')

  // 0 — korxonasiz murojaatlar (backend shartnomasi).
  const orgs = computed(() =>
    store.organizations.map((v) => ({
      id: v.organization_id ?? 0,
      name: v.name || t('supportRequestsPage.noOrganization'),
      total: v.total,
      fresh: v.new_count
    }))
  )
  const sum = (key) => orgs.value.reduce((a, v) => a + v[key], 0)

  const all = computed(() => ({
    id: null,
    name: t('supportRequestsPage.allOrganizations'),
    total: sum('total'),
    fresh: sum('fresh')
  }))
  const items = computed(() => {
    const q = search.value?.trim().toLowerCase()
    return q ? orgs.value.filter((v) => v.name.toLowerCase().includes(q)) : orgs.value
  })
</script>

<template>
  <div class="min-h-0 flex-col">
    <div class="grid-head">
      <h2 class="m-0 truncate text-lg leading-6 font-semibold text-textColor0">
        {{ $t('supportRequestsPage.organizations') }}
      </h2>
    </div>
    <div class="grid-tool">
      <UISearchInput v-model:value="search" :placeholder="$t('content.search')" />
    </div>
    <!-- «Barchasi» qotgan: balandligi yondagi holat tablari qatoriga teng. -->
    <OrganizationRow class="grid-tool" :item="all" />

    <div class="min-h-0 flex-1 overflow-y-auto">
      <template v-if="store.orgLoading && !orgs.length">
        <div v-for="i in 5" :key="i" class="grid-item">
          <n-skeleton circle :width="40" :height="40" />
          <n-skeleton round class="flex-1" :height="12" />
        </div>
      </template>
      <div v-else-if="!items.length" class="px-4 py-8 text-center text-sm text-textColor3">
        {{ $t('content.changeAccountNotFound') }}
      </div>
      <template v-else>
        <OrganizationRow v-for="item in items" :key="item.id" class="grid-item" :item="item" />
      </template>
    </div>
  </div>
</template>
