<script setup>
  // Ikki-uch variantli tanlov — select o'rniga kartalar: nom + qisqa izoh birdan ko'rinadi.
  import { CheckmarkCircle20Filled } from '@vicons/fluent'

  defineProps({
    value: { type: [String, Number, null], default: null },
    // [{ value, label, desc, icon }]
    options: { type: Array, default: () => [] },
    disabled: { type: Boolean, default: false }
  })
  const emit = defineEmits(['update:value'])
</script>

<template>
  <div class="choice-cards" role="radiogroup">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="radio"
      :aria-checked="value === o.value"
      class="choice-card"
      :class="{ 'is-active': value === o.value }"
      :disabled="disabled && value !== o.value"
      @click="!disabled && value !== o.value && emit('update:value', o.value)"
    >
      <span class="choice-card__icon"><n-icon :component="o.icon" :size="16" /></span>
      <span class="flex flex-col min-w-0 text-left">
        <span class="choice-card__label">{{ o.label }}</span>
        <span v-if="o.desc" class="choice-card__desc" :title="o.desc">{{ o.desc }}</span>
      </span>
      <n-icon v-if="value === o.value" class="choice-card__check" :size="18"><CheckmarkCircle20Filled /></n-icon>
    </button>
  </div>
</template>

<style scoped>
  .choice-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 8px;
    width: 100%;
  }
  .choice-card {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 48px;
    padding: 6px 26px 6px 8px;
    border: 1px solid var(--surface-line);
    border-radius: 10px;
    background: var(--surface-section);
    cursor: pointer;
    transition: border-color 0.12s, background 0.12s;
  }
  .choice-card:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--primary-color) 50%, var(--surface-line));
  }
  .choice-card.is-active {
    border-color: var(--primary-color);
    background: var(--fig-chip-brand-bg);
  }
  /* Tahrirda tur o'zgarmaydi: tanlanmagan karta xira. */
  .choice-card:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  .choice-card.is-active:disabled,
  .choice-card.is-active[disabled] {
    opacity: 1;
  }
  .choice-card__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--textColor3) 12%, transparent);
    color: var(--textColor1);
  }
  .is-active .choice-card__icon {
    background: var(--primary-color);
    color: #fff;
  }
  .choice-card__label {
    font-size: 13px;
    font-weight: 600;
    line-height: 17px;
    color: var(--textColor0);
  }
  .choice-card__desc {
    margin-top: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 11.5px;
    line-height: 15px;
    color: var(--textColor3);
  }
  .choice-card__check {
    position: absolute;
    top: 6px;
    right: 6px;
    color: var(--primary-color);
  }
</style>
