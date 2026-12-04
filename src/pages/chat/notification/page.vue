<script setup>
  import { UIPageContent } from '@components'
  import { useAccountStore, useNotificationStore, useTelegramBroadcastStore } from '@stores'
  import { createFrom, HistoryList } from './ui'
  import TelegramCreateForm from './ui/telegram/CreateForm.vue'
  import TelegramHistoryList from './ui/telegram/HistoryList.vue'

  const store = useNotificationStore()
  const tgStore = useTelegramBroadcastStore()
  const accStore = useAccountStore()

  // Push yuborish `instructionsWrite` bilan gated (forma faqat huquq bo'lsa).
  // `checkPermission` — yon ta'sirsiz; `checkAction` render vaqtida toast chiqaradi.
  const canSend = computed(() => accStore.checkPermission(accStore.pn.instructionsWrite))

  // 🔴 Telegram ommaviy xabari BARCHA shtat xodimlariga ketadi — shuning uchun
  // `instructions` emas, o'z ruxsatlari bilan yopiladi (backendda ham shunday).
  const canSeeTelegram = computed(() =>
    accStore.checkPermission(accStore.pn.chatTelegramBroadcastRead)
  )
  const canSendTelegram = computed(() =>
    accStore.checkPermission(accStore.pn.chatTelegramBroadcastWrite)
  )

  // Push tabi instructions ruxsati bilan; faqat Telegram ruxsati bo'lsa shu tabdan ochiladi.
  const canSeePush = computed(
    () =>
      accStore.canView(accStore.pn.instructionsRead) ||
      accStore.checkPermission(accStore.pn.chatNotification)
  )
  // Tab: 'push' (FCM) yoki 'telegram' («HRM PRO» boti orqali ommaviy xabar).
  const activeTab = ref(canSeePush.value ? 'push' : 'telegram')

  // Joriy tabda forma ko'rsatiladimi (Push — instructions, Telegram — o'z slug'i).
  const canSendActive = computed(() =>
    activeTab.value === 'telegram' ? canSendTelegram.value : canSend.value
  )

  onMounted(() => {
    if (canSeePush.value) store._push_logs()
    else if (canSeeTelegram.value) tgStore._index()
  })

  // Telegram tabiga birinchi kirganda ro'yxat yuklanadi (keyin o'zi yangilanadi).
  watch(activeTab, (tab) => {
    if (tab === 'telegram' && !tgStore.list.length) tgStore._index()
  })
</script>

<template>
  <UIPageContent>
    <!-- Tab qatori: sahifa sarlavhasi `origin/dev` da olib tashlangan, uning
         o'rnida Push / Telegram almashtirgichi turadi. -->
    <div class="w-full max-w-[200px] shrink-0">
      <UITabs v-model:value="activeTab" type="segment" size="small">
        <n-tab v-if="canSeePush" name="push">{{ $t('telegramBroadcast.pushTab') }}</n-tab>
        <n-tab v-if="canSeeTelegram" name="telegram">{{ $t('telegramBroadcast.tab') }}</n-tab>
      </UITabs>
    </div>

    <!-- Ekran ikkiga bo'linadi: chapda forma (doimiy ochiq), o'ngda yuborilganlar.
         Balandlik `.ui-page-content { height: 100% }` zanjiridan keladi — desktopda
         sahifa skroll bo'lmaydi, har panel o'zi skroll qiladi. Mobilda (< md)
         panellar tik yig'iladi va cheklovlar o'chadi. -->
    <div class="grid grid-cols-12 gap-4 md:min-h-0 md:flex-1">
      <!-- Chap: xabar yuborish formasi -->
      <div
        v-if="canSendActive"
        class="col-span-12 flex flex-col rounded-[20px] border border-surface-line/50 bg-surface-section p-4 md:col-span-5 md:min-h-0"
      >
        <!-- Sarlavha faqat Push tabida — Telegram formasida ortiqcha. -->
        <div v-if="activeTab === 'push'" class="mb-3 shrink-0 text-sm font-semibold text-gray-500">
          {{ $t('notificationPage.create') }}
        </div>
        <!-- Skroll quti yonlarni ham kesadi — input chegarasi / fokus halqasi uchun 6px joy (−mx bilan joyi o'zgarmaydi). -->
        <div class="md:min-h-0 md:flex-1 md:overflow-y-auto md:-mx-1.5 md:px-1.5">
          <createFrom v-if="activeTab === 'push'" />
          <TelegramCreateForm v-else />
        </div>
      </div>

      <!-- O'ng: yuborilgan xabarlar tarixi -->
      <div
        class="col-span-12 flex flex-col rounded-[20px] border border-surface-line/50 bg-surface-section p-4 md:min-h-0"
        :class="canSendActive ? 'md:col-span-7' : 'md:col-span-12'"
      >
        <HistoryList v-if="activeTab === 'push'" />
        <TelegramHistoryList v-else />
      </div>
    </div>
  </UIPageContent>
</template>
