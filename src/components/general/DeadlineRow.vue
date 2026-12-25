<script setup>
  import icons from '@/assets/icons'
  import i18n from '@/i18n/index.js'
  import { useServerNow } from '@/composables/useServerNow.js'
  import { noticeDate, noticeLeft, noticeText, noticeTone } from '@/utils/deadlineNotices.js'
  import DeadlineTimer from './DeadlineTimer.vue'

  // Bitta muddat: matn + sana + ortga sanoq. Tepadagi panel, yig'ilgan ro'yxat va formadagi ko'rinish uchun umumiy.
  const props = defineProps({
    item: { type: Object, required: true }
  })

  const now = useServerNow()
  // Qiymati o'zgargandagina qator qayta chiziladi.
  const active = computed(() => noticeLeft(props.item, now.value) > 0)
  const tone = computed(() => noticeTone(noticeLeft(props.item, now.value)))
  const text = computed(() => noticeText(props.item, i18n.global.locale))

  const toneClass = {
    brand: { icon: 'text-primary', box: 'bg-brand-surface text-primary' },
    amber: { icon: 'text-fig-chip-amber-text', box: 'bg-fig-chip-amber text-fig-chip-amber-text' },
    red: { icon: 'text-fig-text-red', box: 'bg-fig-red-50 text-fig-text-red' }
  }
</script>

<template>
  <div
    class="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 sm:flex-nowrap"
  >
    <div class="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-textColor1">
      <component :is="icons.figAlertCircle" class="h-4 w-4 shrink-0" :class="toneClass[tone].icon" />
      <!-- Uzun matn «…» bilan qisqaradi (to'lig'i — ustiga borganda), sana va taymer doim ko'rinadi -->
      <span class="min-w-0 truncate" :title="text">{{ text }}</span>
      <span class="shrink-0 font-normal text-textColor3">
        ·
        {{
          active
            ? $t('deadlineNotices.until', { date: noticeDate(item.end_at) })
            : $t('deadlineNotices.over')
        }}
      </span>
    </div>

    <DeadlineTimer v-if="active" :item="item" :box-class="toneClass[tone].box" />
  </div>
</template>
