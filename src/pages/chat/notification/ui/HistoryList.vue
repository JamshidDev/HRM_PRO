<script setup>
  import { UIModal, UITable, UIChip } from '@components'
  import { useNotificationStore } from '@stores'
  import { Utils } from '@utils'
  import UIHelper from '@/utils/UIHelper.js'
  import i18n from '@/i18n/index.js'
  import {
    Eye24Regular,
    Dismiss24Regular,
    Globe20Regular,
    Person20Regular,
    CalendarLtr20Regular,
    DocumentCheckmark20Regular,
    Timer16Regular,
    ErrorCircle12Filled
  } from '@vicons/fluent'
  import icons from '@/assets/icons'
  import {
    notificationBanner,
    notificationKind
  } from '@/components/notify/notificationKind.js'
  import KindTile from '@/components/notify/KindTile.vue'

  const { t } = i18n.global
  const store = useNotificationStore()

  // Holat filtri.
  const statusFilterOptions = computed(() => [
    { label: t('notificationPage.st.pending'), value: 'scheduled' },
    { label: t('notificationPage.st.sent'), value: 'sent' },
    { label: t('notificationPage.st.error'), value: 'error' },
    { label: t('notificationPage.st.cancelled'), value: 'cancelled' }
  ])

  const onStatusFilter = (v) => {
    store.pushLogsParams.status = v ?? null
    store.pushLogsParams.page = 1
    store._push_logs()
  }

  const changePage = (v) => {
    store.pushLogsParams.page = v.page
    store.pushLogsParams.per_page = v.per_page
    store._push_logs()
  }

  // Backend 6 holat → 4 ko'rinadigan (badge + nuqta rangi).
  const STATUS_MAP = {
    scheduled: { key: 'pending', type: 'info' },
    sending: { key: 'pending', type: 'warning' },
    sent: { key: 'sent', type: 'success' },
    skipped: { key: 'sent', type: 'success' },
    error: { key: 'error', type: 'error' },
    cancelled: { key: 'cancelled', type: 'default' }
  }
  const statusView = (s) => {
    const m = STATUS_MAP[s] || { key: 'pending', type: 'default' }
    return { label: t(`notificationPage.st.${m.key}`), type: m.type }
  }
  // Holat chipi ikonkasi (turiga qarab).
  const statusIcon = (s) =>
    ({
      success: icons.figBadgeCheck,
      info: Timer16Regular,
      warning: Timer16Regular,
      error: ErrorCircle12Filled
    })[statusView(s).type] ?? null
  // Xabar turi (Ma'lumot / Muvaffaqiyat / …) — qo'ng'iroq panelidagi bilan bir xil ikonka plitkasi.
  const kindOf = (row) => notificationKind({ alert: row.alert })
  const typeLabel = (row) => t(`notification.status.${row.alert || 'info'}`)
  // Ko'rish oynasidagi rasm: admin rasmi bo'lsa shu, aks holda turga qarab standart rasm.
  const viewBanner = computed(() =>
    viewRow.value ? notificationBanner({ alert: viewRow.value.alert, image_url: viewRow.value.image_url }) : null
  )

  const formatCount = (n) => (n || n === 0 ? Number(n).toLocaleString('ru-RU') : '')

  // Ko'rganlar: veb + mobil ko'rishlar yig'indisi va qabul qiluvchilarga nisbatan ulushi.
  // BACKEND: `views` da noyob foydalanuvchilar soni yo'q — bir kishi vebda ham, mobilda ham
  // ko'rsa ikki marta sanaladi (Jamshid akadan `views.users` so'raldi).
  const seenCount = (row) => Number(row?.views?.users ?? Number(row?.views?.web || 0) + Number(row?.views?.mobile || 0))
  const seenPercent = (row) => {
    const total = Number(row?.recipients || 0)
    if (!total) return ''
    const pct = (seenCount(row) / total) * 100
    return `${pct > 0 && pct < 0.1 ? '<0,1' : pct.toFixed(1).replace('.', ',').replace(',0', '')}%`
  }

  // Yuboruvchining to'liq F.I.O. si (UIUser qisqartirib, kesib ko'rsatardi).
  const senderName = (sender) =>
    [sender?.last_name, sender?.first_name, sender?.middle_name].filter(Boolean).join(' ')

  const channelLabel = (row) => {
    if (row.channel === 'topic') return t(`notificationPage.topics.${row.topic}`)
    if (row.channel === 'batch') return t('notificationPage.byUser')
    return t('content.user')
  }

  // FCM xom xatosini tushunarli (foydalanuvchiga qulay) matnga aylantirish.
  const friendlyError = (err) => {
    if (!err) return ''
    const e = String(err).toLowerCase()
    if (
      e.includes('not a valid fcm') ||
      e.includes('not-registered') ||
      e.includes('unregistered') ||
      e.includes('requested entity was not found') ||
      e.includes('not found')
    )
      return "Qurilma tokeni yaroqsiz yoki ro'yxatdan chiqarilgan"
    if (e.includes('mismatchsenderid') || e.includes('sender'))
      return 'Token boshqa Firebase loyihasiga tegishli'
    if (e.includes('not_configured')) return 'FCM serverda sozlanmagan'
    if (e.includes('no_access_token') || e.includes('unauthenticated') || e.includes('auth'))
      return 'FCM autentifikatsiya xatosi (server kaliti)'
    if (e.includes('quota') || e.includes('rate') || e.includes('unavailable'))
      return "Limit oshdi yoki xizmat vaqtincha ishlamayapti, keyinroq urinib ko'ring"
    if (e.includes('invalid') || e.includes('bad request')) return "Xabar formati noto'g'ri"
    return err // noma'lum — asl matnni ko'rsatamiz
  }

  const rowTime = (row) =>
    row.status === 'scheduled' || row.status === 'sending'
      ? row.scheduled_at
      : row.sent_at || row.scheduled_at

  const viewRow = ref(null)
  const viewVisible = ref(false)
  const openView = (row) => {
    viewRow.value = row
    viewVisible.value = true
  }

  const rowActions = computed(() => [
    {
      label: t('content.view'),
      key: 'view',
      icon: UIHelper.renderIcon(Eye24Regular),
      action: openView
    },
    {
      label: t('content.cancel'),
      key: 'cancel',
      icon: UIHelper.renderIcon(Dismiss24Regular),
      visible: (row) => row.status === 'scheduled',
      action: (row) => store._cancel_push(row.id)
    }
  ])

  const columns = computed(() => [
    { key: 'title', title: t('notificationPage.message'), minWidth: 220 },
    { key: 'status', title: t('content.status'), width: 135 },
    { key: 'channel', title: t('notificationPage.channel'), width: 110 },
    { key: 'recipients', title: t('notificationPage.recipients'), width: 140, align: 'right' },
    { key: 'views', title: t('notificationPage.viewed'), width: 130, align: 'right' },
    { key: 'time', title: t('content.time'), width: 110 }
  ])
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- Filtr -->
    <div class="mb-3 flex shrink-0 items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-2">
        <span class="truncate text-sm font-semibold text-gray-500">
          {{ $t('notificationPage.sentList') }}
        </span>
        <UIChip v-if="store.pushLogsTotal" tone="neutral" compact>
          {{ formatCount(store.pushLogsTotal) }}
        </UIChip>
      </div>
      <div class="w-44 shrink-0">
        <n-select
          size="small"
          clearable
          :value="store.pushLogsParams.status"
          :options="statusFilterOptions"
          :placeholder="$t('content.all')"
          @update:value="onStatusFilter"
        />
      </div>
    </div>

    <!-- Ro'yxat — panel qolgan balandligini oladi, ichida jadval skroll bo'ladi.
         `UITable` `inheritAttrs: false` bo'lgani uchun tashqi `class` unga
         o'tmaydi — balandlikni shu o'rovchi `div` orqali beramiz. -->
    <div class="min-h-0 flex-1">
      <UITable
        :columns="columns"
        :actions="rowActions"
        :data="store.pushLogs"
        :loading="store.pushLogsLoading"
        :page="store.pushLogsParams.page"
        :per-page="store.pushLogsParams.per_page"
        :total="store.pushLogsTotal"
        :show-index="false"
        storage-key="chat-notification-history-v3"
        @change-page="changePage"
        @row-click="openView"
      >
        <template #cell-status="{ row }">
          <n-tooltip
            v-if="statusView(row.status).type === 'error' && row.error"
            trigger="hover"
            placement="top"
          >
            <template #trigger>
              <span class="cursor-help" @click.stop>
                <UIChip tone="error" :icon="ErrorCircle12Filled">
                  {{ statusView(row.status).label }}
                </UIChip>
              </span>
            </template>
            <span class="max-w-xs break-words">{{ friendlyError(row.error) }}</span>
          </n-tooltip>
          <UIChip v-else :tone="statusView(row.status).type" :icon="statusIcon(row.status)">
            {{ statusView(row.status).label }}
          </UIChip>
        </template>

        <template #cell-title="{ row }">
          <div class="flex min-w-0 items-center gap-3 py-0.5">
            <KindTile :color="kindOf(row).color" :icon="kindOf(row).icon" :size="34" :title="typeLabel(row)" />
            <div class="min-w-0">
              <div class="truncate font-medium text-textColor0">{{ row.title }}</div>
              <div v-if="row.message" class="truncate text-xs text-textColor3">
                {{ row.message }}
              </div>
            </div>
          </div>
        </template>

        <template #cell-channel="{ row }">
          <span class="text-textColor2">{{ channelLabel(row) }}</span>
        </template>

        <template #cell-recipients="{ row }">
          <span class="font-medium tabular-nums text-textColor0">{{ formatCount(row.recipients) }}</span>
        </template>

        <template #cell-views="{ row }">
          <span v-if="row.views" class="whitespace-nowrap tabular-nums text-textColor1">
            <span :title="$t('notificationPage.viewsWeb')">{{ formatCount(row.views.web) }}</span>
            <span class="text-textColor3"> / </span>
            <span :title="$t('notificationPage.viewsMobile')">{{ formatCount(row.views.mobile) }}</span>
          </span>
          <span v-else class="text-textColor3">—</span>
        </template>

        <template #cell-time="{ row }">
          <div v-if="rowTime(row)" class="whitespace-nowrap leading-5">
            <div class="text-textColor1">{{ Utils.timeOnlyDate(rowTime(row)) }}</div>
            <div class="text-xs text-textColor3">{{ Utils.timeOnlyHour(rowTime(row)) }}</div>
          </div>
        </template>
      </UITable>
    </div>

    <!-- Ko'rish modali -->
    <UIModal
      :width="520"
      :visible="viewVisible"
      @update:visible="(v) => (viewVisible = v)"
      :title="$t('content.view')"
    >
      <div v-if="viewRow" class="flex flex-col gap-4 text-sm">
        <!-- Rasm — qabul qiluvchi ko'rgan rasm (admin rasmi yoki turga qarab standart) -->
        <div class="nh-banner">
          <img v-if="viewRow.image_url" :src="viewRow.image_url" alt="" class="nh-banner__img" />
          <template v-else-if="viewBanner">
            <img :src="viewBanner.light" alt="" class="nh-banner__img nk-theme-light" />
            <img :src="viewBanner.dark" alt="" class="nh-banner__img nk-theme-dark" />
          </template>
        </div>

        <!-- Sarlavha + tavsif, ostida tur va holat -->
        <div class="min-w-0">
          <h4 class="text-base font-semibold text-textColor0 break-words">{{ viewRow.title }}</h4>
          <div class="mt-2 flex flex-wrap items-center gap-1.5">
            <UIChip :tone="kindOf(viewRow).tone">{{ typeLabel(viewRow) }}</UIChip>
            <UIChip :tone="statusView(viewRow.status).type" :icon="statusIcon(viewRow.status)">
              {{ statusView(viewRow.status).label }}
            </UIChip>
          </div>
          <p v-if="viewRow.message" class="mt-3 whitespace-pre-line text-sm leading-6 text-textColor1">
            {{ viewRow.message }}
          </p>
        </div>

        <!-- Xato bo'lsa — tushunarli xabar banneri -->
        <div v-if="viewRow.error" class="rounded-lg bg-error/10 px-3 py-2 text-xs text-error">
          {{ friendlyError(viewRow.error) }}
        </div>

        <div class="kv-card">
          <div class="kv-row">
            <span class="kv-label">
              <n-icon size="13"><Globe20Regular /></n-icon>
              {{ $t('notificationPage.channel') }}
            </span>
            <span class="kv-val">{{ channelLabel(viewRow) }}</span>
          </div>
          <div class="kv-row">
            <span class="kv-label">
              <n-icon size="13"><Person20Regular /></n-icon>
              {{ $t('notificationPage.recipients') }}
            </span>
            <span class="kv-val tabular-nums">{{ formatCount(viewRow.recipients) }}</span>
          </div>
          <div class="kv-row">
            <span class="kv-label">
              <n-icon size="13"><DocumentCheckmark20Regular /></n-icon>
              {{ $t('notificationPage.push') }}
            </span>
            <span class="kv-val">
              <span class="font-semibold text-success">{{ viewRow.fcm_sent }}</span>
              <span v-if="viewRow.fcm_failed" class="text-error">
                &nbsp;/ {{ viewRow.fcm_failed }}
              </span>
            </span>
          </div>
          <div v-if="viewRow.views" class="kv-row">
            <span class="kv-label">
              <n-icon size="13"><Person20Regular /></n-icon>
              {{ $t('notificationPage.seenUsers') }}
            </span>
            <span class="kv-val tabular-nums">
              <b>{{ formatCount(seenCount(viewRow)) }}</b>
              <template v-if="viewRow.recipients">
                <span class="text-textColor3">/ {{ formatCount(viewRow.recipients) }}</span>
                <span class="text-textColor3">({{ seenPercent(viewRow) }})</span>
              </template>
            </span>
          </div>
          <div v-if="viewRow.views" class="kv-row">
            <span class="kv-label">
              <n-icon size="13"><Eye24Regular /></n-icon>
              {{ $t('notificationPage.viewed') }}
            </span>
            <span class="kv-val tabular-nums">
              {{ $t('notificationPage.viewsWeb') }}: <b>{{ formatCount(viewRow.views.web) }}</b>
              · {{ $t('notificationPage.viewsMobile') }}: <b>{{ formatCount(viewRow.views.mobile) }}</b>
            </span>
          </div>
          <div v-if="viewRow.scheduled_at" class="kv-row">
            <span class="kv-label">
              <n-icon size="13"><CalendarLtr20Regular /></n-icon>
              {{ $t('notificationPage.sendTime') }}
            </span>
            <span class="kv-val">{{ Utils.dateTimeShortLabel(viewRow.scheduled_at) }}</span>
          </div>
          <div v-if="viewRow.sent_at" class="kv-row">
            <span class="kv-label">
              <n-icon size="13"><CalendarLtr20Regular /></n-icon>
              {{ $t('notificationPage.sentAt') }}
            </span>
            <span class="kv-val">{{ Utils.dateTimeShortLabel(viewRow.sent_at) }}</span>
          </div>
          <div v-if="viewRow.sender" class="kv-row">
            <span class="kv-label">
              <n-icon size="13"><Person20Regular /></n-icon>
              {{ $t('notificationPage.sender') }}
            </span>
            <span class="kv-val kv-val--wrap">{{ senderName(viewRow.sender) }}</span>
          </div>
        </div>
      </div>
    </UIModal>
  </div>
</template>

<style scoped>
  /* Tur ikonkasi plitkasi — qo'ng'iroq panelidagi ro'yxat bilan bir xil. */

  .nh-banner {
    position: relative;
    aspect-ratio: 1200 / 509;
    overflow: hidden;
    border-radius: 12px;
    background: var(--surface-ground);
  }

  .nh-banner::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 1px solid var(--surface-line);
    border-radius: inherit;
    pointer-events: none;
  }

  .nh-banner__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .kv-card {
    border: 1px solid var(--surface-line);
    border-radius: 12px;
    overflow: hidden;
  }

  .kv-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    background: var(--surface-section);
    border-bottom: 1px solid var(--surface-line);
  }

  .kv-row:last-child {
    border-bottom: none;
  }

  .kv-label {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    font-size: 12px;
    color: var(--textColor2);
  }

  /* uzun matn (F.I.O.) kesilmaydi — kerak bo'lsa keyingi qatorga o'tadi */
  .kv-val.kv-val--wrap {
    flex: 1;
    flex-wrap: wrap;
    word-break: break-word;
  }

  .kv-val {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    min-width: 0;
    font-size: 13px;
    font-weight: 500;
    color: var(--textColor0);
    text-align: right;
  }
</style>
