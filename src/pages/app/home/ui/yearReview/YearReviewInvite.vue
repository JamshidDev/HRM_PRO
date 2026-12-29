<script setup>
  /**
   * «2026-yil yakunlari» ga taklif oynasi (DAS-22522): foydalanuvchi bosh sahifani birinchi marta ochganda
   * bir marta chiqadi. Ko'rsa ham, yopsa ham qayta chiqmaydi. Yopsa, banner ko'rilmaguncha qimirlab turadi.
   */
  import { Dismiss20Regular } from '@vicons/fluent'
  import { UIModal } from '@/components/index.js'
  import { useHomeStore } from '@/store/modules/index.js'
  import YearReviewBanner from './YearReviewBanner.vue'

  const emit = defineEmits(['open', 'done'])

  const FIRST_DELAY = 1500 // sahifa joylashib olsin
  const RETRY = 1500
  const LEAVE = 250 // oyna yopilib, sahifa skrolli bo'shaguncha

  const homeStore = useHomeStore()
  const visible = ref(false)
  const heroRef = ref(null)
  let timer = 0

  // Boshqa oyna (bildirishnoma ruxsati, storis…) ochiq bo'lsa, ustiga chiqmaydi, yopilishini kutadi
  const isBusy = () =>
    document.hidden || homeStore.activeStoryIndex != null || !!document.querySelector('.n-modal-container')

  const tryShow = () => {
    if (isBusy()) timer = setTimeout(tryShow, RETRY)
    else visible.value = true
  }

  const onLater = () => {
    visible.value = false
    timer = setTimeout(() => emit('done'), LEAVE)
  }

  const onOpen = () => {
    const from = heroRef.value.getBoundingClientRect()
    visible.value = false
    timer = setTimeout(() => emit('open', from), LEAVE)
  }

  onMounted(() => (timer = setTimeout(tryShow, FIRST_DELAY)))
  onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <UIModal v-model:visible="visible" :width="440" @click:close="onLater">
    <template #header>
      <div ref="heroRef" class="year-invite__hero">
        <YearReviewBanner plain nudge />
        <button
          type="button"
          class="year-invite__close"
          :aria-label="$t('content.close')"
          @click="onLater"
        >
          <n-icon size="16"><Dismiss20Regular /></n-icon>
        </button>
      </div>
    </template>

    <div class="text-center">
      <h3 class="text-lg font-semibold leading-6 text-textColor0">
        {{ $t('yearReview.inviteTitle') }}
      </h3>
      <p class="mt-1.5 text-sm leading-5 text-textColor2">{{ $t('yearReview.inviteText') }}</p>
    </div>
    <div class="mt-5 grid grid-cols-2 gap-3">
      <n-button class="year-invite__btn" type="primary" secondary @click="onLater">
        {{ $t('content.later') }}
      </n-button>
      <n-button class="year-invite__btn" type="primary" data-modal-submit @click="onOpen">
        {{ $t('yearReview.open') }}
      </n-button>
    </div>
  </UIModal>
</template>

<style scoped>
  .year-invite__hero {
    position: relative;
    aspect-ratio: 1024 / 420;
    overflow: hidden;
    border-radius: 14px;
  }

  .year-invite__close {
    position: absolute;
    top: 8px;
    right: 8px;
    display: flex;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    color: #fff;
    background: rgb(255 255 255 / 0.18);
    cursor: pointer;
    transition: background-color 0.2s ease;
  }

  .year-invite__close:hover {
    background: rgb(255 255 255 / 0.32);
  }

  .year-invite__btn {
    height: 40px;
    border-radius: 10px;
    font-weight: 600;
  }
</style>
