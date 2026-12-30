<script setup>
  import i18n from '@/i18n/index.js'
  import { useAccountStore, useTopicQuestionStore } from '@/store/modules/index.js'
  import { confirmDelete, confirmDialog } from '@/components/notify/alertDialog.js'
  import Utils from '@/utils/Utils.js'
  import { Delete20Regular, Dismiss16Regular, Edit20Regular } from '@vicons/fluent'

  // Bitta karta: tanlangan to'plamlar kartalari tepada, saqlangan tillar pastda.
  const { t } = i18n.global
  const store = useTopicQuestionStore()
  const accStore = useAccountStore()
  const readonly = computed(() => !accStore.checkPermission(accStore.pn.examTopicsWrite))

  const LANGUAGES = ['uz', 'uz_new', 'uz_kr', 'ru', 'kaa', 'en']
  const languageName = (exam) => (exam.language ? t(`examLanguages.${exam.language}`) : exam.name)
  const languageOptions = LANGUAGES.map((value) => ({
    value,
    label: t(`examLanguages.${value}`)
  }))

  const categoryOptions = computed(() => {
    const used = new Set(store.form.sets.map((q) => q.exam_category_id))
    return store.matching.map((c) => ({
      value: c.id,
      label: c.name,
      count: c.questions_count,
      date: c.created_at,
      disabled: !c.questions_count || used.has(c.id)
    }))
  })
  // Bir xil nomli to'plamlar savollar soni va sanasi bilan ajraladi.
  const renderOption = (o) =>
    h('div', { class: 'py-1 min-w-0' }, [
      h('div', { class: 'truncate' }, o.label),
      o.count == null
        ? null
        : h(
            'div',
            { class: 'text-xs text-textColor1' },
            [t('topicPage.setsTotalShort', { n: o.count }), o.date && Utils.timeOnlyDate(o.date)]
              .filter(Boolean)
              .join(' · ')
          )
    ])

  const status = (key) => (store.checked && store.errors[key] ? 'error' : undefined)
  const time = (exam) =>
    exam.minute == null
      ? t('topicDetailsPage.exams.unlimited')
      : `${exam.minute} ${t('topicDetailsPage.exams.minuteShort')}`
  const total = (exam) => exam.questions.reduce((acc, q) => acc + (q.count || 0), 0)
  const countError = (set) =>
    store.checked && (!set.count || set.count > (set.available ?? Infinity)) ? 'error' : undefined

  // Saqlanmagan to'plamlar bor bo'lsa, boshqa tilga o'tishdan oldin so'raladi.
  const guarded = async (action) => {
    if (
      store.dirty &&
      !(await confirmDialog({
        title: t('alertDialog.unsaved.title'),
        confirmText: t('alertDialog.unsaved.discard'),
        danger: true
      }))
    )
      return
    action()
  }
  const canRemove = computed(() => accStore.checkPermission(accStore.pn.examTopicsDelete))
  const onRemove = async (exam) => {
    if (await confirmDelete({ message: t('topicPage.removeLanguage') })) store.remove(exam)
  }
</script>

<template>
  <div v-if="store.loading" class="flex flex-col gap-3">
    <n-skeleton height="120px" :sharp="false" />
    <n-skeleton height="80px" :sharp="false" />
  </div>

  <div v-else class="rounded-xl border border-surface-line">
    <div v-if="!readonly" class="grid grid-cols-12 gap-3 p-3">
      <div class="col-span-12 md:col-span-9">
        <p class="mb-1 text-xs text-textColor1">{{ $t('topicDetailsPage.exams.language') }}</p>
        <n-select
          :value="store.form.language"
          :options="languageOptions"
          :status="status('language')"
          :placeholder="$t('content.choose')"
          @update:value="(v) => guarded(() => store.setLanguage(v))"
        />
        <p v-if="status('language')" class="mt-1 text-xs text-danger">
          {{ $t('rules.requiredField') }}
        </p>
      </div>
      <div class="col-span-12 md:col-span-3">
        <p class="mb-1 text-xs text-textColor1">{{ $t('topicDetailsPage.exams.time') }}</p>
        <n-input-number
          class="w-full"
          :min="1"
          :precision="0"
          :status="status('minute')"
          v-model:value="store.form.minute"
        >
          <template #suffix>{{ $t('topicDetailsPage.exams.minuteShort') }}</template>
        </n-input-number>
        <p v-if="status('minute')" class="mt-1 text-xs text-danger">
          {{ $t('rules.requiredField') }}
        </p>
      </div>
      <div class="col-span-12">
        <p class="mb-1 text-xs text-textColor1">{{ $t('topicDetailsPage.exams.questionSets') }}</p>
        <n-select
          :value="null"
          filterable
          :disabled="!store.form.language"
          :options="categoryOptions"
          :render-label="renderOption"
          :loading="store.categoryLoading"
          :status="status('sets')"
          :placeholder="$t('content.choose')"
          @update:value="store.addSet"
        />
        <p v-if="status('sets')" class="mt-1 text-xs text-danger">
          {{ $t('rules.requiredField') }}
        </p>
      </div>

      <div
        v-for="set in store.form.sets"
        :key="set.exam_category_id"
        class="col-span-12 md:col-span-6 rounded-lg border border-surface-line bg-surface-ground p-3"
      >
        <div class="flex items-start gap-2">
          <div class="min-w-0 flex-1">
            <n-ellipsis class="text-sm font-medium text-textColor0">{{ set.name }}</n-ellipsis>
            <p v-if="set.available != null" class="text-xs text-textColor1">
              {{ $t('topicPage.setAvailable', { n: set.available }) }}
            </p>
          </div>
          <n-button
            quaternary
            circle
            size="small"
            :disabled="store.saveLoading"
            :aria-label="$t('content.delete')"
            @click="store.removeSet(set.exam_category_id)"
          >
            <template #icon><n-icon :component="Dismiss16Regular" /></template>
          </n-button>
        </div>
        <n-input-number
          class="mt-2 w-full"
          :min="1"
          :max="set.available"
          :precision="0"
          :status="countError(set)"
          :value="set.count"
          @update:value="(v) => store.setCount(set, v)"
        >
          <template #suffix>{{ $t('topicPage.countSuffix') }}</template>
        </n-input-number>
      </div>

      <div class="col-span-12 flex items-center justify-between gap-3">
        <span v-if="!store.total" class="text-xs text-danger">
          {{ $t('topicPage.totalMissing') }}
        </span>
        <span
          v-else
          class="text-sm font-medium"
          :class="store.form.sets.length && store.errors.sum ? 'text-danger' : 'text-textColor1'"
        >
          {{ $t('topicPage.setsSum', { sum: store.sum, total: store.total }) }}
        </span>
        <div class="flex shrink-0 gap-2">
          <n-button
            v-if="store.editing"
            :disabled="store.saveLoading"
            @click="guarded(() => store.resetForm())"
          >
            {{ $t('content.cancel') }}
          </n-button>
          <n-button
            class="w-[130px]"
            type="primary"
            :disabled="!store.form.sets.length || store.errors.sum"
            :loading="store.saveLoading"
            @click="store.save()"
          >
            {{ $t('content.save') }}
          </n-button>
        </div>
      </div>
    </div>

    <p
      v-if="!store.exams.length"
      class="border-t border-surface-line px-3 py-6 text-center text-sm text-textColor1"
    >
      {{ $t('topicPage.noSets') }}
    </p>
    <section
      v-for="exam in store.exams"
      :key="exam.id"
      class="border-t border-surface-line px-3 py-2 first:border-t-0"
      :class="store.editing === exam.id && 'bg-primary/10'"
    >
      <div class="flex items-center gap-3">
        <span class="min-w-0 flex-1 truncate text-sm font-semibold text-textColor0">
          {{ languageName(exam) }}
        </span>
        <span class="shrink-0 text-xs text-textColor1">
          {{ $t('topicPage.setsTotal', { n: total(exam) }) }} · {{ time(exam) }}
        </span>
        <div v-if="!readonly" class="flex shrink-0">
          <n-button
            quaternary
            circle
            :disabled="store.saveLoading"
            :aria-label="$t('content.edit')"
            @click="guarded(() => store.edit(exam))"
          >
            <template #icon><n-icon :component="Edit20Regular" /></template>
          </n-button>
          <n-button
            quaternary
            circle
            type="error"
            :disabled="store.saveLoading || !canRemove"
            :aria-label="$t('content.delete')"
            @click="onRemove(exam)"
          >
            <template #icon><n-icon :component="Delete20Regular" /></template>
          </n-button>
        </div>
      </div>
      <div
        v-for="set in exam.questions"
        :key="set.exam_category_id"
        class="flex items-center gap-3 py-1 text-sm"
      >
        <span class="min-w-0 flex-1 truncate">{{ set.name }}</span>
        <span class="shrink-0 text-textColor1">
          {{ $t('topicPage.setsTotalShort', { n: set.count }) }}
        </span>
      </div>
    </section>
  </div>
</template>
