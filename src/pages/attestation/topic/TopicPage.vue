<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { UIModal, UIPageContent, UIPageFilter, UISelect } from '@/components/index.js'
  import { confirmDialog } from '@/components/notify/alertDialog.js'
  import i18n from '@/i18n/index.js'
  import Table from './ui/Table.vue'
  import createFrom from './ui/createForm.vue'
  import ExamQuestions from './ui/ExamQuestions.vue'
  import {
    useTopicStore,
    useTopicQuestionStore,
    useAccountStore,
    useComponentStore
  } from '@/store/modules/index.js'

  const { t } = i18n.global
  const store = useTopicStore()
  const questionStore = useTopicQuestionStore()
  const accStore = useAccountStore()
  const componentStore = useComponentStore()

  // Korxona filtri — rol doirasidagi korxonalar daraxti (/v1/structure).
  const filterCount = computed(() => Number(store.params.organizations.length > 0))
  const onFilterShow = () => {
    if (componentStore.structureList.length === 0) componentStore._structures()
  }
  const onFilterChange = (v) => {
    store.params.organizations = v
    onSearch()
  }
  const onFilterClear = () => {
    store.params.organizations = []
    store.filterStructureCheck = []
    onSearch()
  }

  // Saqlash/Bekor qilish tugmalari modal footer'ida turadi, forma esa faqat validatsiyani
  // biladi — shuning uchun yuborish `submit()` orqali chaqiriladi.
  const createFormRef = ref(null)

  // Saqlanmagan qator bo'lsa oyna so'rab yopiladi.
  const closeQuestions = async () => {
    if (questionStore.saveLoading) return
    if (questionStore.dirty) {
      const ok = await confirmDialog({
        title: t('alertDialog.unsaved.title'),
        confirmText: t('alertDialog.unsaved.discard'),
        danger: true
      })
      if (!ok) return
    }
    questionStore.close()
  }

  const onAdd = () => {
    if (!accStore.checkAction(accStore.pn.examTopicsWrite)) return
    store.resetForm()
    store.visibleType = true
    store.visible = true
  }

  const onSearch = () => {
    if (!accStore.checkAction(accStore.pn.examTopicsRead)) return
    store.params.page = 1
    store._index()
  }

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.examTopicsRead)) return
    store._index()
    questionStore._categories()
  })
</script>

<template>
  <UIPageContent>
    <UIPageFilter
      :add-permission="accStore.pn.examTopicsWrite"
      v-model:search="store.params.search"
      :filter-count="filterCount"
      @on-add="onAdd"
      @on-search="onSearch"
      @show="onFilterShow"
      @on-clear="onFilterClear"
      :search-loading="store.loading"
    >
      <template #filterContent>
        <div class="w-full grid grid-cols-12">
          <div class="col-span-12">
            <label class="text-xs text-gray-500 mb-1 font-medium">
              {{ $t('content.organization') }}
            </label>
            <UISelect
              multiple
              :options="componentStore.structureList"
              :model-v="store.params.organizations"
              @updateModel="onFilterChange"
              :checked-val="store.filterStructureCheck"
              @updateCheck="(v) => (store.filterStructureCheck = v)"
              :loading="componentStore.structureLoading"
              v-model:search="componentStore.structureParams.search"
              @onSearch="componentStore._structures"
              @onSubmit="onSearch"
            />
          </div>
        </div>
      </template>
    </UIPageFilter>
    <Table />
    <UIModal
      v-model:visible="store.visible"
      :title="store.visibleType ? $t('topicPage.createTitle') : $t('topicPage.updateTitle')"
      width="min(700px, calc(100vw - 32px))"
      height="min(85vh, 660px)"
    >
      <createFrom ref="createFormRef" />
      <template #footer>
        <div class="flex justify-end gap-2 px-4 pb-2">
          <n-button type="error" ghost class="w-[130px]" @click="store.openVisible(false)">
            {{ $t('content.cancel') }}
          </n-button>
          <n-button
            type="primary"
            class="w-[130px]"
            :loading="store.saveLoading"
            @click="createFormRef?.submit()"
          >
            {{ $t('content.save') }}
          </n-button>
        </div>
      </template>
    </UIModal>

    <UIModal
      :visible="questionStore.visible"
      @update:visible="(v) => !v && closeQuestions()"
      :title="`${questionStore.topic?.name ?? ''} — ${$t('topicDetailsPage.questions.name')}`"
      width="min(760px, calc(100vw - 32px))"
      height="min(88vh, 700px)"
    >
      <ExamQuestions />
      <template #footer>
        <div class="flex justify-end gap-2 px-4 pb-2">
          <n-button class="w-[130px]" @click="closeQuestions">
            {{ $t('content.close') }}
          </n-button>
        </div>
      </template>
    </UIModal>
  </UIPageContent>
</template>
