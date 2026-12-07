<script setup>
  // Push matni: asosiy raqamlar qalin — bir qarashda ko'zga tashlansin.
  // `**matn**` (backend belgilasa) ham qalin. «№2» kabi nomdagi raqam — oddiy.
  // XSS yo'q: v-html ishlatilmaydi, faqat matn bo'laklari.
  const props = defineProps({
    text: { type: String, default: '' },
    // false — faqat **…** qalin (raqamlar oddiy)
    numbers: { type: Boolean, default: true }
  })

  // 1) **…**  2) raqam: «1 240», «91,6%», «07.12.2026, 18:00» (oldida № bo'lmasa)
  const RE = /\*\*([^*]+)\*\*|(?<![№\d])\d(?:[\d\s.,:]*\d)?%?/g
  const RE_BOLD = /\*\*([^*]+)\*\*/g

  const parts = computed(() => {
    const s = props.text || ''
    const out = []
    let last = 0
    for (const m of s.matchAll(props.numbers ? RE : RE_BOLD)) {
      if (m.index > last) out.push({ t: s.slice(last, m.index), b: false })
      out.push({ t: m[1] ?? m[0], b: true })
      last = m.index + m[0].length
    }
    if (last < s.length) out.push({ t: s.slice(last), b: false })
    return out
  })
</script>

<template>
  <template v-for="(p, i) in parts" :key="i">
    <b v-if="p.b" class="font-semibold text-textColor0">{{ p.t }}</b>
    <template v-else>{{ p.t }}</template>
  </template>
</template>
