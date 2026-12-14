<script setup>
  import i18n from '@/i18n/index.js'
  import { SHEET_COLUMNS, SHEET_GROUPS, formatCell, isZero } from './sheetColumns.js'

  const { t } = i18n.global

  // Excel uslubidagi jadval: hamma katak orasida chiziq, muzlatilgan sarlavha va chap ustunlar
  // (nom + «Jami»), katak tanlash (sichqoncha / strelkalar) va pastda holat qatori.
  const props = defineProps({
    // [{ id, label, data, muted? }] — `data` = API'dagi ko'rsatkichlar obyekti
    rows: { type: Array, default: () => [] },
    labelTitle: { type: String, default: '' },
    labelWidth: { type: Number, default: 140 },
    // Oxirida «⋮» amallar ustuni (faqat oy kesimida)
    withActions: { type: Boolean, default: false }
  })

  const COL_W = 140
  const ACTIONS_W = 48

  const scroller = ref(null)
  const selected = ref(null) // { r, c }

  // «Jami» 2 ta ustuni ham nom ustuni bilan birga muzlatiladi.
  const frozenCount = 2
  const stickyLeft = (c) => props.labelWidth + c * COL_W

  const headerTitle = (col) =>
    col.kind === 'workers'
      ? t('salaryCategory.label.mediumWorkerCount')
      : t('salaryCategory.label.mediumSalaryAmount')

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
    const c = Math.min(Math.max(selected.value.c + move[1], 0), SHEET_COLUMNS.length - 1)
    selected.value = { r, c }
    nextTick(() => {
      scroller.value
        ?.querySelector(`[data-cell="${r}-${c}"]`)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
  }

  // Ro'yxat almashsa (filtr, tab, daraxt ochilishi) eski tanlov boshqa qatorga tushib qolmasin.
  watch(
    () => props.rows,
    () => {
      if (selected.value && selected.value.r >= props.rows.length) selected.value = null
    }
  )

  // Holat qatori: tanlangan katakning to'liq yo'li va qiymati (ustunlar tor, sarlavhalar uzun).
  const status = computed(() => {
    if (!selected.value) return null
    const row = props.rows[selected.value.r]
    const col = SHEET_COLUMNS[selected.value.c]
    if (!row || !col) return null
    const path = [t(col.group.label), col.sub.label ? t(col.sub.label) : null, headerTitle(col)]
    return {
      row: row.label,
      path: path.filter(Boolean).join(' › '),
      value: formatCell(row.data?.[col.key])
    }
  })
</script>

<template>
  <div class="ss-box">
    <div ref="scroller" class="ss-scroll" tabindex="0" @keydown="onKeydown">
      <!-- --ss-frozen: muzlatilgan ustunlar kengligi — guruh nomi shu chegaraga yopishib turadi. -->
      <table class="ss-table" :style="{ '--ss-frozen': labelWidth + frozenCount * COL_W + 'px' }">
        <colgroup>
          <col :style="{ width: labelWidth + 'px' }" />
          <col v-for="col in SHEET_COLUMNS" :key="col.key" :style="{ width: COL_W + 'px' }" />
          <col v-if="withActions" :style="{ width: ACTIONS_W + 'px' }" />
        </colgroup>
        <thead>
          <tr>
            <th rowspan="3" class="ss-corner" :style="{ left: 0 }">{{ labelTitle }}</th>
            <template v-for="group in SHEET_GROUPS" :key="group.key">
              <th
                :colspan="group.subs.length * 2"
                :rowspan="group.subs[0].label ? 1 : 2"
                class="ss-group"
                :class="{ 'ss-frozen ss-total': group.key === 'all' }"
                :style="group.key === 'all' ? { left: stickyLeft(0) + 'px' } : null"
                :title="$t(group.label)"
              >
                <span :class="{ 'ss-group-title': group.key !== 'all' }">{{ $t(group.label) }}</span>
              </th>
            </template>
            <th v-if="withActions" rowspan="3" class="ss-actions"></th>
          </tr>
          <tr>
            <template v-for="group in SHEET_GROUPS" :key="group.key">
              <template v-if="group.subs[0].label">
                <th
                  v-for="sub in group.subs"
                  :key="sub.prefix"
                  colspan="2"
                  class="ss-sub"
                  :title="$t(sub.label)"
                >
                  <span class="ss-clamp">{{ $t(sub.label) }}</span>
                </th>
              </template>
            </template>
          </tr>
          <tr>
            <th
              v-for="(col, c) in SHEET_COLUMNS"
              :key="col.key"
              class="ss-leaf"
              :class="{
                'ss-frozen': c < frozenCount,
                'ss-total': c < frozenCount,
                'is-active': selected?.c === c
              }"
              :style="c < frozenCount ? { left: stickyLeft(c) + 'px' } : null"
              :title="headerTitle(col)"
            >
              {{
                col.kind === 'workers'
                  ? $t('salaryCategory.sheet.workers')
                  : $t('salaryCategory.sheet.fund')
              }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, r) in rows" :key="row.id ?? r" :class="{ 'is-muted': row.muted }">
            <td class="ss-label" :class="{ 'is-active': selected?.r === r }" :style="{ left: 0 }">
              <slot name="label" :row="row">{{ row.label }}</slot>
            </td>
            <td
              v-for="(col, c) in SHEET_COLUMNS"
              :key="col.key"
              :data-cell="`${r}-${c}`"
              class="ss-num"
              :class="{
                'ss-frozen': c < frozenCount,
                'ss-total': c < frozenCount,
                'is-zero': isZero(row.data?.[col.key]),
                'is-selected': isSelected(r, c)
              }"
              :style="c < frozenCount ? { left: stickyLeft(c) + 'px' } : null"
              @mousedown="selectCell(r, c)"
            >
              {{ formatCell(row.data?.[col.key]) }}
            </td>
            <td v-if="withActions" class="ss-actions">
              <slot name="actions" :row="row" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Holat qatori (Excel'dagi kabi): tanlangan katak qaysi ustun ekani + qiymati. -->
    <div class="ss-status">
      <template v-if="status">
        <span class="ss-status__row">{{ status.row }}</span>
        <span class="ss-status__path" :title="status.path">{{ status.path }}</span>
        <span class="ss-status__value">{{ status.value }}</span>
      </template>
      <span v-else class="ss-status__hint">{{ $t('salaryCategory.sheet.hint') }}</span>
    </div>
  </div>
</template>

<style scoped>
  .ss-box {
    display: flex;
    flex-direction: column;
    margin-top: 16px;
    border: 1px solid var(--table-border);
    border-radius: 4px;
    overflow: clip;
    background: var(--surface-section);
  }
  /* `max-h` (h emas): qatorlar kam bo'lsa quti jadvalga qisqaradi — gorizontal skroll oxirgi
     qator ostida ko'rinadi (QA-45). */
  .ss-scroll {
    overflow: auto;
    max-height: calc(100vh - 240px);
    outline: none;
  }
  /* Skroll (Excel kabi): pastki va o'ng chiziq jadval foni bilan bir xil yo'lakda, ingichka
     yumaloq tutqich. `overwrite.scss` `*` ga scrollbar-color qo'yadi — `auto` bo'lmasa Chrome
     ::-webkit-scrollbar qoidalarini e'tiborsiz qoldiradi. */
  .ss-scroll {
    scrollbar-color: auto;
    scrollbar-width: auto;
  }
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

  /* Excel to'ri: har katakning o'ng va past chizig'i. */
  .ss-table th,
  .ss-table td {
    border-right: 1px solid var(--table-border);
    border-bottom: 1px solid var(--table-border);
    background: var(--surface-section);
  }

  /* Sarlavha: kulrang, yuqorida muzlatilgan. */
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
  .ss-table .ss-sub,
  .ss-table .ss-leaf {
    font-weight: 500;
    font-size: 13px;
    line-height: 18px;
    color: var(--table-th-text);
  }
  .ss-table .ss-leaf {
    height: 40px;
    white-space: nowrap;
  }
  .ss-clamp {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  /* Guruh nomi: o'ngga skroll qilinganda muzlatilgan ustunlar ostiga kirib ketmasin —
     ularning o'ng chegarasiga yopishib turadi (keng guruhlarda «…shqa ishlar» bo'lib qolardi). */
  .ss-table .ss-group-title {
    position: sticky;
    left: calc(var(--ss-frozen) + 10px);
    display: inline-block;
  }
  .ss-table .ss-corner {
    position: sticky;
    z-index: 4;
    text-align: left;
  }

  /* Tana: 32px qator, raqamlar o'ngga tekis, bir xil kenglikdagi raqamlar. */
  .ss-table td {
    height: 40px;
    padding: 0 12px;
    color: var(--textColor0);
  }
  .ss-table .ss-num {
    text-align: right;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    cursor: cell;
    user-select: none;
  }
  .ss-table .ss-num.is-zero {
    color: var(--textColor3);
  }
  .ss-table .ss-label {
    position: sticky;
    z-index: 2;
    padding: 6px 12px;
    font-weight: 500;
  }

  /* Muzlatilgan ustunlar (nom + Jami). */
  .ss-table .ss-frozen {
    position: sticky;
    z-index: 2;
  }
  .ss-table thead .ss-frozen {
    z-index: 4;
  }
  .ss-table td.ss-total {
    font-weight: 600;
    background: color-mix(in srgb, var(--primary-color) 5%, var(--surface-section));
  }

  /* Har bir katakning o'z hover'i (Excel kabi): faqat sichqoncha turgan katak belgilanadi.
     Fon shaffof emas — muzlatilgan ustunlar ostidan boshqa kataklar ko'rinmasin. */
  .ss-table td.ss-num:hover {
    background: color-mix(in srgb, var(--primary-color) 10%, var(--surface-section));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary-color) 55%, transparent);
  }
  .ss-table tbody tr.is-muted td {
    color: var(--textColor3);
  }

  /* Tanlangan katak: ko'k ramka; uning qatori nomi va ustun sarlavhasi belgilanadi. */
  .ss-table td.is-selected {
    box-shadow: inset 0 0 0 2px var(--primary-color);
  }
  .ss-table .ss-label.is-active,
  .ss-table thead .ss-leaf.is-active {
    background: color-mix(in srgb, var(--primary-color) 14%, var(--surface-section));
    color: var(--primary-color);
    font-weight: 600;
  }

  /* Amallar ustuni o'ngda muzlatilgan — chap chizig'i boshqa kataklar bilan bir xil. */
  .ss-table .ss-actions {
    border-left: 1px solid var(--table-border);
    position: sticky;
    right: 0;
    z-index: 2;
    padding: 0;
    text-align: center;
  }
  .ss-table thead .ss-actions {
    z-index: 4;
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
