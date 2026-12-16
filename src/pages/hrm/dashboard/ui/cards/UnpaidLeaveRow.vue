<script setup>
  // BS ta'til limiti ro'yxatining bitta qatori (kartada va «Ko'rish» oynasida).
  const props = defineProps({
    row: { type: Object, required: true },
    limit: { type: Number, default: 90 },
    index: { type: Number, default: null },
    dimmed: Boolean,
    // Oynada korxona ham ko'rsatiladi (kartada joy yo'q).
    showOrg: Boolean
  })

  const brokenPhoto = ref(false)
  const photoLoaded = ref(false)
  watch(
    () => props.row.photo,
    () => {
      brokenPhoto.value = false
      photoLoaded.value = false
    }
  )

  // Rang zonasi: 0–60 yashil, 61–89 to'q sariq, 90+ qizil.
  const zone = computed(() => (props.row.days >= props.limit ? 'over' : props.row.days > 60 ? 'near' : 'ok'))
  const percent = computed(() => Math.min(100, Math.round((props.row.days / props.limit) * 100)))
  const overBy = computed(() => Math.max(0, props.row.days - props.limit))
  const initials = computed(() => {
    const parts = (props.row.full_name || '').split(' ')
    return (parts[0]?.[0] || '') + (parts[1]?.[0] || '')
  })
</script>

<template>
  <div
    class="flex items-center gap-2.5 rounded-lg bg-fig-bg-secondary px-2.5 py-1.5"
    :class="dimmed && 'opacity-60'"
  >
    <span v-if="index" class="w-7 shrink-0 sm:w-8 text-right text-[11px] font-semibold whitespace-nowrap text-fig-text-tertiary tabular-nums">
      {{ index }}
    </span>
    <!-- Bosh harflar doim turadi; rasm faqat yuklangach ustiga chiqadi (osilgan/yo'q rasmda bo'sh qolmaydi). -->
    <span
      class="ul-avatar relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-[11px] font-bold"
      :class="`ul-${zone}`"
    >
      {{ initials }}
      <img
        v-if="row.photo && !brokenPhoto"
        :src="row.photo"
        alt=""
        loading="lazy"
        class="absolute inset-0 h-full w-full object-cover transition-opacity"
        :class="photoLoaded ? 'opacity-100' : 'opacity-0'"
        @load="photoLoaded = true"
        @error="brokenPhoto = true"
      />
    </span>

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <div class="flex min-w-0 items-baseline gap-2">
        <!-- Tor ekranda lavozim yashiriladi, ism to'liq joyni oladi. -->
        <span
          class="min-w-0 truncate text-[12px] leading-4 font-semibold text-fig-text-primary sm:max-w-[55%] sm:shrink-0"
          :title="row.position ? `${row.full_name} · ${row.position}` : row.full_name"
        >
          {{ row.full_name }}
        </span>
        <span v-if="overBy" class="ul-badge hidden shrink-0 sm:inline rounded-full px-1.5 text-[10px] leading-[16px] font-semibold">
          +{{ overBy }} {{ $t('dashboardPage.today.unpaid.days') }}
        </span>
        <span
          class="hidden min-w-0 truncate text-[11px] leading-4 text-fig-text-tertiary sm:inline"
          :title="`${row.position || ''} · ${$t('dashboardPage.today.unpaid.times', { n: row.count })}`"
        >
          {{ row.position }}<template v-if="showOrg && row.organization"> · {{ row.organization }}</template>
        </span>
      </div>
      <div class="h-1 overflow-hidden rounded-full bg-fig-bg-tertiary">
        <div class="ul-bar h-full rounded-full" :class="`ul-${zone}`" :style="{ width: `${percent}%` }"></div>
      </div>
    </div>

    <div class="w-[56px] shrink-0 text-right whitespace-nowrap">
      <span class="ul-num text-[14px] leading-5 font-bold" :class="`ul-${zone}`">{{ row.days }}</span>
      <span class="text-[11px] text-fig-text-tertiary"> / {{ limit }}</span>
    </div>
  </div>
</template>

<style scoped>
  .ul-bar.ul-ok {
    background: var(--fig-icon-green);
  }
  .ul-bar.ul-near {
    background: var(--fig-icon-orange);
  }
  .ul-bar.ul-over {
    background: var(--fig-icon-red);
  }
  .ul-num.ul-ok {
    color: var(--fig-text-green);
  }
  .ul-num.ul-near {
    color: color-mix(in srgb, var(--fig-icon-orange) 75%, #000);
  }
  .ul-num.ul-over {
    color: var(--fig-text-red);
  }
  .ul-avatar.ul-ok {
    background: var(--fig-green-100);
    color: var(--fig-text-green);
  }
  .ul-avatar.ul-near {
    background: var(--fig-orange-100);
    color: color-mix(in srgb, var(--fig-icon-orange) 75%, #000);
  }
  .ul-avatar.ul-over {
    background: var(--fig-red-100);
    color: var(--fig-text-red);
  }
  .ul-badge {
    background: var(--fig-red-100);
    color: var(--fig-text-red);
  }
</style>
