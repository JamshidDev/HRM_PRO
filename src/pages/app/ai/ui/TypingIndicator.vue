<script setup>
  defineProps({
    showPanel: {
      type: Boolean,
      default: true
    }
  })

  // Kutish 5 soniyadan oshsa, foydalanuvchi osilib qoldi deb o'ylamasin.
  const slow = ref(false)
  const timer = setTimeout(() => (slow.value = true), 5000)
  onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="flex w-full mb-6 justify-start">
    <div
      :class="showPanel ? 'p-4' : 'p-3'"
      class="inline-flex items-center gap-1.5 bot-bubble border border-surface-line rounded-2xl rounded-bl-none"
    >
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="ml-1.5 text-sm text-textColor2" role="status">
        {{ $t(slow ? 'aiConversation.wait.slow' : 'aiConversation.wait.thinking') }}
      </span>
    </div>
  </div>
</template>

<style scoped>
  .bot-bubble {
    background: #eff8ff;
  }
  [data-theme='dark'] .bot-bubble {
    background: #102644;
  }

  .typing-dot {
    width: 8px;
    height: 8px;
    border-radius: 9999px;
    background: var(--color-textColor2);
    opacity: 0.5;
    animation: typing-bounce 1.2s ease-in-out infinite;
  }
  .typing-dot:nth-child(1) {
    animation-delay: 0s;
  }
  .typing-dot:nth-child(2) {
    animation-delay: 0.15s;
  }
  .typing-dot:nth-child(3) {
    animation-delay: 0.3s;
  }

  @keyframes typing-bounce {
    0%,
    60%,
    100% {
      transform: translateY(0);
      opacity: 0.4;
    }
    30% {
      transform: translateY(-6px);
      opacity: 1;
    }
  }
</style>
