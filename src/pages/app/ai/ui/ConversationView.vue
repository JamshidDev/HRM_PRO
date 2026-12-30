<script setup>
  import {
    ArrowDown24Regular,
    ArrowMinimize24Regular,
    CalendarLtr20Regular,
    Dismiss24Regular,
    History24Regular
  } from '@vicons/fluent'
  import dayjs from 'dayjs'
  import { onKeyStroke } from '@vueuse/core'
  import { useAppBreakpoints } from '@/composables/useBreakpoint.js'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import Keyboard from './Keyboard.vue'
  import Message from './Message.vue'
  import ChatSearch from './ChatSearch.vue'
  import ChatSearchButton from './ChatSearchButton.vue'
  import Disclaimer from './Disclaimer.vue'
  import NewChatButton from './NewChatButton.vue'
  import Panel from './Panel.vue'
  import SuggestionChips from './SuggestionChips.vue'
  import TypingIndicator from './TypingIndicator.vue'
  import { AppPaths } from '@/utils/AppPaths.js'
  import VoiceMode from './VoiceMode.vue'
  import aiAssistantIcon from '@/assets/images/content/ai-assistant.svg?url'
  import aiConversationBg from '@/assets/images/svg/AIconBG.svg?raw'

  const aiConversationBgFill = aiConversationBg.replace(
    '<svg ',
    '<svg preserveAspectRatio="xMidYMax meet" '
  )

  const props = defineProps({
    showPanel: {
      type: Boolean,
      default: true
    }
  })

  const store = useAIConversationStore()
  const router = useRouter()

  // Sahifa havola bilan to'g'ridan-to'g'ri ochilgan bo'lsa, orqada bizning sahifa yo'q: bosh sahifaga.
  const closePage = () => (window.history.state?.back ? router.back() : router.replace(AppPaths.Home))
  const backToModal = () => {
    closePage()
    store.openModal()
  }
  const chatContainer = ref(null)

  // Chat tarixi: kompyuterda yig'iladi (tanlov eslab qolinadi), telefonda chapdan chiqadi.
  const SIDE_KEY = 'ai-side-closed'
  const { isMobile } = useAppBreakpoints()
  const sideOpen = ref(localStorage.getItem(SIDE_KEY) !== '1')
  const drawerOpen = ref(false)
  const toggleSide = () => {
    if (isMobile.value) {
      drawerOpen.value = !drawerOpen.value
      return
    }
    sideOpen.value = !sideOpen.value
    localStorage.setItem(SIDE_KEY, sideOpen.value ? '0' : '1')
  }
  watch(isMobile, () => (drawerOpen.value = false))
  // Qidiruv ochiq holda oyna ↔ sahifa almashsa, yangisida yopiq boshlanadi.
  store.searchOpen = false
  onKeyStroke('Escape', () => {
    if (drawerOpen.value) drawerOpen.value = false
    else if (props.showPanel) store.searchOpen = false
  })
  // Suhbat bo'shasa qidiruv yopiladi, keyingi savolda o'zi ochilib qolmaydi.
  watch(
    () => store.messages.length,
    (length) => {
      if (!length) store.searchOpen = false
    }
  )

  // Tarixdagi kun ochilganda tepada sanasi turadi.
  const historyDay = computed(() =>
    store.historyMode && store.questionParams.date !== store.today
      ? dayjs(store.questionParams.date).format('DD.MM.YYYY')
      : null
  )
  const questionCount = computed(() => store.messages.filter((m) => !m.bot).length)
  const threadClass = computed(
    () => ({ '-1': 'is-older', 1: 'is-newer' })[store.threadDir] || ''
  )

  const showTyping = computed(() => {
    if (!store.loading) return false
    const lastMessage = store.messages[store.messages.length - 1]
    return !lastMessage || !lastMessage.bot || !lastMessage.text?.trim()
  })

  // Yuqoriga surilganda «pastga» tugmasi chiqadi.
  const farFromEnd = ref(false)
  const checkEnd = () => {
    const el = chatContainer.value
    if (el) farFromEnd.value = el.scrollHeight - el.scrollTop - el.clientHeight > 160
  }
  // Suhbat qisqarsa (yangi chat, boshqa kun) scroll hodisasi kelmaydi.
  watch(
    () => [store.messages.length, store.threadVersion],
    () => nextTick(checkEnd)
  )
  const scrollToEnd = () =>
    chatContainer.value?.scrollTo({ top: chatContainer.value.scrollHeight, behavior: 'smooth' })

  // Yozish maydoni ↔ ovozli panel: balandlik silliq o'zgaradi, suhbat sakramaydi.
  const dockRef = ref(null)
  let dockHeight = 0
  const onDockLeave = () => (dockHeight = dockRef.value?.offsetHeight || 0)
  const onDockEnter = () => {
    const el = dockRef.value
    if (!el || !dockHeight || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.animate([{ height: `${dockHeight}px` }, { height: `${el.offsetHeight}px` }], {
      duration: 280,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
    })
  }

  const containerScrollEv = () => {
    const container = chatContainer.value
    store.scrollContainer = container
    container.addEventListener('scroll', () => {
      const scrollTop = container.scrollTop
      const scrollHeight = container.scrollHeight
      store.scrollHeight = scrollHeight
      checkEnd()
      if (
        scrollTop === 0 &&
        !store.questionLoading &&
        store.totalQuestion > store.messages.length
      ) {
        store.questionParams.page++
        store.questions(true)
      }
    })
  }

  onMounted(() => {
    containerScrollEv()
    store.historyMode = false
    store.threadDir = 0
    store.questionParams.date = store.today
    store.questionParams.page = 1
    // Javob yozilayotganda oyna ↔ sahifa almashsa, ekrandagi suhbat o'zi davom etadi.
    if (!store.loading) store.questions()
    store.loadSuggestions()
  })
</script>

<template>
  <div class="ai-chat w-full h-full flex">
    <div
      v-if="showPanel"
      class="ai-chat__side hidden md:block h-full shrink-0 overflow-hidden"
      :class="sideOpen ? '' : 'is-closed'"
      :inert="!sideOpen"
    >
      <Panel v-if="!isMobile" class="w-[280px]" />
    </div>
    <Transition name="ai-drawer">
      <div v-if="showPanel && isMobile && drawerOpen" class="ai-drawer" @click.self="drawerOpen = false">
        <Panel class="ai-drawer__panel" @picked="drawerOpen = false" />
      </div>
    </Transition>

    <div
      class="ai-chat__main flex flex-col h-full flex-1 min-w-0 relative isolate"
      :class="showPanel ? 'bg-surface-ground py-6' : 'bg-surface-section'"
    >
      <div
        v-if="showPanel"
        class="ai-page-bg absolute inset-0 -z-10 pointer-events-none overflow-hidden"
        aria-hidden="true"
        v-html="aiConversationBgFill"
      ></div>
      <div v-if="showPanel" class="page-header w-full flex justify-center shrink-0">
        <div class="w-full max-w-[1000px] flex items-center justify-between px-5 py-3">
          <div class="flex items-center gap-2 min-w-0">
            <button
              type="button"
              :title="$t('aiConversation.form.chatHistory')"
              :aria-label="$t('aiConversation.form.chatHistory')"
              :aria-expanded="isMobile ? drawerOpen : sideOpen"
              class="side-toggle w-10 h-10 -ml-2 rounded-xl grid place-items-center cursor-pointer shrink-0 text-textColor2"
              @click="toggleSide"
            >
              <n-icon size="22"><History24Regular /></n-icon>
            </button>
            <img
              :src="aiAssistantIcon"
              alt=""
              class="w-9 h-9 rounded-full object-cover select-none shrink-0"
              :class="store.messages.length ? 'hidden sm:block' : ''"
              draggable="false"
            />
            <span class="text-lg sm:text-xl font-semibold text-primary truncate">
              {{ $t('aiConversation.aiAssistant') }}
            </span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <ChatSearchButton class="page-header-btn" />
            <!-- Chap panel ochiq bo'lsa, «Yangi chat» o'sha yerda -->
            <NewChatButton class="page-header-btn" :class="sideOpen ? 'md:hidden' : ''" />
            <button
              type="button"
              :title="$t('aiConversation.actions.collapse')"
              :aria-label="$t('aiConversation.actions.collapse')"
              class="page-header-btn w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              @click="backToModal"
            >
              <n-icon size="20" class="text-textColor2">
                <ArrowMinimize24Regular />
              </n-icon>
            </button>
            <button
              type="button"
              :title="$t('aiConversation.actions.close')"
              :aria-label="$t('aiConversation.actions.close')"
              class="page-header-btn w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              @click="closePage"
            >
              <n-icon size="20" class="text-textColor2">
                <Dismiss24Regular />
              </n-icon>
            </button>
          </div>
        </div>
      </div>

      <div class="w-full max-w-[1200px] relative flex-1 min-h-0 flex flex-col mx-auto">
        <Transition name="ai-find">
          <ChatSearch
            v-if="store.searchOpen && store.messages.length"
            :container="chatContainer"
            :class="showPanel ? 'px-4! lg:px-0!' : 'px-2!'"
          />
        </Transition>
        <div
          ref="chatContainer"
          class="scroll-container w-full max-w-[800px] mx-auto relative flex flex-col overflow-y-auto overflow-x-hidden pt-6 overscroll-none flex-1 min-h-0"
          :class="showPanel ? 'px-4 lg:px-0' : 'px-2'"
        >
          <!-- Birinchi yuklash: salomlashuv miltillab chiqmasin -->
          <div
            v-if="store.questionLoading && !store.messages.length"
            class="ai-skeleton"
            aria-hidden="true"
          >
            <span></span><span></span><span></span>
          </div>
          <Disclaimer v-else :show-panel="showPanel" />
          <div
            class="ai-switch w-full"
            :class="store.questionLoading && store.messages.length ? 'is-loading' : ''"
            :aria-busy="store.questionLoading"
          >
            <div
              v-if="!store.historyMode && (store.newChatLoading || store.chatSummary)"
              class="mb-6 rounded-2xl border border-surface-line px-4 py-3 text-sm text-secondary"
            >
              <template v-if="store.newChatLoading">
                {{ $t('aiConversation.newChat.summarizing') }}
              </template>
              <template v-else>
                <p class="font-medium mb-1">{{ $t('aiConversation.newChat.previous') }}</p>
                <p>{{ store.chatSummary }}</p>
              </template>
            </div>
            <div :key="store.threadVersion" class="ai-thread" :class="threadClass">
              <div v-if="historyDay && store.messages.length" class="ai-day">
                <n-icon size="16"><CalendarLtr20Regular /></n-icon>
                {{ historyDay }}
                <span>{{ $t('aiConversation.form.questionCount', { n: questionCount }) }}</span>
              </div>
              <Message
                v-for="message in store.messages"
                :key="message.key"
                :data="message"
                :show-panel="showPanel"
              />
            </div>
            <TypingIndicator v-if="showTyping" class="ai-rise" :show-panel="showPanel" />
          </div>
        </div>

        <div
          class="relative shrink-0 flex flex-col items-center gap-2 pt-2"
          :class="showPanel ? 'px-4 lg:px-0' : 'px-2 pb-1'"
        >
          <Transition name="ai-fade">
            <button
              v-if="farFromEnd"
              type="button"
              :title="$t('aiConversation.actions.toEnd')"
              :aria-label="$t('aiConversation.actions.toEnd')"
              class="to-end absolute -top-10 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full grid place-items-center cursor-pointer text-textColor1 border border-surface-line"
              @click="scrollToEnd"
            >
              <n-icon size="18"><ArrowDown24Regular /></n-icon>
            </button>
          </Transition>
          <SuggestionChips
            v-if="store.messages.length === 0 && !store.questionLoading && !store.voiceMode"
            :show-panel="showPanel"
          />
          <!-- Ovozli panel yozish maydoni o'rnida: suhbat matnini yopmaydi -->
          <div ref="dockRef" class="ai-dock w-full flex flex-col items-center justify-end">
            <Transition name="ai-dock" mode="out-in" @before-leave="onDockLeave" @enter="onDockEnter">
              <VoiceMode v-if="store.voiceMode" class="max-w-[800px]" />
              <Keyboard v-else :show-panel="showPanel" />
            </Transition>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  :deep(.scroll-container) {
    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  :deep(.scroll-container::-webkit-scrollbar) {
    display: none;
  }

  .side-toggle {
    transition: background-color 0.2s ease;
  }
  .side-toggle:hover {
    background: color-mix(in srgb, var(--color-textColor0) 8%, transparent);
  }
  .ai-chat__side {
    width: 280px;
    background: var(--surface-section);
    border-right: 1px solid var(--surface-line);
    transition:
      width 0.34s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.24s ease;
  }
  .ai-chat__side.is-closed {
    width: 0;
    opacity: 0;
    border-right-width: 0;
  }

  .ai-drawer {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgba(12, 17, 29, 0.5);
  }
  .ai-drawer__panel {
    width: min(300px, 84vw);
    background: var(--surface-section);
  }
  .ai-drawer-enter-active,
  .ai-drawer-leave-active {
    transition: opacity 0.26s ease;
  }
  .ai-drawer-enter-active .ai-drawer__panel,
  .ai-drawer-leave-active .ai-drawer__panel {
    transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .ai-drawer-enter-from,
  .ai-drawer-leave-to {
    opacity: 0;
  }
  .ai-drawer-enter-from .ai-drawer__panel,
  .ai-drawer-leave-to .ai-drawer__panel {
    transform: translateX(-100%);
  }

  /* Boshqa kun yuklanguncha eski suhbat xiralashib turadi, tez kelsa sezilmaydi. */
  .ai-switch {
    transition: opacity 0.2s ease;
  }
  .ai-switch.is-loading {
    opacity: 0.4;
    pointer-events: none;
    transition-delay: 0.08s;
  }
  /* Uzun suhbatda ham qaysi kun ochilgani ko'rinib turadi. */
  .ai-day {
    position: sticky;
    top: 0;
    z-index: 5;
    box-shadow: 0 2px 8px rgba(16, 24, 40, 0.08);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: fit-content;
    margin: 0 auto 20px;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    color: var(--color-textColor1);
    border: 1px solid var(--surface-line);
    background: var(--surface-section);
  }
  .ai-day span {
    font-weight: 400;
    color: var(--color-textColor3);
  }
  .ai-skeleton {
    display: flex;
    flex-direction: column;
    gap: 20px;
    animation: ai-show 0.3s ease 0.2s backwards;
  }
  .ai-skeleton span {
    width: 62%;
    height: 84px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--color-textColor0) 7%, transparent);
    animation: ai-pulse 1.2s ease-in-out infinite alternate;
  }
  .ai-skeleton span:nth-child(2) {
    align-self: flex-end;
    width: 38%;
    height: 56px;
  }

  .to-end {
    background: var(--surface-section);
    box-shadow: 0 4px 12px rgba(16, 24, 40, 0.14);
  }

  .page-header-btn {
    background: var(--surface-line);
  }
  .page-header-btn:hover {
    filter: brightness(0.92);
  }

  .ai-page-bg :deep(svg) {
    display: block;
    width: 100%;
    height: 100%;
  }

  .ai-page-bg :deep(svg g) {
    opacity: 0.04;
    transition: opacity 0.25s ease;
  }

  [data-theme='dark'] .ai-page-bg :deep(svg g) {
    opacity: 0.1;
  }
</style>

<style>
  /* AI javobi (markdown): ranglar mavzuga mos, sarlavhalar chat o'lchamida, keng jadval o'zi suriladi. */
  .ai-chat .prose {
    --tw-prose-headings: var(--color-textColor0);
    --tw-prose-links: var(--primary-color);
    --tw-prose-code: var(--color-textColor0);
    --tw-prose-quotes: var(--color-textColor1);
    --tw-prose-quote-borders: var(--primary-color);
    --tw-prose-bullets: var(--color-textColor3);
    --tw-prose-counters: var(--color-textColor3);
    --tw-prose-hr: var(--surface-line);
    --tw-prose-th-borders: var(--surface-line);
    --tw-prose-td-borders: var(--surface-line);
    max-width: 100%;
    overflow-wrap: break-word;
  }
  .ai-chat .prose > :first-child {
    margin-top: 0;
  }
  .ai-chat .prose > :last-child {
    margin-bottom: 0;
  }
  .ai-chat .prose :is(h1, h2) {
    margin: 1em 0 0.4em;
    font-size: 1.2em;
    line-height: 1.35;
  }
  .ai-chat .prose :is(h3, h4) {
    margin: 0.9em 0 0.3em;
    font-size: 1.06em;
    line-height: 1.4;
  }
  .ai-chat .prose :is(ul, ol) {
    margin: 0.4em 0;
  }
  .ai-chat .prose li {
    margin: 0.2em 0;
  }
  .ai-chat .prose blockquote {
    margin: 0.8em 0;
    font-style: normal;
    font-weight: 400;
  }
  .ai-chat .prose code {
    padding: 1px 6px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--primary-color) 10%, transparent);
  }
  .ai-chat .prose code::before,
  .ai-chat .prose code::after {
    content: none;
  }
  .ai-chat .prose table {
    display: block;
    width: max-content;
    max-width: 100%;
    margin: 0.8em 0;
    overflow-x: auto;
    font-size: 0.93em;
  }
  .ai-chat .prose :is(th, td) {
    padding: 7px 12px;
    overflow-wrap: normal;
  }
  .ai-chat .prose th {
    white-space: nowrap;
    background: color-mix(in srgb, var(--primary-color) 7%, transparent);
  }
  .ai-chat .prose td:first-child {
    min-width: 140px;
  }
  .ai-chat .prose :is(th, td):not(:first-child) {
    font-variant-numeric: tabular-nums;
  }

  /* AI chat harakatlari: bir martalik, faqat opacity / transform (sahifani qayta hisoblatmaydi). */
  .ai-chat {
    --ai-ease: cubic-bezier(0.22, 1, 0.36, 1);
  }
  .ai-chat .ai-rise {
    animation: ai-rise 0.42s var(--ai-ease) backwards;
  }
  .ai-chat .ai-send {
    transform-origin: right bottom;
    animation: ai-send 0.36s var(--ai-ease) backwards;
  }
  .ai-chat .ai-thread {
    animation: ai-show 0.28s ease backwards;
  }
  /* Eskiroq kun pastdan, yangiroq kun tepadan keladi: ro'yxatdagi yo'nalish bilan bir xil. */
  .ai-chat .ai-thread.is-older {
    animation: ai-older 0.42s var(--ai-ease) backwards;
  }
  .ai-chat .ai-thread.is-newer {
    animation: ai-newer 0.42s var(--ai-ease) backwards;
  }
  .ai-find-enter-active,
  .ai-find-leave-active {
    transition:
      height 0.26s cubic-bezier(0.22, 1, 0.36, 1),
      padding 0.26s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.18s ease;
  }
  .chat-find.ai-find-enter-from,
  .chat-find.ai-find-leave-to {
    height: 0;
    padding-block: 0;
    opacity: 0;
  }
  ::highlight(ai-find) {
    color: #1d1300;
    background-color: #ffe27a;
  }
  ::highlight(ai-find-current) {
    color: #1d1300;
    background-color: #ff9f2e;
  }
  .ai-chat .ai-word {
    animation: ai-show 0.32s ease backwards;
  }
  /* Qadamlar birin-ketin chiqadi. */
  .ai-chat .is-fresh .steps-card__step,
  .ai-chat .is-fresh .wcard {
    animation: ai-rise 0.4s var(--ai-ease) backwards;
    animation-delay: 560ms;
  }
  .ai-chat .is-fresh .steps-card__step:nth-child(1),
  .ai-chat .is-fresh .wcard:nth-child(1) {
    animation-delay: 70ms;
  }
  .ai-chat .is-fresh .steps-card__step:nth-child(2),
  .ai-chat .is-fresh .wcard:nth-child(2) {
    animation-delay: 140ms;
  }
  .ai-chat .is-fresh .steps-card__step:nth-child(3),
  .ai-chat .is-fresh .wcard:nth-child(3) {
    animation-delay: 210ms;
  }
  .ai-chat .is-fresh .steps-card__step:nth-child(4),
  .ai-chat .is-fresh .wcard:nth-child(4) {
    animation-delay: 280ms;
  }
  .ai-chat .is-fresh .steps-card__step:nth-child(5),
  .ai-chat .is-fresh .wcard:nth-child(5) {
    animation-delay: 350ms;
  }
  .ai-chat .is-fresh .steps-card__step:nth-child(6),
  .ai-chat .is-fresh .wcard:nth-child(6) {
    animation-delay: 420ms;
  }
  .ai-chat .is-fresh .steps-card__step:nth-child(7),
  .ai-chat .is-fresh .wcard:nth-child(7) {
    animation-delay: 490ms;
  }
  .ai-chat .ai-stagger > * {
    animation: ai-rise 0.45s var(--ai-ease) backwards;
  }
  .ai-chat .ai-stagger > :nth-child(2) {
    animation-delay: 70ms;
  }
  .ai-chat .ai-stagger > :nth-child(3) {
    animation-delay: 140ms;
  }
  .ai-chat .ai-stagger > :nth-child(n + 4) {
    animation-delay: 210ms;
  }
  .ai-dock-enter-active {
    transition:
      opacity 0.24s ease,
      transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .ai-dock-leave-active {
    transition: opacity 0.12s ease;
  }
  .ai-dock-enter-from {
    opacity: 0;
    transform: translateY(12px) scale(0.985);
  }
  .ai-dock-leave-to {
    opacity: 0;
  }
  .ai-fade-enter-active,
  .ai-fade-leave-active {
    transition: opacity 0.2s ease;
  }
  .ai-fade-enter-from,
  .ai-fade-leave-to {
    opacity: 0;
  }
  @keyframes ai-show {
    from {
      opacity: 0;
    }
  }
  @keyframes ai-older {
    from {
      opacity: 0;
      transform: translateY(36px);
    }
  }
  @keyframes ai-newer {
    from {
      opacity: 0;
      transform: translateY(-36px);
    }
  }
  @keyframes ai-pulse {
    to {
      opacity: 0.45;
    }
  }
  @keyframes ai-rise {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }
  @keyframes ai-send {
    from {
      opacity: 0;
      transform: translateY(18px) scale(0.94);
    }
  }
  @keyframes ai-pop {
    from {
      transform: scale(0.6);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ai-chat *,
    .ai-conversation-panel {
      animation-duration: 0.01ms !important;
      animation-delay: 0ms !important;
      transition-duration: 0.01ms !important;
    }
  }

  /* Qorong'i rejim — Figma «Full Chatbot» (5121:4179 / 5121:4540) */
  [data-theme='dark'] .ai-chat {
    --surface-section: #131c2e;
    --surface-line: #2a3851;
  }
  [data-theme='dark'] .ai-chat .ai-chat__main.bg-surface-ground {
    background: linear-gradient(152.86deg, #080d18 0%, #0a111e 50%, #0c1628 100%);
  }
  [data-theme='dark'] .ai-chat .search-input {
    --n-color: #212d45 !important;
    --n-color-focus: #212d45 !important;
  }
  [data-theme='dark'] .ai-chat .new-chat-btn {
    background: #1570ef;
  }
  [data-theme='dark'] .ai-chat .suggestion-chip,
  [data-theme='dark'] .ai-chat .suggestion-chip-page {
    background: rgba(46, 144, 250, 0.16);
  }
  [data-theme='dark'] .ai-chat .keyboard-input--page {
    --n-color: #131c2e !important;
    --n-color-focus: #131c2e !important;
    border-color: #0a4a8a !important;
    box-shadow: 0 8px 25px rgba(46, 144, 250, 0.12);
  }
  [data-theme='dark'] .ai-chat .kb-send {
    background: linear-gradient(to bottom, #0a4a8a, #053561);
  }
</style>
