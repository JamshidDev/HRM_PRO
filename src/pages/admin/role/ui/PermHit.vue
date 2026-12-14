<script setup>
  // Qidiruv so'zini matnda ANIQ (bo'laklarsiz) belgilaydi — UIHighlight bo'laklab topadi,
  // API yo'li qidirilganda «Yaratish» ichidagi «at» ham sariq bo'lib qolardi. Ko'rinishi UIHighlight'niki.
  const props = defineProps({
    text: { type: String, default: '' },
    query: { type: String, default: '' }
  })
  const parts = computed(() => {
    const text = props.text || ''
    const q = props.query
    if (!q) return [{ text, hit: false }]
    const lower = text.toLowerCase()
    const out = []
    let from = 0
    for (let i = lower.indexOf(q); i !== -1; i = lower.indexOf(q, i + q.length)) {
      if (i > from) out.push({ text: text.slice(from, i), hit: false })
      out.push({ text: text.slice(i, i + q.length), hit: true })
      from = i + q.length
    }
    if (from < text.length) out.push({ text: text.slice(from), hit: false })
    return out
  })
</script>

<template>
  <template v-for="(p, i) in parts" :key="i">
    <mark v-if="p.hit" class="perm-hit">{{ p.text }}</mark>
    <template v-else>{{ p.text }}</template>
  </template>
</template>

<style scoped>
  .perm-hit {
    padding: 0 1px;
    border-radius: 3px;
    color: inherit;
    background: color-mix(in srgb, var(--warning-color, #f0a020) 35%, transparent);
  }
</style>
