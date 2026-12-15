<script setup>
  // Boshqa sahifalardagidek: UIPageContent + yuqorida «Orqaga» va sarlavha (faq sahifasi kabi).
  // Sarlavha qatori QOTIRILGAN; tablar va yon karta ham joyida — faqat kulrang quti skroll bo'ladi.
  import { UIPageContent, UIBackButton } from '@/components/index.js'
  import PersonalInfo from './ui/PersonalInfo.vue'

  const router = useRouter()

  const goBack = () => router.back()
</script>

<template>
  <UIPageContent class="!gap-3 min-h-0">
    <div class="flex w-full shrink-0 flex-col items-start gap-2">
      <UIBackButton @click="goBack" />
      <h1 class="text-[24px] leading-[30px] font-semibold text-fig-text-primary">
        {{ $t('profilePage.personal.title') }}
      </h1>
    </div>

    <!-- Skroll ichkarida: faqat kulrang quti skroll bo'ladi (PersonalInfo.vue) -->
    <div class="flex-1 min-h-0">
      <PersonalInfo />
    </div>
  </UIPageContent>
</template>
