<script setup>
  // Bildirishnoma ichidagi bloklar (v3 `data.blocks`): holat, kartalar (delta bilan), bo'lim, jadval, maydonlar, ogohlantirish, matn.
  import {
    Clock16Regular,
    ErrorCircle20Regular,
    Info16Regular,
    Warning20Regular
  } from '@vicons/fluent'
  import { pickI18nText } from '@/utils/i18nText.js'

  const props = defineProps({
    blocks: { type: Array, default: () => [] }
  })
  const emit = defineEmits(['open-target'])

  // Xabar ichida jadval qisqa — to'liq ma'lumot biriktirilgan faylda.
  const MAX_ROWS = 12
  const TYPES = ['meta', 'stats', 'section', 'table', 'fields', 'callout', 'text']
  const SEVERITY_TEXT = {
    success: 'text-fig-chip-green-text',
    warning: 'text-fig-chip-amber-text',
    danger: 'text-fig-text-red',
    info: 'text-fig-chip-brand-text'
  }
  const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('ru-RU') : v && typeof v === 'object' ? pickI18nText(v) : (v ?? '—'))

  // Delta: +/− ishora va rangi — `good` qaysi yo'nalish yaxshi ekanini bildiradi (up | down).
  const delta = (d, good) => {
    const n = Number(d)
    if (d === undefined || d === null || d === '' || Number.isNaN(n)) return null
    if (n === 0) return { text: '0', up: null, cls: 'nb-delta--flat' }
    const up = n > 0
    const ok = good ? (good === 'up') === up : null
    return {
      text: `${up ? '+' : '−'}${fmt(Math.abs(n))}`,
      up,
      cls: ok === null ? 'nb-delta--flat' : ok ? 'nb-delta--good' : 'nb-delta--bad'
    }
  }
  // Jadval katakchasi: oddiy qiymat yoki { value, delta, good }.
  const cell = (raw) =>
    raw && typeof raw === 'object' && 'value' in raw
      ? { value: fmt(raw.value), delta: delta(raw.delta, raw.good) }
      : { value: fmt(raw), delta: null }

  const view = computed(() =>
    (props.blocks || [])
      .filter((b) => b && TYPES.includes(b.type))
      .map((b, i) => {
        const key = `${b.type}-${i}`
        const title = pickI18nText(b.title)
        const note = pickI18nText(b.note)
        switch (b.type) {
          case 'meta':
            return { key, type: 'meta', text: pickI18nText(b.text) }
          case 'stats':
          case 'fields': {
            const items = (b.items || []).map((it) => ({
              label: pickI18nText(it.label),
              value: fmt(it.value),
              cls: SEVERITY_TEXT[it.severity] || 'text-textColor0',
              delta: delta(it.delta, it.good)
            }))
            return { key, type: b.type, title, note, items, cols: Math.min(items.length, 4) || 1 }
          }
          case 'section':
            return { key, type: 'section', n: b.n, title, text: pickI18nText(b.text) }
          case 'table': {
            const columns = (b.columns || []).map((c) => ({
              key: c.key,
              label: pickI18nText(c.label),
              right: c.align === 'right',
              cls: SEVERITY_TEXT[c.severity] || ''
            }))
            const rows = (b.rows || []).slice(0, MAX_ROWS)
            const cells = rows.map((r) => columns.map((c) => cell(r[c.key])))
            // Ustunda delta bo'lsa — har qatorda bir xil joy ajratiladi (raqamlar tekis turadi).
            columns.forEach((c, ci) => (c.hasDelta = cells.some((row) => row[ci].delta)))
            return {
              key,
              type: 'table',
              title,
              note,
              columns,
              rows: rows.map((r, ri) => ({ target: r._target || null, tone: ['danger', 'warning'].includes(r._severity) ? r._severity : null, cells: cells[ri] })),
              shown: rows.length,
              total: Number(b.total_rows) || (b.rows || []).length
            }
          }
          case 'callout':
            return {
              key,
              type: 'callout',
              note,
              severity: b.severity === 'danger' ? 'danger' : b.severity === 'info' ? 'info' : 'warning',
              title,
              items: (b.items || []).map((it) =>
                typeof it === 'object' && it && !('uz' in it)
                  ? { text: pickI18nText(it.text), target: it.target || null }
                  : { text: pickI18nText(it), target: null }
              )
            }
          default:
            return { key, type: 'text', title, text: pickI18nText(b.text) }
        }
      })
  )
</script>

<template>
  <div v-if="view.length" class="flex flex-col gap-4">
    <template v-for="b in view" :key="b.key">
      <!-- Holat vaqti va qamrov -->
      <p v-if="b.type === 'meta'" class="nb-meta">
        <n-icon size="14" class="shrink-0"><Clock16Regular /></n-icon>
        {{ b.text }}
      </p>

      <!-- Raqamlangan bo'lim sarlavhasi -->
      <div v-else-if="b.type === 'section'" class="flex flex-col gap-1 pt-1">
        <h4 class="flex items-center gap-2 text-[14px] font-semibold text-textColor0">
          <span v-if="b.n" class="nb-num">{{ b.n }}</span>
          {{ b.title }}
        </h4>
        <p v-if="b.text" class="nd-text whitespace-pre-line break-words italic">{{ b.text }}</p>
      </div>

      <section v-else class="flex flex-col gap-2">
        <div v-if="b.title && b.type !== 'callout'" class="flex items-baseline justify-between gap-2">
          <h4 class="text-[13px] font-semibold text-textColor0">{{ b.title }}</h4>
          <span v-if="b.type === 'table' && b.total > b.shown" class="text-xs text-textColor3 tabular-nums">
            {{ b.shown }} / {{ fmt(b.total) }}
          </span>
        </div>

        <!-- Raqamli kartalar (oldingi kunga nisbatan delta bilan) -->
        <div v-if="b.type === 'stats'" class="nb-grid" :style="{ '--nb-cols': b.cols }">
          <div v-for="(s, i) in b.items" :key="i" class="nb-stat">
            <div class="text-[11px] leading-4 text-textColor3">{{ s.label }}</div>
            <div class="mt-1 flex items-baseline gap-1.5 flex-wrap">
              <span class="text-lg font-bold leading-6 tabular-nums" :class="s.cls">{{ s.value }}</span>
              <span v-if="s.delta" class="nb-delta" :class="s.delta.cls">
                {{ s.delta.text }}
              </span>
            </div>
          </div>
        </div>

        <!-- Maydonlar (hujjat kartasi va h.k.) -->
        <dl v-else-if="b.type === 'fields'" class="nb-fields">
          <div v-for="(f, i) in b.items" :key="i" class="min-w-0">
            <dt class="text-[11px] leading-4 text-textColor3">{{ f.label }}</dt>
            <dd class="mt-0.5 text-[13px] font-semibold text-textColor0 break-words">{{ f.value }}</dd>
          </div>
        </dl>

        <!-- Qisqa jadval; qatorda `_target` bo'lsa bosiladi -->
        <div v-else-if="b.type === 'table'" class="nb-table-wrap nk-scroll">
          <table class="nb-table">
            <thead>
              <tr>
                <th v-for="c in b.columns" :key="c.key" :class="c.right && 'nb-num-col'">
                  {{ c.label }}
                  <span v-if="c.hasDelta" class="nb-dslot" />
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(r, ri) in b.rows"
                :key="ri"
                :class="[r.target && 'nb-row--link', r.tone && `nb-row--${r.tone}`]"
                :tabindex="r.target ? 0 : undefined"
                @click="r.target && emit('open-target', r.target)"
                @keydown.enter="r.target && emit('open-target', r.target)"
              >
                <td
                  v-for="(v, ci) in r.cells"
                  :key="ci"
                  :class="[b.columns[ci].right && 'nb-num-col', b.columns[ci].cls]"
                >
                  {{ v.value }}
                  <span v-if="b.columns[ci].hasDelta" class="nb-dslot">
                    <span v-if="v.delta" class="nb-delta nb-delta--sm" :class="v.delta.cls">
                      {{ v.delta.text }}
                    </span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- E'tibor talab qiladi -->
        <div v-else-if="b.type === 'callout'" class="nb-callout" :class="`nb-callout--${b.severity}`">
          <div class="flex items-center gap-2 text-[13px] font-semibold">
            <n-icon size="18">
              <ErrorCircle20Regular v-if="b.severity === 'danger'" />
              <Info16Regular v-else-if="b.severity === 'info'" />
              <Warning20Regular v-else />
            </n-icon>
            {{ b.title }}
          </div>
          <ul class="mt-1.5 flex flex-col gap-1 pl-6">
            <li v-for="(it, i) in b.items" :key="i" class="nb-callout__item">
              <span
                v-if="it.target"
                role="button"
                tabindex="0"
                class="nb-link"
                @click="emit('open-target', it.target)"
                @keydown.enter="emit('open-target', it.target)"
              >
                {{ it.text }}
              </span>
              <span v-else>{{ it.text }}</span>
            </li>
          </ul>
        </div>

        <p v-else-if="b.text" class="nd-text whitespace-pre-line break-words">{{ b.text }}</p>

        <p v-if="b.note" class="flex items-start gap-1.5 text-xs leading-4 text-textColor3 italic">
          <n-icon size="14" class="mt-px shrink-0"><Info16Regular /></n-icon>
          {{ b.note }}
        </p>
      </section>
    </template>
  </div>
</template>

<style scoped>
  .nb-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: var(--textColor3);
    font-size: 12px;
  }
  .nb-num {
    display: inline-flex;
    width: 20px;
    height: 20px;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    background: linear-gradient(135deg, #7a5af8, #2e90fa);
    box-shadow: 0 1px 2px color-mix(in srgb, #7a5af8 35%, transparent);
    color: #fff;
    font-size: 11px;
    font-weight: 700;
  }
  .nb-grid {
    display: grid;
    grid-template-columns: repeat(var(--nb-cols), minmax(0, 1fr));
    gap: 8px;
  }
  .nb-stat {
    padding: 10px 12px;
    border: 1px solid var(--surface-line);
    border-radius: 12px;
    background: var(--surface-ground);
  }
  .nb-delta {
    display: inline-flex;
    align-items: center;
    gap: 1px;
    padding: 1px 5px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    line-height: 16px;
    font-variant-numeric: tabular-nums;
  }
  .nb-delta--sm {
    margin-left: 6px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 14px;
  }
  .nb-delta--good {
    background: color-mix(in srgb, var(--success-color) 14%, transparent);
    color: #067647;
  }
  .nb-delta--bad {
    background: color-mix(in srgb, var(--danger-color) 12%, transparent);
    color: #b42318;
  }
  .nb-delta--flat {
    background: var(--surface-ground);
    color: var(--textColor3);
  }
  .nb-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 16px;
    margin: 0;
    padding: 12px 14px;
    border: 1px solid var(--surface-line);
    border-radius: 12px;
    background: var(--surface-ground);
  }
  .nb-fields dd {
    margin: 0;
  }
  .nb-table-wrap {
    overflow-x: auto;
    border: 1px solid var(--surface-line);
    border-radius: 12px;
  }
  .nb-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    line-height: 16px;
  }
  .nb-table th {
    padding: 8px 10px;
    background: var(--surface-ground);
    color: var(--textColor3);
    font-weight: 600;
    text-align: left;
    white-space: nowrap;
  }
  .nb-table td {
    padding: 8px 10px;
    border-top: 1px solid var(--surface-line);
    color: var(--textColor1);
    white-space: nowrap;
  }
  /* Raqamli ustun: o'ngga tekis, kenglik mazmunga qarab; matn ustuni qolgan joyni oladi. */
  .nb-table .nb-num-col {
    width: 1%;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .nb-table td.nb-num-col {
    font-weight: 700;
    color: var(--textColor0);
  }
  .nb-dslot {
    display: inline-block;
    width: 40px;
    text-align: left;
  }
  /* Qator rangi: _severity danger — qizil, warning — sariq. */
  .nb-table .nb-row--danger td {
    background: color-mix(in srgb, var(--danger-color) 7%, transparent);
    color: #b42318;
  }
  .nb-table .nb-row--warning td {
    background: color-mix(in srgb, var(--warning-color) 12%, transparent);
    color: #93370d;
  }
  .nb-row--link {
    cursor: pointer;
  }
  .nb-row--link:hover td,
  .nb-row--link:focus-visible td {
    background: var(--surface-ground);
  }
  .nb-callout {
    padding: 12px 14px;
    border: 1px solid;
    border-radius: 12px;
    font-size: 13px;
    line-height: 20px;
  }
  .nb-callout--warning {
    border-color: color-mix(in srgb, var(--warning-color) 45%, transparent);
    background: color-mix(in srgb, var(--warning-color) 10%, transparent);
    color: #93370d;
  }
  .nb-callout--danger {
    border-color: color-mix(in srgb, var(--danger-color) 30%, transparent);
    background: color-mix(in srgb, var(--danger-color) 7%, transparent);
    color: #b42318;
  }
  .nb-callout--info {
    border-color: color-mix(in srgb, var(--info-color) 30%, transparent);
    background: color-mix(in srgb, var(--info-color) 7%, transparent);
    color: #175cd3;
  }
  .nb-callout__item {
    list-style: disc;
  }
  .nb-link {
    display: inline;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .nb-link:hover {
    opacity: 0.75;
  }
  .nd-text {
    color: var(--textColor1);
    font-size: 14px;
    line-height: 22px;
  }
  @media (max-width: 420px) {
    .nb-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
