<script setup>
  // 43 «Mehnat ta'tilini uzaytirish» — bitta buyruq, bitta xodim.
  import { darkTheme } from 'naive-ui'
  import { useAppStore } from '@/store/modules/index.js'
  import { naiveBreakpoints, naiveIcons } from '@/assets/theme/theme.js'
  import ExtendForm from './ExtendForm.vue'
  import DocPreview from './DocPreview.vue'
  import BasisField from './BasisField.vue'
  import { docDay } from './extendRules.js'
  import { WORKERS } from './data.js'

  const appStore = useAppStore()
  // localStorage'ga yozilmaydi — asosiy ilova sozlamasi o'zgarmaydi.
  const setTheme = (mode) => {
    appStore.themeMode = mode
    appStore.applyTheme()
  }
  setTheme('light')

  const id = ref(1)
  const worker = computed(() => WORKERS.find((w) => w.id === id.value))
  const options = WORKERS.map((w) => ({ value: w.id, label: `${w.name} · ${w.note}` }))
  const card = ref(null)
  const doc = ref(null)
  const blocked = ref(false)
  const basis = ref(null)
  watch(id, () => {
    doc.value = null
    blocked.value = false
    basis.value = null
  }, { flush: 'sync' })
  const standard = computed(() => {
    const v = doc.value
    if (!v) return ''
    const paper = `${v.reason.basis}${v.doc ? ` (№ ${v.doc})` : ''}`
    const order = `${docDay(v.leave.order.date)}dagi ${v.leave.order.number}-sonli ta’til buyrug‘i`
    return `Mehnat kodeksining 229-moddasi, ${paper}, xodimning ${v.letter ? `${docDay(v.letter)}dagi ` : ''}arizasi, ${order}.`
  })
  const wait = computed(() =>
    blocked.value ? "Ustma-ust tushgan kunlar borligi uchun buyruq chiqmaydi" : worker.value.leaves.length ? "Ma'lumotlar to'ldirilgach, buyruq matni shu yerda chiqadi" : "Bu xodimga uzaytirish buyrug'i chiqarilmaydi"
  )
</script>

<template>
  <n-config-provider :breakpoints="naiveBreakpoints" :theme="appStore.isDark ? darkTheme : null" :theme-overrides="appStore.theme" :icons="naiveIcons">
    <div class="min-h-screen bg-surface-section p-6">
      <div style="width: 912px; max-width: 100%; margin: 0 auto">
        <div class="mb-3 flex items-center gap-2">
          <b class="flex-1 text-sm text-textColor1">MOCK · Mehnat ta'tilini uzaytirish (43)</b>
          <n-button size="small" @click="setTheme(appStore.isDark ? 'light' : 'dark')">{{ appStore.isDark ? "Yorug' rejim" : 'Tungi rejim' }}</n-button>
          <n-button size="small" type="primary" secondary :disabled="!worker.fill" @click="card?.fill()">Namuna bilan to'ldirish</n-button>
          <n-button size="small" @click="card?.check()">Tekshirish</n-button>
        </div>
        <div class="mb-2 flex flex-wrap gap-2">
          <div class="w-[270px]">
            <div class="mb-1 text-xs text-textColor2">Buyruq turi</div>
            <n-select :value="43" :options="[{ value: 43, label: '43 - Mehnat ta\'tilini uzaytirish' }]" />
          </div>
          <div class="min-w-[300px] flex-1">
            <div class="mb-1 text-xs text-textColor2">Xodim</div>
            <n-select v-model:value="id" filterable :options="options" placeholder="Xodimni tanlang" />
          </div>
        </div>
        <ExtendForm :key="id" ref="card" :worker="worker" @doc="(v) => (doc = v)" @blocked="(v) => (blocked = v)" />
        <BasisField v-if="doc" v-model:value="basis" :standard="standard" />
        <DocPreview :item="doc" :wait="wait" :basis="basis ?? standard" />
      </div>
    </div>
  </n-config-provider>
</template>
