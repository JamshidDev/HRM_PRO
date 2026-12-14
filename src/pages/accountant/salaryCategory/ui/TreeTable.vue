<script setup>
  import {
    Folder20Filled,
    ChevronRight12Regular,
    FolderOpen24Filled,
    DocumentBulletList24Filled
  } from '@vicons/fluent'
  import { useAccountStore, useSalaryCategoryStore } from '@/store/modules/index.js'
  import { NoDataPicture } from '@/components/index.js'
  import SalarySheet from './SalarySheet.vue'

  const store = useSalaryCategoryStore()
  const accStore = useAccountStore()

  const rows = computed(() => {
    function flattenTreeWithLevel(tree, level = 0) {
      const result = []

      function traverse(nodes, currentLevel) {
        for (const node of nodes) {
          const { children, ...rest } = node
          result.push({
            ...rest,
            label: rest.name,
            level: currentLevel,
            isHasChildren: !!children?.length
          })
          const isExpanded = store.expandSet.has(node.id)
          if (isExpanded && children && children.length > 0) {
            traverse(children, currentLevel + 1)
          }
        }
      }

      traverse(tree, level)
      return result
    }
    return flattenTreeWithLevel(store.organizationList, 0)
  })

  const toggleExpand = (id) => {
    if (store.expandSet.has(id)) {
      store.expandSet.delete(id)
    } else {
      store.expandSet.add(id)
    }
  }

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.economistWorkerCategoriesRead)) return
    store._byOrganization()
  })
</script>

<template>
  <n-spin :show="store.loading">
    <SalarySheet
      v-if="rows.length > 0"
      :rows="rows"
      :label-title="$t('content.organization')"
      :label-width="400"
    >
      <template #label="{ row }">
        <div :style="{ paddingLeft: row.level * 16 + 'px' }" class="flex items-center gap-1">
          <button
            v-if="row.isHasChildren"
            type="button"
            class="tree-toggle"
            @click="toggleExpand(row.id)"
          >
            <n-icon
              size="16"
              class="transition-transform"
              :class="store.expandSet.has(row.id) ? 'rotate-90' : 'rotate-0'"
            >
              <ChevronRight12Regular />
            </n-icon>
          </button>
          <span v-else class="w-5 shrink-0"></span>
          <n-icon size="18" class="shrink-0 text-primary">
            <template v-if="row.isHasChildren">
              <FolderOpen24Filled v-if="store.expandSet.has(row.id)" />
              <Folder20Filled v-else />
            </template>
            <DocumentBulletList24Filled v-else />
          </n-icon>
          <span class="ml-1 min-w-0 truncate" :title="row.label">{{ row.label }}</span>
        </div>
      </template>
    </SalarySheet>
    <NoDataPicture v-else-if="!store.loading" />
  </n-spin>
</template>

<style scoped>
  .tree-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    border-radius: 6px;
    color: var(--textColor2);
    cursor: pointer;
  }
  .tree-toggle:hover {
    background: var(--surface-ground);
    color: var(--textColor0);
  }
</style>
