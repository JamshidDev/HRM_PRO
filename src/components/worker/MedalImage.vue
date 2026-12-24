<script setup>
  // Bitta medal: haqiqiy rasm, u bo'lmasa chizilgan belgi. `disc` = lentasiz, kichik o'lcham uchun.
  defineProps({
    medal: { type: Object, required: true },
    size: { type: Number, default: 28 },
    disc: { type: Boolean, default: false }
  })
</script>

<template>
  <img
    v-if="medal.image"
    :src="disc ? medal.disc : medal.image"
    :alt="medal.name"
    class="block shrink-0 object-contain"
    :style="{ height: `${size}px`, width: disc ? `${size}px` : 'auto', maxWidth: 'none' }"
  />
  <component
    :is="medal.icon"
    v-else
    class="block shrink-0"
    :style="{ width: `${size}px`, height: `${size}px` }"
  />
</template>
