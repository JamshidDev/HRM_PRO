<script setup>
  /**
   * «Telegram bot» va «Mobil ilova» ustunlari (har biri alohida): xodim botga ulanganmi / ilovani o'rnatganmi.
   * Katakda — shisha plitka (ko'k = bor, kulrang = yo'q); ustiga kelganda popover:
   * rangli sarlavha bandi + tafsilot (Telegram: sana, chat ID; mobil: qurilmalar).
   * Backend maydonlari (DAS-19545):
   *   telegram: { connected, connected_at, chat_id }
   *   mobile:   { installed, devices: [{ platform, device_model, app_version, last_used_at }] }
   * BACKEND: `telegram.chat_id` task tavsifida yo'q — Jamshid Raximov'dan so'raldi (DM, 2026-12-07).
   */
  import { ArrowClockwise16Regular } from '@vicons/fluent'
  import icons from '@/assets/icons'
  import i18n from '@/i18n/index.js'
  import Utils from '@/utils/Utils.js'

  const { t } = i18n.global

  const props = defineProps({
    // Qaysi ilova ko'rsatiladi: 'telegram' | 'mobile' (har biri o'z ustunida)
    type: { type: String, default: 'telegram' },
    telegram: { type: Object, default: null },
    mobile: { type: Object, default: null },
    // worker_position uuid — Telegram qayta tekshiruvi uchun
    uuid: { type: String, default: null }
  })

  const emit = defineEmits(['telegram-checked'])

  // Qayta tekshirish: bot bloklanganmi (bloklangan bo'lsa backend ulanishni o'chiradi).
  const checking = ref(false)
  const checkStatus = ref(null)
  const checkText = computed(
    () =>
      ({
        active: t('workerPage.apps.checkActive'),
        blocked: t('workerPage.apps.checkBlocked'),
        reconnected: t('workerPage.apps.checkReconnected'),
        unblocked: t('workerPage.apps.checkUnblocked'),
        not_connected: t('workerPage.apps.checkNotConnected'),
        error: t('workerPage.apps.checkError')
      })[checkStatus.value] ?? ''
  )
  const recheck = () => {
    if (!props.uuid || checking.value) return
    checking.value = true
    $ApiService.workerService
      ._telegramCheck({ uuid: props.uuid })
      .then((res) => {
        const d = res.data?.data
        checkStatus.value = d?.status ?? 'error'
        if (d?.telegram) emit('telegram-checked', d.telegram)
      })
      .catch(() => {
        checkStatus.value = 'error'
      })
      .finally(() => {
        checking.value = false
      })
  }

  const tgOn = computed(() => !!props.telegram?.connected)
  const devices = computed(() => props.mobile?.devices ?? [])
  const mobOn = computed(() => !!props.mobile?.installed || devices.value.length > 0)

  const platformName = (p) => {
    const v = String(p ?? '').toLowerCase()
    if (v === 'ios') return 'iOS'
    if (v === 'android') return 'Android'
    if (v === 'harmonyos') return 'HarmonyOS'
    // Noma'lum platforma — bosh harf katta
    return p ? String(p).charAt(0).toUpperCase() + String(p).slice(1) : ''
  }
  const platformIcon = (p) => {
    const v = String(p ?? '').toLowerCase()
    if (v === 'ios') return icons.figApple
    if (v === 'android') return icons.figAndroid
    return icons.figMobileApp
  }
  const deviceTitle = (d) => [platformName(d.platform), d.device_model].filter(Boolean).join(' · ')

  // Ikkala ilova bitta shaklda chiziladi
  const apps = computed(() => {
    const tgRows = []
    if (tgOn.value && props.telegram?.connected_at) {
      tgRows.push({
        label: t('workerPage.apps.connectedAt'),
        value: Utils.dateTimeShortLabel(props.telegram.connected_at)
      })
    }
    if (tgOn.value && props.telegram?.chat_id) {
      tgRows.push({ label: t('workerPage.apps.chatId'), value: String(props.telegram.chat_id) })
    }
    const list = [
      {
        key: 'telegram',
        on: tgOn.value,
        title: t('workerPage.apps.telegram'),
        status: tgOn.value ? t('workerPage.apps.connected') : t('workerPage.apps.notConnected'),
        icon: icons.figTelegram,
        rows: tgRows,
        devices: []
      },
      {
        key: 'mobile',
        on: mobOn.value,
        title: t('workerPage.apps.mobile'),
        status: mobOn.value ? t('workerPage.apps.installed') : t('workerPage.apps.notInstalled'),
        icon: icons.figMobileApp,
        rows: [],
        devices: devices.value
      }
    ]
    return list.filter((v) => v.key === props.type)
  })
</script>

<template>
  <div class="apps-cell">
    <n-popover
      v-for="app in apps"
      :key="app.key"
      trigger="hover"
      placement="top"
      :delay="150"
      style="padding: 0; border-radius: 14px; overflow: hidden"
    >
      <template #trigger>
        <span class="apps-icon" :class="app.on ? 'is-on' : 'is-off'">
          <component :is="app.icon" class="size-4" />
        </span>
      </template>

      <div class="apps-pop">
        <div class="apps-pop__band" :class="{ 'is-off': !app.on }">
          <span class="apps-pop__circle">
            <component :is="app.icon" class="size-[18px]" />
          </span>
          <div class="min-w-0">
            <div class="apps-pop__title">{{ app.title }}</div>
            <div class="apps-pop__status">{{ app.status }}</div>
          </div>
          <n-tooltip v-if="app.key === 'telegram' && uuid" placement="top">
            <template #trigger>
              <n-button
                class="ml-auto"
                size="small"
                circle
                quaternary
                :loading="checking"
                :aria-label="t('workerPage.apps.recheck')"
                @click="recheck"
              >
                <template #icon>
                  <n-icon><ArrowClockwise16Regular /></n-icon>
                </template>
              </n-button>
            </template>
            {{ t('workerPage.apps.recheck') }}
          </n-tooltip>
        </div>

        <div
          v-if="app.key === 'telegram' && checkStatus"
          class="apps-pop__check"
          :class="`is-${checkStatus}`"
        >
          {{ checkText }}
        </div>

        <div v-if="app.rows.length || app.devices.length" class="apps-pop__body">
          <div v-for="r in app.rows" :key="r.label" class="apps-pop__kv">
            <span class="apps-pop__muted">{{ r.label }}</span>
            <span class="font-medium">{{ r.value }}</span>
          </div>

          <div v-for="(d, i) in app.devices" :key="i" class="apps-pop__device">
            <div class="apps-pop__device-title">
              <component :is="platformIcon(d.platform)" class="apps-pop__pf" />
              <span>{{ deviceTitle(d) }}</span>
            </div>
            <!-- Versiya | Oxirgi — alohida ustunlarda -->
            <div v-if="d.app_version || d.last_used_at" class="apps-pop__cols">
              <div v-if="d.app_version">
                <div class="apps-pop__muted">{{ t('workerPage.apps.version') }}</div>
                <div>{{ d.app_version }}</div>
              </div>
              <div v-if="d.last_used_at">
                <div class="apps-pop__muted">{{ t('workerPage.apps.lastUsed') }}</div>
                <div class="whitespace-nowrap">{{ Utils.dateTimeShortLabel(d.last_used_at) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </n-popover>
  </div>
</template>

<style scoped>
  /* Katak: shisha plitka (bildirishnoma plitkasi uslubi), ikkalasi ham ko'k */
  .apps-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .apps-icon {
    --app-c: var(--primary-color);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 9px;
    cursor: default;
  }
  .apps-icon.is-on {
    color: var(--app-c);
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--app-c) 24%, transparent),
      color-mix(in srgb, var(--app-c) 6%, transparent)
    );
    border: 1px solid color-mix(in srgb, var(--app-c) 22%, transparent);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.55),
      0 2px 6px color-mix(in srgb, var(--app-c) 18%, transparent);
  }
  .apps-icon.is-off {
    color: var(--fig-text-tertiary);
    border: 1px solid var(--surface-line);
  }

  /* Hover oynasi: rangli sarlavha bandi + tafsilot */
  .apps-pop {
    --app-c: var(--primary-color);
    width: 300px;
    font-size: 13px;
    color: var(--textColor0);
  }
  .apps-pop__band {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px;
    background: color-mix(in srgb, var(--app-c) 10%, transparent);
  }
  .apps-pop__band.is-off {
    background: color-mix(in srgb, var(--fig-text-tertiary) 10%, transparent);
  }
  .apps-pop__circle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    border-radius: 50%;
    color: #fff;
    background: var(--app-c);
  }
  .apps-pop__band.is-off .apps-pop__circle {
    background: var(--fig-text-tertiary);
  }
  .apps-pop__title {
    font-weight: 600;
  }
  .apps-pop__status {
    font-size: 12px;
    font-weight: 500;
    color: var(--app-c);
  }
  .apps-pop__band.is-off .apps-pop__status {
    color: var(--textColor3);
  }
  .apps-pop__body {
    padding: 8px 12px 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .apps-pop__kv {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .apps-pop__muted {
    color: var(--textColor3);
    font-size: 12px;
  }
  .apps-pop__device-title {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-weight: 500;
  }
  .apps-pop__pf {
    width: 16px;
    height: 16px;
    margin-top: 1px;
    flex-shrink: 0;
    color: var(--textColor3);
  }
  .apps-pop__check {
    margin: 8px 12px 0;
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 500;
  }
  .apps-pop__check.is-active,
  .apps-pop__check.is-reconnected {
    color: #16a34a;
    background: rgba(22, 163, 74, 0.1);
  }
  .apps-pop__check.is-blocked,
  .apps-pop__check.is-error {
    color: #d92d20;
    background: rgba(217, 45, 32, 0.1);
  }
  .apps-pop__check.is-unblocked {
    color: #b54708;
    background: rgba(247, 144, 9, 0.12);
  }
  .apps-pop__check.is-not_connected {
    color: var(--textColor3);
    background: color-mix(in srgb, var(--fig-text-tertiary) 10%, transparent);
  }
  .apps-pop__cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-top: 4px;
    padding-left: 24px;
  }
</style>
