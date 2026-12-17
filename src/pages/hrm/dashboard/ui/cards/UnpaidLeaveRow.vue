<script setup>
  // BS ta'til limiti kartasidagi bitta qator (DAS-21175): xodim = umumiy UIUser (rasm, placeholder,
  // bosilganda ko'ruvchi, «Familiya I.O.» + lavozim), o'ngda kunlar / limit va progress bar.
  // Zona rangi faqat raqam, bar va «+N» belgisida — avatar fonida emas.
  import { UIUser } from '@/components/index.js'
  import UnpaidDaysCell from './UnpaidDaysCell.vue'
  import { splitFullName } from './unpaidLeave.js'

  const props = defineProps({
    row: { type: Object, required: true },
    limit: { type: Number, default: 90 },
    dimmed: Boolean
  })

  const user = computed(() => ({
    photo: props.row.photo,
    position: props.row.position,
    ...splitFullName(props.row.full_name)
  }))
</script>

<template>
  <!-- `@container`: o'ng blok kenglik bo'yicha emas, KARTA kengligi bo'yicha (1024px da karta tor). -->
  <div
    class="@container flex items-center gap-3 rounded-xl bg-fig-bg-secondary px-3 py-2"
    :class="dimmed && 'opacity-60'"
  >
    <UIUser class="min-w-0 flex-1" :data="user" />
    <div class="w-[84px] shrink-0 @[400px]:w-[150px]">
      <UnpaidDaysCell :days="row.days" :limit="limit" />
    </div>
  </div>
</template>
