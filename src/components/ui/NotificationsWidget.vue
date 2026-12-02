<script setup>
  import { useNotificationStore } from '@stores'
  import {
    Alert16Filled,
    ArrowRight16Regular,
    CommentMultipleCheckmark24Regular
  } from '@vicons/fluent'
  import UIChip from '@/components/ui/UIChip.vue'
  import NotificationItem from '@/components/notify/NotificationItem.vue'
  import NotificationListState from '@/components/notify/NotificationListState.vue'
  import { usePushDetail } from '@/composables/usePushDetail.js'

  const store = useNotificationStore()
  const pushDetail = usePushDetail()
  const scrollContainer = ref(null)
  const showPopover = ref(false)

  onMounted(() => {
    store._userUnreadNotificationsCount()
  })

  const markAll = () => store._mark_read({ all: true })

  const onScrollEv = () => {
    const el = scrollContainer.value
    if (!el || store.userUnreadNotificationsLoading) return
    if (
      el.scrollTop + el.offsetHeight + 20 > el.scrollHeight &&
      store.userUnreadNotificationsTotal > store.userUnreadNotifications.length
    ) {
      store.userUnreadNotificationsParams.page++
      store._userUnreadNotifications()
    }
  }

  const onShow = (v) => {
    showPopover.value = v
    if (v) {
      store.userUnreadNotifications = []
      store.userUnreadNotificationsParams.page = 1
      store._userUnreadNotifications()
    }
  }

  // Bosilganda panel yopiladi, xabar drawerda ochiladi (o'qilgan deb belgilanadi).
  const openItem = (item) => {
    showPopover.value = false
    // `_from` — drawer'dagi ↑ ↓ shu panel tartibida yursin (drawer ro'yxati qayta saralanadi).
    pushDetail.open({ ...item, _from: 'panel' })
  }

  const openAll = () => {
    showPopover.value = false
    pushDetail.openList()
  }

  // «Yangi» va «O'qilganlar» guruhlari — sarlavha faqat ikkala guruh ham bo'lsa chiqadi.
  const firstReadId = computed(() => {
    const list = store.userUnreadNotifications
    const i = list.findIndex((n) => n.read_at)
    return i > 0 ? list[i].id : null
  })
  const firstUnreadId = computed(() => {
    const list = store.userUnreadNotifications
    return firstReadId.value && !list[0]?.read_at ? list[0].id : null
  })

  // Ro'yxat bo'sh bo'lganda: yuklanish / xato / bo'sh holati.
  const listState = computed(() => {
    if (store.userUnreadNotifications.length) return null
    if (store.userUnreadNotificationsLoading) return 'loading'
    if (store.userUnreadNotificationsError) return 'error'
    return 'empty'
  })
</script>

<template>
  <!-- Qo'ng'iroq sidebar tagida — strelka panelning pastki yumaloq burchagiga tushib, uni «sindirardi».
       Shuning uchun strelkasiz, panel pasti qo'ng'iroq pastiga tekislanadi. -->
  <n-popover
    class="!p-0 ![--n-border-radius:16px]"
    placement="right-end"
    :show-arrow="false"
    :style="{ marginLeft: '12px' }"
    trigger="click"
    :show="showPopover"
    @update:show="onShow"
  >
    <template #trigger>
      <n-badge
        class="!text-[10px] header-app-badge"
        :value="store.userUnreadNotificationsCount"
        :max="99"
        :offset="[-4, -4]"
      >
        <n-icon
          id="taskBtn"
          size="28"
          class="cursor-pointer text-white"
          :class="{ 'bell-ring': store.userUnreadNotificationsCount > 0 }"
        >
          <Alert16Filled />
        </n-icon>
      </n-badge>
    </template>

    <!-- Telefonda sidebar (~76px) yonida sig'sin: kenglik ekranga qarab kichrayadi. -->
    <div class="w-[min(380px,calc(100vw-96px))] h-[min(480px,calc(100dvh-32px))] flex flex-col overflow-hidden">
      <div class="shrink-0 px-4 pt-3.5 pb-3 flex justify-between items-center gap-2">
        <span class="flex items-center gap-2 text-[15px] font-semibold text-textColor0">
          {{ $t('notification.panelTitle') }}
          <UIChip
            v-if="store.userUnreadNotificationsCount"
            tone="red"
            compact
            :label="store.userUnreadNotificationsCount > 99 ? '99+' : store.userUnreadNotificationsCount"
          />
        </span>
        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button
              quaternary
              circle
              size="small"
              :disabled="!store.userUnreadNotificationsCount"
              @click="markAll"
            >
              <template #icon>
                <n-icon class="nk-bold-icon"><CommentMultipleCheckmark24Regular /></n-icon>
              </template>
            </n-button>
          </template>
          <span>{{ $t('notification.markAllAsRead') }}</span>
        </n-tooltip>
      </div>

      <div
        ref="scrollContainer"
        class="nk-scroll flex-1 min-h-0 overflow-y-auto px-2 pb-2 border-t border-surface-line"
        @scroll="onScrollEv"
      >
        <NotificationListState
          v-if="listState"
          :state="listState"
          :rows="4"
          :class="listState === 'loading' && 'pt-1'"
          @retry="store._userUnreadNotifications()"
        />

        <template v-for="item in store.userUnreadNotifications" :key="item.id">
          <div v-if="item.id === firstUnreadId" class="nw-section">
            {{ $t('notification.newSection') }}
          </div>
          <div v-if="item.id === firstReadId" class="nw-section">
            {{ $t('notification.readSection') }}
          </div>
          <NotificationItem :item="item" class="mb-0.5" @open="openItem" />
        </template>

        <div
          v-if="store.userUnreadNotificationsLoading && store.userUnreadNotifications.length"
          class="flex justify-center py-3"
        >
          <n-spin size="small" />
        </div>
      </div>

      <button
        type="button"
        class="shrink-0 w-full border-t border-surface-line py-3 flex items-center justify-center gap-1 text-[13px] font-medium text-primary hover:bg-surface-ground transition-colors"
        @click="openAll"
      >
        {{ $t('content.viewAll') }}
        <n-icon size="14"><ArrowRight16Regular /></n-icon>
      </button>
    </div>
  </n-popover>
</template>

<style scoped>
  .nw-section {
    padding: 10px 12px 4px;
    color: var(--textColor3);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /* O'qilmagan bor — 4 soniyada bir qisqa «chalinish». */
  .bell-ring {
    transform-origin: 50% 8%;
    animation: bell-ring 4s ease-in-out infinite;
  }
  @keyframes bell-ring {
    0%,
    18%,
    100% {
      transform: rotate(0);
    }
    3% {
      transform: rotate(16deg);
    }
    6% {
      transform: rotate(-14deg);
    }
    9% {
      transform: rotate(10deg);
    }
    12% {
      transform: rotate(-6deg);
    }
    15% {
      transform: rotate(3deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bell-ring {
      animation: none;
    }
  }
</style>
