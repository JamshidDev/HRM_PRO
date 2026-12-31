<script setup>
  import i18n from '@/i18n/index.js'
  import { UIModal, UIPageContent, UIPageFilter, UISelect } from '@/components/index.js'
  import Utils from '@/utils/Utils.js'
  import Table from './ui/Table.vue'
  import Form from './ui/Form.vue'
  import { useAccountStore, useCategoryStore, useComponentStore } from '@/store/modules/index.js'

  const store = useCategoryStore()
  const accStore = useAccountStore()
  const componentStore = useComponentStore()

  const LANGUAGES = ['uz', 'uz_new', 'uz_kr', 'ru', 'kaa', 'en']
  const languageOptions = LANGUAGES.map((value) => ({
    value,
    label: i18n.global.t(`examLanguages.${value}`)
  }))

  const scopeOptions = [
    { value: 2, label: i18n.global.t('categoryPage.scopeOrganization') },
    { value: 1, label: i18n.global.t('categoryPage.scopePublic') }
  ]

  // Korxona filtri — rol doirasidagi korxonalar daraxti.
  const filterCount = computed(
    () =>
      Number(store.params.organizations.length > 0) +
      Number(!!store.params.language) +
      Number(!!store.params.scope) +
      Number(!!store.params.year)
  )
  const onFilterShow = () => {
    if (componentStore.structureList.length === 0) componentStore._structures()
  }
  const onFilter = (key, value) => {
    store.params[key] = value
    onSearch()
  }
  const onFilterClear = () => {
    store.params.organizations = []
    store.params.language = null
    store.params.scope = null
    store.params.year = null
    store.filterStructureCheck = []
    onSearch()
  }

  // Saqlash/Bekor qilish tugmalari modal footer'ida turadi, forma esa faqat
  // validatsiyani biladi.
  const formRef = ref(null)

  const onAdd = () => {
    if (!accStore.checkAction(accStore.pn.examCategoriesWrite)) return
    store.resetForm()
    store.visibleType = true
    store.visible = true
  }

  const onSearch = () => {
    if (!accStore.checkAction(accStore.pn.examCategoriesRead)) return

    store.params.page = 1
    store._index()
  }

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.examCategoriesRead)) return
    store.params.page = 1
    store._index()
  })
</script>

<template>
  <UIPageContent>
    <UIPageFilter
      :add-permission="accStore.pn.examCategoriesWrite"
      :filter-count="filterCount"
      v-model:search="store.params.search"
      :search-loading="store.loading"
      @onSearch="onSearch"
      @onAdd="onAdd"
      @show="onFilterShow"
      @on-clear="onFilterClear"
    >
      <template #filterContent>
        <div class="w-full grid grid-cols-12 gap-3">
          <div class="col-span-12">
            <label class="text-xs text-textColor1 mb-1 font-medium">
              {{ $t('content.organization') }}
            </label>
            <UISelect
              multiple
              :options="componentStore.structureList"
              :model-v="store.params.organizations"
              @updateModel="(v) => onFilter('organizations', v)"
              :checked-val="store.filterStructureCheck"
              @updateCheck="(v) => (store.filterStructureCheck = v)"
              :loading="componentStore.structureLoading"
              v-model:search="componentStore.structureParams.search"
              @onSearch="componentStore._structures"
              @onSubmit="onSearch"
            />
          </div>
          <div class="col-span-12">
            <label class="text-xs text-textColor1 mb-1 font-medium">
              {{ $t('topicDetailsPage.exams.language') }}
            </label>
            <n-select
              clearable
              :value="store.params.language"
              :options="languageOptions"
              :placeholder="$t('content.choose')"
              @update:value="(v) => onFilter('language', v)"
            />
          </div>
          <div class="col-span-12">
            <label class="text-xs text-textColor1 mb-1 font-medium">
              {{ $t('categoryPage.scope') }}
            </label>
            <n-select
              clearable
              :value="store.params.scope"
              :options="scopeOptions"
              :placeholder="$t('content.choose')"
              @update:value="(v) => onFilter('scope', v)"
            />
          </div>
          <div class="col-span-12">
            <label class="text-xs text-textColor1 mb-1 font-medium">{{ $t('content.year') }}</label>
            <n-select
              clearable
              :value="store.params.year"
              :options="Utils.yearList"
              label-field="name"
              value-field="id"
              :placeholder="$t('content.choose')"
              @update:value="(v) => onFilter('year', v)"
            />
          </div>
        </div>
      </template>
    </UIPageFilter>
    <Table />
    <UIModal
      v-model:visible="store.visible"
      :title="
        store.visibleType ? $t('categoryPage.createCategory') : $t('categoryPage.editCategory')
      "
      width="min(560px, calc(100vw - 32px))"
    >
      <Form ref="formRef" />
      <template #footer>
        <div class="flex justify-end gap-2 px-4 pb-2">
          <n-button type="error" ghost class="w-[130px]" @click="store.openVisible(false)">
            {{ $t('content.cancel') }}
          </n-button>
          <n-button
            type="primary"
            class="w-[130px]"
            :loading="store.saveLoading"
            @click="formRef?.submit()"
          >
            {{ $t('content.save') }}
          </n-button>
        </div>
      </template>
    </UIModal>
  </UIPageContent>
</template>
