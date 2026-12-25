<script setup>
  // Jami ko'rsatkichlar va ta'til turi filtri (faqat shu oyda bor turlar).
  import { formatCount } from './utils.js'
  import { TYPE_TOKENS } from './vacationMonth.js'

  const props = defineProps({
    data: { type: Object, default: null },
    type: { type: Number, default: null }
  })
  defineEmits(['type'])

  const summary = computed(() => props.data?.summary || {})
  const types = computed(() => props.data?.types || [])
  const all = computed(() => types.value.reduce((s, x) => s + x.count, 0))
  const chipClass = (on) =>
    on
      ? 'border-fig-text-brand bg-fig-bg-brand-surface text-fig-text-brand'
      : 'border-fig-br-disable text-fig-text-secondary hover:bg-fig-bg-secondary'
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5">
    <n-skeleton v-if="!data" height="24px" width="320px" round />
    <p v-else class="text-[13px] leading-6 text-fig-text-secondary">
      <span class="text-[20px] font-semibold tabular-nums text-fig-text-primary">
        {{ formatCount(summary.total ?? 0) }}
      </span>
      {{
        $t('dashboardPage.vacationMonth.summary', {
          workers: formatCount(summary.workers ?? 0),
          active: formatCount(summary.active ?? 0),
          planned: formatCount(summary.planned ?? 0),
          finished: formatCount(summary.finished ?? 0)
        })
      }}
    </p>

    <div
      v-if="types.length"
      role="group"
      :aria-label="$t('dashboardPage.vacationMonth.type')"
      class="flex flex-wrap gap-1.5"
    >
      <button
        type="button"
        class="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[12px] leading-4 transition-colors"
        :class="chipClass(!type)"
        :aria-pressed="!type"
        @click="type && $emit('type', type)"
      >
        {{ $t('content.all') }}
        <span class="tabular-nums">{{ formatCount(all) }}</span>
      </button>
      <button
        v-for="x in types"
        :key="x.id"
        type="button"
        class="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[12px] leading-4 transition-colors"
        :class="chipClass(type === x.id)"
        :aria-pressed="type === x.id"
        @click="$emit('type', x.id)"
      >
        <span class="size-2 shrink-0 rounded-full" :style="{ background: `var(${TYPE_TOKENS[x.id]})` }" />
        {{ x.name }}
        <span class="tabular-nums">{{ formatCount(x.count) }}</span>
      </button>
    </div>
  </div>
</template>
