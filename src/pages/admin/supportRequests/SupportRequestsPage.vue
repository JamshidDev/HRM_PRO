<script setup>
  import { useDocumentVisibility, useIntervalFn } from '@vueuse/core'
  import { UIPageContent } from '@/components/index.js'
  import { useAccountStore, useSupportRequestStore } from '@/store/modules/index.js'
  import OrganizationList from './ui/OrganizationList.vue'
  import RequestList from './ui/RequestList.vue'
  import RequestDetail from './ui/RequestDetail.vue'
  import TemplatesModal from './ui/TemplatesModal.vue'

  const store = useSupportRequestStore()
  const accStore = useAccountStore()
  const canWrite = computed(() => accStore.checkPermission(accStore.pn.supportRequestsWrite))

  // Yangi murojaat va sonlar sahifani yangilamasdan ko'rinsin. BACKEND: socket hodisasi bo'lsa, shunga almashtiriladi.
  const REFRESH_MS = 20_000
  const canRead = accStore.checkPermission(accStore.pn.supportRequestsRead)
  const visibility = useDocumentVisibility()
  const { pause, resume } = useIntervalFn(() => store._refresh(), REFRESH_MS, { immediate: false })
  // Boshqa oynaga o'tilganda so'rov ketmaydi, qaytilganda darhol yangilanadi.
  watch(visibility, (v) => {
    if (!canRead) return
    if (v !== 'visible') return pause()
    store._refresh()
    resume()
  })

  onMounted(() => {
    if (!canRead) return
    store.start()
    if (canWrite.value) store._templates()
    if (visibility.value === 'visible') resume()
  })
</script>

<template>
  <div class="h-full!">
    <UIPageContent class="h-full!">
      <!-- Jonli chat kabi bitta panel: korxonalar, murojaatlar, yozishma. -->
      <div
        class="support-grid flex h-[calc(100dvh-60px)] min-h-[420px] overflow-hidden rounded-[20px] border border-surface-line/50 bg-surface-section md:h-auto md:min-h-0 md:flex-1"
      >
        <!-- 1-bosqich: faqat korxonalar. Tanlangach murojaatlar ustuni ochiladi (tor ekranda uning o'rniga). -->
        <OrganizationList
          class="w-full shrink-0 border-surface-line/60 lg:w-[360px] lg:border-r xl:w-[240px] 2xl:w-[280px]"
          :class="store.orgPicked ? 'hidden xl:flex' : 'flex'"
        />
        <div
          v-if="store.orgPicked"
          class="support-col w-full overflow-hidden lg:flex lg:w-[360px] lg:shrink-0 2xl:w-[380px]"
          :class="store.selectedId ? 'hidden' : 'flex'"
        >
          <RequestList
            class="flex w-full shrink-0 border-surface-line/60 lg:w-[360px] lg:border-r 2xl:w-[380px]"
            :can-write="canWrite"
          />
        </div>
        <RequestDetail
          class="support-chat min-w-0 flex-1 lg:flex"
          :class="store.selectedId ? 'flex' : 'hidden'"
          :can-write="canWrite"
        />
      </div>
      <TemplatesModal v-if="canWrite" />
    </UIPageContent>
  </div>
</template>

<!-- `scoped` emas: korxonalar ro'yxati tor ekranda popover ichida (body'da) ham shu to'rdan foydalanadi. -->
<style>
  /* Yagona to'r: uchala ustunda qatorlar va chekkalar shu o'lchamlardan olinadi. */
  .support-grid {
    --row-head: 64px;
    --row-tool: 56px;
    --row-item: 76px;
    --row-foot: 68px;
  }
  .support-grid .grid-head,
  .support-grid .grid-tool,
  .support-grid .grid-item,
  .support-grid .grid-foot {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding-inline: 16px;
    border-bottom: 1px solid color-mix(in srgb, var(--surface-line) 60%, transparent);
  }
  .support-grid .grid-head {
    height: var(--row-head);
  }
  .support-grid .grid-tool {
    height: var(--row-tool);
  }
  .support-grid .grid-item {
    height: var(--row-item);
  }
  .support-grid .support-rows {
    position: relative;
  }
  .support-grid .support-orgs {
    --row-item: 64px;
  }
  .support-grid .grid-foot {
    min-height: var(--row-foot);
    border-top: 1px solid color-mix(in srgb, var(--surface-line) 60%, transparent);
    border-bottom: 0;
  }
  .support-grid .grid-tool .n-input,
  .support-grid .grid-tool .n-base-selection {
    --n-height: 36px !important;
  }
  .support-grid .grid-tool .n-input__placeholder span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .support-grid .grid-tool .seg-tabs {
    width: 100%;
  }
  /* Sonli to'rtta tab tor ustunga ham sig'sin; baribir sig'masa — ezilmaydi, gorizontal suriladi. */
  .support-grid .grid-tool [role='radiogroup'] {
    --rs-pad: 7px !important;
    width: 100%;
    min-width: max-content;
    height: 36px;
  }
  @media (max-width: 1439px) {
    .support-grid .grid-tool [role='radiogroup'] {
      --rs-pad: 5px !important;
      --rs-font: 12px !important;
    }
  }
  .support-grid .grid-press {
    cursor: pointer;
    text-align: left;
    outline: none;
  }
  .support-grid .grid-press {
    position: relative;
    isolation: isolate;
  }
  .support-grid .grid-press::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background-color: color-mix(in srgb, var(--primary-color) 6%, transparent);
    opacity: 0;
    transition: opacity 0.2s ease;
  }
  .support-grid .grid-press:not(.is-selected):hover::after {
    opacity: 1;
  }
  /* Tanlangan qator foni alohida qatlam — sakramasdan yangi qatorga siljiydi (SelectionBar.vue). */
  .support-grid .support-bar {
    position: absolute;
    inset: 0 0 auto;
    height: var(--row-item);
    background-color: color-mix(in srgb, var(--primary-color) 12%, transparent);
    transform: translateY(calc(var(--pos) * var(--row-item)));
    transition:
      transform 0.36s cubic-bezier(0.2, 0.8, 0.2, 1),
      opacity 0.2s ease;
  }
  .support-grid .support-bar-enter-from,
  .support-grid .support-bar-leave-to {
    opacity: 0;
  }
  /* «Barchasi» qatori ro'yxatdan tashqarida: foni pastdan kirib, pastga chiqadi — harakat uzilmaydi. */
  .support-grid .support-all {
    overflow: hidden;
  }
  .support-grid .support-all::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background-color: color-mix(in srgb, var(--primary-color) 12%, transparent);
    transform: translateY(100%);
    transition: transform 0.36s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .support-grid .support-all.is-selected::before {
    transform: none;
  }

  /* Qatorlar: birinchi chiqishda navbat bilan (--i), yangisi kelganda qolganlari pastga suriladi. */
  .support-grid .support-row-enter-active {
    transition:
      opacity 0.28s ease calc(var(--i, 0) * 28ms),
      transform 0.36s cubic-bezier(0.2, 0.8, 0.2, 1) calc(var(--i, 0) * 28ms);
  }
  .support-grid .support-row-move {
    transition: transform 0.36s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .support-grid .support-row-leave-active {
    position: absolute;
    transition: opacity 0.18s ease;
  }
  .support-grid .support-row-enter-from {
    opacity: 0;
    transform: translateY(12px);
  }
  .support-grid .support-row-leave-to {
    opacity: 0;
  }

  /* Ikkinchi ustun: keng ekranda eni ochiladi, tor ekranda yondan surilib kiradi. */
  .support-col {
    animation: support-slide 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  }
  @media (min-width: 1440px) {
    .support-col {
      animation-name: support-open;
    }
  }
  @media (max-width: 975px) {
    .support-chat {
      animation: support-slide 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
    }
  }
  .support-fade {
    animation: support-rise 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  }
  @keyframes support-open {
    from {
      width: 0;
      opacity: 0;
    }
  }
  @keyframes support-slide {
    from {
      opacity: 0;
      transform: translateX(24px);
    }
  }
  @keyframes support-rise {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .support-col,
    .support-chat,
    .support-fade,
    .support-grid .bubble {
      animation: none;
    }
    .support-grid .support-bar,
    .support-grid .support-all::before,
    .support-grid .support-row-enter-active,
    .support-grid .support-row-move,
    .support-grid .support-row-leave-active {
      transition: none;
    }
  }
  .support-grid .grid-press:focus-visible {
    box-shadow: inset 0 0 0 2px var(--primary-color);
  }
</style>
