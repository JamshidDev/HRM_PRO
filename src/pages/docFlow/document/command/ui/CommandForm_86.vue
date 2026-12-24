<script setup>
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { UIDayPicker, SuperSelect } from '@/components/index.js'
  import Utils from '@/utils/Utils.js'
  import validationRules from '@/utils/validationRules.js'
  import ApiService from '@/service/ApiService.js'

  // 86 — Sudda ishtirok etish (MK 282): bo'linma rahbarini HR korxonaning barcha xodimlaridan tanlaydi.
  const store = useCommandFormStore()
  const formRef = ref(null)

  const heads = reactive({ list: [], total: 0, loading: false, search: null, page: 1, reqId: 0 })
  const perPage = 100

  const headOptions = computed(() => {
    const picked = store.form_86.head_option
    const list = picked ? [picked, ...heads.list.filter((v) => v.id !== picked.id)] : heads.list
    return list.filter((v) => v.id !== store.payload.worker)
  })

  const loadHeads = (infinity = false) => {
    const organizationId = store.workerParams.organization_id
    if (!organizationId) return
    const reqId = ++heads.reqId
    heads.loading = true
    ApiService.workerService
      ._search({
        params: { organization_id: organizationId, page: heads.page, per_page: perPage, search: heads.search }
      })
      .then((res) => {
        if (reqId !== heads.reqId) return
        const data = res.data.data.data.map((v) => ({
          id: v.id,
          name: `${v.worker.last_name} ${v.worker.first_name} ${v.worker.middle_name}`,
          position: v.position?.name || v?.post_name,
          photo: v.worker?.photo
        }))
        heads.total = res.data.data.total
        heads.list = infinity ? [...heads.list, ...data] : data
      })
      .finally(() => {
        if (reqId === heads.reqId) heads.loading = false
      })
  }

  const onSearchHead = (v) => {
    heads.page = 1
    heads.search = v
    loadHeads()
  }
  const onScrollHead = () => {
    heads.page += 1
    loadHeads(true)
  }
  const onChangeHead = (id) => {
    store.form_86.head_option = headOptions.value.find((v) => v.id === id) ?? null
  }

  watch(
    () => store.workerParams.organization_id,
    (v, old) => {
      if (old !== undefined && v !== old) {
        store.form_86.head_position_id = null
        store.form_86.head_option = null
      }
      heads.page = 1
      heads.search = null
      loadHeads()
    },
    { immediate: true }
  )

  // Rahbar sudga chaqirilgan xodimning o'zi bo'lolmaydi.
  watch(
    () => store.payload.worker,
    (v) => {
      if (v && v === store.form_86.head_position_id) {
        store.form_86.head_position_id = null
        store.form_86.head_option = null
      }
    }
  )

  const onSubmit = async (mainData) => {
    let data = null
    await formRef.value?.validate(async (error) => {
      if (!error) {
        data = {
          ...mainData,
          court_name: store.form_86.court_name?.trim(),
          court_date: Utils.timeToZone(store.form_86.court_date),
          start_time: Utils.timeOnlyHour(store.form_86.court_time),
          reference_date: Utils.timeToZone(store.form_86.reference_date),
          reference_number: store.form_86.reference_number?.trim(),
          department_head_position_id: store.form_86.head_position_id
        }
      } else {
        data = null
      }
    })
    return { data, isValid: Boolean(data) }
  }

  const validateForm = async () => {
    await formRef.value?.validate()
  }

  defineExpose({ onSubmit, validateForm })
</script>

<template>
  <n-form
    ref="formRef"
    :model="store.form_86"
    :rules="validationRules.form_86"
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <div class="col-span-12">
      <n-form-item :label="$t(`commandPage.form_86.court_name`)" path="court_name">
        <n-input
          v-model:value="store.form_86.court_name"
          :maxlength="255"
          :placeholder="$t(`commandPage.form_86.court_name_placeholder`)"
        />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`commandPage.form_86.court_date`)" path="court_date">
        <UIDayPicker class="w-full" v-model:value="store.form_86.court_date" mode="day" />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`commandPage.form_86.court_time`)" path="court_time">
        <n-time-picker class="w-full" format="HH:mm" v-model:value="store.form_86.court_time" />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`commandPage.form_86.reference_date`)" path="reference_date">
        <UIDayPicker class="w-full" v-model:value="store.form_86.reference_date" mode="day" />
      </n-form-item>
    </div>
    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t(`commandPage.form_86.reference_number`)" path="reference_number">
        <n-input v-model:value="store.form_86.reference_number" :maxlength="50" />
      </n-form-item>
    </div>
    <div class="col-span-12 @4xl:col-span-6">
      <n-form-item :label="$t(`commandPage.form_86.head`)" path="head_position_id">
        <SuperSelect
          :disabled="!store.workerParams.organization_id"
          :options="headOptions"
          :loading="heads.loading"
          :total-count="heads.total"
          :per-page="perPage"
          v-model:value="store.form_86.head_position_id"
          v-model:search="heads.search"
          value-field="id"
          @update:value="onChangeHead"
          @onSearch="onSearchHead"
          @onScrollEv="onScrollHead"
        />
      </n-form-item>
    </div>
  </n-form>
</template>
