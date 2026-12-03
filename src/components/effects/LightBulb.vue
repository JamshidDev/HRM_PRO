<script setup>
// Bitta kichik archa chirog'i (simsiz) — SVG ichida ishlatiladi (`<g>`). Shisha uchi pastga (+y) qarab chiziladi,
// `angle` bilan buriladi. Yonib-o'chib turadi, yonganda o'z rangida nur sochadi. Chambar va chet shoxida bir xil.
defineProps({
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  // Burilish (daraja): 0 — uchi pastga
  angle: { type: Number, default: 0 },
  color: { type: String, default: '#ffd34d' },
  // Animatsiya kechikishi (s)
  delay: { type: Number, default: 0 },
  scale: { type: Number, default: 1 }
})
</script>

<template>
  <g :transform="`translate(${x} ${y}) rotate(${angle}) scale(${scale})`">
    <g class="light-bulb" :style="{ '--bulb': color, animationDelay: delay + 's' }">
      <!-- Qalpoqcha -->
      <rect x="-1.7" y="-1" width="3.4" height="2.8" rx="0.6" fill="#2b3a2f" />
      <!-- Shisha -->
      <path d="M 0 1.4 C 2.8 1.4, 3.2 5.6, 0 9.4 C -3.2 5.6, -2.8 1.4, 0 1.4 Z" :fill="color" />
      <ellipse cx="-0.9" cy="4.3" rx="0.65" ry="1.4" fill="#ffffff" opacity="0.7" />
    </g>
  </g>
</template>

<style scoped>
.light-bulb {
  animation: light-bulb-blink 1.8s ease-in-out infinite;
}

@keyframes light-bulb-blink {
  0%,
  100% {
    opacity: 0.5;
    filter: none;
  }
  50% {
    opacity: 1;
    filter: drop-shadow(0 0 2.5px var(--bulb)) drop-shadow(0 0 5px var(--bulb));
  }
}

@media (prefers-reduced-motion: reduce) {
  .light-bulb {
    animation: none;
    opacity: 1;
    filter: drop-shadow(0 0 2px var(--bulb));
  }
}
</style>
