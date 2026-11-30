<script setup>
  // Ariza havolasi (tizimga kirishsiz): xodim tanlanadi, ariza to'ldiriladi, so'ng E-IMZO imzo sahifasiga o'tiladi.
  import { useRoute, useRouter } from 'vue-router'
  import { selectWrap } from '@/utils/selectWrap.js'
  import { AppPaths } from '@/utils/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import LinkSchemaForm from './ui/LinkSchemaForm.vue'
  import LinkTopBar from './ui/LinkTopBar.vue'
  import ApplicationSteps from '@/pages/docFlow/confirmation/application/ui/ApplicationSteps.vue'
  import { Clock20Regular, LinkDismiss20Regular } from '@vicons/fluent'

  const { t } = i18n.global
  const route = useRoute()
  const router = useRouter()
  const api = $ApiService.applicationLinkService
  const token = route.params.token

  const loading = ref(true)
  const error = ref(null)
  // Soat belgisi faqat muddati tugaganda; topilmagan / yaroqsiz havolada — «uzilgan havola».
  const expired = ref(false)
  const info = ref(null)
  const schema = ref(null)
  const left = ref(0)
  let timer = null

  const errMessage = (e) => e?.response?.data?.message || t('applicationLink.loadError')

  const stopTimer = () => timer && clearInterval(timer)
  const startTimer = (seconds) => {
    left.value = seconds
    stopTimer()
    timer = setInterval(() => {
      left.value = Math.max(0, left.value - 1)
      if (left.value === 0) {
        stopTimer()
        expired.value = true
        error.value = t('applicationLink.expired')
      }
    }, 1000)
  }

  onMounted(async () => {
    try {
      const [i, s] = await Promise.all([api._info(token), api._schema(token)])
      info.value = i.data.data
      schema.value = s.data.data.application_schema
      startTimer(info.value.expires_in)
      if (info.value.type) form.type = info.value.type.id
    } catch (e) {
      error.value = errMessage(e)
      // Muddati o'tgan havola ochilsa ham soat belgisi (backend 410 yoki «muddat…» matni).
      expired.value = e?.response?.status === 410 || /muddat/i.test(error.value)
    } finally {
      loading.value = false
    }
  })
  onBeforeUnmount(stopTimer)

  // ---- Xodim: F.I.Sh. yoki telefon ----
  const workerOptions = ref([])
  const workerLoading = ref(false)
  // Qidiruv kamida 3 harfdan — undan qisqasida «ma'lumot yo'q» emas, shu haqida maslahat chiqadi.
  const workerQuery = ref('')
  const queryTooShort = computed(() => workerQuery.value.trim().length < 3)
  let searchTimer = null
  const onWorkerSearch = (q) => {
    workerQuery.value = q || ''
    clearTimeout(searchTimer)
    searchTimer = setTimeout(async () => {
      if (!q || q.trim().length < 3) {
        workerOptions.value = []
        return
      }
      workerLoading.value = true
      try {
        const res = await api._workers(token, q)
        workerOptions.value = (res.data.data ?? []).map((w) => ({ value: w.id, label: w.name, position: w.position }))
      } catch (e) {
        error.value = errMessage(e)
      } finally {
        workerLoading.value = false
      }
    }, 350)
  }

  // Ro'yxatda ism ostida lavozim (bir xil ismlilarni ajratish uchun); tanlangan qiymatda faqat ism.
  const renderWorker = (o) =>
    h('div', { class: 'py-1 leading-tight' }, [
      h('div', { class: 'text-sm' }, o.label),
      o.position ? h('div', { class: 'mt-0.5 text-xs text-textColor3' }, o.position) : null
    ])

  const form = reactive({ worker_id: null, type: null, worker_position_id: null })
  const data = reactive({})
  const positions = ref([])

  watch(
    () => form.worker_id,
    async (id) => {
      positions.value = []
      form.worker_position_id = null
      if (!id) return
      try {
        const res = await api._positions(token, id)
        positions.value = (res.data.data ?? []).map((p) => ({ value: p.id, label: p.post_short_name || p.post_name }))
        form.worker_position_id = positions.value[0]?.value ?? null
      } catch (e) {
        error.value = errMessage(e)
      }
    }
  )
  watch(
    () => form.type,
    () => Object.keys(data).forEach((k) => delete data[k])
  )

  const typeOptions = computed(() =>
    (schema.value?.groups ?? []).map((g) => ({
      type: 'group',
      key: `g${g.id}`,
      label: g.name,
      children: (schema.value?.types ?? []).filter((x) => x.group === g.id).map((x) => ({ value: x.id, label: x.name }))
    }))
  )
  const typeDef = computed(() => schema.value?.types?.find((x) => x.id === form.type) ?? null)

  const loadChildren = async () => (form.worker_id ? (await api._children(token, form.worker_id)).data.data : [])
  const loadNotices = async (types) =>
    form.worker_id ? (await api._notices(token, form.worker_id, types)).data.data : []

  const formRef = ref(null)
  // Hamma majburiy ma'lumot to'ldirilgandagina «Tasdiqlash» faol.
  const canSubmit = computed(
    () =>
      !!form.worker_id &&
      !!form.type &&
      !!form.worker_position_id &&
      !!typeDef.value &&
      formRef.value?.isComplete === true
  )
  // Qadamlar (ariza formasi uslubida): 1 Xodim → 2 Ariza → 3 E-IMZO bilan imzolash (keyingi sahifada).
  const stepTitles = computed(() => [
    t('applicationLink.steps.worker'),
    t('applicationLink.steps.application'),
    t('applicationLink.steps.sign')
  ])
  const step = computed(() => (form.worker_id ? 2 : 1))

  const saving = ref(false)
  const missing = ref({})
  const submit = async () => {
    missing.value = {
      worker_id: !form.worker_id,
      type: !form.type,
      worker_position_id: !form.worker_position_id
    }
    const okSchema = formRef.value?.validate() ?? true
    if (Object.values(missing.value).some(Boolean) || !okSchema) return
    saving.value = true
    try {
      const res = await api._store(token, form.worker_id, {
        type: form.type,
        worker_position_id: form.worker_position_id,
        data: { ...data }
      })
      // Qoralama saqlandi — E-IMZO bilan imzolash sahifasi (imzolansa HR'ga yuboriladi).
      router.push({
        path: `${AppPaths.DocumentViewer}/${Utils.viewerStatus.signatureDocument}`,
        query: { token: res.data.data.sign_token, from: 'link' }
      })
    } catch {
      // Xato oynasi axios interceptor'da ko'rsatiladi.
    } finally {
      saving.value = false
    }
  }
</script>

<template>
  <div>
    <!-- Bitta ildiz element (izoh ham ichida) — layout'dagi <transition> uchun shart, aks holda keyingi sahifa chizilmaydi -->
    <LinkTopBar :organization="info?.organization?.name || ''" :left="left" :show-timer="!!info && !error" />
    <div class="link-bg flex min-h-screen w-full justify-center px-4 pb-8 pt-[88px]">
      <div class="w-full max-w-[720px]">
        <n-spin :show="loading">
          <!-- Havola yaroqsiz / muddati tugagan -->
          <div v-if="error" class="link-card p-8 text-center">
            <n-icon size="40" class="text-warning">
              <Clock20Regular v-if="expired" />
              <LinkDismiss20Regular v-else />
            </n-icon>
            <h2 class="mt-3 text-lg font-semibold text-textColor0">{{ $t('applicationLink.unavailable') }}</h2>
            <p class="mt-2 text-sm text-textColor2">{{ error }}</p>
          </div>

          <template v-else-if="info">
            <div class="link-card p-5 sm:p-6">
              <div class="mb-5 border-b border-surface-line pb-4">
                <ApplicationSteps :titles="stepTitles" :current="step" />
              </div>
              <n-form label-placement="top">
                <n-form-item :label="$t('applicationLink.worker')" :show-require-mark="true" :validation-status="missing.worker_id ? 'error' : undefined" :feedback="missing.worker_id ? $t('rules.requiredField') : undefined">
                  <n-select
                    v-bind="selectWrap"
                    v-model:value="form.worker_id"
                    filterable
                    remote
                    clearable
                    :options="workerOptions"
                    :loading="workerLoading"
                    :render-label="renderWorker"
                    :render-tag="({ option }) => option.label"
                    :placeholder="$t('applicationLink.workerPlaceholder')"
                    @search="onWorkerSearch"
                  >
                    <template v-if="queryTooShort" #empty>
                      <div class="px-3 py-2 text-center text-sm text-textColor3">{{ $t('applicationLink.searchMin') }}</div>
                    </template>
                  </n-select>
                </n-form-item>

                <n-form-item :label="$t('applicationPage.form.type')" :show-require-mark="true" :validation-status="missing.type ? 'error' : undefined" :feedback="missing.type ? $t('rules.requiredField') : undefined">
                  <n-input v-if="info.type" :value="info.type.name" readonly />
                  <n-select v-else v-bind="selectWrap" v-model:value="form.type" filterable :options="typeOptions" />
                </n-form-item>

                <n-form-item v-if="form.worker_id" :label="$t('applicationLink.position')" :show-require-mark="true" :validation-status="missing.worker_position_id ? 'error' : undefined" :feedback="missing.worker_position_id ? $t('rules.requiredField') : undefined">
                  <n-select v-bind="selectWrap" v-model:value="form.worker_position_id" :options="positions" />
                </n-form-item>

                <LinkSchemaForm
                  v-if="typeDef && form.worker_id"
                  :key="`${form.type}-${form.worker_id}`"
                  ref="formRef"
                  :def="typeDef"
                  :data="data"
                  :load-children="loadChildren"
                  :load-notices="loadNotices"
                />
              </n-form>

              <div class="mt-4">
                <n-button type="primary" size="large" block :loading="saving" :disabled="!canSubmit" @click="submit">
                  {{ $t('applicationLink.submit') }}
                </n-button>
                <!-- Tugma nega o'chiqligi -->
                <p v-if="!canSubmit && !saving" class="mt-2 text-center text-xs text-textColor3">
                  {{ $t('applicationLink.fillRequired') }}
                </p>
              </div>
            </div>
          </template>
        </n-spin>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .link-bg {
    background:
      radial-gradient(1200px 380px at 50% -60px, color-mix(in srgb, var(--color-primary) 16%, transparent), transparent 70%),
      var(--color-surface-ground);
  }
  /* Tanlangan qiymat bitta qatorda, sig'masa «…» */
  .link-card :deep(.n-base-selection-label),
  .link-card :deep(.n-base-selection-input__content),
  .link-card :deep(.n-base-selection-input) {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .link-card {
    border: 1px solid var(--color-surface-line);
    border-radius: 20px;
    background: var(--color-surface-section);
  }
</style>
