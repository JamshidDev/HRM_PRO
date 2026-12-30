<script setup>
  import {
    ChevronDown20Regular,
    ChevronUp20Regular,
    Dismiss20Regular,
    Search20Regular
  } from '@vicons/fluent'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import { clearPaint, findRanges, paint } from './chatFind.js'

  const props = defineProps({ container: { type: Object, default: null } })

  const store = useAIConversationStore()
  const inputRef = ref(null)
  const query = ref('')
  const index = ref(-1)
  const total = ref(0)
  let ranges = []

  const show = () => {
    paint(ranges, index.value)
    const box = props.container
    const range = ranges[index.value]
    if (!box || !range) return
    const top = range.getBoundingClientRect().top - box.getBoundingClientRect().top
    // Keng jadval o'z ichida yon tomonga suriladi.
    for (let el = range.startContainer.parentElement; el && el !== box; el = el.parentElement) {
      if (el.scrollWidth <= el.clientWidth || getComputedStyle(el).overflowX === 'visible') continue
      const rect = range.getBoundingClientRect()
      const area = el.getBoundingClientRect()
      if (rect.left < area.left || rect.right > area.right)
        el.scrollLeft += rect.left - area.left - el.clientWidth / 2
    }
    // Ekranda ko'rinib turgan bo'lsa, suhbat joyidan qimirlamaydi.
    if (top > 56 && top < box.clientHeight - 56) return
    box.scrollTo({ top: box.scrollTop + top - box.clientHeight / 2, behavior: 'smooth' })
  }

  // Qidiruv boshlangan joy. So'z harfma-harf yozilganda suhbat surilsa ham hisob shu joydan olinadi.
  let anchor = null
  const resetAnchor = () => (anchor = null)

  // Ekranda ko'rinib turganlarining oxirgisi, bo'lmasa turgan joyga eng yaqini (tepada yoki pastda).
  const nearest = () => {
    const box = props.container
    if (!box || !ranges.length) return -1
    const offset = box.scrollTop - anchor - box.getBoundingClientRect().top
    let best = 0
    let bestGap = Infinity
    ranges.forEach((range, i) => {
      const rect = range.getBoundingClientRect()
      const gap = Math.max(-(rect.top + offset), rect.bottom + offset - box.clientHeight, 0)
      if (gap < bestGap || (gap === 0 && bestGap === 0)) {
        best = i
        bestGap = gap
      }
    })
    return best
  }
  const search = () => {
    anchor ??= props.container?.scrollTop ?? 0
    ranges = findRanges(props.container, query.value)
    total.value = ranges.length
    index.value = nearest()
    show()
  }
  // Suhbat o'zgardi (yangi javob, matn ochilishi): sanoq yangilanadi, turgan joy saqlanadi.
  const refresh = () => {
    const old = ranges[index.value]
    ranges = findRanges(props.container, query.value)
    total.value = ranges.length
    // Tepaga eski xabarlar yuklansa raqam siljiydi, lekin turgan so'z o'sha-o'sha qoladi.
    const same = old
      ? ranges.findIndex(
          (r) => r.startContainer === old.startContainer && r.startOffset === old.startOffset
        )
      : -1
    index.value = same >= 0 ? same : Math.min(Math.max(index.value, 0), ranges.length - 1)
    paint(ranges, index.value)
  }
  const move = (step) => {
    if (!ranges.length) return
    resetAnchor()
    index.value = (index.value + step + ranges.length) % ranges.length
    show()
  }
  const close = () => (store.searchOpen = false)
  const onKeydown = (e) => {
    if (e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (e.isComposing) return
      e.preventDefault()
      move(e.key === 'ArrowDown' || (e.key === 'Enter' && e.shiftKey) ? 1 : -1)
    }
  }

  watch(query, (now, before) => {
    // Butunlay boshqa so'z: hozir ko'rinib turgan joydan qidiriladi.
    if (!before || !(now.startsWith(before) || before.startsWith(now))) resetAnchor()
    search()
  })
  // Boshqa kun ochilsa, shu so'z o'sha kundan qidiriladi.
  let dayChanged = false
  watch(
    () => store.threadVersion,
    () => (dayChanged = true)
  )

  let timer = 0
  const observer = new MutationObserver(() => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (dayChanged) {
        resetAnchor()
        search()
      } else refresh()
      dayChanged = false
    }, 120)
  })
  onMounted(() => {
    inputRef.value?.focus()
    if (!props.container) return
    // Foydalanuvchi o'zi surdi: endi yangi joydan hisoblanadi.
    for (const name of ['wheel', 'touchmove', 'pointerdown'])
      props.container.addEventListener(name, resetAnchor, { passive: true })
    observer.observe(props.container, { childList: true, subtree: true, characterData: true })
  })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    observer.disconnect()
    for (const name of ['wheel', 'touchmove', 'pointerdown'])
      props.container?.removeEventListener(name, resetAnchor)
    clearPaint()
  })
</script>

<template>
  <div class="chat-find" role="search">
    <div class="chat-find__box">
      <n-icon size="20" class="text-textColor3 shrink-0"><Search20Regular /></n-icon>
      <input
        ref="inputRef"
        v-model="query"
        type="text"
        class="chat-find__input skip-format"
        :placeholder="$t('aiConversation.find.title')"
        :aria-label="$t('aiConversation.find.title')"
        @keydown="onKeydown"
      />
      <span v-if="query.trim()" class="chat-find__count" aria-live="polite">
        {{ total ? `${index + 1} / ${total}` : $t('aiConversation.find.empty') }}
      </span>
      <button
        type="button"
        class="chat-find__btn"
        :disabled="!total"
        :title="$t('aiConversation.find.prev')"
        :aria-label="$t('aiConversation.find.prev')"
        @click="move(-1)"
      >
        <n-icon size="20"><ChevronUp20Regular /></n-icon>
      </button>
      <button
        type="button"
        class="chat-find__btn"
        :disabled="!total"
        :title="$t('aiConversation.find.next')"
        :aria-label="$t('aiConversation.find.next')"
        @click="move(1)"
      >
        <n-icon size="20"><ChevronDown20Regular /></n-icon>
      </button>
      <button
        type="button"
        class="chat-find__btn"
        :title="$t('aiConversation.actions.close')"
        :aria-label="$t('aiConversation.actions.close')"
        @click="close"
      >
        <n-icon size="20"><Dismiss20Regular /></n-icon>
      </button>
    </div>
  </div>
</template>

<style scoped>
  .chat-find {
    flex-shrink: 0;
    width: 100%;
    max-width: 800px;
    height: 60px;
    margin: 0 auto;
    padding: 8px 0;
    overflow: hidden;
  }
  .chat-find__box {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 44px;
    padding: 0 6px 0 14px;
    border: 1px solid var(--surface-line);
    border-radius: 14px;
    background: var(--surface-section);
    transition: border-color 0.2s ease;
  }
  .chat-find__box:focus-within {
    border-color: var(--primary-color);
  }
  .chat-find__input {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0 6px;
    font-size: 15px;
    color: var(--color-textColor0);
    background: transparent;
    outline: none;
  }
  .chat-find__input::placeholder {
    color: var(--color-textColor3);
  }
  .chat-find__count {
    flex-shrink: 0;
    padding-right: 4px;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: var(--color-textColor2);
  }
  .chat-find__btn {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 9px;
    cursor: pointer;
    color: var(--color-textColor2);
    transition: background-color 0.2s ease;
  }
  .chat-find__btn:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .chat-find__btn:not(:disabled):hover {
    background: color-mix(in srgb, var(--color-textColor0) 8%, transparent);
  }
  .chat-find__btn:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
</style>
