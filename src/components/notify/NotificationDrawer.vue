<script setup>
  // Bildirishnomalar drawer'i: tarix ro'yxati (API, sahifalab) va bitta xabar ko'rinishi.
  import dayjs from 'dayjs'
  import {
    ArrowLeft20Regular,
    CommentMultipleCheckmark24Filled,
    DocumentText20Regular,
    Search20Regular,
    ShieldCheckmark20Regular
  } from '@vicons/fluent'
  import { notificationTypes, useDebounce } from '@utils'
  import { NoDataPicture, UIEditorViewer } from '@components'
  import { useNotificationStore } from '@stores'
  import { pickI18nText } from '@/utils/i18nText.js'
  import { usePushDetail } from '@/composables/usePushDetail.js'
  import NotificationItem from './NotificationItem.vue'
  const store = useNotificationStore()
  const { visible, view, detail, open, back } = usePushDetail()

  // ---- Ro'yxat (o'qilmaganlar birinchi) ----
  const firstReadId = computed(() => {
    const list = store.userNotifications
    const i = list.findIndex((n) => n.read_at)
    return i > 0 ? list[i].id : null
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
  const alert = computed(() => data.value.alert || data.value.type || 'info')
  const kind = computed(() => data.value.kind || '')
  const title = computed(() => pickI18nText(data.value.title))
  const message = computed(() => pickI18nText(data.value.message))
  const isHtml = computed(() => /<[a-z][\s\S]*>/i.test(message.value))
  const icon = computed(() => {
    if (data.value.category === 'document' || kind.value.startsWith('document'))
      return DocumentText20Regular
    if (kind.value.startsWith('security') || kind.value.startsWith('session'))
      return ShieldCheckmark20Regular
    return notificationTypes?.[alert.value]?.icon || notificationTypes.info.icon
  })
  const tone = computed(
    () =>
      ({
        success: 'bg-success/15 text-success',
        warning: 'bg-warning/15 text-warning',
        error: 'bg-danger/15 text-danger'
      })[alert.value] || 'bg-info/15 text-info'
  )
  const typeLabel = computed(() => notificationTypes?.[alert.value]?.label)
  const date = computed(() =>
    detail.value?.created_at ? dayjs(detail.value.created_at).format('DD.MM.YYYY HH:mm') : ''
  )

  // Ochilgan o'qilmagan xabar o'qilgan deb belgilanadi.
  watch(detail, (v) => {
    if (v?.id && !v.read_at) store._mark_read({ ids: [v.id] })
  })
</script>

<template>
  <n-drawer v-model:show="visible" :width="480" placement="right" :auto-focus="false">
    <n-drawer-content closable body-content-style="padding:0;height:100%" :native-scrollbar="true">
      <template #header>
        <div v-if="view === 'detail'" class="flex items-center gap-2">
          <n-button quaternary circle size="small" @click="back">
            <template #icon>
              <n-icon><ArrowLeft20Regular /></n-icon>
            </template>
          </n-button>
          <span>{{ $t('notification.drawerTitle') }}</span>
        </div>
        <span v-else>{{ $t('notification.panelTitle') }}</span>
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
                size="small"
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
                    size="small"
                    :disabled="!store.userUnreadNotificationsCount"
                    @click="store._mark_read({ all: true })"
                  >
                    <template #icon>
                      <n-icon><CommentMultipleCheckmark24Filled /></n-icon>
                    </template>
                  </n-button>
                </template>
                <span>{{ $t('notification.markAllAsRead') }}</span>
              </n-tooltip>
            </div>
          </div>

          <div ref="listEl" class="flex-1 min-h-0 overflow-y-auto p-3" @scroll="onScroll">
            <NoDataPicture
              v-if="!store.userNotificationsLoading && !store.userNotifications.length"
              class="!m-0 pt-16 [&_svg]:!size-[140px]"
            />
            <template v-for="item in store.userNotifications" :key="item.id">
              <div
                v-if="item.id === firstReadId"
                class="px-1 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-textColor3"
              >
                {{ $t('notification.readSection') }}
              </div>
              <NotificationItem :item="item" class="mb-1.5" @open="open({ ...$event })" />
            </template>
            <div v-if="store.userNotificationsLoading" class="flex justify-center py-4">
              <n-spin size="small" />
            </div>
          </div>
        </div>

        <!-- Bitta xabar — ro'yxat ustiga o'ngdan sirpanib chiqadi. -->
        <Transition name="nd-push">
          <div
            v-if="view === 'detail' && detail"
            class="absolute inset-0 z-10 overflow-y-auto bg-surface-section"
          >
            <div v-if="data.image_url" class="bg-surface-ground border-b border-surface-line">
              <img :src="data.image_url" alt="" class="w-full max-h-[320px] object-contain" />
            </div>
            <div class="p-5">
              <div class="flex items-center gap-2">
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                  :class="tone"
                >
                  <n-icon size="14"><component :is="icon" /></n-icon>
                  {{ typeLabel }}
                </span>
                <span class="ml-auto text-xs text-textColor3 tabular-nums">{{ date }}</span>
              </div>
              <h3 class="mt-4 text-lg font-semibold text-textColor0 leading-snug break-words">
                {{ title }}
              </h3>
              <UIEditorViewer v-if="isHtml" class="mt-2 text-sm" :html="message" />
              <p
                v-else
                class="mt-2 text-sm text-textColor2 leading-relaxed whitespace-pre-line break-words"
              >
                {{ message }}
              </p>
            </div>
          </div>
        </Transition>
      </div>
    </n-drawer-content>
  </n-drawer>
</template>

<style scoped>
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
    .nd-push-leave-active {
      transition: none;
    }
  }
</style>
