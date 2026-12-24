<script setup>
import LangDropdown from '@/components/general/LangDropdown.vue'
import { UIThemeSwitch } from '@/components/index.js'
import { useAppSetting } from '@/utils/index.js'
import {
  useAppStore,
  useLoginNewStore,
  useQrLoginStore,
  useResetPasswordStore,
  useSocketStore
} from '@/store/modules/index.js'
import i18n from '@/i18n/index.js'
import LoginForm from './ui/LoginForm.vue'
import EriForm from './ui/EriForm.vue'
import QrForm from './ui/QrForm.vue'
import TwoFactorForm from './ui/TwoFactorForm.vue'
import ResetForm from './ui/ResetForm.vue'
import ExpiredForm from './ui/ExpiredForm.vue'
import StoreLinks from './ui/StoreLinks.vue'
import { Key24Regular, QrCode24Regular, Signature24Regular } from '@vicons/fluent'
import FlipLogo from '@/components/effects/FlipLogo.vue'
import SeasonEffect from './ui/SeasonEffect.vue'
import OfferModal from '@/components/OfferModal.vue'
import SsoRedirectOverlay from './ui/SsoRedirectOverlay.vue'
import AppChooser from './ui/AppChooser.vue'
import SnowFall from '@/components/effects/SnowFall.vue'
import SnowCap from '@/components/effects/SnowCap.vue'
import { useRoute } from 'vue-router'
import loginPatternUrl from '@/assets/images/svg/login-pattern.png?url'
import loginPatternBottomUrl from '@/assets/images/svg/pattern-bottom.png?url'
// Yangi yil 2027 banneri (oldingi: content/banner.png)
import banner from '@/assets/images/home/banner-new-year.webp?url'
import BannerFireworks from '@/components/effects/BannerFireworks.vue'


const appStore = useAppStore()
const loginStore = useLoginNewStore()
const resetStore = useResetPasswordStore()
const qrStore = useQrLoginStore()
const route = useRoute()

// Tashqi tizim «HRM orqali kirish» bilan yuborgan bo'lsa — login'dan keyin o'sha tizimga qaytamiz.
loginStore._loadSsoClient(route.query.client_id)
if (route.query.client_id) loginStore._checkSsoSession()

// HRM'ga allaqachon kirilgan bo'lsa — qayta login yo'q, darhol tizimga yo'naltiriladi.
watch(
  () => [loginStore.sso, loginStore.ssoSession],
  ([sso, session]) => {
    if (sso && session && !loginStore.ssoRedirect) loginStore._ssoContinueSession()
  }
)

const isPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
const appChooserDismissed = ref(false)
const ssoChecking = computed(
  () =>
    !!route.query.client_id &&
    (loginStore.ssoSessionChecking || (isPhone && loginStore.ssoLoading) || (!!loginStore.ssoSession && !!loginStore.sso))
)
const showAppChooser = computed(() => isPhone && !!loginStore.sso && !appChooserDismissed.value)

// Faqat lokal dev: `/login?sso_preview` — SSO yo'naltirish oynasini soxta ma'lumot bilan ko'rsatadi (UI ustida ishlash uchun).
if (import.meta.env.DEV && route.query.sso_preview !== undefined) {
  loginStore.ssoRedirect = {
    name: route.query.sso_preview || 'KPI-Application-Ismoil',
    url: 'https://kpi.das-uty.uz/',
    preview: true
  }
}

const steps = { login: 'login', twofa: 'twofa', reset: 'reset', expired: 'expired' }
const step = ref(steps.login)

// Kirish usullari — login qadamida tab sifatida ko'rsatiladi.
// ERI faqat `signatureLogin` yoqilgan bo'lsa chiqadi (E-IMZO plagini kerak).
const tabs = { password: 'password', eri: 'eri', qr: 'qr' }
const tab = ref(tabs.password)
const tabList = computed(() =>
  [
    { key: tabs.password, icon: Key24Regular, label: i18n.global.t('loginPage.tabs.password') },
    appStore.appConfig.signatureLogin
      ? { key: tabs.eri, icon: Signature24Regular, label: i18n.global.t('loginPage.tabs.eri') }
      : null,
    { key: tabs.qr, icon: QrCode24Regular, label: i18n.global.t('loginPage.tabs.qr') }
  ].filter(Boolean)
)

// QR sessiyasi = socket ulanishi: tab ochilganda ulanadi, chiqilganda uziladi
// (server ham sessiyani bekor qiladi), qaytib kelinganda yangi kod so'raladi.
//
// ⚠️ Sessiya egasi FAQAT shu yer — `QrForm`ning mount/unmount hooklari EMAS.
// Sabab: tab animatsiyasi (`out-in`) chiqayotgan komponentni ~180ms ushlab turadi;
// agar unmount'da `close()` chaqirilsa, tez ketma-ket bosishda u ALLAQACHON
// ochilgan yangi sessiyani yopib yuborardi (race).
watch(tab, (value) => {
  if (value === tabs.qr) qrStore.open()
  else qrStore.close()
})

watch(step, (value) => {
  if (value !== steps.login) qrStore.close()
})

// Rol uchun parol yopilgan — E-IMZO tabi ochiladi va sabab ko'rsatiladi.
const hasEri = computed(() => tabList.value.some((t) => t.key === tabs.eri))
const eimzoNotice = computed(
  () =>
    !!loginStore.eimzoRequiredMessage &&
    (tab.value === tabs.eri || (tab.value === tabs.password && !hasEri.value))
)
watch(
  () => loginStore.eimzoRequiredMessage,
  (msg) => {
    if (msg && hasEri.value) tab.value = tabs.eri
  }
)

// --- Karta balandligini qotirish (barcha ekran o'lchamlarida) ---
// O'lchov ASOSIY (Login) tabdan olinadi va `viewport`ga `min-height` bo'lib
// qo'llanadi — shunda ERI/QR/2FA/parol tiklash ekranlarida karta sakramaydi.
// Qattiq raqam (masalan `420px`) YARAMAYDI: mobil va desktopda login formasi
// turli balandlikda (mobil'da qo'shimcha "Ilovani yuklab oling" bloki bor),
// shuning uchun jonli o'lchanadi.
const paneRef = ref(null)
const baseHeight = ref(0)

const measureBase = async () => {
  if (tab.value !== tabs.password || step.value !== steps.login) return
  await nextTick()
  const h = paneRef.value?.offsetHeight ?? 0
  if (h) baseHeight.value = h
}

// Captcha, shrift yoki oyna o'lchami o'zgarsa — darhol qayta o'lchanadi.
const paneObserver = new ResizeObserver(() => measureBase())
watch(paneRef, (el, old) => {
  if (old) paneObserver.unobserve(old)
  if (el) paneObserver.observe(el)
})

onMounted(() => {
  // Login sahifasida eski sessiya socket'i kerak emas — qayta kirishda «chiqarildingiz» chiqmasin.
  useSocketStore().disconnect()
  void measureBase()
})

watch([tab, step], measureBase)

onBeforeUnmount(() => {
  paneObserver.disconnect()
  qrStore.close()
  // Login qilmay ortga qaytildi — eski sessiya socket'i qayta ulanadi.
  const socketStore = useSocketStore()
  const token = localStorage.getItem(useAppSetting.tokenKey)
  const userId = localStorage.getItem(useAppSetting.accountUserId)
  if (!socketStore.socket && token && userId) socketStore.initSocket(token, Number(userId))
})

// o'tish yo'nalishi: oldinga (slide-next) yoki orqaga (slide-prev)
const transitionName = ref('slide-next')

// backend 2FA talab qilsa kod qadamiga, bekor qilinsa loginga qaytamiz
watch(
  () => loginStore.twoFactorRequired,
  (required) => {
    transitionName.value = required ? 'slide-next' : 'slide-prev'
    step.value = required ? steps.twofa : steps.login
  }
)

// Parol muddati o'tgan — backend kirishga ruxsat bermadi. Login qadamida
// qolib toast bilan cheklanmaymiz: nima qilish kerakligi (bot orqali tiklash)
// alohida ekranda tushuntiriladi.
watch(
  () => loginStore.passwordExpired,
  (expired) => {
    if (expired) {
      transitionName.value = 'slide-next'
      step.value = steps.expired
      return
    }
    // Bayroq tashqaridan tozalansa ekran osilib qolmasin. `toLogin` va
    // `onExpiredReset` qadamni o'zi belgilaydi — shuning uchun faqat HALI
    // muddat ekranida turgan holat qaytariladi.
    if (step.value === steps.expired) {
      transitionName.value = 'slide-prev'
      step.value = steps.login
    }
  }
)

// Muddat ekranidagi "Parolni tiklash" — o'sha telefon bilan tiklash oqimiga.
const onExpiredReset = () => {
  resetStore.start(loginStore.phone)
  loginStore.clearPasswordExpired()
  transitionName.value = 'slide-next'
  step.value = steps.reset
}

// LoginForm'dagi "Parolni unutdingizmi?" — telefonni olib reset qadamiga o'tamiz
const onForgot = (phone) => {
  resetStore.start(phone)
  transitionName.value = 'slide-next'
  step.value = steps.reset
}

const toLogin = () => {
  // Muddat bayrog'i tozalanmasa, `watch` qayta ishga tushmaydi-yu, lekin
  // keyingi urinishda holat eskicha qolib ketardi.
  loginStore.clearPasswordExpired()
  transitionName.value = 'slide-prev'
  step.value = steps.login
}

// Tab bosildi. 2FA yoki parol tiklash qadamida bo'lsak — "Orqaga" bilan bir xil
// xatti-harakat: avval login qadamiga qaytamiz, so'ng tanlangan tab ochiladi.
const selectTab = (key) => {
  if (step.value !== steps.login) toLogin()
  tab.value = key
}

// Parol yangilangach login qadamiga qaytamiz
const onDone = () => {
  transitionName.value = 'slide-prev'
  step.value = steps.login
  window.$message?.success(i18n.global.t('loginPage.resetPassword.success'))
}
</script>

<template>
  <div
    class="login-new min-h-screen w-full flex items-stretch text-login-ink bg-login-page gap-4 lg:gap-8"
  >
    <!-- Left brand / hero panel -->
    <div class="login-new__hero relative hidden lg:flex flex-col overflow-hidden px-12 py-6 xl:px-14 [@media(max-height:760px)]:py-3">
      <div
        class="login-new__hero-pattern absolute inset-0 pointer-events-none"
        :style="{ '--login-hero-pattern': `url(${loginPatternUrl})` }" aria-hidden="true"
      ></div>
      <SeasonEffect :season="useAppSetting.loginSeason" />

      <div class="relative z-10 w-full flex-1 flex flex-col items-center justify-center text-center max-w-[560px] mx-auto">
        <!-- Logotip: vaqti-vaqti bilan 3D aylanadi -->
        <FlipLogo :height="80" class="login-new__fade-in" />
        <h1
          class="login-new__shiny-text login-new__fade-in login-new__fade-in-delay-1 font-grotesk text-4xl xl:text-[42px] font-bold text-login-ink leading-[1.15] pt-5"
        >
          HRM PRO
        </h1>
        <div class="login-new__fade-in login-new__fade-in-delay-2 text-login-body text-base pt-1.5">
          {{ $t('loginPage.tagline') }}
        </div>
        <div class="login-new__fade-in login-new__fade-in-delay-2 text-login-body text-[13px] font-medium pt-1">
          {{ $t('loginPage.company') }}
        </div>
        <!-- Yangi yil banneri + ustida salyut (canvas, bosishga xalaqit bermaydi) -->
        <div
          class="login-new__fade-in login-new__fade-in-delay-2 relative w-full max-w-[1020px] mt-6 rounded-2xl overflow-hidden shadow-md"
        >
          <img :src="banner" alt="" class="block w-full" />
          <BannerFireworks />
        </div>
      </div>

      <!-- Mobil ilovani yuklab olish — hero pastida (faqat desktop) -->
      <div v-if="appStore.appConfig.signatureLogin" class="relative z-10 flex flex-col items-center pt-6">
        <StoreLinks class="w-full max-w-[340px]" />
      </div>
    </div>

    <!-- Right form panel -->
    <div class="login-new__form-side relative flex-1 flex items-center justify-center px-4 py-6">
      <!-- Karta o'ramasi: ustiga to'planadigan qor + archa shoxchasi (SnowCap) karta chetidan
           tashqariga chiqadi, karta esa `overflow-hidden` — shuning uchun ular o'ramada. -->
      <div class="relative z-[2] w-full max-w-[520px]">
        <SnowCap v-if="appStore.newYearOn" />
        <div
          class="login-new__card relative w-full max-w-[520px] flex flex-col items-center px-6 sm:px-9 pt-20 lg:pt-7 pb-9 overflow-hidden"
        >
          <div
            class="login-new__card-pattern absolute inset-0 pointer-events-none"
            :style="{ '--login-hero-pattern': `url(${loginPatternBottomUrl})` }" aria-hidden="true"
          ></div>

          <!-- Mobile logo — lang-select bilan bir qatorda (faqat mobile).
               Gorizontal chetlash kartaning `px-6 sm:px-9` padding'i bilan bir xil
               bo'lishi shart, aks holda absolyut joylashgan elementlar tab qatori
               va forma chegarasidan chiqib ketadi. -->
          <div class="absolute top-6 left-6 sm:left-9 z-20 flex lg:hidden items-center gap-3">
            <img src="/logo-new.png" alt="" class="h-9 w-auto" />
            <span class="form-title text-xl font-bold uppercase">
              {{ $t('loginPage.description.title') }}
            </span>
          </div>

          <!-- Desktopda chapda salomlashuv — boshqaruvlar bilan bir qatorda -->
          <div
            v-if="step === steps.login && !showAppChooser"
            class="absolute top-6 left-9 z-20 hidden lg:flex items-center h-9 text-[22px] font-bold text-login-ink"
          >
            {{ $t('loginPage.name') }}
          </div>

          <!-- Maketda (node 2646:184433) boshqaruvlar orasi 12px.
               `right-*` kartaning `px-6 sm:px-9` padding'ini takrorlaydi —
               shunda o'ng cheti tab qatori va forma bilan bir tekisda turadi. -->
          <div class="absolute top-6 right-6 sm:right-9 z-20 flex items-center gap-3">
            <UIThemeSwitch />
            <LangDropdown pill />
          </div>

          <div class="relative z-10 w-full login-new__fade-in login-new__fade-in-delay-1">
            <!-- Telefonda tashqi tizimdan kelinganda — avval HR Rail ilovasi tavsiya qilinadi -->
            <div v-if="ssoChecking" class="h-[360px]"></div>
            <AppChooser v-else-if="showAppChooser" class="mt-10 lg:mt-14" @browser="appChooserDismissed = true" />
            <template v-else>
            <!-- Kirish usuli: Login / ERI / QR-kod.
                 ⚠️ Tab qatori BARCHA qadamlarda ko'rinadi (2FA / parol tiklashda ham):
                 yashirilsa yo joyi yo'qolib karta ~100px sakrardi, yo `invisible`
                 qilinganda tepada bo'sh oraliq qolardi. Ko'rinib turgani ham qulay —
                 parol tiklashdan tab bosib chiqib ketish mumkin. -->
            <div
              class="login-new__tabs mb-6 lg:mt-14 grid gap-1 p-1 rounded-xl"
              role="tablist"
              :style="{ gridTemplateColumns: `repeat(${tabList.length}, minmax(0, 1fr))` }"
            >
              <button
                v-for="t in tabList"
                :key="t.key"
                type="button"
                role="tab"
                :aria-selected="tab === t.key"
                class="login-new__tab h-10 flex items-center justify-center gap-2 rounded-lg text-[13px] font-semibold transition-colors"
                :class="tab === t.key ? 'login-new__tab--active' : ''"
                @click="selectTab(t.key)"
              >
                <n-icon :size="18" :component="t.icon" />
                {{ t.label }}
              </button>
            </div>

            <!-- qadamlar yo'nalishli slide bilan almashadi.
                 ⚠️ Transition FAQAT qadam (login/twofa/reset) almashuvini kuzatadi —
                 tab'lar uning ICHIDA almashadi. Aks holda `mode="out-in"` tez ketma-ket
                 bosishda leave fazasida "qotib" qolib, yangi komponentni MOUNT QILMAYDI
                 (natijada QrForm'ning `onMounted`i ishlamay, QR yuklanmay qolardi). -->
            <div
              class="login-new__viewport overflow-hidden -mx-2 px-2"
              :style="baseHeight ? { minHeight: `${baseHeight}px` } : null"
            >
              <Transition :name="transitionName" mode="out-in">
                <TwoFactorForm v-if="step === steps.twofa" key="twofa" @back="toLogin" />
                <ExpiredForm
                  v-else-if="step === steps.expired"
                  key="expired"
                  @back="toLogin"
                  @reset="onExpiredReset"
                />
                <ResetForm v-else-if="step === steps.reset" key="reset" @back="toLogin" @done="onDone" />
                <!-- Balandlik tab'lar bo'ylab QOTIB turadi — o'lchov asosiy (Login) tabdan -->
                <div v-else key="login" ref="paneRef" class="w-full login-new__tab-pane">
                  <!-- Tab almashuvi animatsiyasi — loyihadagi `tab-fade` patterni
                       (`pages/app/profile/ui/Tabs.vue`) asosida, kalitlangan o'rovchi.
                       ⚠️ `mode="out-in"` ATAYLAB YO'Q: tez ketma-ket bosishda leave
                       fazasi uzilib qolib, kirayotgan komponent MOUNT BO'LMAY qolardi
                       (QR yuklanmasdi). Bir vaqtda (default) rejimda chiquvchi element
                       `position: absolute` bilan ustma-ust so'nadi — sakrash yo'q. -->
                  <Transition name="tab-fade">
                    <div :key="tab">
                      <n-alert v-if="eimzoNotice" type="warning" class="mb-4 text-left">
                        {{ loginStore.eimzoRequiredMessage }}
                      </n-alert>
                      <EriForm v-if="tab === tabs.eri" />
                      <QrForm v-else-if="tab === tabs.qr" />
                      <LoginForm v-else @forgot="onForgot" />
                    </div>
                  </Transition>
                </div>
              </Transition>
            </div>
            </template>
          </div>

          <!-- Mualliflik huquqi -->
          <div class="relative z-10 w-full pt-5 px-2 text-center text-xs text-login-body opacity-80">
            {{ $t('loginPage.copyright') }}
          </div>
        </div>
      </div>
    </div>

    <!-- Yangi yil qori (admin «Mavsumiy bezaklar», utils/seasonalThemes.js): fonlar ustida, matn / banner / forma kartasi ortida
         (hero matni z-10, karta o'ramasi z-[2]). Bosishlarga xalaqit bermaydi. -->
    <SnowFall v-if="appStore.newYearOn" class="z-[1]" />
    <!-- Offerta modali — login javobida `offer:true` kelsa ochiladi (teleport) -->
    <OfferModal />
    <SsoRedirectOverlay />
  </div>
</template>

<style scoped>
.login-new__hero {
  width: 52%;
  /* background: radial-gradient(800px 600px at 30% 40%, var(--login-glow), transparent); */
  transition: background 0.25s;
}

/* h1 sarlavhaga sirpanib o'tuvchi yaltiroq (shiny) effekt — main branchdagi bilan bir xil texnika, light/dark ranglarga moslashtirilgan */
.login-new__shiny-text {
  background-image: linear-gradient(
    100deg,
    var(--login-ink) 0%,
    var(--login-ink) 35%,
    var(--login-link) 47%,
    var(--login-link) 53%,
    var(--login-ink) 65%,
    var(--login-ink) 100%
  );
  background-size: 200% 100%;
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: login-new-shiny 4s linear infinite;
}

[data-theme='dark'] .login-new__shiny-text {
  background-image: linear-gradient(
    100deg,
    rgba(255, 255, 255, 0.72) 0%,
    rgba(255, 255, 255, 0.72) 35%,
    #ffffff 47%,
    #ffffff 53%,
    rgba(255, 255, 255, 0.72) 65%,
    rgba(255, 255, 255, 0.72) 100%
  );
}

@keyframes login-new-shiny {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}

/* h1'da fade-in va shiny animatsiyalari bir vaqtda ishlashi uchun — .login-new__fade-in'ning */
/* animation shorthand'i shiny'nikini bekor qilib qo'ymasligi kerak, shu sabab ikkalasini birga birlashtiramiz */
.login-new__shiny-text.login-new__fade-in {
  animation:
    login-new-fade-in 0.7s ease-out both,
    login-new-shiny 4s linear infinite;
}

/* Hero fonidagi mandala naqshi — chap chetga tiqilgan, kattalashtirilgan, o'ngga qarab so'nadi */
.login-new__hero-pattern {
  background-image: var(--login-hero-pattern);
  background-repeat: no-repeat;
  background-position: left center;
  background-size: auto 105%;
  opacity: 1;
  -webkit-mask-image: linear-gradient(to right, #000 45%, transparent 85%);
  mask-image: linear-gradient(to right, #000 45%, transparent 85%);
  transition: opacity 0.25s;
}

[data-theme='dark'] .login-new__hero-pattern {
  opacity: 1;
}

/* Karta pastki qismidagi mandala naqshi — pastga tiqilgan, tepaga qarab so'nadi */
.login-new__card-pattern {
  background-image: var(--login-hero-pattern);
  background-repeat: no-repeat;
  background-position: center bottom;
  background-size: 100% auto;
  opacity: 1;
  -webkit-mask-image: linear-gradient(to top, #000 22%, transparent 50%);
  mask-image: linear-gradient(to top, #000 22%, transparent 50%);
  transition: opacity 0.25s;
  transform: rotate(0deg);
}

[data-theme='dark'] .login-new__card-pattern {
  opacity: 1;
}

/* Karta balandligi SAKRAMASIN. Chegara `viewport`ga INLINE `min-height` bo'lib
   beriladi (`baseHeight`, script'da o'lchanadi) — u BARCHA ekranlarni (Login/ERI/
   QR tab'lari + 2FA + parol tiklash bosqichlari) o'rab turadi.
   `flow-root` — ichkaridagi `mt-*` margin'i konteynerdan "chiqib ketmasin"
   (margin collapse), aks holda ERI/QR tab'lari 24px balandroq bo'lib qolardi.
   `position` — `.tab-fade-leave-active` absolute bo'lgani uchun tayanch nuqta. */
.login-new__viewport,
.login-new__tab-pane {
  display: flow-root;
  position: relative;
}

/* Tab almashuvi animatsiyasi — loyihadagi `tab-fade` bilan bir xil
   (`pages/app/profile/ui/Tabs.vue`, `components/worker/UIWorkerView.vue`) */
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

/* Chiquvchi tab oqimdan chiqariladi — kiruvchisi bilan yonma-yon turmaydi */
.tab-fade-leave-active {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/* Kirish usuli tab'lari (Login / ERI / QR-kod) — segmentli boshqaruv */
.login-new__tabs {
  background-color: color-mix(in srgb, var(--login-body) 10%, transparent);
  border: 1px solid var(--login-form-border);
}

.login-new__tab {
  color: var(--login-body);
  background-color: transparent;
  cursor: pointer;
}

.login-new__tab:hover {
  color: var(--login-ink);
}

.login-new__tab--active {
  background-color: var(--login-form-bg);
  color: var(--login-ink);
  box-shadow: var(--shadow-sm);
}

.login-new__tab--active .n-icon {
  color: var(--login-link);
}

/* Qorong'i rejimda faol tab yo'lakchadan yorqinroq turadi */
[data-theme='dark'] .login-new__tab--active {
  background-color: color-mix(in srgb, var(--login-ink) 16%, var(--login-form-bg));
}

.login-new__card {
  background-color: var(--login-form-bg);
  border: 1px solid var(--login-form-border);
  box-shadow: var(--shadow-sm);
  border-radius: 1.25rem;
  transition:
    background-color 0.25s,
    box-shadow 0.25s;
}

/* yo'nalishli slide o'tishlari (tez) */
.slide-next-enter-active,
.slide-next-leave-active,
.slide-prev-enter-active,
.slide-prev-leave-active {
  transition:
    transform 0.18s ease,
    opacity 0.18s ease;
}

/* oldinga: eski chapga chiqadi, yangi o'ngdan kiradi */
.slide-next-enter-from {
  transform: translateX(40px);
  opacity: 0;
}

.slide-next-leave-to {
  transform: translateX(-40px);
  opacity: 0;
}

/* orqaga: eski o'ngga chiqadi, yangi chapdan kiradi */
.slide-prev-enter-from {
  transform: translateX(-40px);
  opacity: 0;
}

.slide-prev-leave-to {
  transform: translateX(40px);
  opacity: 0;
}

/* kirishda yumshoq paydo bo'lish (fade-in + slide-up), ketma-ket kechikish bilan */
.login-new__fade-in {
  animation: login-new-fade-in 0.7s ease-out both;
}

.login-new__fade-in-delay-1 {
  animation-delay: 0.1s;
}

.login-new__fade-in-delay-2 {
  animation-delay: 0.25s;
}

@keyframes login-new-fade-in {
  from {
    opacity: 0;
    transform: translateY(16px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>

<style>
.login-new__submit {
  background: var(--primary-color) !important;
  color: #ffffff !important;
  transition:
    transform 0.15s ease,
    background-color 0.15s ease,
    filter 0.15s ease !important;
}

.login-new__submit:not(.n-button--disabled):hover {
  background: var(--login-link-hover) !important;
  transform: translateY(-1px);
}

.login-new__submit:not(.n-button--disabled):active {
  transform: scale(0.97);
}

.login-new__submit .n-button__border {
  border: unset !important;
}

.login-new .dark-border-button .n-button__border {
  border: unset !important;
}

.login-new .dark-border-button {
  border: 1px solid var(--login-field-border) !important;
}

.login-new .dark-border-button .n-base-wave {
  display: none !important;
}

.login-new .dark-border-button:not(.n-button--disabled):hover {
  color: var(--color-textColor0) !important;
}

.login-new .dark-border-button:not(.n-button--disabled):hover .n-button__border {
  border: unset !important;
}

.login-new .dark-border-button .n-button__state-border {
  border: unset !important;
}

/* E-imzo orqali kirish tugmasi — dizayndagi aniq ranglar (--login-eimzo-*) */
.login-new .login-new__signature-btn {
  background-color: var(--login-eimzo-bg) !important;
  color: var(--login-eimzo-ink) !important;
  border-color: var(--login-eimzo-border) !important;
}

.login-new .login-new__signature-btn:not(.n-button--disabled):hover {
  background-color: color-mix(in srgb, var(--login-link) 14%, var(--login-form-bg)) !important;
  border-color: var(--login-link) !important;
  color: var(--login-eimzo-ink) !important;
}

.login-new input:-webkit-autofill,
.login-new input:-webkit-autofill:hover,
.login-new input:-webkit-autofill:focus {
  -webkit-box-shadow: 0 0 0px 1000px var(--login-form-bg) inset !important;
  -webkit-text-fill-color: var(--login-field-ink) !important;
}

/* Forma label'lari va majburiylik yulduzchasi — dizayn ranglarida */
.login-new .n-form-item .n-form-item-label {
  color: var(--login-label) !important;
  font-weight: 600;
}

.login-new .n-form-item .n-form-item-label__asterisk {
  color: var(--login-star) !important;
}

/* "Yoki" ajratkichi */
.login-new .n-divider .n-divider__line {
  background-color: var(--login-divider) !important;
}

.login-new .n-divider .n-divider__title {
  color: var(--login-muted) !important;
  font-size: 12px;
  font-weight: 500;
}

/* === Login oqimidagi n-input'lar uchun yagona uslub — dizayn ranglarida === */
.login-new__input {
  --n-border-radius: 10px !important;
  --n-height: 48px !important;
  --n-padding-left: 16px !important;
  --n-padding-right: 16px !important;
  --n-color: var(--login-field-bg) !important;
  --n-color-focus: var(--login-field-bg) !important;
  --n-text-color: var(--login-field-ink) !important;
  --n-placeholder-color: var(--login-ph) !important;
  --n-border: 1px solid var(--login-field-border) !important;
  --n-border-hover: 1px solid var(--login-link) !important;
  --n-border-focus: 1px solid var(--login-link) !important;
  --n-box-shadow-focus: 0 0 0 4px color-mix(in srgb, var(--login-link) 16%, transparent) !important;
  --n-caret-color: var(--login-link) !important;
}

@media (min-width: 1024px) {
  .login-new__input {
    --n-height: 52px !important;
  }
}

.login-new__input .n-input__input-el,
.login-new__input .n-input__textarea-el {
  font-size: 15px;
}
</style>
