<script setup>
  // Faqat dev: v3 push ko'rinishlarini soxta xabarlar bilan sinash (drawer va toast).
  import { pickI18nText } from '@/utils/i18nText.js'
  import { useNotify } from '@/composables/useNotify'
  import { usePushDetail } from '@/composables/usePushDetail.js'
  import { notificationKind } from '@/components/notify/notificationKind.js'
  import KindTile from '@/components/notify/KindTile.vue'
  import { FAKE_PUSHES } from './fakePushes.js'

  const { open } = usePushDetail()
  const cards = FAKE_PUSHES.map((p) => ({ ...p, kind: notificationKind(p.item.data), title: pickI18nText(p.item.data.title) }))

  const showToast = (p) => {
    const d = p.item.data
    const alert = ['success', 'error', 'info', 'warning'].includes(d.alert) ? d.alert : 'info'
    useNotify().notify(pickI18nText(d.title), alert, {
      meta: { ...d, id: `${p.item.id}-${Date.now()}`, title: pickI18nText(d.title), message: pickI18nText(d.message), alert },
      persistent: false
    })
  }
</script>

<template>
  <div class="p-5 flex flex-col gap-4">
    <div>
      <h1 class="text-xl font-bold text-textColor0">Push ko'rinishlari (sinov)</h1>
      <p class="mt-1 text-sm text-textColor3">
        Soxta xabarlar — bazaga yozilmaydi. «Ochish» drawer'da batafsil ko'rinishni, «Toast» kelgan paytdagi ko'rinishni ko'rsatadi.
      </p>
    </div>
    <div class="grid gap-3" style="grid-template-columns: repeat(auto-fill, minmax(320px, 1fr))">
      <div
        v-for="p in cards"
        :key="p.key"
        class="flex flex-col gap-3 rounded-xl border border-surface-line bg-surface-section p-4"
      >
        <div class="flex items-start gap-3">
          <KindTile :color="p.kind.color" :icon="p.kind.icon" :size="40" />
          <div class="min-w-0">
            <div class="text-[13px] font-semibold text-textColor0">{{ p.title }}</div>
            <div class="mt-0.5 text-xs text-textColor3">{{ p.label }}</div>
          </div>
        </div>
        <div class="mt-auto flex gap-2">
          <n-button type="primary" size="small" class="flex-1" @click="open({ ...p.item })">Ochish</n-button>
          <n-button secondary size="small" class="flex-1" @click="showToast(p)">Toast</n-button>
        </div>
      </div>
    </div>
  </div>
</template>
