<script setup>
  // 43 «Mehnat ta'tilini uzaytirish» — bitta buyruqda ko'pi bilan 30 xodim.
  import { createDiscreteApi, darkTheme } from 'naive-ui'
  import { useAppStore } from '@/store/modules/index.js'
  import { naiveBreakpoints, naiveIcons } from '@/assets/theme/theme.js'
  import ExtendForm from './ExtendForm.vue'
  import DocPreview from './DocPreview.vue'
  import BasisField from './BasisField.vue'
  import { basisOf } from './extendRules.js'
  import { WORKERS } from './data.js'

  const MAX_WORKERS = 30
  const { message } = createDiscreteApi(['message'])
  const appStore = useAppStore()
  // localStorage'ga yozilmaydi — asosiy ilova sozlamasi o'zgarmaydi.
  const setTheme = (mode) => {
    appStore.themeMode = mode
    appStore.applyTheme()
  }
  setTheme('light')

  const ids = ref([1])
  const options = WORKERS.map((w) => ({ value: w.id, label: `${w.name} · ${w.note}` }))
  const workers = computed(() => ids.value.map((id) => WORKERS.find((w) => w.id === id)))
  const many = computed(() => ids.value.length > 1)
  const docs = reactive({})
  const blocked = reactive({})
  const cards = new Map()
  const setCard = (id, el) => (el ? cards.set(id, el) : cards.delete(id))

  const onPick = async (list) => {
    if (list.length > MAX_WORKERS) message.warning(`Bitta buyruqda ko'pi bilan ${MAX_WORKERS} ta xodim bo'ladi`)
    const old = new Set(ids.value)
    const next = list.slice(0, MAX_WORKERS)
    for (const id of old) {
      if (next.includes(id)) continue
      delete docs[id]
      delete blocked[id]
    }
    ids.value = next
    await nextTick()
    // Yangi qo'shilganlar yig'iq turadi — ro'yxat cho'zilib ketmaydi.
    if (next.length > 1) next.filter((id) => !old.has(id)).forEach((id) => cards.get(id)?.setCollapsed(true))
    else cards.get(next[0])?.setCollapsed(false)
  }
  const onRemove = (id) => onPick(ids.value.filter((v) => v !== id))

  const BLOCKS = {
    early: "sabab ta'tildan oldin yuzaga kelgan",
    overlap: 'ustma-ust tushgan kunlar bor',
    none: "uzaytirish mumkin bo'lgan mehnat ta'tili yo'q"
  }
  const missing = computed(() => workers.value.filter((w) => !docs[w.id]))
  const items = computed(() => (missing.value.length ? [] : workers.value.map((w) => docs[w.id])))
  const wait = computed(() => {
    if (!ids.value.length) return 'Xodimni tanlang'
    const list = workers.value.filter((w) => blocked[w.id])
    if (list.length) return `Buyruq chiqmaydi\n${list.map((w) => `${w.name}: ${BLOCKS[blocked[w.id]]}`).join('\n')}`
    if (!missing.value.length) return ''
    return many.value ? `${missing.value.length} ta xodim ma'lumoti to'ldirilmagan` : "Ma'lumotlar to'ldirilgach, buyruq matni shu yerda chiqadi"
  })
  const basis = ref(null)
  const standard = computed(() => basisOf(items.value))
  const each = (name) => cards.forEach((c) => c[name]())
</script>

<template>
  <n-config-provider :breakpoints="naiveBreakpoints" :theme="appStore.isDark ? darkTheme : null" :theme-overrides="appStore.theme" :icons="naiveIcons">
    <div class="min-h-screen bg-surface-section p-6">
      <div style="width: 912px; max-width: 100%; margin: 0 auto">
        <div class="mb-3 flex items-center gap-2">
          <b class="flex-1 text-sm text-textColor1">MOCK · Mehnat ta'tilini uzaytirish (43)</b>
          <n-button size="small" @click="setTheme(appStore.isDark ? 'light' : 'dark')">{{ appStore.isDark ? "Yorug' rejim" : 'Tungi rejim' }}</n-button>
          <n-button size="small" type="primary" secondary @click="each('fill')">Namuna bilan to'ldirish</n-button>
          <n-button size="small" @click="each('check')">Tekshirish</n-button>
        </div>
        <div class="mb-2 flex flex-wrap gap-2">
          <div class="w-[270px]">
            <div class="mb-1 text-xs text-textColor2">Buyruq turi</div>
            <n-select :value="43" :options="[{ value: 43, label: '43 - Mehnat ta\'tilini uzaytirish' }]" />
          </div>
          <div class="min-w-[300px] flex-1">
            <div class="mb-1 flex justify-between text-xs text-textColor2">
              <span>Xodimlar</span><span>{{ ids.length }} / {{ MAX_WORKERS }}</span>
            </div>
            <n-select :value="ids" multiple filterable max-tag-count="responsive" :options="options" placeholder="Xodimlarni tanlang" @update:value="onPick" />
          </div>
        </div>
        <div class="flex flex-col gap-2">
          <ExtendForm
            v-for="(w, i) in workers"
            :key="w.id"
            :ref="(el) => setCard(w.id, el)"
            :worker="w"
            :index="i"
            :many="many"
            @doc="(v) => (docs[w.id] = v)"
            @blocked="(v) => (blocked[w.id] = v)"
            @remove="onRemove(w.id)"
          />
        </div>
        <BasisField v-if="items.length" v-model:value="basis" :standard="standard" />
        <DocPreview :items="items" :wait="wait" :basis="basis ?? standard" />
      </div>
    </div>
  </n-config-provider>
</template>

<style>
  /* Kalendar belgisi bu formada kerak emas */
  .extend-card > div:first-child > button:last-child {
    display: none;
  }
</style>
