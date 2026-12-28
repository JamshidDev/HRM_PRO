<script setup>
import { useUploadSourceConfigStore, useAccountStore } from '@/store/modules/index.js'
import { UIPageContent, UIChip } from '@/components/index.js'
import {
  ChevronRight20Regular,
  Save24Regular,
  Delete24Regular
} from '@vicons/fluent'
import { useElementBounding, useMediaQuery, useResizeObserver, useWindowSize } from '@vueuse/core'
import i18n from '@/i18n/index.js'
import icons from '@/assets/icons'
import { collapseBranch, expandBranch } from '@/utils/treeMotion.js'

const { t } = i18n.global

const store = useUploadSourceConfigStore()
const accStore = useAccountStore()

/* ── balandlik hisoblash (report/page.vue pattern) ── */
const headerRef = ref(null)
const bodyRef = ref(null)
const isDesktop = useMediaQuery('(min-width: 1024px)')
const { height: windowHeight } = useWindowSize()
const { top: bodyTop, update: updateBodyTop } = useElementBounding(bodyRef)
useResizeObserver(headerRef, () => updateBodyTop())
const bodyStyle = computed(() =>
  isDesktop.value ? { height: `${Math.max(480, windowHeight.value - bodyTop.value - 16)}px` } : {}
)

onMounted(() => {
  if (!accStore.checkPermission(accStore.pn.economistUploadSourceConfigRead)) return
  store._index()
})

/* ── daraxt qidiruv + flatten (report TreeOrg pattern) ── */
const query = computed(() => store.orgSearch?.trim().toLowerCase() || '')

const matches = (node) =>
  !query.value ||
  node.name?.toLowerCase().includes(query.value) ||
  (node.children || []).some(matches)

const isOpen = (id) =>
  store.expandedIds.includes(id) || (!!query.value)

// «Tortma» animatsiyasi (utils/treeMotion.js): ochilganda pastdagi qatorlar silliq pastga suriladi,
// yopilganda tugun qatorlari ustidan yuqoriga suriladi
const toggleExpand = (id, e) => {
  const idx = store.expandedIds.indexOf(id)
  if (idx < 0) return expandBranch(e?.target, () => store.expandedIds.push(id))
  collapseBranch(e?.target, () => {
    const i = store.expandedIds.indexOf(id)
    if (i >= 0) store.expandedIds.splice(i, 1)
  })
}

const flattenData = computed(() => {
  const result = []
  const walk = (nodes, level) => {
    for (const node of nodes) {
      if (!matches(node)) continue
      const { children, ...rest } = node
      result.push({ ...rest, level, isHasChildren: !!(children?.length), children })
      if (isOpen(node.id) && children?.length) walk(children, level + 1)
    }
  }
  walk(store.tree, 0)
  return result
})

/* ── tanlash (checkbox) ── */
const allLeafIds = computed(() => {
  const ids = []
  const walk = (nodes) => {
    for (const n of nodes) {
      ids.push(n.id)
      if (n.children?.length) walk(n.children)
    }
  }
  walk(store.tree)
  return ids
})

const isSelected = (id) => store.selectedIds.includes(id)

// Node + barcha avlodlarini yig'adi (flattenData ichidagi item.children dan)
const collectSubtree = (item) => {
  const result = [item]
  const walk = (children) => {
    for (const c of children || []) {
      result.push(c)
      walk(c.children)
    }
  }
  walk(item.children)
  return result
}

// Yakka tanlash (checkbox)
const toggleRow = (item) => {
  const idx = store.selectedIds.indexOf(item.id)
  if (idx >= 0) {
    store.selectedIds.splice(idx, 1)
    store.selectedOrgs = store.selectedOrgs.filter((o) => o.id !== item.id)
  } else {
    store.selectedIds.push(item.id)
    store.selectedOrgs.push(item)
  }
  if (store.selectedOrgs.length === 1) {
    store.allowedSource = store.selectedOrgs[0].allowed_source ?? 3
    store.reportsEnabled = store.selectedOrgs[0].reports_enabled ?? true
    store.requireAllForms = store.selectedOrgs[0].require_all_forms ?? false
  }
}

// «Hammasi yuklanmasa tasdiqlab bo'lmaydi» toggle (saqlashda qo'llaniladi).
const toggleRequireAll = () => {
  store.requireAllForms = !store.requireAllForms
}

// Radio: node + barcha childlarini tanlash/olib tashlash
const toggleSubtree = (item) => {
  const subtree = collectSubtree(item)
  const subtreeIds = subtree.map((n) => n.id)
  const allIn = subtreeIds.every((id) => store.selectedIds.includes(id))
  if (allIn) {
    store.selectedIds = store.selectedIds.filter((id) => !subtreeIds.includes(id))
    store.selectedOrgs = store.selectedOrgs.filter((o) => !subtreeIds.includes(o.id))
  } else {
    for (const node of subtree) {
      if (!store.selectedIds.includes(node.id)) {
        store.selectedIds.push(node.id)
        store.selectedOrgs.push(node)
      }
    }
  }
}

const allSelected = computed(
  () => allLeafIds.value.length > 0 && allLeafIds.value.every((id) => store.selectedIds.includes(id))
)
const someSelected = computed(
  () => !allSelected.value && allLeafIds.value.some((id) => store.selectedIds.includes(id))
)
const toggleAll = () => {
  if (allSelected.value) {
    store.selectedIds = []
    store.selectedOrgs = []
  } else {
    // flatten tree to get all nodes with their data
    const all = []
    const walk = (nodes) => { for (const n of nodes) { all.push(n); if (n.children?.length) walk(n.children) } }
    walk(store.tree)
    store.selectedIds = all.map((n) => n.id)
    store.selectedOrgs = all
  }
}

/* ── manba chipi (loyihaning yagona chip ko'rinishi) ── */
const sourceBadge = (src) =>
  src === 1
    ? { label: 'Excel', tone: 'green' }
    : src === 2
      ? { label: '1C', tone: 'brand' }
      : { label: t('uploadSourceConfig.both'), tone: 'neutral' }

// «Umuman yuklamaydi» — reports_enabled=false (allowed_source'dan ajratilgan maydon).
// Radioda yagona tanlov sifatida 0 qiymati bilan ifodalanadi.
const UPLOAD_NONE = 0

const sourceOptions = computed(() => [
  { value: 3, label: t('uploadSourceConfig.bothOption'), desc: t('uploadSourceConfig.bothDesc') },
  { value: 1, label: t('uploadSourceConfig.excelOption'), desc: t('uploadSourceConfig.excelDesc') },
  { value: 2, label: t('uploadSourceConfig.onecOption'), desc: t('uploadSourceConfig.onecDesc') },
  { value: UPLOAD_NONE, label: t('uploadSourceConfig.noneOption'), desc: t('uploadSourceConfig.noneDesc') }
])

// Radio joriy tanlovi: hisobot yuklamasa → 0, aks holda yuklash manbasi (1/2/3).
const uploadMode = computed(() => (store.reportsEnabled ? store.allowedSource : UPLOAD_NONE))

// Radio tanlanganda ikkala maydonni yangilaymiz: «umuman yuklamaydi» → reports_enabled=false
// (manba o'zgarmaydi, baribir ahamiyatsiz); aks holda reports_enabled=true + manba.
const selectMode = (v) => {
  if (v === UPLOAD_NONE) {
    store.reportsEnabled = false
  } else {
    store.reportsEnabled = true
    store.allowedSource = v
  }
}

/* ── saqlash ── */
const leafSelected = computed(() => store.selectedOrgs.filter((o) => !o.group))

const onSave = () => store._upsert()
const onReset = () => store._delete()
</script>

<template>
  <UIPageContent>
    <div class="w-full flex flex-col">
      <div ref="headerRef" class="mb-3">
        <h2 class="text-base font-semibold text-textColor1">{{ $t('uploadSourceConfig.title') }}</h2>
      </div>

      <div ref="bodyRef" :style="bodyStyle" class="grid grid-cols-12 gap-3">

        <!-- Chap: jadval daraxt -->
        <div class="col-span-12 lg:col-span-7 h-[70vh] lg:h-full min-h-0 rounded-2xl bg-surface-section overflow-hidden flex flex-col">

          <!-- Qidiruv -->
          <div class="p-2">
            <n-input
              v-model:value="store.orgSearch"
              :placeholder="$t('uploadSourceConfig.searchOrg')"
              clearable
              size="small"
            />
          </div>

          <!-- Jadval -->
          <div class="flex-1 overflow-auto">
            <n-spin :show="store.loading" class="h-full" content-class="h-full">
              <n-table class="!border-t-0 sticky-table-header" :single-line="false" size="small">
                <thead>
                  <tr>
                    <th class="min-w-[40px] w-[40px] !text-center">
                      <n-checkbox
                        :checked="allSelected"
                        :indeterminate="someSelected"
                        @update:checked="toggleAll"
                      />
                    </th>
                    <th class="!text-left">{{ $t('content.organization') }}</th>
                    <th class="min-w-[90px] w-[90px] !text-center text-xs">{{ $t('uploadSourceConfig.source') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="item in flattenData" :key="item.id">
                    <tr
                      class="tree-row"
                      :class="{ 'is-current': isSelected(item.id) }"
                      :data-tree-depth="item.level"
                    >
                      <!-- Checkbox (yakka) -->
                      <td class="!text-center" @click.stop="toggleRow(item)">
                        <n-checkbox :checked="isSelected(item.id)" />
                      </td>

                      <!-- Korxona nomi -->
                      <td class="!text-left select-none cursor-pointer" @click="toggleRow(item)">
                        <div :style="{ paddingLeft: `${item.level * 20}px` }" class="flex items-center gap-2">
                          <!-- Daraxt «Plan va Fakt» dagidek: chevron silliq aylanadi, papka ochiq / yopiq, 18px -->
                          <span class="w-5 h-5 shrink-0 inline-flex items-center justify-center">
                            <n-icon
                              v-if="item.isHasChildren"
                              size="14"
                              class="tree-chevron text-fig-text-tertiary cursor-pointer"
                              :class="isOpen(item.id) && 'rotate-90'"
                              @click.stop="toggleExpand(item.id, $event)"
                            >
                              <ChevronRight20Regular />
                            </n-icon>
                          </span>
                          <span class="tree-icon shrink-0 text-primary">
                            <component
                              :is="
                                item.isHasChildren
                                  ? isOpen(item.id)
                                    ? icons.figFolderOpenFilled
                                    : icons.figFolderFilled
                                  : icons.figDocumentListFilled
                              "
                            />
                          </span>
                          <span class="text-sm leading-tight flex-1 min-w-0 break-words">{{ item.name }}</span>
                          <!-- Radio: faqat parentlar uchun — childlar bilan birga tanlash -->
                          <n-radio
                            v-if="item.isHasChildren"
                            :checked="collectSubtree(item).every((n) => isSelected(n.id))"
                            :value="item.id"
                            @click.stop.prevent="toggleSubtree(item)"
                            class="flex-shrink-0"
                          />
                        </div>
                      </td>

                      <!-- Manba badge -->
                      <td class="!text-center">
                        <UIChip
                          :tone="sourceBadge(item.allowed_source).tone"
                          :label="sourceBadge(item.allowed_source).label"
                        />
                      </td>
                    </tr>
                  </template>
                  <tr v-if="!flattenData.length && !store.loading">
                    <td colspan="3" class="!py-10 !text-center text-sm text-textColor3">
                      {{ $t('content.no-data') }}
                    </td>
                  </tr>
                </tbody>
              </n-table>
            </n-spin>
          </div>
        </div>

        <!-- O'ng: config panel -->
        <div class="col-span-12 lg:col-span-5 flex flex-col">
          <div
            v-if="!store.selectedOrgs.length"
            class="rounded-2xl bg-surface-section p-6 flex items-center justify-center text-textColor3 text-sm h-32"
          >
            {{ $t('uploadSourceConfig.pickHint') }}
          </div>

          <div v-else class="rounded-2xl bg-surface-section p-4 flex flex-col gap-4">

            <!-- Tanlangan -->
            <div>
              <div class="text-xs text-textColor3 mb-1">{{ $t('uploadSourceConfig.selected') }}</div>
              <div class="text-sm font-semibold text-textColor1">{{ $t('uploadSourceConfig.orgCount', { n: leafSelected.length }) }}</div>
              <div v-if="leafSelected.length <= 3" class="mt-1 space-y-0.5">
                <div v-for="o in leafSelected" :key="o.id" class="text-xs text-textColor2 truncate">{{ o.name }}</div>
              </div>
            </div>

            <n-divider class="!my-0" />

            <!-- Yuklash manbasi -->
            <div>
              <div class="text-xs font-medium text-textColor3 mb-3">{{ $t('uploadSourceConfig.sourceTitle') }}</div>
              <div class="flex flex-col gap-3">
                <label
                  v-for="opt in sourceOptions"
                  :key="opt.value"
                  class="flex items-start gap-2 cursor-pointer"
                  @click="selectMode(opt.value)"
                >
                  <n-radio
                    :checked="uploadMode === opt.value"
                    :value="opt.value"
                    class="mt-0.5 flex-shrink-0"
                  />
                  <div>
                    <div class="text-sm font-medium text-textColor1">{{ opt.label }}</div>
                    <div class="text-xs text-textColor3 mt-0.5">{{ opt.desc }}</div>
                  </div>
                </label>
              </div>
            </div>

            <n-divider class="!my-0" />

            <!-- Tasdiqlash qoidasi: 4 shakl hammasi yuklanmasa tasdiqlab bo'lmaydi -->
            <div>
              <label
                class="flex items-start gap-2 cursor-pointer"
                @click="toggleRequireAll"
              >
                <n-checkbox :checked="store.requireAllForms" class="mt-0.5 flex-shrink-0" />
                <div>
                  <div class="text-sm font-medium text-textColor1">
                    {{ $t('uploadSourceConfig.requireAllForms') }}
                  </div>
                  <div class="text-xs text-textColor3 mt-0.5">
                    {{ $t('uploadSourceConfig.requireAllFormsDesc') }}
                  </div>
                </div>
              </label>
            </div>

            <n-divider class="!my-0" />

            <!-- Tugmalar -->
            <div class="flex gap-2">
              <n-button
                type="primary"
                :loading="store.saveLoading"
                :disabled="!leafSelected.length"
                @click="onSave"
                class="flex-1"
              >
                <template #icon><n-icon :component="Save24Regular" /></template>
                {{ $t('content.save') }}
              </n-button>
              <n-button
                type="error"
                ghost
                :loading="store.deleteLoading"
                :disabled="!leafSelected.length"
                @click="onReset"
              >
                <template #icon><n-icon :component="Delete24Regular" /></template>
                {{ $t('uploadSourceConfig.reset') }}
              </n-button>
            </div>

            <p class="text-xs text-textColor3">{{ $t('uploadSourceConfig.resetHint') }}</p>
          </div>
        </div>

      </div>
    </div>
  </UIPageContent>
</template>

<style scoped>
/* Qator hover / tanlangan korxona: loyihaning ko'k rangi (yuklash hisoboti daraxti bilan
   bir xil; avval global binafsha `hover-row` / `selectedRow` edi). */
.tree-row:hover td {
  background-color: color-mix(in srgb, var(--primary-color) 6%, var(--surface-section));
}
.tree-row.is-current td {
  background-color: color-mix(in srgb, var(--primary-color) 12%, var(--surface-section));
}

/* Daraxt: «Plan va Fakt» (`hrm/report/ui/TableView.vue`) bilan bir xil — chevron silliq aylanadi,
   ikonka 18px, ochilgan qatorlar sekin paydo bo'ladi. */
.tree-chevron {
  transition: transform 0.2s ease;
}
.tree-icon {
  display: inline-flex;
  width: 18px;
  height: 18px;
}
.tree-icon :deep(svg) {
  width: 18px;
  height: 18px;
}
@media (prefers-reduced-motion: reduce) {
  .tree-chevron {
    transition: none;
  }
}
</style>
