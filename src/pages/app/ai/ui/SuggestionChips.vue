<script setup>
  import { useAccountStore, useAIConversationStore } from '@/store/modules/index.js'
  import { Star24Filled } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'
  import ThreeStar from '@/assets/icons/threeStar.svg'

  const props = defineProps({
    showPanel: {
      type: Boolean,
      default: true
    }
  })

  const store = useAIConversationStore()

  const accountStore = useAccountStore()
  const { t } = i18n.global

  // [savol kaliti, kerakli ruxsat]. Har savol faqat bitta mavzuda turadi va faqat Aida to'g'ri javob
  // bergan savollar qo'yiladi (30.12.2026 da prod'da sinalgan).
  const TOPICS = {
    attendance: [
      ['atWork', 'turnstile-dashboard-read'],
      ['absent', 'turnstile-dashboard-read'],
      ['excused', 'turnstile-dashboard-read'],
      ['noSchedule', 'turnstile-dashboard-read']
    ],
    leave: [
      ['onLeave', 'hr-vacations-read'],
      ['leaveSoon', 'hr-vacations-read'],
      ['leaveApply'],
      ['leaveDays']
    ],
    orders: [
      ['orderCreate', 'hr-commands-read'],
      ['orderLeave', 'hr-commands-read'],
      ['orderTrip', 'hr-commands-read'],
      ['orderSign', 'hr-commands-read']
    ],
    workers: [
      ['workerCount', 'hr-workers-read'],
      ['workerAge', 'hr-workers-read'],
      ['workerContract', 'hr-workers-read'],
      ['workerHire', 'hr-contracts-read'],
      ['workerDismiss', 'hr-commands-read']
    ],
    me: [['mySchedule'], ['myHr'], ['myLeave'], ['mySalary'], ['myCertificate']]
  }
  // Aida taklif bermasa: har mavzudan bittadan.
  const FALLBACK = ['atWork', 'onLeave', 'orderCreate', 'workerCount', 'mySchedule', 'leaveApply', 'myHr']
  // Kichik oynada joy kam: salomlashuv kesilib qolmasin.
  const limit = computed(() => (props.showPanel ? 4 : 3))

  const textOf = (key) => t(`aiConversation.suggestions.${key}`)
  // Bir savol har xil tilda yoki alifboda kelishi mumkin (Aida ruschada ham «Kimlar ta'tilda?» beradi):
  // matn emas, savolning kaliti solishtiriladi.
  const keyByText = new Map(
    i18n.global.availableLocales.flatMap((locale) =>
      Object.entries(i18n.global.getLocaleMessage(locale).aiConversation?.suggestions || {}).map(
        ([key, text]) => [text, key]
      )
    )
  )
  const allowed = computed(() =>
    Object.entries(TOPICS).map(([topic, list]) => ({
      key: topic,
      keys: list
        .filter(([, permission]) => !permission || accountStore.checkPermission(permission))
        .map(([key]) => key)
    }))
  )

  // Kichik oynada yon panel yo'q: saqlangan savollar takliflar boshida turadi.
  const saved = computed(() => (props.showPanel ? [] : store.saved.slice(0, 2)))
  const forYou = computed(() => {
    const keys = allowed.value.flatMap((topic) => topic.keys)
    const base = store.suggestions.length
      ? store.suggestions
      : FALLBACK.filter((key) => keys.includes(key)).map(textOf)
    const unique = new Map()
    ;[...saved.value, ...base].forEach((text) => {
      const key = keyByText.get(text)
      const id = key || text
      // Tanish savol foydalanuvchi tilida ko'rsatiladi, saqlangani o'z holicha.
      if (!unique.has(id)) unique.set(id, saved.value.includes(text) || !key ? text : textOf(key))
    })
    return new Map([...unique].slice(0, limit.value))
  })
  // «Siz uchun»da bor savol mavzusida qaytarilmaydi; savoli qolmagan mavzu chiqmaydi.
  const topics = computed(() =>
    [
      { key: 'forYou', items: [...forYou.value.values()] },
      ...allowed.value.map(({ key, keys }) => ({
        key,
        items: keys
          .filter((item) => !forYou.value.has(item))
          .slice(0, limit.value)
          .map(textOf)
      }))
    ].filter((topic) => topic.items.length)
  )
  const active = ref('forYou')
  const onTopic = (key, e) => {
    active.value = key
    // Telefonda qator yonga suriladi: tanlangan mavzu to'liq ko'rinsin.
    e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }
</script>

<template>
  <div class="w-full max-w-[800px] mx-auto py-3" :class="showPanel ? 'is-page px-4' : ''">
    <div class="topics" :class="showPanel ? 'sm:justify-center' : ''">
      <button
        v-for="topic in topics"
        :key="topic.key"
        type="button"
        class="topic"
        :class="active === topic.key ? 'is-active' : ''"
        :aria-pressed="active === topic.key"
        @click="onTopic(topic.key, $event)"
      >
        {{ $t(`aiConversation.topics.${topic.key}`) }}
      </button>
    </div>
    <!-- Hamma mavzu bitta katakda: balandlik eng uzuniga teng, mavzu almashganda oyna sakramaydi. -->
    <div class="grid grid-cols-1">
      <div
        v-for="topic in topics"
        :key="topic.key"
        class="topic-items"
        :class="[
          active === topic.key ? 'ai-stagger' : 'invisible',
          showPanel ? 'sm:justify-center' : ''
        ]"
      >
        <button
          v-for="text in topic.items"
          :key="text"
          type="button"
          :disabled="store.loading"
          :class="
            showPanel
              ? 'suggestion-chip-page gap-2.5 px-4 py-2 text-base'
              : 'suggestion-chip gap-2 px-3 py-1.5 text-sm'
          "
          class="flex items-center rounded-2xl suggestion-btn text-textColor0 font-medium text-left cursor-pointer"
          @click="store.sendSuggestion(text)"
        >
          <n-icon :size="showPanel ? 22 : 18" class="shrink-0">
            <Star24Filled v-if="saved.includes(text)" class="text-primary" />
            <ThreeStar v-else />
          </n-icon>
          <span>{{ text }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .topics {
    display: flex;
    gap: 6px;
    margin-bottom: 12px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .topic {
    flex-shrink: 0;
    height: 32px;
    padding: 0 12px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    color: var(--color-textColor2);
    transition:
      color 0.2s ease,
      background-color 0.2s ease;
  }
  .topic:hover {
    color: var(--color-textColor0);
    background: color-mix(in srgb, var(--color-textColor0) 6%, transparent);
  }
  .topic.is-active {
    color: #fff;
    background: var(--primary-color);
  }
  .topic:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
  .topic-items {
    grid-area: 1 / 1;
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 8px;
    min-width: 0;
  }
  /* Telefonda bitta qator, yonga suriladi: salomlashuvga joy qoladi. */
  @media (max-width: 639px) {
    .topic-items {
      flex-wrap: nowrap;
      justify-content: flex-start;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .topic-items .suggestion-btn {
      flex-shrink: 0;
      white-space: nowrap;
    }
    .is-page .topics,
    .is-page .topic-items {
      margin-inline: -16px;
      padding-inline: 16px;
    }
  }
  .suggestion-btn {
    transition:
      transform 0.2s ease,
      filter 0.2s ease;
  }
  .suggestion-btn:hover {
    filter: brightness(0.96);
    transform: translateY(-2px);
  }
  .suggestion-btn:active {
    transform: scale(0.97);
  }
  .suggestion-chip {
    background: #eff8ff;
  }
  [data-theme='dark'] .suggestion-chip {
    background: rgba(18, 121, 240, 0.14);
  }

  .suggestion-chip-page {
    background: rgba(209, 233, 255, 0.5);
  }
  [data-theme='dark'] .suggestion-chip-page {
    background: rgba(18, 121, 240, 0.14);
  }
</style>
