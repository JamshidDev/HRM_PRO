<script setup>
  import { useNotificationStore } from '@stores'
  import { Alert16Filled, CommentMultipleCheckmark24Filled } from '@vicons/fluent'
  import { NoDataPicture } from '@components'
  import NotificationItem from '@/components/notify/NotificationItem.vue'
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
    pushDetail.open({ ...item })
  }

  const openAll = () => {
    showPopover.value = false
    pushDetail.openList()
  }

  // O'qilganlar guruhi boshlanadigan birinchi qator.
  const firstReadId = computed(() => {
    const list = store.userUnreadNotifications
    const i = list.findIndex((n) => n.read_at)
    return i > 0 ? list[i].id : null
  })
</script>

<template>
  <n-popover
    arrow-wrapper-class="![--n-arrow-offset:18px]"
    class="!p-0 ![--n-border-radius:16px]"
    placement="right-start"
    trigger="click"
    :show="showPopover"
    @update:show="onShow"
  >
    <template #trigger>
      <n-badge
        class="!text-[10px] header-app-badge"
        :value="store.userUnreadNotificationsCount"
        :max="99"
        :offset="[4, -4]"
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

    <div class="w-[380px] h-[460px] flex flex-col overflow-hidden">
      <div
        class="shrink-0 border-b border-surface-line px-4 py-3 flex justify-between items-center"
      >
        <span class="flex items-center gap-2 text-sm font-semibold text-textColor0">
          {{ $t('notification.panelTitle') }}
          <span
            v-if="store.userUnreadNotificationsCount"
            class="text-[11px] font-semibold rounded-full px-1.5 min-w-5 text-center bg-danger text-white"
          >
            {{ store.userUnreadNotificationsCount > 99 ? '99+' : store.userUnreadNotificationsCount }}
          </span>
        </span>
        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button
              quaternary
              size="small"
              :disabled="!store.userUnreadNotificationsCount"
              @click="markAll"
            >
              <template #icon>
                <n-icon><CommentMultipleCheckmark24Filled /></n-icon>
              </template>
            </n-button>
          </template>
          <span>{{ $t('notification.markAllAsRead') }}</span>
        </n-tooltip>
      </div>

      <div ref="scrollContainer" class="flex-1 min-h-0 overflow-y-auto p-2" @scroll="onScrollEv">
        <NoDataPicture
          v-if="!store.userUnreadNotificationsLoading && !store.userUnreadNotifications.length"
          class="!m-0 pt-10 [&_svg]:!size-[120px] [&_.text-textColor2]:text-sm [&_.text-textColor3]:text-xs"
        />

        <template v-for="item in store.userUnreadNotifications" :key="item.id">
          <div
            v-if="item.id === firstReadId"
            class="px-2 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-textColor3"
          >
            {{ $t('notification.readSection') }}
          </div>
          <NotificationItem :item="item" class="mb-1.5" @open="openItem" />
        </template>

        <div v-if="store.userUnreadNotificationsLoading" class="flex justify-center py-3">
          <n-spin size="small" />
        </div>
      </div>

      <button
        type="button"
        class="shrink-0 w-full border-t border-surface-line py-2.5 text-xs font-medium text-primary hover:bg-surface-ground transition-colors"
        @click="openAll"
      >
        {{ $t('content.viewAll') }}
      </button>
    </div>
  </n-popover>
</template>

<style scoped>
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
