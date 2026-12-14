<script setup>
  import { useAccountStore } from '@/store/modules/app/accountStore.js'
  import SectionHeader from '@/components/worker/ui/shared/SectionHeader.vue'
  import { UIChip, UISegmentTabs } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import UserIcon from '@/assets/icons/user.svg'
  import OrdersIcon from '@/assets/icons/Orders.svg'
  import TelegramIcon from '@/assets/icons/telegram.svg'
  import RingIcon from '@/assets/icons/ring.svg'
  import FileEditIcon from '@/assets/icons/fileEdit.svg'
  import LockIcon from '@/assets/icons/lock.svg'
  import ShieldIcon from '@/assets/icons/figKey.svg'

  import AccountInfo from './AccountInfo.vue'
  import OrgForm from './OrgForm.vue'
  import SocialLink from './SocialLink.vue'
  import PasswordForm from './PasswordForm.vue'
  import Notifications from './Notifications.vue'
  import MySalary from './MySalary.vue'
  import SecurityPage from './SecurityPage.vue'
  import LoginActivity from './LoginActivity.vue'
  import MySignatures from './MySignatures.vue'
  import OrganizationInfo from './OrganizationInfo.vue'
  import BriefcaseIcon from '@/assets/icons/figBriefcase.svg'
  import CalendarDaysIcon from '@/assets/icons/calendarDaysIcon.svg'
  import icons from '@/assets/icons'
  // HR ko'rish oynasi (UIWorkerView) bo'limlari — kabinetda AYNAN shu ko'rinish (foydalanuvchilar so'rovi)
  import GeneralInfo from '@/components/worker/ui/GeneralInfo.vue'
  import CareerInfo from '@/components/worker/ui/CareerInfo.vue'
  import RelativeInfo from '@/components/worker/ui/RelativeInfo.vue'
  import MedList from '@/components/worker/ui/MedList.vue'
  import VacationView from '@/components/worker/ui/VacationView.vue'
  import IncentiveInfo from '@/components/worker/ui/IncentiveInfo.vue'
  import DisciplinaryInfo from '@/components/worker/ui/DisciplinaryInfo.vue'
  import ExamInfo from '@/components/worker/ui/ExamInfo.vue'
  import Edocument from '@/components/worker/ui/Edocument.vue'
  import TurnstileInfo from '@/components/worker/ui/TurnstileInfo.vue'
  import { useMyWorkerCard } from './useMyWorkerCard.js'

  const { t } = i18n.global
  const store = useAccountStore()

  // Buyruq blankasi ma'lumotlari alohida tab — u faqat tegishli ruxsat bo'lganda
  // ko'rinadi (ilgari "Hisob ma'lumotlar" tabining ichida shu shart bilan turardi).
  const canEditCommandBlank = computed(() =>
    store.checkPermission(store.pn.hrCommandsBlank)
  )

  // «Korxona ma'lumotlari» — rol orqali yoqiladi (Rollar > Profil bo'limlari).
  const canSeeOrgInfo = computed(() => store.checkPermission(store.pn.profileOrganizationInfo))

  // Faollik xaritasi — rol orqali yoqiladi (Rollar > Profil bo'limlari > Faollik).
  const canSeeActivity = computed(() => store.checkPermission(store.pn.profileActivity))

  // 1-guruh «Shaxsiy kartochka» — HR oynasidagi bo'limlar, o'sha tartibda. Id'lar `card-N`
  // (hisob tablari raqamli `store.tabs` bilan to'qnashmasin).
  const card = useMyWorkerCard()

  const cardTabs = computed(() =>
    card.ready.value || card.loading.value
      ? [
          { id: 'card-1', name: t('workerView.tabs.general'), icon: icons.menuIcon, view: GeneralInfo },
          { id: 'card-2', name: t('workerView.tabs.career'), icon: icons.positionIcon, view: CareerInfo },
          { id: 'card-3', name: t('workerView.tabs.relative'), icon: icons.usersIcon, view: RelativeInfo },
          { id: 'card-4', name: t('workerView.tabs.med'), icon: icons.monitorHeartRate, view: MedList },
          { id: 'card-5', name: t('workerView.tabs.vacation'), icon: icons.calendarIcon, view: VacationView },
          { id: 'card-6', name: t('workerView.tabs.incentive'), icon: icons.awardIcon, view: IncentiveInfo },
          { id: 'card-7', name: t('workerView.tabs.punishment'), icon: icons.punishmentIcon, view: DisciplinaryInfo },
          { id: 'card-8', name: t('workerView.tabs.exams'), icon: icons.examIcon, view: ExamInfo },
          { id: 'card-9', name: t('workerView.tabs.e_documents'), icon: icons.jshirIcon, view: Edocument },
          // Oynadagi kabi: turniket API'si alohida ruxsat talab qiladi
          store.canView(store.pn.turnstileHikCentralEventsRead)
            ? { id: 'card-10', name: t('workerView.tabs.turnstile'), icon: icons.turnstileIcon, view: TurnstileInfo }
            : null
        ].filter(Boolean)
      : []
  )

  // 2-guruh «Hisob va sozlamalar» — kabinetning o'z bo'limlari (oynada yo'q).
  // Tartib: hisob → ish haqi → imzolar → bildirishnoma → telegram → xavfsizlik → faollik → korxona/buyruq (ruxsat bilan).
  const accountTabs = computed(() =>
    [
      { id: store.tabs[0], name: t('profilePage.tabs.profileInfo'), icon: UserIcon },
      { id: store.tabs[3], name: t('salary1c.mySalary'), icon: FileEditIcon },
      { id: store.tabs[8], name: t('profilePage.tabs.signatures'), icon: FileEditIcon },
      { id: store.tabs[1], name: t('profilePage.tabs.notification'), icon: RingIcon },
      { id: store.tabs[4], name: t('profilePage.tabs.social.title'), icon: TelegramIcon },
      { id: store.tabs[5], name: t('profilePage.tabs.secure'), icon: ShieldIcon },
      canSeeActivity.value
        ? { id: store.tabs[7], name: t('profilePage.tabs.activity'), icon: CalendarDaysIcon }
        : null,
      canSeeOrgInfo.value
        ? { id: store.tabs[9], name: t('profilePage.orgInfo.title'), icon: BriefcaseIcon }
        : null,
      canEditCommandBlank.value
        ? { id: store.tabs[2], name: t('profilePage.tabs.command'), icon: OrdersIcon }
        : null
    ].filter(Boolean)
  )

  // Asosiy tablar = 2 guruh; tanlangan guruhning bo'limlari ostidagi ikkinchi qator tablarda.
  const groups = computed(() =>
    [
      cardTabs.value.length
        ? { key: 'card', title: t('profilePage.sidebar.cardGroup'), icon: icons.menuIcon, items: cardTabs.value }
        : null,
      { key: 'account', title: t('profilePage.sidebar.accountGroup'), icon: UserIcon, items: accountTabs.value }
    ].filter(Boolean)
  )

  // Guruh faol tabdan kelib chiqadi; guruh almashsa — uning birinchi tabi ochiladi.
  const activeGroup = computed({
    get: () => (String(store.activeTab).startsWith('card-') ? 'card' : 'account'),
    set: (key) => {
      const g = groups.value.find((v) => v.key === key)
      if (g && key !== activeGroup.value) store.activeTab = g.items[0]?.id
    }
  })
  const mainTabs = computed(() => groups.value.map(({ key, title, icon }) => ({ id: key, name: title, icon })))
  const topTabs = computed(
    () => groups.value.find((g) => g.key === activeGroup.value)?.items.map(({ id, name }) => ({ id, name })) ?? []
  )

  const activeCardTab = computed(() => cardTabs.value.find((v) => v.id === store.activeTab) ?? null)

  // Kirishda: parol muddati o'tgan / almashtirish shart bo'lsa — hisob tabi, aks holda shaxsiy kartochka.
  // Kartochka topilmasa (ruxsat / backend yo'q) — hisob tabiga qaytadi.
  const pickStartTab = () => {
    store.activeTab = store.passwordExpired ? store.tabs[0] : 'card-1'
  }
  watch(
    () => [card.loading.value, card.ready.value],
    ([busy, ok]) => {
      if (!busy && !ok && String(store.activeTab).startsWith('card-')) store.activeTab = store.tabs[0]
    }
  )

  watch(
    () => store.account?.worker?.id,
    (id) => id && card.load(),
    { immediate: true }
  )

  onMounted(pickStartTab)

  // Tab almashganda yangi bo'lim boshidan ochilsin (oynadagi kabi): sahifa pastga surilgan bo'lsa,
  // oyna tepasiga qaytariladi. Tepada turgan bo'lsa — hech narsa qilinmaydi (sakrash bo'lmasin).
  const windowRef = ref(null)
  watch(
    () => store.activeTab,
    () => {
      const el = windowRef.value
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
    }
  )
</script>

<template>
  <!-- Oyna foni (surface-ground) ustida oq kartalar. Tepada asosiy tablar (guruh), ostida guruh bo'limlari. -->
  <div ref="windowRef" class="profile-window w-full rounded-3xl p-4">
    <div class="w-full flex flex-col gap-4">
      <!-- Tablar skrollda tepada yopishib turadi -->
      <div class="profile-tabs sticky top-0 z-10 -mt-4 pt-4 pb-1 flex flex-col gap-3">
        <UISegmentTabs v-if="mainTabs.length > 1" v-model="activeGroup" :tabs="mainTabs" variant="elevated" size="lg" />
        <UISegmentTabs v-model="store.activeTab" :tabs="topTabs" variant="elevated" />
      </div>

      <Transition name="tab-fade" mode="out-in">
        <div :key="store.activeTab">
          <template v-if="activeCardTab">
            <n-skeleton v-if="!card.ready.value" height="320px" class="rounded-3xl!" />
            <component :is="activeCardTab.view" v-else />
          </template>

          <div v-else-if="store.activeTab === store.tabs[0]">
            <AccountInfo class="mb-4" />

            <SectionHeader
              :title="
                store.mustChangePassword
                  ? $t('passwordForm.mustChangeTitle')
                  : $t('passwordForm.changeTitle')
              "
              :icon="LockIcon"
              large
            >
              <template v-if="store.mustChangePassword" #title-suffix>
                <UIChip tone="warning">{{ $t('passwordForm.required') }}</UIChip>
              </template>
              <PasswordForm />
            </SectionHeader>
          </div>

          <SectionHeader
            v-else-if="store.activeTab === store.tabs[2] && canEditCommandBlank"
            :title="$t('profilePage.org.title')"
            :icon="FileEditIcon"
            large
          >
            <OrgForm />
          </SectionHeader>

          <SocialLink v-else-if="store.activeTab === store.tabs[4]" />

          <Notifications v-else-if="store.activeTab === store.tabs[1]" />

          <MySalary v-else-if="store.activeTab === store.tabs[3]" />

          <SecurityPage v-else-if="store.activeTab === store.tabs[5]" />

          <LoginActivity v-else-if="store.activeTab === store.tabs[7] && canSeeActivity" />

          <MySignatures v-else-if="store.activeTab === store.tabs[8]" />

          <OrganizationInfo v-else-if="store.activeTab === store.tabs[9] && canSeeOrgInfo" />
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
  .profile-window {
    background: var(--surface-ground);
  }
  /* Yopishgan tab qatori ostidan kartalar ko'rinmasin — oyna foni bilan yopiladi */
  .profile-tabs {
    background: var(--surface-ground);
  }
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
</style>
