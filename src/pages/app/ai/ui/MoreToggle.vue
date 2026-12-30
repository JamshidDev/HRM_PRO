<script setup>
  import { ChevronDown16Regular } from '@vicons/fluent'

  // Uzun ro'yxatning «Yana N ta» / «Yig'ish» tugmasi (saqlangan savollar va pin qilingan kunlar).
  defineProps({ hidden: { type: Number, default: 0 } })
  const expanded = defineModel('expanded', { type: Boolean, default: false })
</script>

<template>
  <button
    type="button"
    class="more-toggle ai-show"
    :aria-expanded="expanded"
    @click="expanded = !expanded"
  >
    <n-icon size="16" class="more-toggle__icon" :class="expanded ? 'is-open' : ''">
      <ChevronDown16Regular />
    </n-icon>
    {{
      expanded ? $t('aiConversation.saved.less') : $t('aiConversation.saved.more', { n: hidden })
    }}
  </button>
</template>

<style scoped>
  .more-toggle {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    height: 34px;
    padding: 0 9px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    color: var(--color-textColor2);
    transition: background-color 0.2s ease;
  }
  .more-toggle:hover {
    background: color-mix(in srgb, var(--color-textColor0) 6%, transparent);
  }
  .more-toggle__icon {
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .more-toggle__icon.is-open {
    transform: rotate(180deg);
  }
  .more-toggle:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
</style>
