<script setup>
  // Bitta medal rasmi. `disc` = lentasiz, kichik o'lcham uchun.
  defineProps({
    medal: { type: Object, required: true },
    size: { type: Number, default: 28 },
    disc: { type: Boolean, default: false }
  })
</script>

<template>
  <img
    :src="disc ? medal.disc : medal.image"
    :alt="medal.name"
    class="block shrink-0 object-contain"
    :style="{ height: `${size}px`, width: disc ? `${size}px` : 'auto', maxWidth: 'none' }"
  />
</template>
