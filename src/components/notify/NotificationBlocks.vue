<script setup>
  // Bildirishnoma ichidagi bloklar (v3 `data.blocks`): holat, kartalar (delta bilan), bo'lim, jadval, maydonlar, ogohlantirish, matn.
  import {
    CaretDown12Filled,
    CaretUp12Filled,
    ErrorCircle20Regular,
    Info16Regular,
    Warning20Regular
  } from '@vicons/fluent'
  import { pickI18nText } from '@/utils/i18nText.js'
  import i18n from '@/i18n/index.js'
  import NotificationText from './NotificationText.vue'

  const { t } = i18n.global

  const props = defineProps({
    blocks: { type: Array, default: () => [] }
  })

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
      text: fmt(Math.abs(n)),
      up,
      cls: ok === null ? 'nb-delta--flat' : ok ? 'nb-delta--good' : 'nb-delta--bad'
    }
  }
  // Jadval katakchasi: oddiy qiymat yoki { value, delta, good }.
  const cell = (raw) =>
    raw && typeof raw === 'object' && 'value' in raw
      ? { value: fmt(raw.value), delta: delta(raw.delta, raw.good) }
      : { value: fmt(raw), delta: null }

  const rawView = computed(() =>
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
              cls: b.type === 'stats' ? 'text-textColor0' : SEVERITY_TEXT[it.severity] || 'text-textColor0',
              delta: delta(it.delta, it.good)
            }))
            // Ko'rsatkichlar jadvali sarlavhasi: backend `headers` [nom, son, o'zgarish] bersa — o'shasi.
            const h = Array.isArray(b.headers) ? b.headers.map((x) => pickI18nText(x)) : []
            const head = {
              label: h[0] || t('notification.stats.label'),
              value: h[1] || t('notification.stats.value'),
              delta: h[2] || t('notification.stats.delta'),
              hasDelta: items.some((it) => it.delta)
            }
            return { key, type: b.type, title, note, items, head, cols: Math.min(items.length, 4) || 1 }
          }
          case 'section':
            return { key, type: 'section', title, text: pickI18nText(b.text) }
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
              rows: rows.map((r, ri) => ({ tone: ['danger', 'warning'].includes(r._severity) ? r._severity : null, cells: cells[ri] })),
              shown: rows.length,
              total: Number(b.total_rows) || (b.rows || []).length
            }
          }
          case 'callout':
            return {
              key,
              type: 'callout',
              severity: b.severity === 'danger' ? 'danger' : b.severity === 'info' ? 'info' : 'warning',
              title,
              items: (b.items || []).map((it) => ({
                text: pickI18nText(typeof it === 'object' && it && !('uz' in it) ? it.text : it)
              }))
            }
          default:
            return { key, type: 'text', title, text: pickI18nText(b.text) }
        }
      })
  )

  // Holat qatori (meta) keyingi jadvalga yopishadi — jadval tepasida bitta kichik qator bo'lib chiqadi.
  const view = computed(() => {
    const out = []
    for (const b of rawView.value) {
      const prev = out[out.length - 1]
      if ((b.type === 'stats' || b.type === 'table') && prev?.type === 'meta' && !b.title) {
        out.pop()
        out.push({ ...b, caption: [prev.text, b.note].filter(Boolean).join(' · ') })
      } else if (b.note && (b.type === 'stats' || b.type === 'table')) out.push({ ...b, caption: b.note })
      else out.push(b)
    }
    return out
  })
</script>

<template>
  <div v-if="view.length" class="flex flex-col gap-4">
    <template v-for="b in view" :key="b.key">
      <!-- Holat vaqti va qamrov -->
      <p v-if="b.type === 'meta'" class="nb-meta"><NotificationText :text="b.text" :numbers="false" /></p>

      <!-- Raqamlangan bo'lim sarlavhasi -->
      <div v-else-if="b.type === 'section'" class="-mb-[14px] flex flex-col pt-3">
        <h4 class="text-[13px] leading-[18px] font-semibold text-textColor0">
          {{ b.title }}
        </h4>
        <p v-if="b.text" class="nd-text nb-section-text whitespace-pre-line break-words">{{ b.text }}</p>
      </div>

      <section v-else class="flex flex-col gap-2">
        <!-- Holat qatori: jadval tepasida, bitta kichik qator -->
        <p v-if="b.caption" class="nb-caption">
          <NotificationText :text="b.caption" :numbers="false" />
        </p>
        <div v-if="b.title && b.type !== 'callout'" class="flex items-baseline justify-between gap-2">
          <h4 class="text-[13px] leading-5 font-semibold text-textColor0">{{ b.title }}</h4>
          <span v-if="b.type === 'table' && b.total > b.shown" class="text-[13px] leading-5 text-textColor3 tabular-nums">
            {{ b.shown }} / {{ fmt(b.total) }}
          </span>
        </div>

        <!-- Raqamli ko'rsatkichlar — jadval qatorlari (oldingi kunga nisbatan delta bilan) -->
        <div v-if="b.type === 'stats'" class="nb-table-wrap">
          <table class="nb-table">
            <thead>
              <tr>
                <th>{{ b.head.label }}</th>
                <th class="nb-num-col">{{ b.head.value }}</th>
                <th v-if="b.head.hasDelta" class="nb-delta-col">{{ b.head.delta }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(s, i) in b.items" :key="i">
                <td>{{ s.label }}</td>
                <td class="nb-num-col">{{ s.value }}</td>
                <td v-if="b.head.hasDelta" class="nb-delta-col">
                  <span v-if="s.delta" class="nb-delta" :class="s.delta.cls">
                    <n-icon v-if="s.delta.up !== null" size="12">
                      <CaretUp12Filled v-if="s.delta.up" />
                      <CaretDown12Filled v-else />
                    </n-icon>
                    {{ s.delta.text }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Maydonlar (hujjat kartasi va h.k.) -->
        <dl v-else-if="b.type === 'fields'" class="nb-fields">
          <div v-for="(f, i) in b.items" :key="i" class="min-w-0">
            <dt class="text-[13px] leading-5 text-textColor3">{{ f.label }}</dt>
            <dd class="mt-0.5 text-[13px] leading-5 font-semibold text-textColor0 break-words">{{ f.value }}</dd>
          </div>
        </dl>

        <!-- Qisqa jadval (faqat ko'rish uchun, qatorlar bosilmaydi) -->
        <div v-else-if="b.type === 'table'" class="nb-table-wrap nk-scroll">
          <table class="nb-table">
            <thead>
              <tr>
                <template v-for="c in b.columns" :key="c.key">
                  <th :class="c.right && 'nb-num-col'">{{ c.label }}</th>
                  <th v-if="c.hasDelta" class="nb-delta-col">{{ t('notification.stats.delta') }}</th>
                </template>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(r, ri) in b.rows"
                :key="ri"
                :class="r.tone && `nb-row--${r.tone}`"
              >
                <template v-for="(v, ci) in r.cells" :key="ci">
                  <td :class="[b.columns[ci].right && 'nb-num-col', b.columns[ci].cls]">{{ v.value }}</td>
                  <td v-if="b.columns[ci].hasDelta" class="nb-delta-col">
                    <span v-if="v.delta" class="nb-delta" :class="v.delta.cls">
                      <n-icon v-if="v.delta.up !== null" size="12">
                        <CaretUp12Filled v-if="v.delta.up" />
                        <CaretDown12Filled v-else />
                      </n-icon>
                      {{ v.delta.text }}
                    </span>
                  </td>
                </template>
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
          <ul class="mt-1 flex flex-col pl-6">
            <li v-for="(it, i) in b.items" :key="i" class="nb-callout__item">
              {{ it.text }}
            </li>
          </ul>
        </div>

        <p v-else-if="b.text" class="nd-text whitespace-pre-line break-words">{{ b.text }}</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
  .nb-caption {
    margin: 0 0 -4px;
    color: var(--textColor3);
    font-size: 13px;
    line-height: 20px;
  }
  .nb-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: var(--textColor3);
    font-size: 13px;
    line-height: 20px;
  }
  /* Delta (birja uslubi): kichik quti, ▲ / ▼ + raqam; yaxshi — yashil, yomon — qizil, o'zgarishsiz — kulrang. */
  .nb-delta {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 1px 5px 1px 3px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
  }
  .nb-delta--good {
    background: color-mix(in srgb, var(--success-color) 14%, transparent);
    color: var(--fig-chip-green-text);
  }
  .nb-delta--bad {
    background: color-mix(in srgb, var(--danger-color) 12%, transparent);
    color: var(--fig-text-red);
  }
  .nb-delta--flat {
    padding-left: 5px;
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
    font-size: 13px;
    line-height: 20px;
  }
  /* Excel uslubi: hamma katak orasida chiziq, kulrang sarlavha, bir xil shrift va qator balandligi. */
  .nb-table th,
  .nb-table td {
    height: 32px;
    padding: 0 10px;
    border-right: 1px solid var(--surface-line);
    border-bottom: 1px solid var(--surface-line);
    white-space: nowrap;
  }
  .nb-table th:last-child,
  .nb-table td:last-child {
    border-right: 0;
  }
  .nb-table tbody tr:last-child td {
    border-bottom: 0;
  }
  .nb-table th {
    background: var(--surface-ground);
    color: var(--textColor0);
    font-weight: 700;
    text-align: left;
  }
  .nb-table td {
    color: var(--textColor1);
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
  /* O'zgarish ustuni: tor, ▲ / ▼ qutisi markazda. */
  .nb-table .nb-delta-col {
    width: 1%;
    text-align: center;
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
  .nb-callout {
    padding: 8px 12px;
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
  .nd-text {
    color: var(--textColor1);
    font-size: 13px;
    line-height: 20px;
  }
  .nd-text.nb-section-text {
    line-height: 18px;
  }
</style>
