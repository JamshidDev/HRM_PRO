<script setup>
  import { sanitizeHtml } from '@/utils/sanitize.js'
  import {
    Speaker224Regular,
    Stop24Filled,
    Mic20Regular,
    ArrowRight16Regular,
    ArrowClockwise20Regular,
    Checkmark20Regular,
    Copy20Regular,
    Edit20Regular,
    Star20Filled,
    Star20Regular,
    ErrorCircle20Regular,
    ThumbDislike20Filled,
    ThumbDislike20Regular,
    ThumbLike20Filled,
    ThumbLike20Regular
  } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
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
  const isSaved = computed(() => store.saved.includes(props.data?.question?.trim()))
  const meta = computed(() => props.data?.meta || null)
  const speaking = computed(() => store.speakingKey === props.data?.key)
  // Tuzilgan javob bo'lsa — karta; eski tarix yozuvlari markdown bo'lib qoladi.
  const card = computed(() => {
    if (!isBot.value || !meta.value) return null
    if (meta.value.tur === 'xodim' && meta.value.xodimlar?.length) return 'worker'
    if (meta.value.qadamlar?.length && typeof meta.value.qadamlar[0] === 'string') return 'steps'
    return null
  })

  // Yangi javob so'zma-so'z ochiladi. Matn birdan to'liq keladi: joyi oldindan band, sahifa sakramaydi.
  const textRef = ref(null)
  const revealWords = () => {
    const root = textRef.value
    if (!root || !props.data?.fresh || !isBot.value) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walker.nextNode()) if (walker.currentNode.data.trim()) nodes.push(walker.currentNode)
    const parts = nodes.map((node) => node.data.split(/(\s+)/))
    const total = parts.flat().filter((w) => w.trim()).length
    // Juda uzun javobda (jadval, ro'yxat) har so'z emas, butun matn yumshoq chiqadi.
    if (total > 250) return
    const step = Math.min(28, 1100 / total)
    let i = 0
    nodes.forEach((node, k) => {
      const box = document.createDocumentFragment()
      for (const word of parts[k]) {
        if (!word.trim()) {
          box.append(word)
          continue
        }
        const span = document.createElement('span')
        span.className = 'ai-word'
        span.style.animationDelay = `${Math.round(i++ * step)}ms`
        span.textContent = word
        box.append(span)
      }
      node.replaceWith(box)
    })
  }
  onMounted(revealWords)
  watch(() => props.data?.text, revealWords, { flush: 'post' })

  // Javob matnini oddiy matn qilib nusxalaydi (HTML belgilarisiz, qatorlar saqlanadi).
  const copied = ref(false)
  let copyTimer = 0
  const copy = () => {
    const html = sanitizeHtml(props.data?.text).replace(/<br\s*\/?>|<\/(p|li|h\d|tr|div)>/g, '$&\n')
    const text = new DOMParser().parseFromString(html, 'text/html').body.textContent
    Utils.copyToClipboard(text.replace(/\n{3,}/g, '\n\n').trim(), () => {
      copied.value = true
      clearTimeout(copyTimer)
      copyTimer = setTimeout(() => (copied.value = false), 1500)
    })
  }
  onBeforeUnmount(() => clearTimeout(copyTimer))

  // Aida havolasi ichki marshrut bo'lsa — sahifaga o'tiladi, modal yopiladi.
  const goTo = () => {
    const path = meta.value?.havola
    if (!path || !path.startsWith('/')) return
    store.closeModal()
    router.push(path)
  }
</script>

<template>
  <!-- Javob kelmadi yoki to'xtatildi: savol yo'qolmaydi, qayta yuborish mumkin -->
  <div v-if="data.failed" class="ai-rise flex w-full mb-6 justify-start">
    <div class="msg-failed" :class="data.failed === 'error' ? 'is-error' : ''" role="alert">
      <n-icon size="20" class="shrink-0"><ErrorCircle20Regular /></n-icon>
      <span>{{ $t(`aiConversation.failed.${data.failed}`) }}</span>
      <button
        v-if="data.retry"
        type="button"
        :disabled="store.loading"
        class="msg-failed__retry"
        @click="store.retry(data)"
      >
        <n-icon size="16"><ArrowClockwise20Regular /></n-icon>
        {{ $t('aiConversation.failed.retry') }}
      </button>
    </div>
  </div>
  <div
    v-else
    class="flex w-full mb-6"
    :data-key="data.key"
    :data-question="isBot ? undefined : ''"
    :class="[
      isBot ? 'justify-start' : 'justify-end',
      data.fresh ? (isBot ? 'ai-rise is-fresh' : 'ai-send') : ''
    ]"
  >
    <div class="flex items-end min-w-0" :class="[showPanel ? 'max-w-full' : 'max-w-[92%]']">
      <div
        :class="[
          isBot ? 'bot-bubble rounded-bl-none' : 'bg-primary! text-white! rounded-br-none',
          showPanel ? 'p-4' : 'p-3',
          store.editing?.key === data.key ? 'is-editing' : ''
        ]"
        class="msg-bubble inline-block min-w-0 max-w-full border border-surface-line rounded-2xl"
      >
        <WorkerCard v-if="card === 'worker'" data-find :meta="meta" />
        <StepsCard v-else-if="card === 'steps'" data-find :meta="meta" :compact="!showPanel" />
        <div
          v-else
          :class="[isBot ? 'text-surface!' : 'text-white!', showPanel ? 'text-base' : 'text-sm']"
          ref="textRef"
          data-find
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
            class="ai-go self-start inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium cursor-pointer"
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
                class="ai-chip rounded-2xl px-3 py-1.5 text-sm text-left cursor-pointer disabled:opacity-50"
              >
                {{ v.nomi }}
              </button>
            </div>
          </template>
        </div>

        <div v-if="isBot && meta?.takliflar?.length" class="ai-next flex flex-wrap gap-2 mt-3 pt-3">
          <button
            v-for="text in meta.takliflar"
            :key="text"
            type="button"
            :disabled="store.loading"
            @click="store.sendSuggestion(text)"
            class="ai-chip rounded-2xl px-3 py-1.5 text-sm text-left cursor-pointer disabled:opacity-50"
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
          <div v-if="!isBot && data.question?.trim()" class="ml-auto pl-3 flex items-center -mr-1.5">
            <button
              type="button"
              class="msg-act msg-act--user"
              :disabled="store.loading || store.voiceMode"
              :title="$t('aiConversation.edit.action')"
              :aria-label="$t('aiConversation.edit.action')"
              @click="store.startEdit(data)"
            >
              <n-icon size="18"><Edit20Regular /></n-icon>
            </button>
            <button
              type="button"
              class="msg-act msg-act--user msg-star"
              :class="isSaved ? 'is-on' : ''"
              :aria-pressed="isSaved"
              :title="$t(isSaved ? 'aiConversation.saved.remove' : 'aiConversation.saved.add')"
              :aria-label="$t('aiConversation.saved.add')"
              @click="store.toggleSaved(data.question)"
            >
              <n-icon size="18">
                <Star20Filled v-if="isSaved" />
                <Star20Regular v-else />
              </n-icon>
            </button>
          </div>
          <div v-if="isBot && data.id" class="ml-auto flex items-center -mr-1.5">
            <button
              type="button"
              class="msg-act"
              :title="$t(copied ? 'aiConversation.actions.copied' : 'aiConversation.actions.copy')"
              :aria-label="$t('aiConversation.actions.copy')"
              @click="copy"
            >
              <n-icon size="18">
                <Checkmark20Regular v-if="copied" />
                <Copy20Regular v-else />
              </n-icon>
            </button>
            <button
              type="button"
              class="msg-act"
              :class="data.like === 2 ? 'is-on' : ''"
              :aria-pressed="data.like === 2"
              :title="$t('aiConversation.actions.like')"
              :aria-label="$t('aiConversation.actions.like')"
              @click="store.like(data.key, true)"
            >
              <n-icon size="18">
                <ThumbLike20Filled v-if="data.like === 2" />
                <ThumbLike20Regular v-else />
              </n-icon>
            </button>
            <button
              type="button"
              class="msg-act"
              :class="data.like === 3 ? 'is-on' : ''"
              :aria-pressed="data.like === 3"
              :title="$t('aiConversation.actions.dislike')"
              :aria-label="$t('aiConversation.actions.dislike')"
              @click="store.like(data.key, false)"
            >
              <n-icon size="18">
                <ThumbDislike20Filled v-if="data.like === 3" />
                <ThumbDislike20Regular v-else />
              </n-icon>
            </button>
            <button
              type="button"
              class="msg-act"
              :class="speaking ? 'is-on' : ''"
              :title="$t(speaking ? 'aiConversation.voice.stop' : 'aiConversation.voice.play')"
              :aria-label="$t(speaking ? 'aiConversation.voice.stop' : 'aiConversation.voice.play')"
              @click="store.speak(data)"
            >
              <n-icon size="18">
                <Stop24Filled v-if="speaking" />
                <Speaker224Regular v-else />
              </n-icon>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .msg-act {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    cursor: pointer;
    color: var(--color-textColor3);
    transition:
      background-color 0.18s ease,
      color 0.18s ease,
      transform 0.18s ease;
  }
  .msg-act:active {
    transform: scale(0.88);
  }
  .msg-act.is-on .n-icon {
    animation: ai-pop 0.32s cubic-bezier(0.3, 1.5, 0.5, 1);
  }
  .msg-act:hover {
    background: var(--surface-ground);
    color: var(--color-textColor0);
  }
  .msg-act.is-on {
    color: var(--primary-color);
  }
  .msg-act:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .is-editing {
    outline: 2px solid rgba(255, 255, 255, 0.85);
    outline-offset: -5px;
  }
  .msg-act--user,
  .msg-act--user.is-on {
    color: #fff;
  }
  .msg-act--user:hover {
    color: #fff;
    background: rgba(255, 255, 255, 0.18);
  }
  .msg-act--user:focus-visible {
    outline-color: #fff !important;
  }
  .msg-act:focus-visible,
  .msg-failed__retry:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 1px;
  }
  .msg-failed {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    border-radius: 14px;
    font-size: 14px;
    color: var(--color-textColor1);
    border: 1px solid var(--surface-line);
    background: var(--surface-section);
  }
  .msg-failed.is-error {
    border-color: rgba(240, 68, 56, 0.4);
    background: color-mix(in srgb, #f04438 8%, var(--surface-section));
  }
  .msg-failed__retry {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 8px;
    font-weight: 500;
    cursor: pointer;
    color: var(--primary-color);
  }
  .msg-failed__retry:hover {
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
  }
  /* Bot javobi: oq karta, ingichka chegara va yumshoq soya. */
  .bot-bubble {
    background: #fff;
    border-color: #eaecf0 !important;
    box-shadow:
      0 1px 2px rgba(16, 24, 40, 0.04),
      0 4px 12px -4px rgba(16, 24, 40, 0.06);
  }
  /* Sahifaga o'tish asosiy amal: savol chiplaridan ajralib turadi. */
  .ai-go {
    color: #fff;
    background: var(--primary-color);
    transition:
      filter 0.18s ease,
      transform 0.18s ease;
  }
  .ai-go .n-icon {
    transition: transform 0.18s ease;
  }
  .ai-go:hover {
    filter: brightness(1.08);
  }
  .ai-go:hover .n-icon {
    transform: translateX(3px);
  }
  .ai-go:active,
  .ai-chip:active {
    transform: scale(0.97);
  }
  .ai-next {
    border-top: 1px dashed var(--surface-line);
  }
  .ai-chip {
    transition:
      background-color 0.18s ease,
      transform 0.18s ease;
    border: 1px solid #c7d7fe;
    background: #fff;
    color: var(--primary-color);
  }
  .ai-chip:not(:disabled):hover {
    background: #eff8ff;
  }
  [data-theme='dark'] .ai-chip,
  [data-theme='dark'] .ai-chip:not(:disabled):hover {
    color: #84caff;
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
