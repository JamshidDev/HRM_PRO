<script setup>
  // Bildirishnomalar drawer'i: tarix ro'yxati (API, sahifalab) va bitta xabar ko'rinishi.
  import dayjs from 'dayjs'
  import { useRouter } from 'vue-router'
  import i18n from '@/i18n/index.js'
  import {
    ArrowLeft20Regular,
    ChevronDown20Regular,
    ChevronUp20Regular,
    Clock16Regular,
    CommentMultipleCheckmark24Regular,
    Open16Regular,
    Search20Regular,
    ZoomIn20Regular
  } from '@vicons/fluent'
  import { useDebounce } from '@utils'
  import { UIChip, UIEditorViewer } from '@components'
  import { useNotificationStore } from '@stores'
  import { pickI18nText } from '@/utils/i18nText.js'
  import { usePushDetail } from '@/composables/usePushDetail.js'
  import NotificationItem from './NotificationItem.vue'
  import NotificationBlocks from './NotificationBlocks.vue'
  import NotificationFiles from './NotificationFiles.vue'
  import KindTile from './KindTile.vue'
  import NotificationListState from './NotificationListState.vue'
  import NotificationText from './NotificationText.vue'
  import {
    notificationBanner,
    notificationKind,
    notificationTarget,
    resolveTarget
  } from './notificationKind.js'
  const store = useNotificationStore()
  const router = useRouter()
  const { t } = i18n.global
  const { visible, view, detail, open, back, close } = usePushDetail()

  // ---- Ro'yxat (o'qilmaganlar birinchi) ----
  // «Yangi» / «O'qilganlar» sarlavhalari — faqat ikkala guruh ham bo'lsa.
  const firstReadId = computed(() => {
    const list = store.userNotifications
    const i = list.findIndex((n) => n.read_at)
    return i > 0 ? list[i].id : null
  })
  const firstUnreadId = computed(() => {
    const list = store.userNotifications
    return firstReadId.value && !list[0]?.read_at ? list[0].id : null
  })
  const listState = computed(() => {
    if (store.userNotifications.length) return null
    if (store.userNotificationsLoading) return 'loading'
    if (store.userNotificationsError) return 'error'
    return store.userNotificationsParams.search ? 'notFound' : 'empty'
  })
  const search = ref(store.userNotificationsParams.search)
  const onSearch = useDebounce(() => {
    store.userNotificationsParams.search = search.value?.trim() || null
    store._user_index(true)
  }, 500)

  const listEl = ref(null)
  const onScroll = () => {
    const el = listEl.value
    if (!el || store.userNotificationsLoading) return
    if (
      el.scrollTop + el.clientHeight + 40 > el.scrollHeight &&
      store.userNotificationsTotal > store.userNotifications.length
    ) {
      store.userNotificationsParams.page++
      store._user_index()
    }
  }

  // Drawer ochilganda tarix yangidan yuklanadi.
  watch(visible, (v) => {
    if (v) store._user_index(true)
  })

  // ---- Bitta xabar ----
  const data = computed(() => detail.value?.data || {})
  const kindInfo = computed(() => notificationKind(data.value))
  // Hammaga yuborilgan (tizim) xabarning standart yuqori rasmi — tur bo'yicha.
  const banner = computed(() => notificationBanner(data.value))
  const title = computed(() => pickI18nText(data.value.title))
  const message = computed(() => pickI18nText(data.value.message))
  const isHtml = computed(() => /<[a-z][\s\S]*>/i.test(message.value))
  // Kun (tepada: «Bugun» / «Kecha» / «05.12.2026») va vaqt (ostida, soat ikonkasi bilan: «09:05»).
  const date = computed(() => {
    const d = dayjs(detail.value?.created_at)
    if (!detail.value?.created_at || !d.isValid()) return null
    let day = d.format('DD.MM.YYYY')
    if (d.isSame(dayjs(), 'day')) day = t('content.today')
    else if (d.isSame(dayjs().subtract(1, 'day'), 'day')) day = t('content.yesterday')
    return { day, time: d.format('HH:mm') }
  })

  // Xabar bog'langan sahifa (hujjat va h.k.) — bo'lsa pastda tugma chiqadi.
  const target = computed(() => notificationTarget(data.value))
  const goTo = (route) => {
    if (!route) return
    close()
    router.push(route)
  }
  const openTarget = () => goTo(target.value)

  // v3: bloklar (jadval, kartalar), fayllar va tugmalar.
  const blocks = computed(() => (Array.isArray(data.value.blocks) ? data.value.blocks : []))
  const files = computed(() => (Array.isArray(data.value.attachments) ? data.value.attachments : []))
  // Jadval yoki fayl bo'lsa drawer kengroq ochiladi.
  const wide = computed(() => view.value === 'detail' && (blocks.value.length > 0 || files.value.length > 0))
  const filesRef = ref(null)
  const actions = computed(() => {
    const list = (Array.isArray(data.value.actions) ? data.value.actions : [])
      .map((a) => ({
        key: a.key,
        label: pickI18nText(a.label),
        primary: a.style === 'primary',
        run:
          a.type === 'download'
            ? () => filesRef.value?.download(a.file_id)
            : resolveTarget(a.target)
              ? () => goTo(resolveTarget(a.target))
              : null
      }))
      .filter((a) => a.label && a.run)
      .slice(0, 3)
    if (list.length) return list
    // Eski xabarlar: faqat bog'langan sahifa.
    if (!target.value) return []
    return [
      {
        key: 'open',
        primary: true,
        label: kindInfo.value.key === 'document' ? t('notification.openDocument') : t('content.open'),
        run: openTarget
      }
    ]
  })

  // ---- Oldingi / keyingi xabar (ro'yxatdan chiqmasdan ketma-ket o'qish) ----
  // Xabar qaysi ro'yxatdan ochilgan bo'lsa (drawer tarixi yoki panel) — o'shandagi tartib.
  // Paneldan ochilgan bo'lsa (`_from: 'panel'`) — panel ro'yxati: drawer tarixi ochilganda qayta
  // yuklanib, o'qilgan xabar pastga tushib ketadi va tartib buziladi.
  const fromPanel = computed(() => detail.value?._from === 'panel')
  const siblings = computed(() => {
    const id = detail.value?.id
    if (!id) return []
    const panel = store.userUnreadNotifications
    const history = store.userNotifications
    if (fromPanel.value && panel.some((n) => n.id === id)) return panel
    if (history.some((n) => n.id === id)) return history
    if (panel.some((n) => n.id === id)) return panel
    return []
  })
  const index = computed(() => siblings.value.findIndex((n) => n.id === detail.value?.id))
  const total = computed(() =>
    siblings.value === store.userNotifications
      ? store.userNotificationsTotal
      : store.userUnreadNotificationsTotal
  )
  const isHistory = computed(() => siblings.value === store.userNotifications)
  const loadingMore = computed(() =>
    isHistory.value ? store.userNotificationsLoading : store.userUnreadNotificationsLoading
  )
  const canPrev = computed(() => index.value > 0)
  // Yuklangan ro'yxat oxirida bo'lsa ham serverda yana bor — keyingi sahifa yuklanadi.
  const canNext = computed(
    () => index.value > -1 && (index.value < siblings.value.length - 1 || siblings.value.length < total.value)
  )
  const loadMore = () => {
    if (isHistory.value) {
      store.userNotificationsParams.page++
      store._user_index()
    } else {
      store.userUnreadNotificationsParams.page++
      store._userUnreadNotifications()
    }
  }
  const go = (step) => {
    if (loadingMore.value) return
    const from = detail.value?._from
    const next = siblings.value[index.value + step]
    if (next) return open({ ...next, _from: from })
    if (step > 0 && canNext.value) {
      const at = index.value
      loadMore()
      // Sahifa kelgach — navbatdagisini ochamiz (xato bo'lsa joyida qoladi).
      const stop = watch(loadingMore, (busy) => {
        if (busy) return
        stop()
        const n = siblings.value[at + 1]
        if (n) open({ ...n, _from: from })
      })
    }
  }
  // ↑ / ↓ klavishlari — faqat xabar ochiq va kursor matn maydonida bo'lmaganda.
  const onKey = (e) => {
    if (!visible.value || view.value !== 'detail') return
    if (/input|textarea/i.test(e.target?.tagName)) return
    if (e.key === 'ArrowUp' && canPrev.value) {
      e.preventDefault()
      go(-1)
    } else if (e.key === 'ArrowDown' && canNext.value) {
      e.preventDefault()
      go(1)
    }
  }
  onMounted(() => window.addEventListener('keydown', onKey))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

  // Rasm katta ko'rinishda — umumiy ko'ruvchi oynada.
  const openImage = () => {
    if (data.value.image_url) window.$MediaViewer?.showMediaViewer(data.value.image_url, 'jpg', { title: title.value })
  }
  const imageLoaded = ref(false)
  // Rasm ochilmasa (404 va h.k.) — bo'sh kulrang quti qolmasin, rasm umuman ko'rsatilmaydi.
  const imageFailed = ref(false)

  // Yangi xabar ochilganda: tepaga qaytish, rasm qayta «yumshoq» ochiladi.
  const detailEl = ref(null)
  watch(
    () => detail.value?.id,
    () => {
      imageLoaded.value = false
      imageFailed.value = false
      if (detailEl.value) detailEl.value.scrollTop = 0
    }
  )

  // Ochilgan o'qilmagan xabar o'qilgan deb belgilanadi.
  // Faqat haqiqiy (UUID) xabar — sinov/soxta xabarlar serverga yuborilmaydi.
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  watch(detail, (v) => {
    if (!v?.id || !UUID_RE.test(String(v.id))) return
    store._view_notification(v.id)
    if (!v.read_at) store._mark_read({ ids: [v.id] })
  })
</script>

<template>
  <!-- Telefonda ekrandan keng bo'lmasin (480px > 390px ekran — chap qismi kesilardi). -->
  <n-drawer v-model:show="visible" :width="wide ? 'min(640px, 100%)' : 'min(480px, 100%)'" placement="right" :auto-focus="false">
    <n-drawer-content closable body-content-style="padding:0;height:100%" :native-scrollbar="true">
      <template #header>
        <div v-if="view === 'detail'" class="flex items-center gap-2">
          <n-button quaternary circle size="small" @click="back">
            <template #icon>
              <n-icon><ArrowLeft20Regular /></n-icon>
            </template>
          </n-button>
          <span>{{ $t('notification.drawerTitle') }}</span>
          <!-- Ketma-ket o'qish: «3 / 25» + ↑ ↓ (klaviatura strelkalari ham ishlaydi). -->
          <div v-if="index > -1 && total > 1" class="ml-auto mr-2 flex items-center gap-1">
            <span class="mr-1 text-xs font-normal text-textColor3 tabular-nums">
              {{ index + 1 }} / {{ total }}
            </span>
            <n-button quaternary circle size="small" :disabled="!canPrev" @click="go(-1)">
              <template #icon>
                <n-icon><ChevronUp20Regular /></n-icon>
              </template>
            </n-button>
            <n-button
              quaternary
              circle
              size="small"
              :disabled="!canNext"
              :loading="loadingMore || undefined"
              @click="go(1)"
            >
              <template #icon>
                <n-icon><ChevronDown20Regular /></n-icon>
              </template>
            </n-button>
          </div>
        </div>
        <span v-else class="flex items-center gap-2">
          {{ $t('notification.panelTitle') }}
          <UIChip
            v-if="store.userUnreadNotificationsCount"
            tone="red"
            compact
            :label="store.userUnreadNotificationsCount > 99 ? '99+' : store.userUnreadNotificationsCount"
          />
        </span>
      </template>

      <div class="relative h-full overflow-hidden">
        <!-- Tarix ro'yxati — doim joyida, scroll saqlanadi. -->
        <div
          class="h-full flex flex-col transition-transform duration-300 ease-out"
          :class="view === 'detail' && '-translate-x-1/4'"
        >
          <div class="shrink-0 px-4 py-3 border-b border-surface-line">
            <div class="flex items-center gap-2">
              <n-input
                v-model:value="search"
                clearable
                class="flex-1"
                :placeholder="$t('content.search')"
                @update:value="onSearch"
              >
                <template #prefix>
                  <n-icon><Search20Regular /></n-icon>
                </template>
              </n-input>
              <n-tooltip trigger="hover">
                <template #trigger>
                  <n-button
                    quaternary
                    circle
                    :disabled="!store.userUnreadNotificationsCount"
                    @click="store._mark_read({ all: true })"
                  >
                    <template #icon>
                      <n-icon class="nk-bold-icon"><CommentMultipleCheckmark24Regular /></n-icon>
                    </template>
                  </n-button>
                </template>
                <span>{{ $t('notification.markAllAsRead') }}</span>
              </n-tooltip>
            </div>
          </div>

          <div ref="listEl" class="nk-scroll flex-1 min-h-0 overflow-y-auto px-2 pb-3" @scroll="onScroll">
            <NotificationListState
              v-if="listState"
              :state="listState"
              :rows="8"
              :class="listState === 'loading' && 'pt-2'"
              @retry="store._user_index(true)"
            />
            <template v-for="item in store.userNotifications" :key="item.id">
              <div v-if="item.id === firstUnreadId" class="nd-section">
                {{ $t('notification.newSection') }}
              </div>
              <div v-if="item.id === firstReadId" class="nd-section">
                {{ $t('notification.readSection') }}
              </div>
              <NotificationItem :item="item" class="mb-0.5" @open="open({ ...$event })" />
            </template>
            <div
              v-if="store.userNotificationsLoading && store.userNotifications.length"
              class="flex justify-center py-4"
            >
              <n-spin size="small" />
            </div>
          </div>
        </div>

        <!-- Bitta xabar — ro'yxat ustiga o'ngdan sirpanib chiqadi. -->
        <Transition name="nd-push">
          <div
            v-if="view === 'detail' && detail"
            class="absolute inset-0 z-10 flex flex-col bg-surface-section"
          >
            <div ref="detailEl" class="nk-scroll flex-1 min-h-0 overflow-y-auto">
              <Transition name="nd-fade" mode="out-in">
                <article :key="detail.id">
                  <!-- 0. Hammaga yuborilgan xabar (rasmsiz) — tur bo'yicha standart yuqori rasm. -->
                  <div v-if="banner" class="px-5 pt-5">
                    <img :src="banner.light" alt="" class="nd-banner nk-theme-light" />
                    <img :src="banner.dark" alt="" class="nd-banner nk-theme-dark" />
                  </div>
                  <!-- 1. Kim / nima / qachon: tur plitkasi, sarlavha; ostida chip (chapda) va vaqt (o'ngda). -->
                  <header class="flex items-center gap-3 px-5 pt-4 pb-3">
                    <KindTile :color="kindInfo.color" :icon="kindInfo.icon" :size="40" />
                    <div class="min-w-0 flex-1">
                      <h3 class="text-[16px] font-bold leading-[20px] text-textColor0 break-words">
                        {{ title }}
                      </h3>
                      <div class="mt-1 flex items-center gap-2">
                        <UIChip compact :tone="kindInfo.tone" :label="kindInfo.label" />
                      </div>
                    </div>
                    <!-- O'ngda: kun tepada, vaqt ostida (soat ikonkasi vaqt bilan) -->
                    <div v-if="date" class="nd-date">
                      <span>{{ date.day }}</span>
                      <span class="nd-date__time">
                        <n-icon size="14"><Clock16Regular /></n-icon>
                        {{ date.time }}
                      </span>
                    </div>
                  </header>

                  <div class="mx-5 border-t border-surface-line" />

                  <!-- 2. Mazmun: rasm (bosilsa kattalashadi), keyin matn. -->
                  <div class="px-5 py-4">
                    <button
                      v-if="data.image_url && !imageFailed"
                      type="button"
                      class="nd-image group relative block w-full mb-4 overflow-hidden rounded-xl bg-surface-ground"
                      @click="openImage"
                    >
                      <img
                        :src="data.image_url"
                        alt=""
                        class="block w-full h-auto max-h-[300px] object-cover transition-opacity duration-300"
                        :class="imageLoaded ? 'opacity-100' : 'opacity-0'"
                        @load="imageLoaded = true"
                        @error="imageFailed = true"
                      />
                      <span class="nd-image__zoom">
                        <n-icon size="18"><ZoomIn20Regular /></n-icon>
                      </span>
                    </button>

                    <UIEditorViewer v-if="isHtml" class="nd-text" :html="message" />
                    <p v-else class="nd-text whitespace-pre-line break-words"><NotificationText :text="message" /></p>

                    <NotificationBlocks
                      v-if="blocks.length"
                      class="mt-4"
                      :blocks="blocks"
                    />
                    <NotificationFiles
                      v-if="files.length"
                      ref="filesRef"
                      class="mt-6"
                      :notification-id="detail.id"
                      :files="files"
                    />
                  </div>
                </article>
              </Transition>
            </div>

            <!-- Bog'langan sahifa — doim pastda, matn uzun bo'lsa ham ko'rinib turadi. -->
            <div v-if="actions.length" class="shrink-0 flex gap-2 px-5 py-3 border-t border-surface-line">
              <n-button
                v-for="a in actions"
                :key="a.key"
                :type="a.primary ? 'primary' : 'default'"
                :secondary="!a.primary"
                class="flex-1"
                @click="a.run"
              >
                <template v-if="a.primary" #icon>
                  <n-icon><Open16Regular /></n-icon>
                </template>
                {{ a.label }}
              </n-button>
            </div>
          </div>
        </Transition>
      </div>
    </n-drawer-content>
  </n-drawer>
</template>

<style scoped>
  .nd-section {
    padding: 10px 12px 4px;
    color: var(--textColor3);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /* Sarlavha sanasi — o'ngda: kun tepada, vaqt ostida (soat ikonkasi bilan). */
  .nd-date {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    align-items: flex-end;
    gap: 4px;
    color: var(--textColor3);
    font-size: 12px;
    line-height: 16px;
    font-variant-numeric: tabular-nums;
  }
  .nd-date__time {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  /* Matn — o'qish uchun qulay: 14px, keng qator oralig'i. */
  .nd-text {
    color: var(--textColor1);
    font-size: 13px;
    line-height: 20px;
  }

  /* Standart yuqori rasm: o'z nisbatida (keng), yumaloq; tungi rejimda — alohida tungi rasm. */
  .nd-banner {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 12px;
  }

  .nd-image {
    min-height: 120px;
    cursor: zoom-in;
  }
  .nd-image__zoom {
    position: absolute;
    right: 10px;
    bottom: 10px;
    display: flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: rgb(0 0 0 / 45%);
    color: #fff;
    opacity: 0;
    transition: opacity 0.2s ease;
  }
  .nd-image:hover .nd-image__zoom,
  .nd-image:focus-visible .nd-image__zoom {
    opacity: 1;
  }

  /* Oldingi / keyingi xabarga o'tish — yumshoq almashinuv. */
  .nd-fade-enter-active,
  .nd-fade-leave-active {
    transition:
      opacity 0.18s ease,
      transform 0.18s ease;
  }
  .nd-fade-enter-from {
    opacity: 0;
    transform: translateY(6px);
  }
  .nd-fade-leave-to {
    opacity: 0;
  }

  .nd-push-enter-active,
  .nd-push-leave-active {
    transition: transform 0.3s ease-out;
  }
  .nd-push-enter-from,
  .nd-push-leave-to {
    transform: translateX(100%);
  }
  @media (prefers-reduced-motion: reduce) {
    .nd-push-enter-active,
    .nd-push-leave-active,
    .nd-fade-enter-active,
    .nd-fade-leave-active {
      transition: none;
    }
  }
</style>
