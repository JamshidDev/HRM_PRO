<script setup>
  // Oylik nazorati bo'limlari uchun sarlavhali karta wrapper (fig tema tokenlari).
  // `info` berilsa — sarlavha yonida (i) belgisi (ustiga kelganda izoh ko'rsatadi).
  // `icon` berilsa — sarlavha chap tomonida rangli kvadrat ichida ikonka (DAS-21161, BI uslubi).
  // `head` sloti — sarlavha qatorining o'ng tomoni (legenda, tugma).
  import InfoHint from './InfoHint.vue'

  defineProps({
    title: { type: String, default: '' },
    sub: { type: String, default: '' },
    info: { type: String, default: '' },
    icon: { type: [Object, Function], default: null }
  })
</script>

<template>
  <div class="sc-card">
    <div v-if="title || $slots.head" class="sc-card__head">
      <div class="sc-card__lead">
        <span v-if="icon" class="sc-card__icon" aria-hidden="true">
          <n-icon :size="18"><component :is="icon" /></n-icon>
        </span>
        <div class="min-w-0">
          <h2 v-if="title" class="sc-card__title">
            <span>{{ title }}</span>
            <InfoHint v-if="info" :text="info" />
          </h2>
          <p v-if="sub" class="sc-card__sub">{{ sub }}</p>
        </div>
      </div>
      <slot name="head" />
    </div>
    <slot />
  </div>
</template>

<style scoped>
  .sc-card {
    background: var(--fig-block-bg);
    box-shadow: var(--card-shadow);
    border-radius: 16px;
    padding: 14px 16px 16px;
    margin-bottom: 16px;
    overflow: hidden;
  }
  .sc-card__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  .sc-card__lead {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
  }
  .sc-card__icon {
    flex-shrink: 0;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--fig-icon-brand);
    background: color-mix(in srgb, var(--fig-icon-brand) 12%, transparent);
  }
  .sc-card__title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 18px;
    color: var(--fig-text-primary);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .sc-card__sub {
    margin: 2px 0 0;
    font-size: 12.5px;
    line-height: 1.4;
    color: var(--fig-text-tertiary);
  }
</style>
