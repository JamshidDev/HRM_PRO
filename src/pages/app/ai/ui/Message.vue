<script setup>
  import { sanitizeHtml } from '@/utils/sanitize.js'
  import {
    Speaker224Regular,
    Stop24Filled,
    Mic20Regular,
    ArrowRight16Regular
  } from '@vicons/fluent'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import StepsCard from './StepsCard.vue'
  import WorkerCard from './WorkerCard.vue'
  const props = defineProps({
    data: {
      type: Object,
      required: true
    },
    showPanel: {
      type: Boolean,
      default: true
    }
  })

  const isBot = computed(() => props.data?.bot)
  const store = useAIConversationStore()
  const router = useRouter()
  const meta = computed(() => props.data?.meta || null)
  const speaking = computed(() => store.speakingKey === props.data?.key)
  // Tuzilgan javob bo'lsa — karta; eski tarix yozuvlari markdown bo'lib qoladi.
  const card = computed(() => {
    if (!isBot.value || !meta.value) return null
    if (meta.value.tur === 'xodim' && meta.value.xodimlar?.length) return 'worker'
    if (meta.value.qadamlar?.length && typeof meta.value.qadamlar[0] === 'string') return 'steps'
    return null
  })

  // Aida havolasi ichki marshrut bo'lsa — sahifaga o'tiladi, modal yopiladi.
  const goTo = () => {
    const path = meta.value?.havola
    if (!path || !path.startsWith('/')) return
    store.closeModal()
    router.push(path)
  }
</script>

<template>
  <div class="flex w-full mb-6" :class="[isBot ? 'justify-start' : 'justify-end']">
    <div class="flex items-end" :class="[showPanel ? 'max-w-full' : 'max-w-[92%]']">
      <div
        :class="[
          isBot ? 'bot-bubble rounded-bl-none' : 'bg-primary! text-white! rounded-br-none',
          showPanel ? 'p-4' : 'p-3'
        ]"
        class="inline-block border border-surface-line rounded-2xl"
      >
        <WorkerCard v-if="card === 'worker'" :meta="meta" />
        <StepsCard v-else-if="card === 'steps'" :meta="meta" :compact="!showPanel" />
        <div
          v-else
          :class="[isBot ? 'text-surface!' : 'text-white!', showPanel ? 'text-base' : 'text-sm']"
          class="prose w-auto"
          v-html="sanitizeHtml(data?.text)"
        ></div>

        <div
          v-if="isBot && (meta?.havola || meta?.variantlar?.length)"
          class="flex flex-col gap-2 mt-3"
        >
          <button
            v-if="meta?.havola?.startsWith('/')"
            type="button"
            @click="goTo"
            class="ai-chip self-start inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium cursor-pointer"
          >
            {{ $t('aiConversation.voice.goToPage') }}
            <n-icon size="14"><ArrowRight16Regular /></n-icon>
          </button>
          <template v-if="meta?.variantlar?.length">
            <span class="text-sm text-secondary">{{ $t('aiConversation.voice.didYouMean') }}</span>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="v in meta.variantlar"
                :key="v.id"
                type="button"
                :disabled="store.loading"
                @click="store.sendVariant(v)"
                class="ai-chip rounded-full px-3 py-1 text-sm cursor-pointer disabled:opacity-50"
              >
                {{ v.nomi }}
              </button>
            </div>
          </template>
        </div>

        <div v-if="isBot && meta?.takliflar?.length" class="flex flex-wrap gap-2 mt-3">
          <button
            v-for="text in meta.takliflar"
            :key="text"
            type="button"
            :disabled="store.loading"
            @click="store.sendSuggestion(text)"
            class="ai-chip rounded-full px-3 py-1 text-sm cursor-pointer disabled:opacity-50"
          >
            {{ text }}
          </button>
        </div>

        <div
          v-if="data?.time"
          class="flex items-center justify-start border-t mt-3 pt-1.5"
          :class="[isBot ? 'border-surface-line' : 'border-white/25']"
        >
          <p
            class="leading-none flex items-center gap-1 text-xs"
            :class="isBot ? 'text-secondary' : 'text-white/80'"
          >
            <n-icon v-if="data.voice" size="12"><Mic20Regular /></n-icon>
            {{ data.time }}
          </p>
          <button
            v-if="isBot && data.id"
            type="button"
            @click="store.speak(data)"
            :title="$t(speaking ? 'aiConversation.voice.stop' : 'aiConversation.voice.play')"
            class="ml-auto text-secondary hover:text-primary cursor-pointer leading-none"
          >
            <n-icon size="15">
              <Stop24Filled v-if="speaking" />
              <Speaker224Regular v-else />
            </n-icon>
          </button>
        </div>

        <!-- <div v-if="isBot" class="flex justify-between mt-4 text-secondary">
          <div class="flex gap-2">
            <n-icon class="cursor-pointer scale-100 hover:scale-[1.1] transition-all" size="20">
              <ThumbLike24Filled v-if="data.like === 2" class="text-info/50" />
              <ThumbLike20Regular @click="store.like(data.key, true)" v-else />
            </n-icon>
            <n-icon class="cursor-pointer scale-100 hover:scale-[1.1] transition-all" size="20">
              <ThumbDislike20Filled class="text-danger/50" v-if="data.like === 3" />
              <ThumbDislike20Regular @click="store.like(data.key, false)" v-else />
            </n-icon>
          </div>
          <div>
            <n-icon
              @click="Utils.copyToClipboard(data?.text, copied)"
              class="cursor-pointer scale-100 hover:scale-[1.1] transition-all"
              size="24"
            >
              <Copy16Regular />
            </n-icon>
          </div>
        </div> -->
      </div>
    </div>
  </div>
</template>

<style scoped>
  /* Bot javobi: oq karta, ingichka chegara va yumshoq soya. */
  .bot-bubble {
    background: #fff;
    border-color: #eaecf0 !important;
    box-shadow:
      0 1px 2px rgba(16, 24, 40, 0.04),
      0 4px 12px -4px rgba(16, 24, 40, 0.06);
  }
  .ai-chip {
    border: 1px solid #c7d7fe;
    background: #fff;
    color: var(--primary-color);
  }
  [data-theme='dark'] .ai-chip {
    background: rgba(46, 144, 250, 0.16);
    border-color: #0a4a8a;
  }
  [data-theme='dark'] .bot-bubble {
    background: var(--surface-section);
    border-color: var(--surface-line) !important;
    box-shadow: none;
  }
</style>

<style>
  .prose {
    strong {
      color: var(--color-textColor0) !important;
      font-weight: bold;
    }
    pre {
      background-color: var(--color-textColor0) !important;
      width: 100%;
      overflow: auto;
      margin-top: 10px;
      margin-bottom: 10px;
      display: inline-block !important;
      text-wrap: wrap;
    }
    p {
      margin-top: 2px;
      margin-bottom: 2px;
    }
  }
</style>
