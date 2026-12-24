<script setup>
  import { useAppStore, useLoginNewStore } from '@/store/modules/index.js'
  import validationRules from '@/utils/validationRules.js'
  import { Call24Regular, Eye24Regular, EyeOff24Regular, LockClosed24Regular } from '@vicons/fluent'
  import ReCaptcha from '@/components/general/ReCaptcha.vue'
  import StoreLinks from './StoreLinks.vue'

  const emit = defineEmits(['forgot'])

  const store = useLoginNewStore()
  const appStore = useAppStore()

  const formRef = ref(null)
  const captchaRef = ref(null)
  const captchaError = ref(false)
  // Oxirgi ma'lum holat eslab qolinadi — tabga qaytganda captcha qatori chiqib-yo'qolib, karta sakramasin.
  const CAPTCHA_OFF_KEY = 'login-captcha-off'
  const captchaEnabled = ref(localStorage.getItem(CAPTCHA_OFF_KEY) !== '1')
  const onCaptchaEnabled = (val) => {
    captchaEnabled.value = val
    if (val) localStorage.removeItem(CAPTCHA_OFF_KEY)
    else localStorage.setItem(CAPTCHA_OFF_KEY, '1')
  }

  const onCaptchaAnswer = (val) => {
    store.captchaAnswer = val
    if (val) captchaError.value = false
  }
  const onCaptchaKey = (val) => {
    store.captchaKey = val
  }

  // Captcha maydonida Enter bosilganda native <form> submit HAM, ReCaptcha'ning
  // o'z @keyup.enter emiti HAM onSubmit'ni chaqiradi — natijada bitta Enter
  // bosishda login so'rovi 2 marta ketib, ikkinchisi captcha allaqachon
  // ishlatilgani uchun xato bilan qaytardi. `store.loading` validate() hali
  // asinxron hal bo'lmagani uchun bu yerda kech — shuning uchun sinxron flag.
  // `store.loading` esa alohida tekshiriladi — u so'rov tarmoqdan javob
  // qaytarmaguncha true turadi, shu bilan ketma-ket Enter/tugma bosishlarda ham
  // birinchi so'rov tugamaguncha ikkinchisi yuborilmaydi.
  let submitInFlight = false
  const onSubmit = () => {
    if (submitInFlight || store.loading) return
    submitInFlight = true
    formRef.value?.validate((_error) => {
      submitInFlight = false
      const captchaOk = !captchaEnabled.value || !!store.captchaAnswer
      if (!captchaOk) captchaError.value = true
      if (!_error && captchaOk) {
        captchaError.value = false
        store._auth(() => captchaRef.value?.reset())
      }
    })
  }

  // native <form> submit orqali chaqiriladi (Chrome parolni saqlash uchun haqiqiy submit eventini kutadi)
  const onFormSubmit = (e) => {
    e.preventDefault()
    onSubmit()
  }

  const onForgot = () => {
    emit('forgot', store.phone)
  }

  onMounted(() => {
    const inputElement = document.querySelector('input[type="password"].n-input__input-el')
    inputElement?.addEventListener(
      'animationstart',
      function (e) {
        if (e.animationName === 'autofill-detected') {
          onSubmit()
        }
      },
      { once: true }
    )
  })
</script>

<template>
  <div class="w-full">
    <n-form
      ref="formRef"
      :rules="validationRules.login"
      :model="store"
      :show-require-mark="false"
      class="flex flex-col login-new__form-compact"
      @submit="onFormSubmit"
    >
      <n-form-item class="text-textColor2!" :label="$t(`loginPage.phone`)" path="phone">
        <n-input
          size="large"
          class="login-new__input"
          type="text"
          :input-props="{ name: 'phone', id: 'phone', autocomplete: 'username' }"
          v-mask="'+998(##)#######'"
          @paste="
            (e) => {
              let a = e.clipboardData.getData('text').replaceAll(' ', '')
              if (a.length > 9) store.phone = ''
            }
          "
          v-model:value="store.phone"
        >
          <template #prefix>
            <n-icon class="text-textColor3!" size="24" :component="Call24Regular" />
          </template>
        </n-input>
      </n-form-item>
      <n-form-item :label="$t(`loginPage.password`)" path="password" class="text-textColor2!">
        <n-input
          size="large"
          class="login-new__input"
          type="password"
          :input-props="{ name: 'password', id: 'password', autocomplete: 'current-password' }"
          show-password-on="click"
          :maxlength="60"
          v-model:value="store.password"
        >
          <template #prefix>
            <n-icon class="text-textColor3!" size="24" :component="LockClosed24Regular" />
          </template>

          <template #password-visible-icon>
            <n-icon :size="20" :component="EyeOff24Regular" />
          </template>
          <template #password-invisible-icon>
            <n-icon :size="20" :component="Eye24Regular" />
          </template>
        </n-input>
      </n-form-item>

      <div class="flex justify-end -mt-4">
        <n-button text class="text-login-link! font-semibold! hover:opacity-80!" @click="onForgot">
          {{ $t('loginPage.forgotPassword') }}
        </n-button>
      </div>

      <n-form-item
        v-show="captchaEnabled"
        :validation-status="captchaError ? 'error' : undefined"
        :feedback="captchaError ? $t('rules.captchaRequired') : undefined"
        style="--n-blank-height: 0px; --n-item-padding-bottom: 4px"
      >
        <ReCaptcha
          ref="captchaRef"
          @update:answer="onCaptchaAnswer"
          @update:key="onCaptchaKey"
          @update:enabled="onCaptchaEnabled"
          @submit="onSubmit"
        />
      </n-form-item>

      <div class="grid mt-4 lg:mt-8">
        <n-button
          attr-type="submit"
          class="login-new__submit h-[48px]! lg:h-[52px]! rounded-[10px]! overflow-hidden! font-semibold!"
          size="large"
          :loading="store.loading"
          :disabled="store.loading"
        >
          {{ $t(`loginPage.login`) }}
        </n-button>

        <!-- E-IMZO tugmasi "ERI" tabiga ko'chirildi (EriForm.vue) -->

        <!-- Mobil ilovani yuklab olish — faqat mobile'da (desktop'da hero panelda ko'rsatiladi) -->
        <div v-if="appStore.appConfig.signatureLogin" class="mt-3 lg:hidden">
          <div class="text-login-body text-sm font-medium text-center pb-2">
            {{ $t('content.downloadApp') }}
          </div>
          <StoreLinks />
        </div>
      </div>
    </n-form>
  </div>
</template>

<style scoped>
  /* faqat mobilda input'lar orasini zichlashtiramiz; desktop Naive default'ida qoladi */
  @media (max-width: 1023px) {
    .login-new__form-compact {
      --n-item-padding-bottom: 8px;
    }
  }
</style>
