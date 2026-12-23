<script setup>
  import { UISearchInput } from '@/components/index.js'
  import { useSupportRequestStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import LoadError from './LoadError.vue'
  import OrganizationRow from './OrganizationRow.vue'
  import SelectionBar from './SelectionBar.vue'

  // Tor ekrandagi popover tanlangach yopiladi.
  const emit = defineEmits(['pick'])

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

  const selectedIndex = computed(() => {
    if (!store.orgPicked) return null
    const id = store.params.organization_id
    if (id === null) return -1
    const i = items.value.findIndex((v) => v.id === id)
    return i < 0 ? null : i
  })
</script>

<template>
  <div class="support-orgs min-h-0 flex-col">
    <div class="grid-head">
      <h2 class="m-0 truncate text-lg leading-6 font-semibold text-textColor0">
        {{ $t('supportRequestsPage.organizations') }}
      </h2>
    </div>
    <div class="grid-tool">
      <UISearchInput v-model:value="search" :placeholder="$t('content.search')" />
    </div>
    <!-- «Barchasi» qotgan: balandligi yondagi holat tablari qatoriga teng. -->
    <OrganizationRow class="grid-tool support-all" :item="all" @click="emit('pick')" />

    <div class="min-h-0 flex-1 overflow-y-auto">
      <template v-if="store.orgLoading && !orgs.length">
        <div v-for="i in 5" :key="i" class="grid-item">
          <n-skeleton circle :width="40" :height="40" />
          <n-skeleton round class="flex-1" :height="12" />
        </div>
      </template>
      <LoadError v-else-if="store.orgError && !orgs.length" @retry="store._organizations()" />
      <div v-else-if="!items.length" class="px-4 py-8 text-center text-sm text-textColor3">
        {{ $t('content.changeAccountNotFound') }}
      </div>
      <div v-else class="support-rows">
        <SelectionBar :index="selectedIndex" />
        <TransitionGroup name="support-row" tag="div" class="relative" appear>
          <OrganizationRow
            v-for="(item, i) in items"
            :key="item.id"
            class="grid-item"
            :style="{ '--i': Math.min(i, 10) }"
            :item="item"
            @click="emit('pick')"
          />
        </TransitionGroup>
      </div>
    </div>
  </div>
</template>
