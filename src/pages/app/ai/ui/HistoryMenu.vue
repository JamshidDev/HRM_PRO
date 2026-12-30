<script setup>
  import { Copy20Regular, MoreVertical20Regular, Pin20Regular, PinOff20Regular } from '@vicons/fluent'
  import { NIcon } from 'naive-ui'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'

  const props = defineProps({ date: { type: String, required: true } })

  const { t } = i18n.global
  const store = useAIConversationStore()
  const opened = ref(false)
  const copying = ref(false)

  const icon = (component) => () => h(NIcon, { size: 18 }, { default: () => h(component) })
  // BACKEND: kunni o'chirish va nomlash uchun endpoint yo'q, kelganda shu ro'yxatga qo'shiladi.
  const options = computed(() => {
    const pinned = store.pinned.includes(props.date)
    return [
      {
        key: 'pin',
        label: t(`aiConversation.menu.${pinned ? 'unpin' : 'pin'}`),
        icon: icon(pinned ? PinOff20Regular : Pin20Regular)
      },
      { key: 'copy', label: t('aiConversation.menu.copy'), icon: icon(Copy20Regular) }
    ]
  })

  const copyDay = async () => {
    if (copying.value) return
    copying.value = true
    try {
      const text = await store.dayText(props.date)
      if (text) Utils.copyToClipboard(text, () => window.$message?.success(t('aiConversation.actions.copied')))
    } catch (error) {
      // Xato matnini so'rovning o'zi ko'rsatadi.
      console.error('AI copy day error:', error?.message)
    } finally {
      copying.value = false
    }
  }
  const onSelect = (key) => (key === 'pin' ? store.togglePin(props.date) : copyDay())
</script>

<template>
  <n-dropdown
    v-model:show="opened"
    trigger="click"
    placement="bottom-end"
    :options="options"
    @select="onSelect"
  >
    <button
      type="button"
      class="history-more"
      :class="opened ? 'is-open' : ''"
      :title="$t('aiConversation.menu.title')"
      :aria-label="$t('aiConversation.menu.title')"
      :aria-expanded="opened"
    >
      <n-icon size="20"><MoreVertical20Regular /></n-icon>
    </button>
  </n-dropdown>
</template>

<style scoped>
  .history-more {
    position: absolute;
    top: 6px;
    right: 6px;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    cursor: pointer;
    color: var(--color-textColor2);
    transition:
      opacity 0.2s ease,
      background-color 0.2s ease;
  }
  .history-more:hover,
  .history-more.is-open {
    color: var(--color-textColor0);
    background: color-mix(in srgb, var(--color-textColor0) 10%, transparent);
  }
  .history-more:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
</style>
