<script setup>
  // Bildirishnoma kartasi — panel va drawer ro'yxatida bir xil.
  import dayjs from 'dayjs'
  import { notificationTypes } from '@utils'
  import { DocumentText20Regular, ShieldCheckmark20Regular } from '@vicons/fluent'
  import { pickI18nText } from '@/utils/i18nText.js'

  const props = defineProps({
    item: { type: Object, required: true }
  })
  defineEmits(['open'])

  const data = computed(() => props.item?.data || {})
  const unread = computed(() => !props.item?.read_at)
  const alert = computed(() => data.value.alert || data.value.type || 'info')

  const title = computed(() => pickI18nText(data.value.title))
  const preview = computed(() =>
    pickI18nText(data.value.message)
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  )
  const icon = computed(() => {
    const kind = data.value.kind || ''
    if (data.value.category === 'document' || kind.startsWith('document')) return DocumentText20Regular
    if (kind.startsWith('security') || kind.startsWith('session')) return ShieldCheckmark20Regular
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
  // Bugun — faqat soat, aks holda sana va soat.
  const time = computed(() => {
    const d = dayjs(props.item?.created_at)
    return d.isSame(dayjs(), 'day') ? d.format('HH:mm') : d.format('DD.MM.YYYY HH:mm')
  })
</script>

<template>
  <div
    class="flex gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors"
    :class="
      unread
        ? 'border-primary/25 bg-primary/5 hover:bg-primary/10'
        : 'border-surface-line hover:bg-surface-ground'
    "
    @click="$emit('open', item)"
  >
    <div
      class="size-8 shrink-0 rounded-full flex items-center justify-center"
      :class="[tone, !unread && 'opacity-70']"
    >
      <n-icon size="18"><component :is="icon" /></n-icon>
    </div>
    <div class="min-w-0 flex-1">
      <div class="flex items-start gap-2">
        <span
          class="flex-1 min-w-0 text-[13px] leading-snug line-clamp-2 break-words"
          :class="unread ? 'font-semibold text-textColor0' : 'font-medium text-textColor1'"
        >
          {{ title }}
        </span>
        <span
          class="shrink-0 flex items-center gap-1.5 text-[11px] text-textColor3 tabular-nums leading-5"
        >
          {{ time }}
          <span v-if="unread" class="size-2 rounded-full bg-primary" />
        </span>
      </div>
      <p v-if="preview" class="mt-0.5 text-xs text-textColor2 leading-snug line-clamp-2 break-words">
        {{ preview }}
      </p>
    </div>
    <img
      v-if="data.image_url"
      :src="data.image_url"
      alt=""
      class="size-11 shrink-0 self-center rounded-lg object-cover"
    />
  </div>
</template>
