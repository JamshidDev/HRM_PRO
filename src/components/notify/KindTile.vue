<script setup>
  // Bildirishnoma turi plitkasi (ikonka qutisi) — panel / drawer ro'yxati, ochilgan xabar va admin
  // «Yuborilgan bildirishnomalar» ro'yxatida bir xil. «Shisha» ko'rinish: tur rangida yuqoridan pastga
  // gradient, nozik chegara, yorug' yuqori qirra (toast ham shunday — GlobalNotification `.toast__icon`).
  // Ikonka = qutining 55% i (40 → 22, 48 → 26, 34 → 19 — avvalgi o'lchamlar).
  defineProps({
    color: { type: String, required: true },
    icon: { type: [Object, Function], required: true },
    size: { type: Number, default: 40 }
  })
</script>

<template>
  <div class="kt" :style="{ '--kc': color, '--kt-size': `${size}px` }">
    <n-icon :size="Math.round(size * 0.55)" class="nk-bold-icon"><component :is="icon" /></n-icon>
    <slot />
  </div>
</template>

<style scoped>
  .kt {
    display: flex;
    flex-shrink: 0;
    width: var(--kt-size);
    height: var(--kt-size);
    align-items: center;
    justify-content: center;
    border: 1px solid color-mix(in srgb, var(--kc) 22%, transparent);
    border-radius: calc(var(--kt-size) * 0.29);
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--kc) 24%, transparent),
      color-mix(in srgb, var(--kc) 6%, transparent)
    );
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 55%),
      0 4px 12px -6px color-mix(in srgb, var(--kc) 60%, transparent);
    color: var(--kc);
  }
  .kt :deep(svg) {
    filter: drop-shadow(0 1px 1px color-mix(in srgb, var(--kc) 40%, transparent));
  }
  /* Tungi rejimda oq qirra juda yorqin — xiraroq. */
  :global([data-theme='dark'] .kt) {
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 10%),
      0 4px 12px -6px color-mix(in srgb, var(--kc) 60%, transparent);
  }
</style>
