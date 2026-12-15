<script setup>
  // Excel uslubidagi jadval (ko'rinishi `accountant/salaryCategory/ui/SalarySheet.vue` bilan bir xil):
  // hamma katak orasida chiziq, muzlatilgan sarlavha, chap / o'ng muzlatilgan ustunlar, katak tanlash
  // (sichqoncha / strelkalar) va pastda holat qatori (qator nomi › ustun yo'li › qiymat).
  const props = defineProps({
    // [{ key, title, width?, align?: 'left'|'center'|'right', frozen?: 'left'|'right', group?: string }]
    // `group` bir xil bo'lgan ketma-ket ustunlar ustida bitta umumiy sarlavha chiziladi.
    columns: { type: Array, default: () => [] },
    // [{ id, cells: { [key]: value }, strong?, muted? }]
    rows: { type: Array, default: () => [] },
    // Holat qatorida qator nomi sifatida ko'rsatiladigan ustun kaliti
    rowLabelKey: { type: String, default: '' },
    hint: { type: String, default: '' },
    loading: { type: Boolean, default: false }
  })

  const COL_W = 140

  const scroller = ref(null)
  const selected = ref(null) // { r, c }

  const width = (col) => col.width ?? COL_W
  const hasGroups = computed(() => props.columns.some((c) => c.group))

  // Muzlatilgan ustunlar: chapdagilar — boshidan ketma-ket, o'ngdagilar — oxiridan.
  const offsets = computed(() => {
    const left = {}
    const right = {}
    let acc = 0
    for (const [i, col] of props.columns.entries()) {
      if (col.frozen !== 'left') break
      left[i] = acc
      acc += width(col)
    }
    const frozenLeft = acc
    acc = 0
    for (let i = props.columns.length - 1; i >= 0; i--) {
      const col = props.columns[i]
      if (col.frozen !== 'right') break
      right[i] = acc
      acc += width(col)
    }
    return { left, right, frozenLeft }
  })

  const stickyStyle = (c) => {
    if (c in offsets.value.left) return { left: offsets.value.left[c] + 'px' }
    if (c in offsets.value.right) return { right: offsets.value.right[c] + 'px' }
    return null
  }
  const isFrozen = (c) => c in offsets.value.left || c in offsets.value.right

  // 1-sarlavha qatori: guruhlar (birlashtirilgan) va guruhsiz ustunlar (rowspan 2).
  const headTop = computed(() => {
    const out = []
    props.columns.forEach((col, c) => {
      const last = out[out.length - 1]
      if (col.group && last?.group === col.group) last.span++
      else out.push({ c, group: col.group, span: 1, col })
    })
    return out
  })

  const isZero = (v) => v === 0 || (typeof v === 'string' && /^[0\s.,]+$/.test(v) && v.trim() !== '')

  const selectCell = (r, c) => {
    selected.value = { r, c }
    scroller.value?.focus({ preventScroll: true })
  }
  const isSelected = (r, c) => selected.value?.r === r && selected.value?.c === c

  const onKeydown = (e) => {
    if (!selected.value) return
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    if (e.key === 'Escape') {
      selected.value = null
      return
    }
    const move = moves[e.key]
    if (!move) return
    e.preventDefault()
    const r = Math.min(Math.max(selected.value.r + move[0], 0), props.rows.length - 1)
    const c = Math.min(Math.max(selected.value.c + move[1], 0), props.columns.length - 1)
    selected.value = { r, c }
    nextTick(() => {
      scroller.value
        ?.querySelector(`[data-cell="${r}-${c}"]`)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
  }

  // Ro'yxat almashsa eski tanlov boshqa qatorga tushib qolmasin.
  watch(
    () => [props.rows, props.columns],
    () => {
      if (!selected.value) return
      if (selected.value.r >= props.rows.length || selected.value.c >= props.columns.length) selected.value = null
    }
  )

  const status = computed(() => {
    if (!selected.value) return null
    const row = props.rows[selected.value.r]
    const col = props.columns[selected.value.c]
    if (!row || !col) return null
    return {
      row,
      column: col,
      label: props.rowLabelKey ? row.cells?.[props.rowLabelKey] : '',
      path: [col.group, col.title].filter(Boolean).join(' › '),
      value: row.cells?.[col.key] ?? ''
    }
  })
</script>

<template>
  <div class="ss-box">
    <n-spin :show="loading" class="min-h-0" content-class="min-h-0">
      <div ref="scroller" class="ss-scroll" tabindex="0" @keydown="onKeydown">
        <!-- --ss-frozen: chapdagi muzlatilgan ustunlar kengligi — guruh nomi shu chegaraga yopishadi. -->
        <table class="ss-table" :style="{ '--ss-frozen': offsets.frozenLeft + 'px' }">
          <colgroup>
            <col v-for="col in columns" :key="col.key" :style="{ width: width(col) + 'px' }" />
          </colgroup>
          <thead>
            <tr>
              <th
                v-for="h in headTop"
                :key="h.c"
                :colspan="h.span"
                :rowspan="!h.group && hasGroups ? 2 : 1"
                :class="[
                  h.group ? 'ss-group' : 'ss-leaf',
                  { 'ss-frozen': !h.group && isFrozen(h.c), 'is-active': !h.group && selected?.c === h.c }
                ]"
                :style="!h.group ? stickyStyle(h.c) : null"
                :title="h.group || h.col.title"
              >
                <span v-if="h.group" class="ss-group-title">{{ h.group }}</span>
                <template v-else>{{ h.col.title }}</template>
              </th>
            </tr>
            <tr v-if="hasGroups">
              <template v-for="(col, c) in columns" :key="col.key">
                <th
                  v-if="col.group"
                  class="ss-leaf"
                  :class="{ 'ss-frozen': isFrozen(c), 'is-active': selected?.c === c }"
                  :style="stickyStyle(c)"
                  :title="col.title"
                >
                  {{ col.title }}
                </th>
              </template>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, r) in rows"
              :key="row.id ?? r"
              :class="{ 'is-strong': row.strong, 'is-muted': row.muted }"
            >
              <td
                v-for="(col, c) in columns"
                :key="col.key"
                :data-cell="`${r}-${c}`"
                class="ss-cell"
                :class="[
                  `ss-align-${col.align || 'right'}`,
                  {
                    'ss-frozen': isFrozen(c),
                    'is-zero': isZero(row.cells?.[col.key]),
                    'is-selected': isSelected(r, c),
                    'is-active': col.key === rowLabelKey && selected?.r === r
                  }
                ]"
                :style="stickyStyle(c)"
                @mousedown="selectCell(r, c)"
              >
                <!-- Matn ustun kengligidan oshmaydi («…»), to'liq matn hover'da (title). -->
                <span
                  class="ss-text"
                  :style="{ maxWidth: width(col) - 24 + 'px' }"
                  :title="String(row.cells?.[col.key] ?? '')"
                >
                  {{ row.cells?.[col.key] }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </n-spin>

    <!-- Holat qatori (Excel'dagi kabi): tanlangan katak qaysi qator / ustun ekani + qiymati. -->
    <div class="ss-status">
      <template v-if="status">
        <span v-if="status.label" class="ss-status__row">{{ status.label }}</span>
        <span class="ss-status__path" :title="status.path">{{ status.path }}</span>
        <span class="ss-status__value">{{ status.value }}</span>
        <slot name="status-actions" :row="status.row" :column="status.column" />
      </template>
      <span v-else class="ss-status__hint">{{ hint }}</span>
    </div>
  </div>
</template>

<style scoped>
  .ss-box {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--table-border);
    border-radius: 4px;
    overflow: clip;
    background: var(--surface-section);
  }
  .ss-scroll {
    overflow: auto;
    max-height: calc(100vh - 260px);
    outline: none;
    scrollbar-color: auto;
    scrollbar-width: auto;
  }
  /* Skroll (Excel kabi) — SalarySheet bilan bir xil. */
  .ss-scroll::-webkit-scrollbar {
    width: 12px;
    height: 12px;
  }
  .ss-scroll::-webkit-scrollbar-button {
    display: none;
  }
  .ss-scroll::-webkit-scrollbar-track {
    background: var(--table-header);
  }
  .ss-scroll::-webkit-scrollbar-track:horizontal {
    border-top: 1px solid var(--table-border);
  }
  .ss-scroll::-webkit-scrollbar-track:vertical {
    border-left: 1px solid var(--table-border);
  }
  .ss-scroll::-webkit-scrollbar-corner {
    background: var(--table-header);
  }
  .ss-scroll::-webkit-scrollbar-thumb {
    border: 3px solid transparent;
    border-radius: 999px;
    background-clip: padding-box;
    background-color: color-mix(in srgb, var(--textColor3) 45%, transparent);
  }
  .ss-scroll::-webkit-scrollbar-thumb:hover {
    background-color: color-mix(in srgb, var(--textColor3) 75%, transparent);
  }
  .ss-scroll::-webkit-scrollbar-thumb:active {
    background-color: var(--primary-color);
  }

  .ss-table {
    table-layout: fixed;
    width: max-content;
    border-collapse: separate;
    border-spacing: 0;
    font-size: 14px;
    line-height: 20px;
  }
  .ss-table th,
  .ss-table td {
    border-right: 1px solid var(--table-border);
    border-bottom: 1px solid var(--table-border);
    background: var(--surface-section);
  }

  .ss-table thead {
    position: sticky;
    top: 0;
    z-index: 3;
  }
  .ss-table thead th {
    background: var(--table-header);
    color: var(--textColor0);
    font-weight: 600;
    text-align: center;
    vertical-align: middle;
    padding: 8px 10px;
  }
  .ss-table .ss-leaf {
    height: 40px;
    font-weight: 500;
    font-size: 13px;
    line-height: 18px;
    color: var(--table-th-text);
  }
  .ss-table .ss-group-title {
    position: sticky;
    left: calc(var(--ss-frozen) + 10px);
    display: inline-block;
  }

  .ss-table td {
    height: 40px;
    padding: 0 12px;
    color: var(--textColor0);
    white-space: nowrap;
    cursor: cell;
    user-select: none;
  }
  .ss-table .ss-align-right {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .ss-table .ss-align-center {
    text-align: center;
  }
  .ss-table .ss-align-left {
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ss-table .ss-text {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ss-table td.is-zero {
    color: var(--textColor3);
  }

  .ss-table .ss-frozen {
    position: sticky;
    z-index: 2;
  }
  .ss-table thead .ss-frozen {
    z-index: 4;
  }

  /* Guruh (jami) qatorlari: qalin, yengil ko'k fon. */
  .ss-table tbody tr.is-strong td {
    font-weight: 600;
    background: color-mix(in srgb, var(--primary-color) 5%, var(--surface-section));
  }
  .ss-table tbody tr.is-muted td {
    color: var(--textColor3);
  }

  /* Har bir katakning o'z hover'i (Excel kabi). Fon shaffof emas — muzlatilganlar ostidan ko'rinmasin. */
  .ss-table td.ss-cell:hover {
    background: color-mix(in srgb, var(--primary-color) 10%, var(--surface-section));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary-color) 55%, transparent);
  }
  .ss-table td.is-selected {
    box-shadow: inset 0 0 0 2px var(--primary-color);
  }
  .ss-table td.is-active,
  .ss-table thead .ss-leaf.is-active {
    background: color-mix(in srgb, var(--primary-color) 14%, var(--surface-section));
    color: var(--primary-color);
    font-weight: 600;
  }

  .ss-status {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 36px;
    padding: 0 12px;
    border-top: 1px solid var(--table-border);
    background: var(--table-header);
    font-size: 13px;
    color: var(--textColor2);
    white-space: nowrap;
  }
  .ss-status__row {
    min-width: 0;
    max-width: 40%;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 600;
    color: var(--textColor0);
  }
  .ss-status__path {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ss-status__value {
    margin-left: auto;
    font-weight: 700;
    color: var(--textColor0);
    font-variant-numeric: tabular-nums;
  }
  .ss-status__hint {
    color: var(--textColor3);
  }
</style>
