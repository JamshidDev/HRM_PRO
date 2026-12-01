<script setup>
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import { UIDayPicker, SuperSelect } from '@/components/index.js'
  import UIDepartmentSelect from '@/components/ui/UIDepartmentSelect.vue'
  import UIHelper from '@utils/UIHelper.js'
  import Utils from '@/utils/Utils.js'
  import ApiService from '@/service/ApiService.js'
  import i18n from '@/i18n/index.js'

  // 83 bir necha kasbda ishlash · 84 ish hajmini ko'paytirish · 85 vaqtincha yo'q xodim o'rniga (hujjatgina).
  const props = defineProps({ type: { type: Number, required: true } })

  const { t } = i18n.global
  const store = useCommandFormStore()
  const componentStore = useComponentStore()
  const formRef = ref(null)
  const form = computed(() => store[`form_${props.type}`])
  const required = { required: true, message: t('rules.requiredField'), trigger: ['blur', 'change'] }

  const withPay = computed(() => props.type !== 85 || form.value.duty_variant === 1)

  const payTypes = computed(() => [
    { label: t('commandPage.form_extra.pay_fixed'), value: 1 },
    { label: t('commandPage.form_extra.pay_actual'), value: 2 },
    { label: t('commandPage.form_extra.pay_percent'), value: 3 }
  ])
  const reasons = computed(() =>
    [1, 2, 3, 4, 5, 6].map((v) => ({ label: t(`commandPage.form_extra.reason_${v}`), value: v }))
  )

  const rules = computed(() => ({
    from: { ...required, type: 'number' },
    to: props.type === 83 && form.value.indefinite ? {} : { ...required, type: 'number' },
    department_position_id: props.type === 83 ? { ...required, type: 'number' } : {},
    absent_worker_position_id: props.type === 85 ? { ...required, type: 'number' } : {},
    absence_reason: props.type === 85 ? { ...required, type: 'number' } : {},
    absence_reason_text:
      props.type === 85 && form.value.absence_reason === 6 ? { ...required, whitespace: true } : {},
    extra_pay_type: withPay.value ? { ...required, type: 'number' } : {},
    extra_pay_amount:
      withPay.value && form.value.extra_pay_type === 1 ? { ...required, type: 'number' } : {},
    extra_pay_percent:
      withPay.value && form.value.extra_pay_type === 3 ? { ...required, type: 'number' } : {},
    base: { ...required, whitespace: true }
  }))

  // 83 — qo'shimcha lavozim: bo'lim → shtat birligi; bo'sh stavkasi yo'q birlik tanlanmaydi.
  const positionOptions = computed(() =>
    componentStore.departmentPositionList.map((v) => ({
      ...v,
      disabled: v.vacantRate !== undefined && v.vacantRate <= 0
    }))
  )
  const onChangeDepartment = (v) => {
    form.value.department_id = v
    form.value.department_position_id = null
    componentStore.departmentPositionList = []
    if (v.length) componentStore._departmentPosition(v[0].id)
  }

  // 85 — vaqtincha yo'q xodim: shu korxona xodimlari (bajaruvchidan boshqa).
  const colleagues = reactive({ list: [], total: 0, loading: false, search: null, page: 1, reqId: 0 })
  const perPage = 100
  const colleagueOptions = computed(() => {
    const picked = form.value.absent_option
    const list = picked ? [picked, ...colleagues.list.filter((v) => v.id !== picked.id)] : colleagues.list
    return list.filter((v) => v.id !== store.payload.worker)
  })
  const loadColleagues = (infinity = false) => {
    const organizationId = store.workerParams.organization_id
    if (!organizationId) return
    const reqId = ++colleagues.reqId
    colleagues.loading = true
    ApiService.workerService
      ._search({
        params: { organization_id: organizationId, page: colleagues.page, per_page: perPage, search: colleagues.search }
      })
      .then((res) => {
        if (reqId !== colleagues.reqId) return
        const data = res.data.data.data.map((v) => ({
          id: v.id,
          name: `${v.worker.last_name} ${v.worker.first_name} ${v.worker.middle_name}`,
          position: v.position?.name || v?.post_name,
          photo: v.worker?.photo
        }))
        colleagues.total = res.data.data.total
        colleagues.list = infinity ? [...colleagues.list, ...data] : data
      })
      .finally(() => {
        if (reqId === colleagues.reqId) colleagues.loading = false
      })
  }
  const onSearchColleague = (v) => {
    colleagues.page = 1
    colleagues.search = v
    loadColleagues()
  }
  const onScrollColleague = () => {
    colleagues.page += 1
    loadColleagues(true)
  }
  const onChangeColleague = (id) => {
    form.value.absent_option = colleagueOptions.value.find((v) => v.id === id) ?? null
  }

  // Korxona almashsa korxonaga bog'liq tanlovlar tozalanadi.
  watch(
    () => store.workerParams.organization_id,
    (v, old) => {
      if (old === undefined || v === old) {
        if (props.type === 85) loadColleagues()
        return
      }
      if (props.type === 83) {
        form.value.department_id = []
        form.value.department_position_id = null
        componentStore.departmentPositionList = []
      }
      if (props.type === 85) {
        form.value.absent_worker_position_id = null
        form.value.absent_option = null
        colleagues.page = 1
        colleagues.search = null
        loadColleagues()
      }
    },
    { immediate: true }
  )

  const onSubmit = async (mainData) => {
    let data = null
    await formRef.value?.validate((error) => {
      if (error) return
      const f = form.value
      data = {
        ...mainData,
        from: Utils.timeToZone(f.from),
        to: props.type === 83 && f.indefinite ? null : Utils.timeToZone(f.to),
        base: f.base?.trim()
      }
      if (props.type === 83) {
        data.indefinite = f.indefinite ? 1 : 0
        data.department_position_id = f.department_position_id
      }
      if (props.type === 85) {
        data.absent_worker_position_id = f.absent_worker_position_id
        data.absence_reason = f.absence_reason
        data.absence_reason_text = f.absence_reason === 6 ? f.absence_reason_text?.trim() : null
        data.duty_variant = f.duty_variant
      }
      if (withPay.value) {
        data.extra_pay_type = f.extra_pay_type
        data.extra_pay_amount = f.extra_pay_type === 1 ? f.extra_pay_amount : null
        data.extra_pay_percent = f.extra_pay_type === 3 ? f.extra_pay_percent : null
      }
    })
    return { data, isValid: Boolean(data) }
  }

  const validateForm = async () => {
    await formRef.value?.validate()
  }

  defineExpose({ onSubmit, validateForm })

  // Hujjat matni doim o'zbekcha — «Asos» namunasi uz tilida.
  onMounted(() => {
    if (!form.value.base) form.value.base = t(`commandPage.form_extra.base_default_${props.type}`, 'uz')
    if (props.type === 83 && form.value.department_id?.[0]?.id) {
      componentStore._departmentPosition(form.value.department_id[0].id)
    }
  })
</script>

<template>
  <n-form
    ref="formRef"
    :model="form"
    :rules="rules"
    class="grid grid-cols-12 mb-8 gap-x-4 border border-surface-line border-dashed p-2 rounded-md bg-surface-ground"
  >
    <template v-if="type === 85">
      <div class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_extra.absent_worker')" path="absent_worker_position_id">
          <SuperSelect
            :disabled="!store.workerParams.organization_id"
            :options="colleagueOptions"
            :loading="colleagues.loading"
            :total-count="colleagues.total"
            :per-page="perPage"
            v-model:value="form.absent_worker_position_id"
            v-model:search="colleagues.search"
            value-field="id"
            @update:value="onChangeColleague"
            @onSearch="onSearchColleague"
            @onScrollEv="onScrollColleague"
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_extra.absence_reason')" path="absence_reason">
          <n-select v-model:value="form.absence_reason" :options="reasons" />
        </n-form-item>
      </div>
      <div v-if="form.absence_reason === 6" class="col-span-12">
        <n-form-item :label="$t('commandPage.form_extra.absence_reason_text')" path="absence_reason_text">
          <n-input v-model:value="form.absence_reason_text" :maxlength="255" />
        </n-form-item>
      </div>
    </template>

    <template v-if="type === 83">
      <div class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_extra.extra_department')" path="department_id">
          <UIDepartmentSelect
            :model-value="form.department_id"
            @update:model-value="onChangeDepartment"
            :organization="store.payload.organization_id"
            return-object
          />
        </n-form-item>
      </div>
      <div class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_extra.extra_position')" path="department_position_id">
          <n-select
            :disabled="!form.department_id?.length"
            v-model:value="form.department_position_id"
            filterable
            :options="positionOptions"
            label-field="name"
            value-field="id"
            :loading="componentStore.departmentPositionLoading"
            :render-tag="UIHelper.selectRender.value"
            :render-label="UIHelper.selectRender.labelColor"
          />
        </n-form-item>
      </div>
    </template>

    <div class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t('commandPage.form_extra.from')" path="from">
        <UIDayPicker class="w-full" v-model:value="form.from" mode="day" />
      </n-form-item>
    </div>
    <div v-if="!(type === 83 && form.indefinite)" class="col-span-12 @xl:col-span-6 @4xl:col-span-3">
      <n-form-item :label="$t('commandPage.form_extra.to')" path="to">
        <UIDayPicker class="w-full" v-model:value="form.to" mode="day" />
      </n-form-item>
    </div>
    <div v-if="type === 83" class="col-span-12 @4xl:col-span-3 flex items-center pt-2">
      <n-checkbox v-model:checked="form.indefinite">{{ $t('commandPage.form_extra.indefinite') }}</n-checkbox>
    </div>

    <div v-if="type === 85" class="col-span-12">
      <n-form-item :label="$t('commandPage.form_extra.variant')" path="duty_variant">
        <n-radio-group v-model:value="form.duty_variant">
          <n-space>
            <n-radio :value="1">{{ $t('commandPage.form_extra.variant_a') }}</n-radio>
            <n-radio :value="2">{{ $t('commandPage.form_extra.variant_b') }}</n-radio>
          </n-space>
        </n-radio-group>
      </n-form-item>
    </div>

    <template v-if="withPay">
      <div class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_extra.pay_type')" path="extra_pay_type">
          <n-select v-model:value="form.extra_pay_type" :options="payTypes" />
        </n-form-item>
      </div>
      <div v-if="form.extra_pay_type === 1" class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_extra.pay_amount')" path="extra_pay_amount">
          <n-input-number class="w-full" v-model:value="form.extra_pay_amount" :min="1" :show-button="false">
            <template #suffix>{{ $t('commandPage.form_extra.sum') }}</template>
          </n-input-number>
        </n-form-item>
      </div>
      <div v-if="form.extra_pay_type === 3" class="col-span-12 @xl:col-span-6">
        <n-form-item :label="$t('commandPage.form_extra.pay_percent_value')" path="extra_pay_percent">
          <n-input-number class="w-full" v-model:value="form.extra_pay_percent" :min="1" :max="100">
            <template #suffix>%</template>
          </n-input-number>
        </n-form-item>
      </div>
    </template>

    <div class="col-span-12">
      <n-form-item :label="$t('documentPage.command.form.base')" path="base">
        <n-input
          class="w-full"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 6 }"
          :maxlength="1000"
          v-model:value="form.base"
        />
      </n-form-item>
    </div>
  </n-form>
</template>
