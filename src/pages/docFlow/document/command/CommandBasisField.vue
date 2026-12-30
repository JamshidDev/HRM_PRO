<script setup>
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { useNotify } from '@/composables/useNotify'
  import { UIChip } from '@/components/index.js'
  import { extendItems } from '@/pages/docFlow/document/command/ui/vacation/vacationExtend.js'
  import { recallItems } from '@/pages/docFlow/document/command/ui/vacation/vacationRecall.js'
  import i18n from '@/i18n/index.js'
  import {
    Bookmark16Regular,
    ChevronDown16Regular,
    Dismiss16Regular,
    Search16Regular,
    LockClosed16Regular,
    Save16Regular,
    Info16Regular,
    Edit16Regular,
    Warning16Regular
  } from '@vicons/fluent'

  // Buyruqning «Asos:» qatori: standart matn shablondan, foydalanuvchi o'z matnlarini saqlab qo'yadi.
  const props = defineProps({
    // Forma to'liq to'ldirilgan bo'lsa backendga ketadigan ma'lumot, aks holda null.
    getData: { type: Function, required: true }
  })

  const store = useCommandFormStore()
  const notify = useNotify()
  const { t } = i18n.global

  const open = ref(false)
  const saved = ref([])
  const defaultText = ref('')
  const defaultLoading = ref(false)
  const saving = ref(false)
  const supported = ref(true)

  const type = computed(() => store.payload.command_type)
  const text = computed(() => (store.payload.basis || '').trim())
  // auto — shablon matni qo'yiladi; empty — qator chiqmaydi; default — standart matn; custom — o'zgartirilgan.
  const state = computed(() => {
    if (store.payload.basis == null) return 'auto'
    if (!text.value) return 'empty'
    return defaultText.value && text.value === defaultText.value.trim() ? 'default' : 'custom'
  })
  const STATE_META = {
    auto: { key: 'Auto', tone: 'neutral', icon: Info16Regular },
    empty: { key: 'Empty', tone: 'red', icon: Warning16Regular },
    custom: { key: 'Custom', tone: 'brand', icon: Edit16Regular }
  }
  // Standart matnda belgi ko'rsatilmaydi.
  const stateMeta = computed(() => STATE_META[state.value])
  const query = ref('')
  const filtered = computed(() => {
    const q = query.value.trim().toLocaleLowerCase()
    return q ? saved.value.filter((v) => v.text.toLocaleLowerCase().includes(q)) : saved.value
  })
  const alreadySaved = computed(() => saved.value.some((v) => v.text === text.value))
  const canSave = computed(() => Boolean(text.value) && state.value !== 'default' && !alreadySaved.value)

  const listLoading = ref(false)
  const removingId = ref(null)
  let listReq = 0

  // Tur tez almashsa eski javob yangisini bosib ketmasin.
  const loadSaved = async () => {
    const req = ++listReq
    if (!type.value) return (saved.value = [])
    listLoading.value = true
    try {
      const res = await $ApiService.commandService._bases({ params: { command_type: type.value } })
      if (req === listReq) saved.value = res.data.data || []
    } finally {
      if (req === listReq) listLoading.value = false
    }
  }

  // Standart matn — formaning joriy ma'lumotlaridan shablon bo'yicha olinadi.
  const loadDefault = async () => {
    if (defaultLoading.value) return
    defaultLoading.value = true
    try {
      const data = await props.getData()
      const res = await $ApiService.commandService._basisDefault({ data: { ...data, basis: undefined } })
      const body = res.data.data || {}
      supported.value = body.supported !== false
      if (body.basis) {
        defaultText.value = body.basis
        store.payload.basis = body.basis
      }
      open.value = false
    } finally {
      defaultLoading.value = false
    }
  }

  // Panel ochilganda standart matn formaning joriy holatidan jimgina olinadi (maydonga yozilmaydi).
  const previewLoading = ref(false)
  let previewReq = 0
  const vacationItems = () => recallItems(store) ?? extendItems(store)
  // Forma yuborishdagi kabi: `worker` — lavozim id'si.
  const formData = () => {
    const p = store.payload
    const org = Array.isArray(p.organization_id) ? p.organization_id[0]?.id : p.organization_id
    return {
      ...p,
      basis: undefined,
      organization_id: org,
      workers: p.worker ? [p.worker] : p.workers,
      worker_position_id: p.worker || undefined,
      worker_positions: vacationItems()
    }
  }
  const previewDefault = async (fill = false) => {
    if (!type.value) return
    const req = ++previewReq
    previewLoading.value = true
    try {
      const res = await $ApiService.commandService._basisDefault({ data: formData() })
      const body = res?.data?.data || {}
      if (req !== previewReq) return
      supported.value = body.supported !== false
      if (!body.basis) return
      // Foydalanuvchi o'zgartirmagan bo'lsa maydon yangi standart bilan yangilanadi.
      const untouched = store.payload.basis == null || (Boolean(defaultText.value) && store.payload.basis === defaultText.value)
      defaultText.value = body.basis
      if (untouched && fill) store.payload.basis = body.basis
    } catch {
      // Ko'rinish uchun — xato ko'rsatilmaydi.
    } finally {
      if (req === previewReq) previewLoading.value = false
    }
  }
  watch(open, (v) => {
    if (!v) return
    query.value = ''
    if (!defaultText.value) previewDefault()
  })
  // Tur, xodim yoki ta'til ma'lumoti o'zgarganda maydon standart asos bilan to'ldiriladi.
  let fillTimer = null
  watch(
    () => [type.value, store.payload.worker, JSON.stringify([store.payload.workers || [], vacationItems()])],
    () => {
      clearTimeout(fillTimer)
      fillTimer = setTimeout(() => previewDefault(true), 300)
    },
    { immediate: true }
  )
  onBeforeUnmount(() => clearTimeout(fillTimer))

  const pick = (item) => {
    store.payload.basis = item.text
    open.value = false
  }

  const saveCurrent = async () => {
    if (!canSave.value) return
    saving.value = true
    try {
      const res = await $ApiService.commandService._basisCreate({ data: { command_type: type.value, text: text.value } })
      const row = res.data.data
      if (row && !saved.value.some((v) => v.id === row.id)) saved.value = [...saved.value, row]
      notify.success(t('documentPage.command.basis.savedNotify'))
    } finally {
      saving.value = false
    }
  }

  const remove = async (item) => {
    removingId.value = item.id
    try {
      await $ApiService.commandService._basisRemove({ id: item.id })
      saved.value = saved.value.filter((v) => v.id !== item.id)
    } finally {
      removingId.value = null
    }
  }

  // Ko'rishda tashqaridan olingan standart matn ham eslab qolinadi.
  const rememberDefault = (value) => {
    if (!value) return
    if (isUntouched()) store.payload.basis = value
    defaultText.value = value
  }

  // Tur o'zgarsa eski asos tozalanadi (tahrir formasi tiklanayotganda emas).
  watch(type, (v, old) => {
    supported.value = true
    defaultText.value = ''
    if (old && !store.restoring) store.payload.basis = null
    saved.value = []
    loadSaved()
  })

  onMounted(loadSaved)

  // Tegilmagan standart matn yuborilmaydi — hujjat shablon bo'yicha (turga xos maydonlar bilan) quriladi.
  const isUntouched = () => state.value === 'auto' || state.value === 'default'

  defineExpose({ loadDefault, rememberDefault, isUntouched })
</script>

<template>
  <div v-if="supported" class="col-span-12 flex flex-col gap-1.5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <span class="pl-0.5 text-sm text-textColor1">{{ $t('documentPage.command.basis.label') }}</span>
        <span v-if="state !== 'default'" :title="$t(`documentPage.command.basis.state${stateMeta.key}`)">
          <UIChip :tone="stateMeta.tone" :icon="stateMeta.icon" compact :label="$t(`documentPage.command.basis.chip${stateMeta.key}`)" />
        </span>
      </div>
      <div class="flex items-center gap-2">
        <n-tooltip>
          <template #trigger>
            <n-button size="small" :secondary="!canSave" :type="canSave ? 'primary' : 'default'" :disabled="!canSave" :loading="saving" @click="saveCurrent">
              <template #icon>
                <n-icon><Save16Regular /></n-icon>
              </template>
            </n-button>
          </template>
          {{ alreadySaved ? $t('documentPage.command.basis.alreadySaved') : $t('documentPage.command.basis.saveCurrent') }}
        </n-tooltip>
        <n-popover v-model:show="open" placement="bottom-end" trigger="click" :show-arrow="false" raw>
          <template #trigger>
            <n-button size="small" secondary icon-placement="right">
              <template #icon>
                <n-icon><ChevronDown16Regular /></n-icon>
              </template>
              <span class="flex items-center gap-1.5">
                <n-icon size="16"><Bookmark16Regular /></n-icon>
                {{ $t('documentPage.command.basis.list') }}
                <n-spin v-if="listLoading" :size="12" />
                <span
                  v-else-if="saved.length"
                  class="min-w-[18px] h-[18px] px-1 rounded-full bg-surface-section text-fig-text-secondary text-[11px] leading-[18px] text-center"
                >
                  {{ saved.length }}
                </span>
              </span>
            </n-button>
          </template>
          <div
            class="w-[400px] max-w-[85vw] rounded-lg border border-surface-line bg-surface-section shadow-lg p-1"
          >
            <div class="px-2 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-wide text-fig-text-secondary">
              {{ $t('documentPage.command.basis.listTitle') }}
            </div>
            <n-input
              v-if="saved.length"
              v-model:value="query"
              size="small"
              clearable
              class="!mb-1"
              :placeholder="$t('documentPage.command.basis.search')"
            >
              <template #prefix>
                <n-icon><Search16Regular /></n-icon>
              </template>
            </n-input>
            <div class="max-h-[300px] overflow-y-auto flex flex-col gap-0.5">
              <!-- Standart asos — doim birinchi, o'chirilmaydi. -->
              <button
                type="button"
                class="w-full text-left px-2 py-1.5 rounded-md border border-dashed border-surface-line hover:bg-surface-ground flex items-start gap-2 disabled:opacity-60"
                :disabled="defaultLoading"
                @click="loadDefault"
              >
                <n-spin v-if="defaultLoading" :size="14" class="mt-0.5 shrink-0" />
                <n-icon v-else size="16" class="mt-0.5 text-fig-text-tertiary shrink-0"><LockClosed16Regular /></n-icon>
                <div class="flex-1 min-w-0 flex flex-col gap-0.5">
                  <div class="flex items-center gap-2">
                    <UIChip tone="neutral" compact :label="$t('documentPage.command.basis.defaultTag')" />
                  </div>
                  <n-skeleton v-if="(defaultLoading || previewLoading) && !defaultText" text :repeat="1" class="!w-3/4" />
                  <span v-else-if="defaultText" class="text-xs text-textColor1 leading-[1.35] line-clamp-2 break-words" :title="defaultText">
                    {{ defaultText }}
                  </span>
                </div>
              </button>

              <template v-if="listLoading && !saved.length">
                <div v-for="i in 3" :key="`sk${i}`" class="px-2 py-2 flex items-center gap-2">
                  <n-skeleton circle :width="14" :height="14" />
                  <n-skeleton text class="!w-2/3" />
                </div>
              </template>
              <div
                v-for="item in filtered"
                :key="item.id"
                class="px-2 py-1.5 rounded-md hover:bg-surface-ground flex items-start gap-2 cursor-pointer transition-opacity"
                :class="[item.text === text && 'bg-surface-ground', removingId === item.id && 'opacity-50 pointer-events-none']"
                @click="pick(item)"
              >
                <n-icon size="16" class="mt-0.5 text-fig-text-tertiary shrink-0"><Bookmark16Regular /></n-icon>
                <span class="flex-1 min-w-0 text-xs text-textColor1 leading-[1.35] line-clamp-2 break-words" :title="item.text">{{ item.text }}</span>
                <n-popconfirm
                  :positive-text="$t('documentPage.command.basis.remove')"
                  :negative-text="$t('documentPage.command.basis.cancel')"
                  @positive-click="remove(item)"
                >
                  <template #trigger>
                    <n-button size="small" quaternary :loading="removingId === item.id" @click.stop>
                      <template #icon>
                        <n-icon><Dismiss16Regular /></n-icon>
                      </template>
                    </n-button>
                  </template>
                  {{ $t('documentPage.command.basis.removeConfirm') }}
                </n-popconfirm>
              </div>
              <div v-if="query && !filtered.length" class="px-2 py-2 text-xs text-fig-text-tertiary">
                {{ $t('documentPage.command.basis.notFound') }}
              </div>
            </div>
          </div>
        </n-popover>
      </div>
    </div>

    <n-input
      v-model:value="store.payload.basis"
      type="textarea"
      :autosize="{ minRows: 1, maxRows: 4 }"
      :maxlength="1000"
      :loading="defaultLoading"
      :disabled="defaultLoading"
      :placeholder="$t('documentPage.command.basis.placeholder')"
    />
  </div>
</template>
