<script setup>
  // Ta'til turi filtri (faqat shu oyda bor turlar).
  import { formatCount } from './utils.js'
  import { TYPE_TOKENS } from './vacationMonth.js'

  const props = defineProps({
    data: { type: Object, default: null },
    type: { type: Number, default: null }
  })
  const emit = defineEmits(['type'])

  // Qidiruvda tanlangan tur topilmasa ham «0» bilan ko'rinib turadi — filtr yoqilgani bilinsin.
  const names = new Map()
  const types = computed(() => {
    const list = props.data?.types || []
    list.forEach((x) => names.set(x.id, x.name))
    if (!props.data || !names.has(props.type) || list.some((x) => x.id === props.type)) return list
    return [...list, { id: props.type, name: names.get(props.type), count: 0 }].sort(
      (a, b) => a.id - b.id
    )
  })
  const all = computed(() => types.value.reduce((s, x) => s + x.count, 0))
  const chipClass = (on) =>
    on
      ? 'border-fig-text-brand bg-fig-bg-brand-surface text-fig-text-brand'
      : 'border-fig-br-disable text-fig-text-secondary hover:bg-fig-bg-secondary'

  // Turlar bitta qatorda suriladi; davomi bor tomoni xiralashadi.
  const strip = ref(null)
  const more = reactive({ left: false, right: false })
  const sync = () => {
    const el = strip.value
    if (!el) return
    more.left = el.scrollLeft > 1
    more.right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
  }
  // Sichqoncha g'ildiragi gorizontal suradi; chetiga yetganda sahifa odatdagidek suriladi.
  const onWheel = (e) => {
    if (e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
    if (!(e.deltaY > 0 ? more.right : more.left)) return
    e.preventDefault()
    strip.value.scrollLeft += e.deltaY
  }
  const pick = (e, id) => {
    e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    emit('type', id)
  }
  const observer = new ResizeObserver(sync)
  watch(strip, (el, old) => {
    if (old) observer.unobserve(old)
    if (el) observer.observe(el)
  })
  watch(types, () => nextTick(sync))
  onBeforeUnmount(() => observer.disconnect())
</script>

<template>
  <div
    v-if="types.length"
    ref="strip"
    role="group"
    :aria-label="$t('dashboardPage.vacationMonth.type')"
    class="type-strip flex gap-1.5 overflow-x-auto"
    :class="{ 'fade-left': more.left, 'fade-right': more.right }"
    @scroll.passive="sync"
    @wheel="onWheel"
  >
    <button
      type="button"
      class="flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 text-[11px] leading-[14px] whitespace-nowrap transition-colors"
      :class="chipClass(!type)"
      :aria-pressed="!type"
      @click="type && pick($event, type)"
    >
      {{ $t('content.all') }}
      <span class="tabular-nums">{{ formatCount(all) }}</span>
    </button>
    <button
      v-for="x in types"
      :key="x.id"
      type="button"
      class="flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 text-[11px] leading-[14px] whitespace-nowrap transition-colors"
      :class="chipClass(type === x.id)"
      :aria-pressed="type === x.id"
      @click="pick($event, x.id)"
    >
      <span
        class="size-1.5 shrink-0 rounded-full"
        :style="{ background: `var(${TYPE_TOKENS[x.id]})` }"
      />
      {{ x.name }}
      <span class="tabular-nums">{{ formatCount(x.count) }}</span>
    </button>
  </div>
</template>

<style scoped>
  .type-strip {
    --l: 0px;
    --r: 0px;
    scrollbar-width: none;
    mask-image: linear-gradient(
      to right,
      transparent,
      #000 var(--l),
      #000 calc(100% - var(--r)),
      transparent
    );
  }
  .type-strip::-webkit-scrollbar {
    display: none;
  }
  .fade-left {
    --l: 32px;
  }
  .fade-right {
    --r: 32px;
  }
</style>
