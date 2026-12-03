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
    <div class="profile-header">
      <button type="button" class="profile-back" @click="goBack">
        <n-icon :size="18" class="shrink-0">
          <component :is="icons.figArrowLeft" />
        </n-icon>
        {{ $t('content.back') }}
      </button>

      <UISegmentTabs :tabs="tabList" v-model="store.activeTab" variant="elevated" />

      <n-button
        :title="$t('audit.historyBtn')"
        :aria-label="$t('audit.historyBtn')" secondary class="ui-history-btn profile-history" :disabled="!store.workerId" @click="onHistory">
        <template #icon>
          <n-icon><History20Regular /></n-icon>
        </template>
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
  .profile-header {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
    margin: 0 -16px;
    padding: 16px;
    background: var(--app-bg);
  }

  // Tarix tugmasi qator oxirida (boblardan keyin) turadi; balandligi tab yo'lagi bilan bir xil.
  .profile-history {
    margin-left: auto;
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
