<script setup>
  import { SuperSelect, UIDepartmentSelect, UINSelect, UISelect } from '@/components/index.js'
  import validationRules from '@/utils/validationRules.js'
  import i18n from '@/i18n/index.js'
  import { useTopicStore, useComponentStore, useAccountStore } from '@/store/modules/index.js'

  const { t } = i18n.global
  const formRef = ref(null)
  const store = useTopicStore()
  const componentStore = useComponentStore()
  const accStore = useAccountStore()

  // «Kasbiy imtihon» (5-tur) faqat ruxsatli rolga ko'rinadi; tahrirda joriy tur saqlanadi.
  const typeOptions = computed(() =>
    componentStore.topicTypes.filter(
      (t) =>
        t.id !== 5 ||
        accStore.checkPermission(accStore.pn.professionalTopics) ||
        store.payload.type === 5
    )
  )

  // Korxonalar rol doirasidan (structure); bo'linmalar faqat bitta korxona tanlanganda.
  const orgIds = computed(() => store.payload.organizations.map((v) => v.id))
  const singleOrgId = computed(() => (orgIds.value.length === 1 ? orgIds.value[0] : null))
  // UISelect forma maydoniga «o'zgardi» deb xabar bermaydi — xato yozuvi tanlovdan keyin darhol yangilanadi.
  const orgItemRef = ref(null)
  const onOrgChange = (v) => {
    store.payload.organizations = v
    nextTick(() => orgItemRef.value?.validate({ trigger: 'input' }).catch(() => {}))
  }
  // Rol doirasida bitta korxona bo'lsa (HR) — o'zi tanlanadi; tahrirdagi qiymat ustiga yozilmaydi.
  const onDefaultOrg = (v) => {
    // Nusxa — aks holda forma umumiy `structureList` massivining o'zini o'zgartirib yuborishi mumkin.
    if (!store.payload.organizations.length) store.payload.organizations = [...v]
  }
  // Tahrir ochilayotganda (showLoading) saqlangan bo'linmalar tozalanmaydi — faqat foydalanuvchi
  // korxonani o'zgartirganda.
  watch(singleOrgId, (id, old) => {
    if (store.showLoading) return
    if (id !== old && store.payload.department_ids.length) store.payload.department_ids = []
  })

  // Ekran ulashish va qat'iy tartib mobilda ishlamaydi.
  const mobileLocked = computed(
    () => store.payload.screen_share_required || store.payload.strict_mode
  )
  watch(mobileLocked, (v) => {
    if (v) store.payload.mobile_allowed = false
  })

  const settings = [
    { key: 'mobile_allowed', label: 'topicPage.mobileAllowed' },
    { key: 'camera_required', label: 'topicPage.cameraRequired' },
    { key: 'screen_share_required', label: 'topicPage.screenShareRequired' },
    { key: 'strict_mode', label: 'topicPage.strictMode' }
  ]

  // Kimlarga: barchaga, lavozimlarga, tanlangan xodimlarga.
  const whomOptions = computed(() =>
    [1, 2, 3].map((value) => ({ value, label: t(`topicPage.whom_${value}`) }))
  )

  // «Kimlarga» ro'yxatlari korxona/bo'linmalarga bog'liq — o'zgarsa qayta yuklanadi.
  const loadAudience = () => {
    if (store.payload.whom === 2) store._audiencePositions()
    else if (store.payload.whom === 3) {
      store.workerParams.page = 1
      store._audienceWorkers()
    }
  }
  const onWhomChange = () => {
    store.payload.whom_ids = []
    loadAudience()
  }
  watch(
    () => [orgIds.value.join(','), store.payload.department_ids.join(',')],
    (_, old) => {
      if (!old || store.showLoading) return
      store.payload.whom_ids = []
      loadAudience()
    }
  )

  const onWorkerSearch = () => {
    store.workerParams.page = 1
    store._audienceWorkers()
  }
  const onWorkerScroll = () => {
    store.workerParams.page += 1
    store._audienceWorkers(true)
  }

  // Muddat majburiy: 30 kundan oshsa ogohlantirish, ko'pi bilan 60 kun (backend ham tekshiradi).
  const DEADLINE_WARN_DAYS = 30
  const DEADLINE_MAX_DAYS = 60
  const DAY = 86400000
  const startOfDay = (v) => new Date(v).setHours(0, 0, 0, 0)
  const daysFromToday = (v) => Math.round((startOfDay(v) - startOfDay(Date.now())) / DAY)
  const isDeadlineDisabled = (ts) => {
    const days = daysFromToday(ts)
    return days < 0 || days > DEADLINE_MAX_DAYS
  }
  const parseDeadline = (v) => new Date(v.replace(' ', 'T'))
  const deadlineRule = {
    trigger: ['change', 'input'],
    validator: () => {
      const v = store.payload.deadline
      if (!v) return new Error(t('rules.requiredField'))
      if (!store.visibleType && v === store.savedDeadline) return true
      const date = parseDeadline(v)
      if (date <= new Date()) return new Error(t('topicPage.deadlinePast'))
      if (daysFromToday(date) > DEADLINE_MAX_DAYS)
        return new Error(t('topicPage.deadlineMax', { n: DEADLINE_MAX_DAYS }))
      return true
    }
  }
  const deadlineWarning = computed(() => {
    const v = store.payload.deadline
    if (!v) return null
    const days = daysFromToday(parseDeadline(v))
    return days > DEADLINE_WARN_DAYS && days <= DEADLINE_MAX_DAYS
      ? t('topicPage.deadlineOver', { n: DEADLINE_WARN_DAYS, days })
      : null
  })

  // Faollashtirish faqat tahrirda va ichida kamida bitta imtihon bo'lsa.
  const canActivate = computed(() => !store.visibleType && store.examsCount > 0)

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (!error) {
        store.saveLoading = true
        if (store.visibleType) {
          store._create()
        } else {
          store._update()
        }
      }
    })
  }

  onMounted(() => {
    componentStore._enumExam()
    if (!componentStore.structureList.length) componentStore._structures()
  })

  // Saqlash tugmasi modal footer'ida (TopicPage.vue) turadi.
  defineExpose({ submit: onSubmit })
</script>

<template>
  <n-spin :show="store.showLoading">
    <n-form
      ref="formRef"
      :rules="validationRules.topicPage"
      :model="store.payload"
      class="grid grid-cols-12 gap-x-4"
    >
      <n-form-item class="col-span-12 md:col-span-6" :label="$t(`content.name`)" path="name">
        <n-input
          type="text"
          v-model:value="store.payload.name"
          :placeholder="$t('content.enterField')"
        />
      </n-form-item>
      <n-form-item class="col-span-12 md:col-span-6" :label="$t(`content.type`)" path="type">
        <n-select
          v-model:value="store.payload.type"
          filterable
          :options="typeOptions"
          label-field="name"
          value-field="id"
          :placeholder="$t('content.choose')"
          :loading="componentStore.enumExamLoading"
        />
      </n-form-item>

      <n-form-item
        ref="orgItemRef"
        class="col-span-12 md:col-span-6"
        :label="$t('content.organization')"
        path="organizations"
      >
        <UISelect
          multiple
          placement="bottom-start"
          :options="componentStore.structureList"
          :model-v="store.payload.organizations"
          @updateModel="onOrgChange"
          @defaultValue="onDefaultOrg"
          :checked-val="store.structureCheck"
          @updateCheck="(v) => (store.structureCheck = v)"
          :loading="componentStore.structureLoading"
          v-model:search="componentStore.structureParams.search"
          @onSearch="componentStore._structures"
        />
      </n-form-item>
      <n-form-item
        class="col-span-12 md:col-span-6"
        :label="$t('topicPage.departmentsOptional')"
        path="department_ids"
      >
        <UIDepartmentSelect
          v-model="store.payload.department_ids"
          :organization="singleOrgId"
          :disabled="!singleOrgId"
          multiple
        />
      </n-form-item>

      <n-form-item class="col-span-12 md:col-span-6" :label="$t('topicDetailsPage.exams.toWhom')">
        <n-select
          v-model:value="store.payload.whom"
          :options="whomOptions"
          :disabled="!orgIds.length"
          @update:value="onWhomChange"
        />
      </n-form-item>
      <n-form-item
        v-if="store.payload.whom === 2"
        class="col-span-12 md:col-span-6"
        :label="$t('topicDetailsPage.exams.positions')"
        path="whom_ids"
      >
        <UINSelect
          multiple
          v-model:value="store.payload.whom_ids"
          :options="store.positionList"
          :loading="store.positionLoading"
          :max-tag-count="1"
          value-field="id"
        />
      </n-form-item>
      <n-form-item
        v-else-if="store.payload.whom === 3"
        class="col-span-12 md:col-span-6"
        :label="$t('topicDetailsPage.exams.workers')"
        path="whom_ids"
      >
        <SuperSelect
          multiple
          :options="store.workerList"
          :loading="store.workerLoading"
          :total-count="store.workerTotal"
          :per-page="store.workerParams.per_page"
          v-model:value="store.payload.whom_ids"
          v-model:search="store.workerParams.search"
          @onSearch="onWorkerSearch"
          @onScrollEv="onWorkerScroll"
        />
      </n-form-item>
      <div v-else class="hidden md:block md:col-span-6"></div>

      <n-form-item
        class="col-span-12 md:col-span-6"
        :label="$t('topicPage.deadline')"
        path="deadline"
        :rule="deadlineRule"
        :feedback="deadlineWarning ?? undefined"
        :validation-status="deadlineWarning ? 'warning' : undefined"
        show-require-mark
      >
        <n-date-picker
          class="w-full"
          type="datetime"
          :is-date-disabled="isDeadlineDisabled"
          format="dd.MM.yyyy HH:mm"
          value-format="yyyy-MM-dd HH:mm:ss"
          v-model:formatted-value="store.payload.deadline"
          :placeholder="$t('content.choose')"
        />
      </n-form-item>
      <n-form-item
        class="col-span-6 md:col-span-3"
        :label="$t('topicDetailsPage.exams.tests_count')"
        path="tests_count"
      >
        <n-input-number
          class="w-full"
          :min="10"
          :max="100"
          :precision="0"
          v-model:value="store.payload.tests_count"
        />
      </n-form-item>
      <n-form-item
        class="col-span-6 md:col-span-3"
        :label="$t('topicDetailsPage.exams.chances')"
        path="chances"
      >
        <n-input-number
          class="w-full"
          :min="1"
          :max="10"
          :precision="0"
          v-model:value="store.payload.chances"
        />
      </n-form-item>

      <div class="col-span-12 rounded-xl border border-surface-line p-3 flex flex-col gap-2.5">
        <p class="text-sm font-semibold text-textColor0">{{ $t('topicPage.settings') }}</p>
        <div class="w-full grid grid-cols-1 md:grid-cols-2 gap-2">
          <div
            v-for="s in settings"
            :key="s.key"
            class="flex items-center justify-between gap-3 rounded-lg border border-surface-line px-3 py-2"
          >
            <span class="text-sm">{{ $t(s.label) }}</span>
            <n-switch
              v-model:value="store.payload[s.key]"
              :disabled="s.key === 'mobile_allowed' && mobileLocked"
            />
          </div>
          <div
            v-if="!store.visibleType"
            class="flex items-center justify-between gap-3 rounded-lg border border-surface-line px-3 py-2"
          >
            <span class="text-sm">{{ $t('content.status') }}</span>
            <n-switch v-model:value="store.payload.active" :disabled="!canActivate">
              <template #checked>{{ $t('content.active') }}</template>
              <template #unchecked>{{ $t('topicDetailsPage.exams.hidden') }}</template>
            </n-switch>
          </div>
        </div>
      </div>
    </n-form>
  </n-spin>
</template>
