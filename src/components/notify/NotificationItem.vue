<script setup>
  // Bildirishnoma qatori — panel va drawer ro'yxatida bir xil.
  // Chapda tur plitkasi (hujjat / xavfsizlik / yangilik / tizim), o'ngda rasm miniatyurasi.
  import dayjs from 'dayjs'
  import { pickI18nText } from '@/utils/i18nText.js'
  import { kindTileStyle, notificationBanner, notificationKind } from './notificationKind.js'

  const props = defineProps({
    item: { type: Object, required: true }
  })
  defineEmits(['open'])

  const data = computed(() => props.item?.data || {})
  const unread = computed(() => !props.item?.read_at)
  const kind = computed(() => notificationKind(data.value))
  // O'ngdagi kichik rasm: admin rasmi, bo'lmasa hammaga yuborilgan xabarning standart rasmi (markazi).
  // Admin rasmi bo'lmasa — hammaga yuborilgan xabarning standart rasmi ({ light, dark }).
  const banner = computed(() => (data.value.image_url ? null : notificationBanner(data.value)))

  const title = computed(() => pickI18nText(data.value.title))
  const preview = computed(() =>
    pickI18nText(data.value.message)
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  )
  // Bugungi — faqat soat, qolgani sana va soat («Kecha» so'zisiz).
  const time = computed(() => {
    const d = dayjs(props.item?.created_at)
    if (!d.isValid()) return ''
    return d.isSame(dayjs(), 'day') ? d.format('HH:mm') : d.format('DD.MM.YYYY HH:mm')
  })
</script>

<template>
  <!-- O'qilmagan: yengil ko'k fon + qalin sarlavha + ko'k nuqta. O'qilgan: oq fon, xira (plitka, sarlavha, matn). -->
  <div
    class="flex gap-3 rounded-xl px-3 py-3 cursor-pointer transition-colors duration-150"
    :class="unread ? 'ni--unread' : 'ni--read hover:bg-surface-ground'"
    @click="$emit('open', item)"
  >
    <div
      class="ni-tile relative size-10 shrink-0 rounded-[11px] flex items-center justify-center"
      :style="kindTileStyle(kind.color)"
    >
      <n-icon size="22" class="nk-bold-icon"><component :is="kind.icon" /></n-icon>
      <span v-if="unread" class="ni-dot" />
    </div>

    <div class="min-w-0 flex-1">
      <p
        class="text-[13px] leading-[18px] line-clamp-2 break-words"
        :class="unread ? 'font-semibold text-textColor0' : 'font-normal text-textColor2'"
      >
        {{ title }}
      </p>
      <p
        v-if="preview"
        class="mt-0.5 text-xs leading-4 line-clamp-2 break-words"
        :class="unread ? 'text-textColor2' : 'text-textColor3'"
      >
        {{ preview }}
      </p>
      <p class="mt-1 text-[11px] leading-4 text-textColor3">
        <span :class="unread && 'font-medium'">{{ kind.label }}</span> ·
        <span class="tabular-nums">{{ time }}</span>
      </p>
    </div>

    <img
      v-if="data.image_url"
      :src="data.image_url"
      alt=""
      loading="lazy"
      class="ni-thumb block size-10 shrink-0 rounded-[11px] object-cover"
    />
    <!-- Standart rasm: asosiy obyekt chapda — chap tomondan kesiladi; ochiq / tungi variant. -->
    <template v-else-if="banner">
      <img
        :src="banner.light"
        alt=""
        loading="lazy"
        class="ni-thumb nk-theme-light block size-10 shrink-0 rounded-[11px] object-cover object-left"
      />
      <img
        :src="banner.dark"
        alt=""
        loading="lazy"
        class="ni-thumb nk-theme-dark block size-10 shrink-0 rounded-[11px] object-cover object-left"
      />
    </template>
  </div>
</template>

<style scoped>
  /* O'qilmagan — yengil brend fon (plitka 14% bo'lgani uchun fonda ham ko'rinib turadi). */
  .ni--unread {
    background: color-mix(in srgb, var(--primary-color) 5%, transparent);
  }
  .ni--unread:hover {
    background: color-mix(in srgb, var(--primary-color) 9%, transparent);
  }
  /* O'qilgan xabar — plitka va rasm xiraroq, ko'z o'qilmaganlarga tushsin. */
  .ni--read .ni-tile,
  .ni--read .ni-thumb {
    opacity: 0.55;
    filter: saturate(0.6);
  }
  /* Tungi rejimda xira plitka fonga singib ketardi — kamroq xiralashtiriladi. */
  :global([data-theme='dark'] .ni--read .ni-tile),
  :global([data-theme='dark'] .ni--read .ni-thumb) {
    opacity: 0.75;
  }
  .ni-dot {
    position: absolute;
    top: -2px;
    right: -2px;
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--primary-color);
    /* Plitka chetidan ajralib tursin — panel foni rangida halqa. */
    box-shadow: 0 0 0 2px var(--surface-section);
  }
</style>
