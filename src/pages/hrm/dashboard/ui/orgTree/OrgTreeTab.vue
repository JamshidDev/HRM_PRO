<script setup>
  // «Tashkilot daraxti» bobi (DAS-22409): Bloklar (Kartalar | To'liq) va Doiralar (Yoyilgan | Oqim | To'liq), qidiruv, orqaga va PDF.
  import { ArrowMaximize20Regular, ArrowMinimize20Regular, Search16Regular } from '@vicons/fluent'
  import icons from '@/assets/icons'
  import { UISegmentTabs } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import { useAccountStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import OrgTreeCards from './OrgTreeCards.vue'
  import OrgTreeFull from './OrgTreeFull.vue'
  import { ancestors, loadOrgTree, normalize } from './treeData.js'

  const { t } = i18n.global
  const accStore = useAccountStore()

  const tree = shallowRef(null)
  const current = shallowRef(null)
  const history = shallowRef([])
  const loading = ref(false)
  const failed = ref(false)
  // Asosiy ko'rinish: bloklar yoki doiralar; har birining o'z ichki tablari bor.
  const shape = ref('boxes')
  const boxMode = ref('cards')
  const circleMode = ref('spread')
  const mode = computed(() => (shape.value === 'circles' ? circleMode.value : boxMode.value))

  const load = async () => {
    loading.value = true
    failed.value = false
    try {
      const result = await loadOrgTree({
        withDepartments: accStore.canView(accStore.pn.hrDepartments),
        rootName: t('dashboardPage.orgTree.allOrgs')
      })
      tree.value = result
      current.value = result?.root ?? null
      history.value = []
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }
  onBeforeMount(load)

  const path = computed(() => (current.value ? ancestors(current.value) : []))

  const go = (n) => {
    if (!n || n === current.value) return
    history.value = [...history.value, current.value]
    current.value = n
  }
  const back = () => {
    if (!history.value.length) return
    current.value = history.value.at(-1)
    history.value = history.value.slice(0, -1)
  }
  // Bir pog'ona tepaga: undan kelingan bo'lsa — oddiy «Orqaga».
  const up = () => (history.value.at(-1) === current.value.p ? back() : go(current.value.p))
  const home = () => {
    history.value = []
    current.value = tree.value.root
  }

  const shapes = computed(() => [
    { id: 'boxes', name: t('dashboardPage.orgTree.boxes') },
    { id: 'circles', name: t('dashboardPage.orgTree.circles') }
  ])
  const boxModes = computed(() => [
    { id: 'cards', name: t('dashboardPage.orgTree.cards') },
    { id: 'full', name: t('dashboardPage.orgTree.full') }
  ])
  const circleModes = computed(() => [
    { id: 'spread', name: t('dashboardPage.orgTree.spread') },
    // Ichi bo'sh tuzilmada oqadigan narsa yo'q; Oqim'ning o'zida ochilgan bo'lsa — tab faol qoladi.
    {
      id: 'flow',
      name: t('dashboardPage.orgTree.flow'),
      disabled: circleMode.value !== 'flow' && !current.value?.ch.length
    },
    { id: 'circles', name: t('dashboardPage.orgTree.full') }
  ])

  // ── Qidiruv ────────────────────────────────────────────────────────────────
  const options = computed(() =>
    (tree.value?.all || []).map((n) => ({ value: n.id, label: n.name, key: normalize(n.name), parent: n.p?.name }))
  )
  const filterOption = (pattern, option) => option.key.includes(normalize(pattern.trim()))
  // Yozilayotgan matnga mos tuzilmalar daraxtning o'zida ham ajralib turadi.
  const query = ref('')
  const marks = computed(() => {
    const q = normalize(query.value.trim())
    if (q.length < 2) return null
    return new Set(toRaw(tree.value).all.filter((n) => normalize(n.name).includes(q)))
  })
  const onSearchPick = (id) => {
    query.value = ''
    go(tree.value.all.find((n) => n.id === id))
  }
  const renderLabel = (o) =>
    h('div', { class: 'min-w-0 py-1 leading-[18px]' }, [
      h('div', { class: 'truncate' }, o.label),
      o.parent ? h('div', { class: 'truncate text-xs text-textColor3' }, o.parent) : null
    ])
  // Ikki qatorli variantlar: virtual ro'yxat sakramasligi uchun balandlik qat'iy.
  const selectTheme = { peers: { InternalSelectMenu: { optionHeightMedium: '48px' } } }

  // ── PDF ────────────────────────────────────────────────────────────────────
  const downloading = ref(false)
  const LEGEND = [
    { color: 'branch', key: 'branch' },
    { color: 'org', key: 'org' },
    { color: 'dept', key: 'dept' }
  ]
  const ICON_LEGEND = [
    { icon: icons.figBuilding, key: 'orgs' },
    { icon: icons.figSitemap, key: 'depts' },
    { icon: icons.figUsers, key: 'workers' }
  ]
  const download = async () => {
    downloading.value = true
    // Fayl ekrandagi ko'rinishda chiqadi: kartalar yoki doiralar.
    const circles = mode.value === 'circles'
    try {
      // pdf-lib faqat tugma bosilganda yuklanadi.
      const { createTreePdf } = await import('./treePdf.js')
      const now = new Date()
      const date = [now.getDate(), now.getMonth() + 1, now.getFullYear()]
        .map((v) => String(v).padStart(2, '0'))
        .join('.')
      const title = t('dashboardPage.tabs.structure')
      const bytes = await createTreePdf({
        root: tree.value.root,
        title: `${title}: ${tree.value.root.name}`,
        date,
        circles,
        legend: [
          ...LEGEND.map((l) => ({ color: l.color, label: t(`dashboardPage.orgTree.${l.key}`) })),
          ...ICON_LEGEND.map((l) => ({ icon: l.key, label: t(`dashboardPage.orgTree.${l.key}`) }))
        ]
      })
      Utils.blobFileDownload(bytes, 'application/pdf', `${title} (${t(`dashboardPage.orgTree.${circles ? 'circles' : 'boxes'}`)}) ${date}.pdf`)
    } catch {
      $Toast.error(t('dashboardPage.orgTree.pdfError'))
    } finally {
      downloading.value = false
    }
  }

  // ── To'liq ekran ───────────────────────────────────────────────────────────
  // Blok `body` ga ko'chadi va brauzer ham to'liq ekranga o'tadi; ochiladigan ro'yxatlar
  // `body` da chiqqani uchun butun sahifa kengaytiriladi, blokning o'zi emas.
  const wide = ref(false)
  const setWide = (v) => {
    wide.value = v
    // Aks holda o'ngda skroll uchun ajratilgan bo'sh joy qoladi.
    document.documentElement.style.scrollbarGutter = v ? 'auto' : ''
    if (v) document.documentElement.requestFullscreen?.().catch(() => {})
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }
  const onFullscreen = () => {
    if (!document.fullscreenElement && wide.value) setWide(false)
  }

  // Esc — to'liq ekrandan chiqish yoki bitta qadam orqaga (matn maydoni yoki ochiq oyna bo'lsa tegmaydi).
  const onKey = (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return
    if (e.target.closest?.('input, textarea, [contenteditable], .n-modal, .n-drawer')) return
    if (wide.value) setWide(false)
    else back()
  }
  const listen = () => {
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFullscreen)
  }
  const unlisten = () => {
    if (wide.value) setWide(false)
    window.removeEventListener('keydown', onKey)
    document.removeEventListener('fullscreenchange', onFullscreen)
  }
  onActivated(listen)
  onDeactivated(unlisten)
  onBeforeUnmount(unlisten)
</script>

<template>
  <div class="h-full">
    <Teleport to="body" :disabled="!wide">
      <div class="org-tree flex h-full min-h-[420px] flex-col gap-3 pb-2" :class="{ 'org-tree--wide': wide }">
        <div v-if="loading" class="flex flex-1 items-center justify-center"><n-spin /></div>

        <div v-else-if="failed" class="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-textColor2">
          {{ $t('dashboardPage.orgTree.loadError') }}
          <n-button size="small" @click="load">{{ $t('content.retry') }}</n-button>
        </div>

        <div v-else-if="!tree" class="flex flex-1 items-center justify-center text-sm text-textColor3">
          {{ $t('dashboardPage.audit.empty') }}
        </div>

        <template v-else>
          <div class="flex flex-wrap items-center gap-3">
            <UISegmentTabs v-model="shape" :tabs="shapes" size="sm" />
            <span class="hidden h-5 w-px sm:block bg-[var(--ot-line)]" aria-hidden="true"></span>
            <UISegmentTabs v-if="shape === 'boxes'" key="boxes" v-model="boxMode" :tabs="boxModes" size="sm" />
            <UISegmentTabs v-else key="circles" v-model="circleMode" :tabs="circleModes" size="sm" />
            <n-button :disabled="!history.length" @click="back">
              <template #icon><component :is="icons.figArrowLeft" /></template>
              {{ $t('dashboardPage.orgTree.back') }}
            </n-button>

            <nav class="org-tree__path" :aria-label="$t('dashboardPage.orgTree.path')">
              <template v-for="(n, i) in path" :key="n.id">
                <button type="button" :title="n.name" @click="i ? go(n) : home()">{{ n.name }}</button>
                <span aria-hidden="true">›</span>
              </template>
              <b :title="current.name">{{ current.name }}</b>
            </nav>

            <div class="org-tree__tools">
              <n-select
                class="org-tree__search min-w-0 flex-1"
                :value="null"
                :options="options"
                :filter="filterOption"
                :render-label="renderLabel"
                :theme-overrides="selectTheme"
                :placeholder="$t('dashboardPage.orgTree.search')"
                filterable
                @search="(v) => (query = v)"
                @update:value="onSearchPick"
                @blur="query = ''"
              >
                <template #arrow><Search16Regular /></template>
              </n-select>
              <n-button
                class="!px-2"
                :title="$t(wide ? 'dashboardPage.orgTree.exitFullscreen' : 'dashboardPage.orgTree.fullscreen')"
                :aria-label="$t(wide ? 'dashboardPage.orgTree.exitFullscreen' : 'dashboardPage.orgTree.fullscreen')"
                @click="setWide(!wide)"
              >
                <template #icon>
                  <component :is="wide ? ArrowMinimize20Regular : ArrowMaximize20Regular" />
                </template>
              </n-button>
            </div>
          </div>

          <div class="min-h-0 flex-1">
            <OrgTreeCards v-if="mode === 'cards'" :tree="tree" :current="current" @pick="go" />
            <OrgTreeFull
              v-else
              :key="mode === 'flow' ? 'spread' : mode"
              :tree="tree"
              :current="current"
              :view="mode"
              :marks="marks"
              @pick="go"
              @close="home"
              @up="up"
            />
          </div>

          <!-- Tugma chapda: o'ng burchakda yordamchi (robot) tugmasi turadi. -->
          <div v-if="mode !== 'cards'" class="flex flex-wrap items-center gap-x-6 gap-y-2">
            <n-button v-if="['full', 'circles'].includes(mode)" type="primary" :loading="downloading || undefined" @click="download">
              <template #icon><component :is="icons.figDownload" /></template>
              {{ $t('dashboardPage.orgTree.download') }}
            </n-button>
            <div class="org-tree__legend">
              <span v-for="l in LEGEND" :key="l.key" :class="`ot-kind-${l.color}`">
                <i></i>{{ $t(`dashboardPage.orgTree.${l.key}`) }}
              </span>
              <span v-for="l in ICON_LEGEND" :key="l.key">
                <component :is="l.icon" class="size-4" />{{ $t(`dashboardPage.orgTree.${l.key}`) }}
              </span>
            </div>
          </div>
        </template>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
  .org-tree--wide {
    position: fixed;
    inset: 0;
    z-index: 1500;
    padding: 12px 16px;
    background: var(--app-bg);
  }
  .org-tree {
    --ot-bg: var(--app-bg);
    --ot-card: var(--fig-block-bg);
    --ot-ink: var(--fig-text-primary);
    --ot-sub: var(--fig-text-secondary);
    --ot-line: #e2e6ec;
    --ot-wire: #b4bfcd;
    --ot-soft: #eaecf0;
    --ot-core: #0b3b82;
    --ot-branch: #5550e5;
    --ot-org: #1570ef;
    --ot-dept: #0e9384;
  }
  :global([data-theme='dark'] .org-tree) {
    --ot-line: #344054;
    --ot-wire: #56647a;
    --ot-soft: #344054;
    --ot-core: #1d4f9e;
    --ot-branch: #a99bff;
    --ot-org: #6cb0f8;
    --ot-dept: #3ccbb5;
  }
  /* Rang tuzilma turini bildiradi; ichki komponentlar `--ot-kind` dan oladi. */
  .org-tree :deep(.ot-kind-root),
  .org-tree :deep(.ot-kind-branch) {
    --ot-kind: var(--ot-branch);
  }
  .org-tree :deep(.ot-kind-org) {
    --ot-kind: var(--ot-org);
  }
  .org-tree :deep(.ot-kind-dept) {
    --ot-kind: var(--ot-dept);
  }

  .org-tree__path {
    display: flex;
    flex: 1 1 200px;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: 14px;
    line-height: 20px;
    color: var(--ot-sub);
  }
  .org-tree__path button,
  .org-tree__path b {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .org-tree__path button {
    flex: 0 1 auto;
    min-width: 32px;
    color: var(--fig-text-brand);
    cursor: pointer;
  }
  .org-tree__path button:hover {
    text-decoration: underline;
  }
  .org-tree__path b {
    flex: 0 1 auto;
    min-width: 60px;
    font-weight: 600;
    color: var(--ot-ink);
  }
  .org-tree__tools {
    display: flex;
    flex: 0 1 344px;
    gap: 12px;
    min-width: 200px;
  }

  .org-tree__legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 20px;
    font-size: 13px;
    line-height: 18px;
    color: var(--ot-sub);
  }
  .org-tree__legend span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .org-tree__legend i {
    width: 12px;
    height: 12px;
    border-radius: 4px;
    background: var(--ot-kind);
  }
</style>
