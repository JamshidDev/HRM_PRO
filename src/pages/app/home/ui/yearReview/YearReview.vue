<script setup>
  /**
   * «2026-yil yakunlari» oynasi (DAS-22522). Slaydlar shadow DOM ichida: ularning uslubi ilovaga,
   * ilovaniki ularga ta'sir qilmaydi. Mazmuni: `yearReviewDeck.js`, matnlari: `yearReviewText.js`.
   */
  import i18n from '@/i18n/index.js'
  import { mountYearReview } from './yearReviewDeck.js'

  const props = defineProps({
    /** Bosilgan bannerning ekrandagi o'rni (DOMRect): oyna shu yerdan kattalashadi */
    from: { type: Object, default: null }
  })
  const emit = defineEmits(['close'])

  const host = ref(null)
  const html = document.documentElement
  const app = document.getElementById('app')
  const returnFocus = document.activeElement
  let destroy = null
  let themeWatcher = null

  const syncTheme = () => {
    host.value.dataset.theme = html.dataset.theme === 'dark' ? 'dark' : 'light'
  }

  onMounted(() => {
    syncTheme()
    themeWatcher = new MutationObserver(syncTheme)
    themeWatcher.observe(html, { attributes: true, attributeFilter: ['data-theme'] })
    // Orqadagi sahifa skroll bo'lmaydi va fokus olmaydi; skroll joyi (gutter) ham yopiladi
    html.style.overflow = 'hidden'
    html.style.scrollbarGutter = 'auto'
    if (app) app.inert = true
    destroy = mountYearReview(host.value.attachShadow({ mode: 'open' }), {
      from: props.from,
      locale: i18n.global.locale,
      onClose: () => emit('close')
    })
  })

  onBeforeUnmount(() => {
    destroy?.()
    themeWatcher?.disconnect()
    html.style.overflow = ''
    html.style.scrollbarGutter = ''
    if (app) app.inert = false
    returnFocus?.focus?.({ preventScroll: true })
  })
</script>

<template>
  <Teleport to="body">
    <div ref="host" />
  </Teleport>
</template>
