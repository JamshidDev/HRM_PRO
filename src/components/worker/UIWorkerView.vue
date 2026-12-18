<script setup>
  import TopBar from './ui/shared/TopBar.vue'
  import icons from '@/assets/icons'
  import GeneralInfo from './ui/GeneralInfo.vue'
  import CareerInfo from './ui/CareerInfo.vue'
  import RelativeInfo from './ui/RelativeInfo.vue'
  import MainInfo from './ui/MainInfo.vue'
  import MedList from './ui/MedList.vue'
  import VacationView from './ui/VacationView.vue'
  import IncentiveInfo from './ui/IncentiveInfo.vue'
  import DisciplinaryInfo from './ui/DisciplinaryInfo.vue'
  import ExamInfo from './ui/ExamInfo.vue'
  import i18n from '@/i18n/index.js'
  import { useAccountStore, useComponentStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import Edocument from './ui/Edocument.vue'
  import TurnstileInfo from './ui/TurnstileInfo.vue'

  const store = useComponentStore()
  const accStore = useAccountStore()
  const activeTab = ref(1)
  const previewPanelRef = ref(null)
  const { t } = i18n.global

  watch(activeTab, () => {
    previewPanelRef.value?.scrollTo({ top: 0 })
    nextTick(markStuckHeaders)
  })

  // Skrollda yopishgan bo'lim sarlavhasi (DAS-11664):
  // `is-stuck` — karta tepasi panel tepasidan o'tgan (sarlavha yopishgan YOKI karta oxirida yuqoriga surilmoqda):
  //   ustidagi joy va yumaloq burchaklar ortidagi joy karta rangi bilan yopiladi — ostidagi ma'lumot ko'rinmaydi;
  // `is-pinned` — aynan STICKY_TOP da turibdi: ostida xira o'tish (surilayotganda emas — aks holda xira o'tish
  //   kartalar orasidagi bo'shliqqa tushardi).
  // STICKY_TOP = kartaning `p-1` chekinishi (4px): tinch holatda birinchi karta sarlavhasi ham boshqalari kabi
  // 4px da turadi (8px bo'lganda birinchisi 4px pastga surilib, ustki qismi qalinroq ko'rinardi).
  const STICKY_TOP = 4
  const markStuckHeaders = () => {
    const panel = previewPanelRef.value
    if (!panel) return
    const panelTop = panel.getBoundingClientRect().top
    panel.querySelectorAll('.section-header-top').forEach((el) => {
      const card = el.parentElement.getBoundingClientRect()
      const head = el.getBoundingClientRect()
      const cardTop = card.top
      // Faqat aynan 8px da turganda: karta oxirida sarlavha yuqoriga surib chiqarilayotganda
      // emas — aks holda ostidagi xira o'tish kartalar orasidagi bo'shliqqa tushardi.
      const stuck = cardTop < panelTop
      // Karta oxiri: sarlavha ostida kartadan 24px dan kam qoldi — sarlavha pastki burchaklari ham yumaloq
      // (kartaning yumaloq pastidan to'rtburchak bo'lib chiqib turmasin), xira o'tish ham yo'q (keyingi kartaga tushardi)
      const ending = stuck && card.bottom - head.bottom < 24
      const pinned = stuck && !ending && Math.abs(head.top - panelTop - STICKY_TOP) <= 1
      el.classList.toggle('is-stuck', stuck)
      el.classList.toggle('is-pinned', pinned)
      el.classList.toggle('is-ending', ending)
    })
  }
  const onPanelScroll = () => {
    store.panelVisible = false
    markStuckHeaders()
  }

  const tabList = computed(() => [
    { name: t('workerView.tabs.general'), id: 1, icon: icons.menuIcon },
    { name: t('workerView.tabs.career'), id: 2, icon: icons.positionIcon },
    { name: t('workerView.tabs.relative'), id: 3, icon: icons.usersIcon },
    { name: t('workerView.tabs.med'), id: 4, icon: icons.monitorHeartRate },
    { name: t('workerView.tabs.vacation'), id: 5, icon: icons.calendarIcon },
    { name: t('workerView.tabs.incentive'), id: 6, icon: icons.awardIcon },
    { name: t('workerView.tabs.punishment'), id: 7, icon: icons.punishmentIcon },
    { name: t('workerView.tabs.exams'), id: 8, icon: icons.examIcon },
    { name: t('workerView.tabs.e_documents'), id: 9, icon: icons.jshirIcon },
    // Turniket bo'limi API'si alohida ruxsat talab qiladi — ruxsatsizga ko'rsatilmaydi.
    ...(accStore.canView(accStore.pn.turnstileHikCentralEventsRead)
      ? [{ name: t('workerView.tabs.turnstile'), id: 10, icon: icons.turnstileIcon }]
      : [])
  ])

  const openPreview = (id) => {
    store.previewVisible = true
    activeTab.value = 1
    store._workerPreview(id)
    nextTick(() => previewPanelRef.value?.scrollTo({ top: 0 }))
  }

  const onDownload = (fullDates = false) => {
    store._workerResume(Utils.combineFullName(store.workerPreview?.worker), fullDates)
  }

  const onDownloadT2 = () => {
    store._workerT2(`T-2 ${Utils.combineFullName(store.workerPreview?.worker)}`)
  }

  defineExpose({
    openPreview
  })
</script>

<template>
  <n-modal v-model:show="store.previewVisible" draggable style="width: 100%; height: 96vh">
    <div
      class="ui-preview-window w-full h-full grid grid-cols-12 max-w-[1400px] bg-surface-ground rounded-3xl overflow-hidden"
    >
      <n-spin :show="store.previewLoading" class="preview-spin col-span-12 overflow-hidden">
        <div
          class="preview-content flex flex-col gap-4 w-full h-full p-4"
          :class="[store.panelVisible && 'preview-panel-active']"
          @scroll="store.panelVisible = false"
        >
          <div class="shrink-0 bg-(--table-header) -mx-4 -mt-4 px-4 pt-4 rounded-t-3xl">
            <TopBar
              :title="$t('workerView.header.title')"
              :resume-loading="store.resumeLoading"
              :t2-loading="store.t2Loading"
              @close="store.previewVisible = false"
              @download="onDownload"
              @download-t2="onDownloadT2"
            />
          </div>

          <MainInfo class="shrink-0" />

          <div class="preview-body flex w-full flex-1 min-h-0 gap-4">
            <!-- Oq fon — skroll ichidagi alohida yumaloq kartada: scrollbar uning yonida (sahifa fonida)
                 turadi va kartaning o'ng burchaklarini kesmaydi. Scrollbar o'zi o'zgarmagan. -->
            <div class="preview-menu self-start max-h-full flex flex-col rounded-3xl z-10 overflow-hidden">
              <div class="min-h-0 overflow-y-auto">
                <div class="bg-surface-section rounded-3xl p-1">
                  <div
                    class="sidebar-title-box text-primary text-md font-semibold rounded-t-3xl px-1 text-center py-2 mb-2"
                  >
                    {{ $t('workerView.sidebar.title') }}
                  </div>
                  <template v-if="store.workerPreview">
                    <div
                      v-for="item in tabList"
                      :key="item.id"
                      class="flex items-center gap-3 px-2 py-2 mb-1 rounded-xl cursor-pointer transition-colors"
                      :class="
                        activeTab === item.id
                          ? 'bg-primary text-white font-semibold'
                          : 'text-textColor2 hover:bg-surface-ground'
                      "
                      @click="
                        () => {
                          activeTab = item.id
                          store.panelVisible = false
                        }
                      "
                    >
                      <span
                        class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                        :class="activeTab === item.id ? 'bg-white/20' : ''"
                      >
                        <n-icon size="16" :color="activeTab === item.id ? '#ffffff' : undefined">
                          <component :is="item.icon" />
                        </n-icon>
                      </span>
                      <span class="text-sm font-medium truncate">{{ item.name }}</span>
                    </div>
                  </template>
                </div>
              </div>
            </div>

            <div
              ref="previewPanelRef"
              class="preview-panel overflow-x-hidden overflow-y-auto relative flex-1 pb-4"
              @scroll="onPanelScroll"
            >
              <Transition name="tab-fade" mode="out-in">
                <div :key="activeTab">
                  <GeneralInfo v-if="activeTab === 1" />
                  <CareerInfo v-else-if="activeTab === 2" />
                  <RelativeInfo v-else-if="activeTab === 3" />
                  <MedList v-else-if="activeTab === 4" />
                  <VacationView v-else-if="activeTab === 5" />
                  <IncentiveInfo v-else-if="activeTab === 6" />
                  <DisciplinaryInfo v-else-if="activeTab === 7" />
                  <ExamInfo v-else-if="activeTab === 8" />
                  <Edocument v-else-if="activeTab === 9" />
                  <TurnstileInfo v-else-if="activeTab === 10" />
                </div>
              </Transition>
            </div>
          </div>
          <div @click="() => (store.panelVisible = false)" class="preview-overall"></div>
        </div>
      </n-spin>
    </div>
  </n-modal>
</template>

<style lang="scss">
  .tab-fade-enter-active,
  .tab-fade-leave-active {
    transition:
      opacity 0.18s ease,
      transform 0.18s ease;
  }
  .tab-fade-enter-from,
  .tab-fade-leave-to {
    opacity: 0;
    transform: translateY(6px);
  }

  .preview-content {
    background: var(--surface-ground);
  }

  // SectionHeader.vue dagi .section-header-bar bilan bir xil fon
  .sidebar-title-box {
    background-color: #eff8ff;
  }

  [data-theme='dark'] .sidebar-title-box {
    background-color: var(--table-header);
  }

  .ui-preview-window {
    .preview-content {
      position: relative;
    }
    .preview-menu {
      width: 260px;
      flex-shrink: 0;
      transition: all 0.3s ease-out;
    }
  }

  .preview-panel {
    .section-header {
      overflow: visible;
    }
    /* Skrollda bo'lim sarlavhasi yopishadi — tepada kartaning `p-1` chekinishi (4px) qoladi (DAS-11664).
       `is-stuck` (skriptdan): ustidagi joy VA yumaloq (20px) burchaklar ortidagi joy karta rangi bilan
       yopiladi — ostidan skroll qilinayotgan ma'lumot hech qayerdan ko'rinmaydi. `is-pinned`: ostida
       ma'lumot keskin kesilmay, xira bo'lib yo'qoladi. `-4px` — kartaning `p-1` ichki chekinishi. */
    .section-header-top {
      --cover: #fff;
      /* Panel foni (oyna `bg-surface-ground`) — karta tashqarisidagi burchak joyi */
      --panel-bg: var(--surface-ground);
      position: sticky;
      top: 4px;
      z-index: 5;

      &.is-stuck::before,
      &.is-pinned::after {
        content: '';
        position: absolute;
        left: -4px;
        right: -4px;
        pointer-events: none;
      }
      /* Ustidagi 12px to'liq + burchak bo'laklari (24×32). Burchakda ikki doira bir markazli: radius 20 ichi
         (sarlavha) shaffof, 20–24 oralig'i karta rangi (kartaning `p-1` hoshiyasi), 24 dan tashqarisi panel foni —
         yopishgan sarlavha ustida karta tashqi burchagi ham yumaloq ko'rinadi (to'rtburchak emas). */
      &.is-stuck::before {
        top: -12px;
        height: 32px;
        background:
          radial-gradient(
              circle at 24px 32px,
              transparent 19.5px,
              var(--cover) 20px,
              var(--cover) 23.5px,
              var(--panel-bg) 24px
            )
            left top / 24px 100% no-repeat,
          radial-gradient(
              circle at 0 32px,
              transparent 19.5px,
              var(--cover) 20px,
              var(--cover) 23.5px,
              var(--panel-bg) 24px
            )
            right top / 24px 100% no-repeat,
          linear-gradient(var(--panel-bg), var(--panel-bg)) top / 100% 8px no-repeat,
          linear-gradient(var(--cover), var(--cover)) top / 100% 12px no-repeat;
      }
      &.is-ending {
        border-radius: 20px;
      }
      &.is-pinned::after {
        top: 100%;
        height: 14px;
        background: linear-gradient(var(--cover), transparent);
      }
    }
  }

  [data-theme='dark'] .preview-panel .section-header-top {
    --cover: var(--surface-section);
  }

  /* Tailwind `md` (768px) bilan bir xil chegara — ilgari 769px edi va 768px'da
     TopBar'dagi `md:hidden!` tugmasi yo'qolib, panel esa hamon off-canvas qolardi. */
  @media only screen and (max-width: 767.98px) {
    .ui-preview-window {
      .preview-content {
        overflow-y: auto;
      }
      .preview-body {
        flex: none;
        min-height: 0;
      }
      .preview-menu {
        width: 260px;
        position: absolute;
        left: -270px;
        bottom: 0;
        top: 0;
      }
      .preview-overall {
        display: none;
      }
    }

    .preview-panel-active {
      .preview-menu {
        left: 0;
      }
      .preview-overall {
        display: flex;
        width: 100%;
        height: 100%;
        position: absolute;
        left: 0;
        bottom: 0;
        top: 0;
        right: 0;
        z-index: 9;
        background: rgba(2, 11, 28, 0.32);
      }
    }
  }
</style>
