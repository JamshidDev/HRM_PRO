<script setup>
  import { useRoute, useRouter } from 'vue-router'
  import Tabs from './ui/Tabs.vue'
  import { UISegmentTabs } from '@/components/index.js'
  import { useWorkerProfileStore, useComponentStore } from '@/store/modules/index.js'
  import icons from '@/assets/icons'
  import { History20Regular } from '@vicons/fluent'
  import { AppPaths } from '@/utils/index.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const route = useRoute()
  const router = useRouter()
  const store = useWorkerProfileStore()
  const componentStore = useComponentStore()

  // Figma "Status Toggle" (node 2584:199893) — har bobning o'z ikonkasi bor
  const tabIcons = {
    personal: icons.figUserAlt,
    career: icons.figBriefcase,
    education: icons.figGraduationHat,
    relative: icons.figUsers,
    others: icons.figDotsHorizontal,
    documents: icons.figFile
  }

  const tabList = computed(() =>
    store.tabs.map((item) => ({
      id: item.id,
      name: t(item.name),
      icon: tabIcons[item.key]
    }))
  )

  const goBack = () => router.back()

  // Sarlavhada tablar sig'masa (tor ekran yoki ochiq menyu) ular select'ga aylanadi.
  const TABS_MIN_WIDTH = 1000
  const headerRef = ref(null)
  const isMobile = ref(false)
  let headerRo = null
  onMounted(() => {
    headerRo = new ResizeObserver(([e]) => (isMobile.value = e.contentRect.width < TABS_MIN_WIDTH))
    headerRo.observe(headerRef.value)
  })
  onBeforeUnmount(() => headerRo?.disconnect())
  const tabOptions = computed(() => tabList.value.map((x) => ({ label: x.name, value: x.id })))

  // [↺ Tarix] — AYNAN shu xodim bo'yicha o'zgarishlar tarixi: shaxsiy ma'lumot,
  // pasport, telefon, rasm, qarindoshlar, parol va rollar — hammasi bitta
  // lentada (backendda barcha jadvallarda `trigger_id` = xodim id).
  // `store.workerId` profil yuklangach to'ladi, shu sababli tugma shu paytgacha
  // o'chirilgan turadi.
  // Tarixga ish faoliyati va ta'lim o'zgarishlari ham tushadi (trigger_id = xodim id).
  const onHistory = () => {
    if (!store.workerId) return
    router.push({
      path: AppPaths.Audit,
      query: { trigger_name: 'hr.workers', trigger_id: store.workerId }
    })
  }

  // Boblar lazy mount bo'lgani uchun xodim ma'lumoti sahifa darajasida yuklanadi —
  // aks holda 1-bobga kirmasdan 2-bobga o'tilganda lavozim ro'yxati bo'sh qolardi.
  onMounted(() => {
    store.anotherProfile = null
    store.isExistAccount = false
    store.photos = []
    store.activeTab = 1

    store.elementId = route.query.id
    store._index()
    store._indexPassport()
    store._indexForeignPassport()
    componentStore._enums()
    componentStore._nationality()
  })
</script>

<template>
  <div class="profile-page flex flex-col gap-5">
    <!-- Orqaga va boblar bitta qatorda; skroll paytida tepada yopishib turadi -->
    <div ref="headerRef" class="profile-header">
      <button type="button" class="profile-back" :aria-label="$t('content.back')" @click="goBack">
        <n-icon :size="18" class="shrink-0">
          <component :is="icons.figArrowLeft" />
        </n-icon>
        <span class="max-md:hidden">{{ $t('content.back') }}</span>
      </button>

      <n-select
        v-if="isMobile"
        v-model:value="store.activeTab"
        :options="tabOptions"
        :consistent-menu-width="false"
        class="profile-tab-select"
      />
      <UISegmentTabs v-else v-model="store.activeTab" :tabs="tabList" class="profile-tabs" />

      <n-button
        secondary
        class="profile-history"
        :title="$t('audit.historyBtn')"
        :aria-label="$t('audit.historyBtn')"
        :disabled="!store.workerId"
        @click="onHistory"
      >
        <template #icon>
          <n-icon><History20Regular /></n-icon>
        </template>
        <span class="max-md:hidden">{{ $t('audit.historyBtn') }}</span>
      </n-button>
    </div>

    <Tabs />
  </div>
</template>

<style lang="scss" scoped>
  // Maketda tana 16px chetdan turadi. Fon = ilova foni (`--app-bg`), sidebar ustuni va boshqa sahifalar bilan
  // bir xil — ilgari `--surface-ground` (kulrang) edi, sidebar atrofi oq qolib, chegara ko'rinib turardi.
  // Tepa padding sarlavha panelining o'zida — u chetdan chetgacha yopishib turadi.
  // `flex: 1 0 auto` — kontent qisqa boblarda (Qo'shimcha) fon ekran tubigacha
  // yetadi, aks holda pastida boshqa rangli bo'sh maydon qolardi.
  // Pastki 88px — o'ng pastdagi suzuvchi chat-bot tugmasi oxirgi qatordagi
  // amallar (⋮, Qo'shish) ustini yopib qo'ymasligi uchun.
  .profile-page {
    flex: 1 0 auto;
    width: 100%;
    // Pastki joy AI tugmasidan (64px, pastdan 80px yuqorida → 144px) baland bo'lsin —
    // oxirgi blokning «Saqlash» tugmasi uning ostida qolmasin (QA-20)
    padding: 0 16px 160px;
    background: var(--app-bg);
  }

  // Manfiy margin sahifa gorizontal paddingini qoplaydi, shunda yopishgan panel
  // ostidan skroll qilinayotgan kartalarning chetlari ko'rinib qolmaydi.
  // Banner (--career-bar-h) ko'rinsa sarlavha uning ostiga suriladi; o'ngda AI-bot tugmasi uchun joy.
  .profile-header {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 0 -16px;
    padding: calc(12px + var(--career-bar-h, 0px)) 96px 12px 16px;
    background: var(--app-bg);
    transition: padding-top 0.2s ease;
  }

  .profile-tabs {
    min-width: 0;
  }

  .profile-tab-select {
    flex: 1;
    min-width: 0;
    max-width: 320px;
  }

  // Tarix tugmasi qator oxirida; balandligi tab yo'lagi bilan bir xil.
  .profile-history {
    margin-left: auto;
    height: 36px;
    flex-shrink: 0;
  }

  @media (max-width: 767px) {
    .profile-header {
      padding-right: 84px;
      gap: 8px;
    }

    .profile-back {
      width: 36px;
      padding: 0;
    }
  }

  .profile-back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 36px;
    padding: 0 16px 0 12px;
    border: none;
    border-radius: 10px;
    background: var(--fig-bg-tertiary);
    color: var(--fig-text-secondary);
    font-size: 14px;
    font-weight: 500;
    line-height: 18px;
    cursor: pointer;
    transition: color 0.15s ease;

    &:hover {
      color: var(--fig-text-primary);
    }
  }
</style>
