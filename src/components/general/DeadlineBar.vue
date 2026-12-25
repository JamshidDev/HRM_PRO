<script>
  import { ChevronDown16Regular, Dismiss16Regular, Pin16Filled, Pin16Regular } from '@vicons/fluent'

  // ✕ bosilsa yopiladi; sahifa yangilanganda (reload) yana chiqadi — EimzoNoticeBar bilan bir xil.
  const dismissed = ref(false)
</script>

<script setup>
  import { onClickOutside, useEventListener, useLocalStorage } from '@vueuse/core'
  import { useServerNow } from '@/composables/useServerNow.js'
  import { useDeadlineNoticeStore } from '@/store/modules/index.js'
  import { noticeStatus, visibleNotices } from '@/utils/deadlineNotices.js'
  import DeadlineRow from './DeadlineRow.vue'

  // Muddatlar paneli: ekranda foydalanuvchi tanlagani yoki eng kam qolgani, boshqalari «+N» ostida yig'ilgan.
  const store = useDeadlineNoticeStore()
  const now = useServerNow()
  // Tanlov shu brauzerda saqlanadi (0 — tanlanmagan); muddati tugasa yana eng kam qolgani chiqadi.
  const pinnedId = useLocalStorage('deadline-pinned', 0)
  const items = computed((prev) => {
    const list = visibleNotices(store.visibleList, now.value).map((item) => ({
      item,
      active: noticeStatus(item, now.value) === 'active'
    }))
    const main = list.find((v) => v.active && v.item.id === pinnedId.value)
    const next = main ? [main, ...list.filter((v) => v !== main)] : list
    // Tarkib o'zgarmagan bo'lsa eski massiv qaytadi — panel har soniyada qayta chizilmaydi.
    const same =
      prev?.length === next.length &&
      next.every((v, i) => v.item === prev[i].item && v.active === prev[i].active)
    return same ? prev : next
  })
  const isPinned = computed(() => items.value[0]?.item.id === pinnedId.value)
  const pin = (id) => {
    pinnedId.value = id
    expanded.value = false
  }
  const rest = computed(() => items.value.slice(1))
  const visible = computed(() => !dismissed.value && items.value.length > 0)

  const expanded = ref(false)
  const cardRef = ref(null)
  onClickOutside(cardRef, () => (expanded.value = false))
  watch(
    () => rest.value.length,
    (n) => {
      if (!n) expanded.value = false
    }
  )

  onMounted(() => store._loadVisible())
  useEventListener(document, 'visibilitychange', () => {
    if (!document.hidden) store.refreshVisible()
  })

  // Panel kontent (#mainContent) ustiga qancha tushishi `--career-bar-h` orqali beriladi — sarlavhalar uning ostiga suriladi.
  const barRef = ref(null)
  let barHeight = null
  const setBarHeight = (h) => {
    if (h === barHeight) return
    barHeight = h
    document.documentElement.style.setProperty('--career-bar-h', `${h}px`)
  }
  const measure = () => {
    const el = barRef.value
    if (!el) return setBarHeight(0)
    const mainTop = document.getElementById('mainContent')?.getBoundingClientRect().top ?? 0
    setBarHeight(Math.max(0, Math.round(el.offsetHeight - mainTop)))
  }
  let ro = null
  watch(
    barRef,
    (el) => {
      ro?.disconnect()
      if (!el) return setBarHeight(0)
      ro = new ResizeObserver(measure)
      ro.observe(el)
    },
    { flush: 'post' }
  )
  window.addEventListener('resize', measure)
  onBeforeUnmount(() => {
    ro?.disconnect()
    window.removeEventListener('resize', measure)
    setBarHeight(0)
  })
</script>

<template>
  <!-- Balandligi 0 bo'lgan sticky qator: karta sahifa ustida suzadi, joy egallamaydi. -->
  <div v-if="visible" class="sticky top-0 z-50 h-0 w-full" role="status">
    <div ref="barRef" class="pointer-events-none flex justify-center px-3 pt-2">
      <div ref="cardRef" class="pointer-events-auto relative max-w-[min(860px,100%)]" @keydown.esc="expanded = false">
        <div
          class="flex items-center gap-2 rounded-xl border border-surface-line bg-surface-section px-3 py-1.5 shadow-md"
        >
          <DeadlineRow :key="items[0].item.id" class="deadline-main" :item="items[0].item" />

          <button
            v-if="isPinned && rest.length"
            type="button"
            class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-primary transition-colors hover:bg-surface-ground"
            :aria-label="$t('deadlineNotices.unpin')"
            :title="$t('deadlineNotices.unpin')"
            @click="pin(0)"
          >
            <n-icon :size="14"><Pin16Filled /></n-icon>
          </button>

          <button
            v-if="rest.length"
            type="button"
            class="flex h-6 shrink-0 cursor-pointer items-center gap-0.5 rounded-md bg-surface-ground px-1.5 text-xs font-semibold text-textColor2 transition-colors hover:text-textColor1"
            :aria-expanded="expanded"
            :aria-label="$t('deadlineNotices.more', { n: rest.length })"
            :title="$t('deadlineNotices.more', { n: rest.length })"
            @click="expanded = !expanded"
          >
            +{{ rest.length }}
            <n-icon
              :size="14"
              class="transition-transform duration-200"
              :class="{ 'rotate-180': expanded }"
            >
              <ChevronDown16Regular />
            </n-icon>
          </button>

          <button
            type="button"
            class="-mr-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-textColor3 transition-colors hover:bg-surface-ground hover:text-textColor1"
            :aria-label="$t('content.close')"
            @click="dismissed = true"
          >
            <n-icon :size="14"><Dismiss16Regular /></n-icon>
          </button>
        </div>

        <!-- Ro'yxat ustiga ochiladi — sahifa siljimaydi -->
        <transition name="deadline-list">
          <ul
            v-if="expanded"
            class="absolute left-1/2 top-full mt-1 max-h-[50vh] w-max min-w-full max-w-[min(860px,calc(100vw-24px))] -translate-x-1/2 divide-y divide-surface-line overflow-y-auto rounded-xl border border-surface-line bg-surface-section px-3 shadow-md"
          >
            <li v-for="v in rest" :key="v.item.id" class="flex items-center gap-2 py-2">
              <DeadlineRow :item="v.item" />
              <button
                v-if="v.active"
                type="button"
                class="-mr-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-textColor3 transition-colors hover:bg-surface-ground hover:text-primary"
                :aria-label="$t('deadlineNotices.pin')"
                :title="$t('deadlineNotices.pin')"
                @click="pin(v.item.id)"
              >
                <n-icon :size="14"><Pin16Regular /></n-icon>
              </button>
            </li>
          </ul>
        </transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .deadline-list-enter-active,
  .deadline-list-leave-active {
    transition:
      opacity 0.18s ease,
      transform 0.18s ease;
  }
  .deadline-list-enter-from,
  .deadline-list-leave-to {
    opacity: 0;
    transform: translateY(-6px);
  }
  /* Asosiy muddat almashganda yangisi yumshoq chiqadi */
  .deadline-main {
    animation: deadline-main-in 0.2s ease-out;
  }
  @keyframes deadline-main-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .deadline-main {
      animation: none;
    }
    .deadline-list-enter-active,
    .deadline-list-leave-active {
      transition: none;
    }
  }
</style>
