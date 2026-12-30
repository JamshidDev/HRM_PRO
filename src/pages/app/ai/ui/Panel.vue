<script setup>
  import dayjs from 'dayjs'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import {
    Add24Filled,
    CalendarLtr20Regular,
    Chat20Regular,
    ChevronDown20Regular,
    Pin20Regular,
    Search24Regular
  } from '@vicons/fluent'
  import { UIDayPicker } from '@/components/index.js'
  import DayQuestions from './DayQuestions.vue'
  import HistoryMenu from './HistoryMenu.vue'
  import MoreToggle from './MoreToggle.vue'
  import SavedQuestions from './SavedQuestions.vue'
  import i18n from '@/i18n/index.js'

  const emit = defineEmits(['picked'])

  const { t } = i18n.global
  const store = useAIConversationStore()
  const containerRef = ref(null)
  const search = ref('')

  // Ochiq kun ostida uning savollari turadi; kun ochilayotganda eski kunniki ko'rinmaydi.
  const questionsOpen = ref(true)
  const dayQuestions = computed(() =>
    store.questionLoading && store.questionParams.page === 1
      ? []
      : store.messages.filter((m) => !m.bot && m.question?.trim())
  )
  watch(
    () => store.questionParams.date,
    () => (questionsOpen.value = true)
  )

  const onSelect = (item) => {
    // Ochiq turgan kun yana bosilsa, savollari yig'iladi yoki ochiladi.
    if (store.historyMode && isActive(item)) {
      questionsOpen.value = !questionsOpen.value
      return
    }
    store.openDay(item.date)
    emit('picked')
  }

  // Kalendar: faqat suhbat bo'lgan kunlar ochiq.
  const chatDays = computed(() => new Set(store.list.map((item) => item.date)))
  const noChat = (ts) => !chatDays.value.has(dayjs(ts).format('YYYY-MM-DD'))
  const onPickDay = (date) => {
    store.openDay(date)
    questionsOpen.value = true
    emit('picked')
  }

  const onNewChat = async () => {
    emit('picked')
    await store.newChat()
    store.listParams.page = 1
    store.getList()
  }

  // Server hozircha suhbat nomini bermaydi (faqat sana va savollar soni): qator sana bilan ko'rsatiladi.
  // BACKEND: `GET /v1/ai/list` da `question` (kunning birinchi savoli) kelsa, nom va qidiruv o'zi ishlaydi.
  const hasTitles = computed(() => store.list.some((item) => item.question))
  const dayLabel = (date) => {
    if (date === store.today) return t('aiConversation.form.today')
    if (date === dayjs(store.today).subtract(1, 'day').format('YYYY-MM-DD'))
      return t('aiConversation.form.yesterday')
    return dayjs(date).isValid() ? dayjs(date).format('DD.MM.YYYY') : date
  }
  const isActive = (item) => store.questionParams.date === item.date

  const filteredList = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return store.list
    return store.list.filter((item) => item.question?.toLowerCase().includes(q))
  })

  // Pin qilinganlar tepada; qolgani nom bo'lsa kunlar, bo'lmasa «So'nggi 7 kun» / «Oldingi» bo'yicha.
  // Sarlavha va qatorlar bitta ro'yxat: pin qilingan qator yangi joyiga sirpanib boradi.
  const isPinned = (item) => store.pinned.includes(item.date)
  const PINNED_VISIBLE = 2
  const pinsExpanded = ref(false)
  const pins = computed(() => filteredList.value.filter(isPinned))
  // Yig'ilganda ham ochiq turgan kun ko'rinib turadi.
  const visiblePins = computed(() =>
    pinsExpanded.value
      ? pins.value
      : pins.value.filter((item, index) => index < PINNED_VISIBLE || isActive(item))
  )
  watch(
    () => pins.value.length > PINNED_VISIBLE,
    (value) => !value && (pinsExpanded.value = false)
  )
  const entries = computed(() => {
    const weekAgo = dayjs(store.today).subtract(7, 'day').format('YYYY-MM-DD')
    const groups = new Map()
    const add = (label, item) => groups.set(label, [...(groups.get(label) || []), item])
    visiblePins.value.forEach((item) => add(t('aiConversation.menu.pinned'), item))
    filteredList.value
      .filter((item) => !isPinned(item))
      .forEach((item) =>
        add(
          hasTitles.value
            ? dayLabel(item.date)
            : t(`aiConversation.form.${item.date > weekAgo ? 'last7' : 'older'}`),
          item
        )
      )
    const rows = [...groups].flatMap(([label, items]) => [
      { key: `label-${label}`, label },
      ...items.map((item) => ({ key: item.id ?? item.date, item }))
    ])
    const hidden = pins.value.length - visiblePins.value.length
    if (hidden || pinsExpanded.value)
      rows.splice(visiblePins.value.length + 1, 0, { key: 'pins-more', hidden })
    return rows
  })

  // Tanlangan qator foni bitta: kunlar orasida sirpanib o'tadi.
  const listRef = ref(null)
  const marker = ref(null)
  const moveMarker = async () => {
    await nextTick()
    const row = listRef.value?.querySelector('.history-row.is-active')
    marker.value = row ? { transform: `translateY(${row.offsetTop}px)`, height: `${row.firstElementChild.offsetHeight}px` } : null
  }
  watch([() => store.questionParams.date, entries, dayQuestions, questionsOpen], moveMarker)

  // Kalendardan tanlangan kun ro'yxatning ko'rinmaydigan joyida bo'lsa, o'sha qatorga suriladi.
  watch(
    () => store.questionParams.date,
    async () => {
      await nextTick()
      const box = containerRef.value
      const row = listRef.value?.querySelector('.history-item.is-active')
      if (!box || !row) return
      const area = box.getBoundingClientRect()
      const { top, bottom } = row.getBoundingClientRect()
      if (top < area.top || bottom > area.bottom)
        box.scrollTo({ top: box.scrollTop + top - area.top - 40, behavior: 'smooth' })
    }
  )

  const onScroll = () => {
    const el = containerRef.value
    if (
      el.scrollTop + el.clientHeight >= el.scrollHeight - 40 &&
      !store.listLoading &&
      store.totalList > store.list.length
    ) {
      store.listParams.page++
      store.getList(true)
    }
  }

  onMounted(() => {
    store.listParams.page = 1
    store.getList()
    moveMarker()
  })
</script>

<template>
  <div class="ai-side flex flex-col h-full px-3 py-4">
    <div class="flex items-center justify-between gap-2 h-8 mb-4 pl-1 shrink-0">
      <h2 class="text-lg font-semibold text-textColor0 truncate">
        {{ $t('aiConversation.form.chatHistory') }}
      </h2>
      <UIDayPicker
        v-if="store.list.length"
        :formatted-value="store.questionParams.date"
        :is-date-disabled="noChat"
        :max-date="dayjs(store.today).valueOf()"
        :disabled="store.loading"
        :quick="false"
        placement="bottom-end"
        @update:formatted-value="onPickDay"
      >
        <template #trigger="{ open }">
          <button
            type="button"
            class="day-btn"
            :class="open ? 'is-open' : ''"
            :disabled="store.loading"
            :title="$t('dayPicker.pickDay')"
            :aria-label="$t('dayPicker.pickDay')"
            :aria-expanded="open"
            @click="store.loadAllDays()"
          >
            <n-icon size="20"><CalendarLtr20Regular /></n-icon>
          </button>
        </template>
      </UIDayPicker>
    </div>

    <button
      type="button"
      :disabled="store.loading || store.newChatLoading"
      class="new-chat-btn flex items-center justify-center gap-2 w-full rounded-xl py-2.5 mb-3 text-white font-medium text-base bg-primary cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-default"
      @click="onNewChat"
    >
      <n-icon size="20" class="new-chat-btn__icon">
        <Add24Filled />
      </n-icon>
      {{ $t('aiConversation.form.newChat') }}
    </button>

    <n-input
      v-if="hasTitles"
      v-model:value="search"
      :bordered="false"
      class="search-input skip-format mb-3 shrink-0 h-11! text-base!"
      :placeholder="$t('aiConversation.form.searchConversations')"
      clearable
    >
      <template #prefix>
        <n-icon size="20" class="text-textColor3">
          <Search24Regular />
        </n-icon>
      </template>
    </n-input>

    <div ref="containerRef" class="ai-side__scroll flex-1 min-h-0 overflow-y-auto" @scroll="onScroll">
      <SavedQuestions @picked="emit('picked')" />
      <div v-if="store.listLoading && !store.list.length" class="ai-side__skeleton" aria-hidden="true">
        <span v-for="i in 5" :key="i"></span>
      </div>
      <p v-else-if="!filteredList.length" class="ai-rise px-2 py-6 text-center text-sm text-textColor3">
        {{ $t('aiConversation.form.emptyHistory') }}
      </p>
      <div v-else ref="listRef" class="relative">
        <Transition name="ai-fade">
          <span v-if="marker" class="ai-side__marker" :style="marker"></span>
        </Transition>
        <TransitionGroup name="history">
          <div
            v-for="({ key, label, item, hidden }, index) in entries"
            :key="key"
            :class="
              item
                ? ['history-row', isActive(item) ? 'is-active' : '']
                : label
                  ? ['history-label', index ? 'mt-4' : 'mt-1']
                  : ''
            "
            :style="item ? { animationDelay: `${Math.min(index, 12) * 35}ms` } : undefined"
          >
            <template v-if="item">
              <button
                type="button"
                :disabled="store.loading"
                :aria-current="isActive(item) || undefined"
                class="history-item"
                :class="isActive(item) ? 'is-active' : ''"
                @click="onSelect(item)"
              >
                <n-icon size="18" class="history-item__icon">
                  <Pin20Regular v-if="isPinned(item)" />
                  <Chat20Regular v-else />
                </n-icon>
                <span class="flex-1 min-w-0 truncate">{{ item.question || dayLabel(item.date) }}</span>
              </button>
              <button
                v-if="isActive(item) && dayQuestions.length"
                type="button"
                class="history-toggle"
                :class="questionsOpen ? 'is-open' : ''"
                :title="$t(`aiConversation.questions.${questionsOpen ? 'hide' : 'show'}`)"
                :aria-label="$t(`aiConversation.questions.${questionsOpen ? 'hide' : 'show'}`)"
                :aria-expanded="questionsOpen"
                @click="questionsOpen = !questionsOpen"
              >
                <n-icon size="18"><ChevronDown20Regular /></n-icon>
              </button>
              <HistoryMenu :date="item.date" />
              <DayQuestions
                v-if="isActive(item) && questionsOpen && dayQuestions.length"
                :questions="dayQuestions"
                @picked="emit('picked')"
              />
            </template>
            <template v-else-if="label">{{ label }}</template>
            <MoreToggle v-else v-model:expanded="pinsExpanded" :hidden="hidden" />
          </div>
        </TransitionGroup>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .ai-side__scroll {
    scrollbar-width: thin;
  }
  .search-input {
    --n-color: var(--surface-ground) !important;
    --n-color-focus: var(--surface-ground) !important;
    border: 1px solid var(--surface-line);
    border-radius: 0.75rem;
  }

  .day-btn {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    cursor: pointer;
    color: var(--color-textColor2);
    transition: background-color 0.2s ease;
  }
  .day-btn:not(:disabled):hover,
  .day-btn.is-open {
    background: color-mix(in srgb, var(--color-textColor0) 10%, transparent);
  }
  .day-btn.is-open {
    color: var(--primary-color);
  }
  .day-btn:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .day-btn:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }

  .new-chat-btn {
    transition:
      filter 0.2s ease,
      transform 0.18s ease;
  }
  .new-chat-btn:not(:disabled):hover {
    filter: brightness(1.08);
  }
  .new-chat-btn:not(:disabled):active {
    transform: scale(0.98);
  }
  .new-chat-btn__icon {
    transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .new-chat-btn:not(:disabled):hover .new-chat-btn__icon {
    transform: rotate(90deg);
  }

  .ai-side__marker {
    position: absolute;
    inset: 0 0 auto;
    border-radius: 10px;
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
    transition:
      transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.34s ease,
      opacity 0.2s ease;
  }
  .history-label {
    margin-bottom: 6px;
    padding: 0 8px;
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    color: var(--color-textColor3);
  }
  .history-row {
    position: relative;
    margin-bottom: 2px;
    animation: ai-rise 0.36s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }
  .history-move {
    transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .history-leave-active {
    display: none;
  }
  /* ⋮ tanlangan qatorda va sichqoncha ustida; telefonda doim ko'rinadi. */
  @media (hover: hover) {
    .history-row:not(:hover, :focus-within, .is-active) :deep(.history-more:not(.is-open)) {
      opacity: 0;
    }
  }
  .history-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 40px;
    padding: 0 38px 0 8px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    color: var(--color-textColor0);
    transition:
      background-color 0.2s ease,
      color 0.2s ease;
  }
  .history-item.is-active {
    padding-right: 66px;
  }
  .history-toggle {
    position: absolute;
    top: 6px;
    right: 36px;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    cursor: pointer;
    color: var(--color-textColor2);
    transition: background-color 0.2s ease;
  }
  .history-toggle:hover {
    background: color-mix(in srgb, var(--color-textColor0) 10%, transparent);
  }
  .history-toggle:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
  .history-toggle .n-icon {
    transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .history-toggle.is-open .n-icon {
    transform: rotate(180deg);
  }
  .history-item:disabled {
    cursor: default;
  }
  .history-item:not(.is-active, :disabled):hover {
    background: color-mix(in srgb, var(--color-textColor0) 6%, transparent);
  }
  .history-item:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
  .history-item.is-active {
    color: var(--primary-color);
  }
  .history-item__icon {
    flex-shrink: 0;
    color: var(--color-textColor3);
    transition:
      color 0.2s ease,
      transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .history-item:not(:disabled):hover .history-item__icon {
    transform: translateX(2px);
  }
  .is-active .history-item__icon {
    color: inherit;
  }
  .ai-side__skeleton span {
    display: block;
    height: 40px;
    margin-bottom: 6px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--color-textColor0) 7%, transparent);
    animation: ai-pulse 1.2s ease-in-out infinite alternate;
  }
</style>
