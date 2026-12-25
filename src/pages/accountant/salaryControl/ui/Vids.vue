<script setup>
  // «To'lov turlari (vidlar)» tab — vidlar tarkibi (horizontal bar), mukofot/
  // ishlangan vaqt (scatter) va mukofot foizi strip-plot (lavozim guruhlari).
  // Manba: store.vids + store.emps + store.scFindings. Maketning echarts ko'chirmasi.
  import { computed, ref, h, watch } from 'vue'
  import { useChartDefer } from '../useChartDefer.js'
  import { useDeferMount } from '../useDeferMount.js'
  import i18n from '@/i18n/index.js'
  import { useSalaryControlStore, useAppStore } from '@/store/modules/index.js'
  import {
    money,
    formatMoney,
    positionGroup,
    chartTheme,
    tokenColor,
    normText,
    mlnShort,
    sharePct
  } from '../helpers.js'
  import {
    vidShortName,
    vidCategory,
    VID_CATEGORIES,
    VID_CAT_TOKEN
  } from '../vid-meta.js'
  import { CHART } from '../explain.js'
  import { DataPie20Regular, PersonMoney20Regular, DataScatter20Regular, DataTrending20Regular } from '@vicons/fluent'
  import Card from './Card.vue'
  import EChart from './EChart.vue'
  import DonutChart from './DonutChart.vue'
  import KpiTile from './KpiTile.vue'
  import icons from '@/assets/icons'
  import { UIChip } from '@/components/index.js'
  import ScSkeleton from './ScSkeleton.vue'
  import EmptyState from './EmptyState.vue'

  const { t } = i18n.global
  const store = useSalaryControlStore()
  const appStore = useAppStore()

  // DAS-16729 perf: grafiklarni ketma-ket (progressive) render — UI qotmaydi.
  const { defer, reset } = useChartDefer()
  watch(() => store.auditLoading, (l) => { if (!l) reset() }, { immediate: true })
  // Tab almashishda qotishni kamaytirish — og'ir render bir kadr kechiktiriladi.
  const { ready } = useDeferMount()

  const flagged = computed(() => new Set(store.scFindings.map((f) => f.fio)))

  // DAS-16735: stk (Top 20 tarkibi) sarlavha/izohi davrga bog'liq (CHART.stk — funksiya).
  const stkTitle = computed(() =>
    typeof CHART.stk.title === 'function'
      ? CHART.stk.title(store.params.year, store.params.month)
      : CHART.stk.title
  )
  const stkSub = computed(() =>
    typeof CHART.stk.sub === 'function'
      ? CHART.stk.sub(store.params.year, store.params.month)
      : CHART.stk.sub
  )

  // —— KPI qatori ——————————————————————————————————————————————————————————
  // «Tekshirilishi kerak» — mukofot anomaliyasi bo'lgan xodimlar (scatter/strip qizil
  // qoidasi): 011/ok > 004/ok, YOKI findings'da bor va 011/004 > 1.05.
  const flaggedBonusCount = computed(() => {
    const set = new Set()
    for (const e of store.emps) {
      const ok = e.ok || 0
      const v4 = e.v?.['004'] || 0
      const v11 = e.v?.['011'] || 0
      const scatterBad = ok > 0 && v11 / ok > v4 / ok
      const stripBad = flagged.value.has(e.fio) && v4 > 0 && v11 / v4 > 1.05
      if (scatterBad || stripBad) set.add(e.pk || e.fio)
    }
    return set.size
  })
  const kpis = computed(() => {
    const totalSum = store.vids.reduce((a, v) => a + (v.s || 0), 0)
    // O'tgan oyga nisbatan Δ% — faqat o'tgan oy jami summasi (prev_total_sum) bo'lsa.
    const prev = store.dashKpi?.prev_total_sum || 0
    const delta = prev > 0 ? ((totalSum - prev) / prev) * 100 : null
    // DAS-21161: KpiTile (Umumiy bilan bir xil). O'tgan oyga Δ% alohida karta emas —
    // «Jami summa» kartasining «O'tgan oyga ▲ %» qatori.
    const cards = [
      {
        key: 'sum',
        label: t('salaryControl.vids.kpiSum'),
        num: mlnShort(totalSum).replace(/ mln$/, ''),
        unit: `${t('content.mln')} ${t('content.sum')}`,
        tint: 'blue',
        icon: icons.figAccWallet,
        delta: delta == null ? null : { percent: delta, dir: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat' }
      },
      { key: 'count', label: t('salaryControl.vids.kpiCount'), num: String(store.vids.length), tint: 'indigo', icon: icons.figAccNotes },
      { key: 'recip', label: t('salaryControl.vids.kpiRecipients'), num: store.emps.length.toLocaleString('ru-RU'), tint: 'green', icon: icons.figUsers },
      { key: 'flag', label: t('salaryControl.vids.kpiFlagged'), num: flaggedBonusCount.value.toLocaleString('ru-RU'), tint: flaggedBonusCount.value ? 'red' : 'muted', icon: icons.figAccWarning }
    ]
    return cards
  })

  // —— 1) Vidlar jadvali (bar o'rniga) — kod/nom/turkum/summa/ulush/oluvchilar ————
  const totalVidSum = computed(() => store.vids.reduce((a, v) => a + (v.s || 0), 0))
  const vidRows = computed(() => {
    const total = totalVidSum.value || 1
    return store.vids.map((v) => ({
      k: v.k,
      name: vidShortName(v.k, v.n),
      full: normText(v.n),
      cat: vidCategory(v.k, v.n),
      s: v.s || 0,
      sharePct: ((v.s || 0) / total) * 100,
      c: v.c || 0,
      avg: v.c ? (v.s || 0) / v.c : 0,
      // Δ% o'tgan oyga — faqat o'tgan oy summasi (sp) bo'lsa.
      delta: v.sp > 0 ? (((v.s || 0) - v.sp) / v.sp) * 100 : null
    }))
  })

  // Turkumlar bo'yicha bitta gorizontal stacked bar (jadval ustida).
  const catSegments = computed(() => {
    const total = totalVidSum.value || 1
    const map = new Map()
    for (const r of vidRows.value) map.set(r.cat, (map.get(r.cat) || 0) + r.s)
    return VID_CATEGORIES.filter((c) => map.get(c) > 0).map((c) => ({
      cat: c,
      s: map.get(c),
      pct: (map.get(c) / total) * 100,
      color: `var(${VID_CAT_TOKEN[c] || '--fig-text-tertiary'})`
    }))
  })

  // Halqa (DonutChart) uchun: turkum, ulush, summa (mln).
  const donutItems = computed(() =>
    catSegments.value.map((seg) => ({
      key: seg.cat,
      label: seg.cat,
      value: seg.s,
      color: seg.color,
      pct: sharePct(seg.s, totalVidSum.value),
      text: mlnShort(seg.s)
    }))
  )

  // Qidiruv (kod/nom) + saralash + Top-10 + «Boshqalar».
  const search = ref('')
  const showAll = ref(false)
  const sortedRows = computed(() => vidRows.value.slice().sort((a, b) => b.s - a.s))
  const filteredRows = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return sortedRows.value
    return sortedRows.value.filter(
      (r) =>
        r.k.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.full.toLowerCase().includes(q)
    )
  })
  const maxRowSum = computed(() => filteredRows.value.reduce((m, r) => Math.max(m, r.s), 0) || 1)
  const displayedRows = computed(() => {
    const rows = filteredRows.value
    if (showAll.value || search.value.trim() || rows.length <= 10) return rows
    const top = rows.slice(0, 10)
    const rest = rows.slice(10)
    if (!rest.length) return top
    const restSum = rest.reduce((a, r) => a + r.s, 0)
    const restC = rest.reduce((a, r) => a + r.c, 0)
    return [
      ...top,
      {
        k: '',
        name: `${t('salaryControl.vids.others')} (${rest.length})`,
        full: '',
        cat: '',
        s: restSum,
        sharePct: (restSum / (totalVidSum.value || 1)) * 100,
        c: restC,
        avg: restC ? restSum / restC : 0,
        _isOther: true
      }
    ]
  })

  // Jadval ustunlari (n-data-table).
  const columns = computed(() => [
    { title: t('salaryControl.vids.colCode'), key: 'k', width: 56 },
    {
      title: t('salaryControl.vids.colName'),
      key: 'name',
      minWidth: 160,
      ellipsis: { tooltip: true },
      render: (r) => h('span', { title: r.full || r.name }, r.name)
    },
    {
      title: t('salaryControl.vids.colCat'),
      key: 'cat',
      width: 140,
      ellipsis: { tooltip: true },
      render: (r) =>
        r.cat
          ? h('span', { class: 'vid-cat-tag' }, [
              h('i', {
                class: 'vid-cat-dot',
                style: { background: `var(${VID_CAT_TOKEN[r.cat] || '--fig-text-tertiary'})` }
              }),
              r.cat
            ])
          : ''
    },
    {
      title: t('salaryControl.vids.colSum'),
      key: 's',
      align: 'right',
      width: 150,
      sorter: (a, b) => a.s - b.s,
      render: (r) =>
        h('div', { class: 'vid-sum-cell' }, [
          h('span', { class: 'vid-sum-val' }, formatMoney(r.s, { unit: 'mln' })),
          h('div', { class: 'vid-mini' }, [
            h('div', {
              class: 'vid-mini-fill',
              style: { width: `${Math.max(2, (r.s / maxRowSum.value) * 100)}%` }
            })
          ])
        ])
    },
    {
      title: t('salaryControl.vids.colShare'),
      key: 'sharePct',
      align: 'right',
      width: 80,
      sorter: (a, b) => a.sharePct - b.sharePct,
      render: (r) => `${r.sharePct.toFixed(1)}%`
    },
    {
      title: t('salaryControl.vids.colRecipients'),
      key: 'c',
      align: 'right',
      width: 100,
      sorter: (a, b) => a.c - b.c,
      render: (r) => (r.c || 0).toLocaleString('ru-RU')
    },
    {
      title: t('salaryControl.vids.colAvg'),
      key: 'avg',
      align: 'right',
      width: 130,
      sorter: (a, b) => a.avg - b.avg,
      render: (r) => formatMoney(r.avg, { unit: 'full' })
    },
    {
      title: t('salaryControl.vids.colDelta'),
      key: 'delta',
      align: 'right',
      width: 92,
      sorter: (a, b) => (a.delta ?? -Infinity) - (b.delta ?? -Infinity),
      render: (r) =>
        r.delta == null
          ? null
          : h(
              'span',
              {
                style: {
                  color: r.delta >= 0 ? 'var(--fig-icon-green)' : 'var(--fig-icon-red)',
                  fontVariantNumeric: 'tabular-nums'
                }
              },
              `${r.delta >= 0 ? '+' : ''}${r.delta.toFixed(0)}%`
            )
    }
  ])
  const rowProps = (row) => ({
    style: row._isOther ? '' : 'cursor:pointer',
    onClick: () => openVid(row)
  })
  const tablePagination = { pageSize: 15, showSizePicker: true, pageSizes: [15, 30, 50] }

  // —— Drawer: shu vidni olgan xodimlar (click-to-detail) + CSV eksport ——————————
  const drawerOpen = ref(false)
  const drawerVid = ref(null)
  const openVid = (row) => {
    if (!row || row._isOther || !row.k) return
    drawerVid.value = row
    drawerOpen.value = true
  }
  const drawerRows = computed(() => {
    const v = drawerVid.value
    if (!v) return []
    return store.emps
      .filter((e) => (e.v?.[v.k] || 0) > 0)
      .map((e) => ({
        fio: normText(e.fio) || '',
        lav: e.lav || '',
        dep: e.dep || '',
        amount: e.v[v.k]
      }))
      .sort((a, b) => b.amount - a.amount)
  })
  const drawerColumns = computed(() => [
    { title: '#', key: 'n', width: 54, render: (_r, i) => i + 1 },
    { title: t('salaryControl.risk.table.fio'), key: 'fio', minWidth: 200, ellipsis: { tooltip: true } },
    { title: t('salaryControl.risk.table.position'), key: 'lav', minWidth: 170, ellipsis: { tooltip: true } },
    { title: t('salaryControl.vids.colDep'), key: 'dep', minWidth: 150, ellipsis: { tooltip: true } },
    {
      title: t('salaryControl.common.sum'),
      key: 'amount',
      align: 'right',
      width: 150,
      render: (r) => formatMoney(r.amount, { unit: 'full' })
    }
  ])
  const exportCsv = () => {
    const v = drawerVid.value
    if (!v) return
    const header = ['#', 'F.I.Sh.', 'Lavozim', 'Bo‘lim', 'Summa']
    const body = drawerRows.value.map((r, i) => [i + 1, r.fio, r.lav, r.dep, Math.round(r.amount)])
    const csv =
      '﻿' +
      [header, ...body]
        .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
        .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vid-${v.k}-xodimlar.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // —— Mukofot / ishlangan vaqt: scatter (x=004/ok, y=011/ok) ————————————————————
  // «Tekshirilishi kerak» qoidasi: mukofot ulushi (011/oklad) ishlangan haq
  // ulushidan (004/oklad) yuqori — diagonal chiziq ustida (qizil).
  const XM = 1.2 // x o'q chegarasi (120%)
  const YM = 1.5 // y o'q chegarasi (150%) — tekis qadam 0/30/60/90/120/150
  const scatterRedCount = computed(() => {
    let n = 0
    for (const e of store.emps) {
      if (!(e.ok > 0 && (e.v?.['004'] || e.v?.['011']))) continue
      if ((e.v?.['011'] || 0) / e.ok > (e.v?.['004'] || 0) / e.ok) n++
    }
    return n
  })
  const scatterOption = computed(() => {
    appStore.isDark
    const th = chartTheme()
    const brand = tokenColor('--fig-icon-brand')
    const red = tokenColor('--fig-icon-red')
    const norm = []
    const risk = []
    for (const e of store.emps) {
      if (!(e.ok > 0 && (e.v?.['004'] || e.v?.['011']))) continue
      const wr = (e.v?.['004'] || 0) / e.ok
      const br = (e.v?.['011'] || 0) / e.ok
      const w = Math.min(Math.max(wr, 0), XM)
      const b = Math.min(Math.max(br, 0), YM)
      const clamped = wr > XM || br > YM // chegaradan oshgan — ▲ bilan
      const bad = br > wr
      const pt = {
        value: [w, b],
        raw: e,
        symbol: clamped ? 'triangle' : 'circle',
        symbolSize: bad ? 9 : 6
      }
      ;(bad ? risk : norm).push(pt)
    }
    const tip = (e) => {
      const wp = Math.round(((e.v?.['004'] || 0) / e.ok) * 100)
      const bp = Math.round(((e.v?.['011'] || 0) / e.ok) * 100)
      return (
        `<b>${normText(e.fio) || ''}</b><br/>${normText(e.lav) || ''}<br/>` +
        `Oklad: ${money(e.ok)}<br/>004 (vaqtbay): ${money(e.v?.['004'] || 0)} (${wp}%)<br/>` +
        `011 (mukofot): ${money(e.v?.['011'] || 0)} (${bp}%)`
      )
    }
    return {
      grid: { top: 16, left: 8, right: 18, bottom: 36, containLabel: true },
      tooltip: { trigger: 'item', confine: true, formatter: (p) => (p?.data?.raw ? tip(p.data.raw) : '') },
      xAxis: {
        type: 'value',
        min: 0,
        max: XM,
        interval: 0.3,
        name: '004 / oklad',
        nameLocation: 'middle',
        nameGap: 28,
        nameTextStyle: { color: th.text, fontSize: 11 },
        axisLabel: { color: th.text, formatter: (v) => Math.round(v * 100) + '%' },
        splitLine: { lineStyle: { color: th.line, type: 'dashed' } }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: YM,
        interval: 0.3,
        name: '011 / oklad',
        nameTextStyle: { color: th.text, fontSize: 11, align: 'left' },
        axisLabel: { color: th.text, formatter: (v) => Math.round(v * 100) + '%' },
        splitLine: { lineStyle: { color: th.line, type: 'dashed' } }
      },
      series: [
        {
          type: 'scatter',
          data: norm,
          z: 1,
          itemStyle: { color: brand, opacity: 0.3 },
          markLine: {
            silent: true,
            symbol: 'none',
            label: {
              show: true,
              formatter: t('salaryControl.vids.proportional'),
              color: th.text,
              fontSize: 10,
              position: 'end'
            },
            lineStyle: { type: 'dashed', color: tokenColor('--fig-text-tertiary'), width: 1.5 },
            data: [[{ coord: [0, 0] }, { coord: [XM, XM] }]]
          }
        },
        { type: 'scatter', data: risk, z: 3, itemStyle: { color: red, opacity: 0.9 } }
      ]
    }
  })

  // —— Mukofot foizi strip-plot: x=011/004, y=lavozim guruhi (category) ——————————
  const median = (arr) => {
    if (!arr.length) return 0
    const s = arr.slice().sort((a, b) => a - b)
    const m = Math.floor(s.length / 2)
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
  }
  const stripData = computed(() =>
    store.emps
      .filter((e) => (e.v?.['011'] || 0) > 0 && (e.v?.['004'] || 0) > 0)
      .map((e) => ({ e, g: positionGroup(e.lav), r: (e.v['011'] || 0) / (e.v['004'] || 1) }))
  )
  const stripGroups = computed(() => [...new Set(stripData.value.map((p) => p.g))])
  // Guruh bo'yicha statistika (n, mediana %, qizil soni) — grafik ostida ko'rsatiladi.
  const stripStats = computed(() =>
    stripGroups.value.map((g) => {
      const items = stripData.value.filter((p) => p.g === g)
      const redN = items.filter((p) => flagged.value.has(p.e.fio) && p.r > 1.05).length
      return { g, n: items.length, med: Math.round(median(items.map((p) => p.r)) * 100), red: redN }
    })
  )
  const STRIP_XMAX = 6 // 600% cap
  const stripOption = computed(() => {
    appStore.isDark
    const th = chartTheme()
    const brand = tokenColor('--fig-icon-brand')
    const red = tokenColor('--fig-icon-red')
    const groups = stripGroups.value
    const norm = []
    const risk = []
    stripData.value.forEach((p, i) => {
      const gi = groups.indexOf(p.g)
      const jitter = (((i * 37) % 17) / 16 - 0.5) * 0.6
      const clamped = p.r > STRIP_XMAX
      const bad = flagged.value.has(p.e.fio) && p.r > 1.05
      const pt = {
        value: [Math.min(p.r, STRIP_XMAX), gi + jitter],
        raw: p,
        symbol: clamped ? 'triangle' : 'circle',
        symbolSize: bad ? 10 : 8
      }
      ;(bad ? risk : norm).push(pt)
    })
    const tip = (p) =>
      `<b>${normText(p.e.fio) || ''}</b><br/>${normText(p.e.lav) || ''}<br/>` +
      `011/004: ${Math.round(p.r * 100)}%<br/>011: ${money(p.e.v['011'])} · 004: ${money(p.e.v['004'])}`
    return {
      grid: { top: 12, left: 8, right: 22, bottom: 30, containLabel: true },
      tooltip: { trigger: 'item', confine: true, formatter: (d) => (d?.data?.raw ? tip(d.data.raw) : '') },
      xAxis: {
        type: 'value',
        min: 0,
        max: STRIP_XMAX,
        axisLabel: { color: th.text, formatter: (v) => Math.round(v * 100) + '%' },
        splitLine: { lineStyle: { color: th.line, type: 'dashed' } }
      },
      yAxis: {
        type: 'category',
        data: groups,
        axisLabel: { color: th.textStrong, fontSize: 11, width: 92, overflow: 'break', lineHeight: 13 },
        axisLine: { lineStyle: { color: th.line } },
        splitLine: { show: true, lineStyle: { color: th.line, type: 'dashed' } }
      },
      series: [
        {
          type: 'scatter',
          data: norm,
          z: 1,
          itemStyle: { color: brand, opacity: 0.45 },
          markLine: {
            silent: true,
            symbol: 'none',
            label: { show: true, formatter: '100%', color: th.text, fontSize: 10 },
            lineStyle: { type: 'dashed', color: tokenColor('--fig-text-tertiary'), width: 1.5 },
            data: [{ xAxis: 1 }]
          }
        },
        { type: 'scatter', data: risk, z: 3, itemStyle: { color: red, opacity: 0.95 } }
      ]
    }
  })

  // —— Top 20 xodim oyligi tarkibi (stacked) — maket `stk` (satr 346) ————————————
  const STK_GROUPS = [
    { label: 'Vaqtbay (004)', codes: ['004'], token: '--fig-icon-brand' },
    { label: 'Mukofot (011, 097)', codes: ['011', '097'], token: '--fig-icon-orange' },
    { label: 'Ustama (007, 023, 055, 058, 079)', codes: ['007', '023', '055', '058', '079'], token: '--fig-icon-indigo' },
    { label: "Ta'til (032, 040)", codes: ['032', '040'], token: '--fig-icon-green' },
    { label: 'Oziq-ovqat (247)', codes: ['247'], token: '--fig-icon-amber' },
    { label: 'Moddiy yordam/nafaqa (278, 274, 556, 061)', codes: ['278', '274', '556', '061'], token: '--fig-icon-red' },
    // DAS-21161: yuqoridagi guruhlarga kirmagan vidlar (027, 365 …) — bar xodimning JAMI
    // summasiga teng bo'lsin (avval ular tushib qolib, bar haqiqiydan qisqa chiqardi).
    { label: t('salaryControl.vids.others'), codes: null, token: '--fig-text-tertiary' }
  ]
  const STK_KNOWN = STK_GROUPS.flatMap((g) => g.codes || [])
  const flaggedStk = computed(() => new Set(store.scFindings.map((f) => f.fio)))
  const stkRows = computed(() => [...store.people].sort((a, b) => (b.tot || 0) - (a.tot || 0)).slice(0, 20))
  const stkOption = computed(() => {
    appStore.isDark
    const th = chartTheme()
    const rows = stkRows.value
    const sumCodes = (p, codes) =>
      codes
        ? codes.reduce((a, k) => a + (p.v?.[k] || 0), 0)
        : Math.max((p.tot || 0) - STK_KNOWN.reduce((a, k) => a + (p.v?.[k] || 0), 0), 0)
    const label = (p) => (flaggedStk.value.has(p.fio) ? '⚠ ' : '') + normText(p.fio).split(' ').slice(0, 2).join(' ')
    return {
      // Legenda karta sarlavhasida (HTML) — o'q raqamlari bilan ustma-ust tushmaydi.
      grid: { top: 8, left: 4, right: 16, bottom: 4, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (v) => (v ? formatMoney(v, { unit: 'mln' }) : '0')
      },
      xAxis: {
        type: 'value',
        axisLabel: { color: th.text, formatter: (v) => (v / 1e6).toFixed(0) },
        splitLine: { lineStyle: { color: th.line, type: 'dashed' } }
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: rows.map(label),
        axisLabel: { color: th.textStrong, width: 150, overflow: 'truncate', fontSize: 11 },
        axisLine: { lineStyle: { color: th.line } }
      },
      series: STK_GROUPS.map((g) => ({
        name: g.label,
        type: 'bar',
        stack: 'x',
        data: rows.map((p) => sumCodes(p, g.codes)),
        itemStyle: { color: tokenColor(g.token) },
        barMaxWidth: 12
      }))
    }
  })

  // —— Nuqta → xodim Drawer (click-to-detail) ————————————————————————————————————
  const empOpen = ref(false)
  const empData = ref(null)
  const openEmp = (e) => {
    if (!e || e.fio === undefined) return
    empData.value = e
    empOpen.value = true
  }
  const onPointClick = (ev) => {
    const raw = ev?.data?.raw
    openEmp(raw?.e || raw)
  }
  const empDetail = computed(() => {
    const e = empData.value
    if (!e) return []
    const v4 = e.v?.['004'] || 0
    const v11 = e.v?.['011'] || 0
    const ok = e.ok || 0
    return [
      { label: t('salaryControl.risk.table.position'), value: normText(e.lav) || '' },
      { label: t('salaryControl.vids.colDep'), value: normText(e.dep) || '' },
      { label: t('salaryControl.employees.oklad'), value: money(ok) },
      { label: '004 (vaqtbay)', value: `${money(v4)} · ${ok ? Math.round((v4 / ok) * 100) : 0}%` },
      { label: '011 (mukofot)', value: `${money(v11)} · ${ok ? Math.round((v11 / ok) * 100) : 0}%` },
      { label: t('salaryControl.vids.bonusToWork'), value: v4 ? Math.round((v11 / v4) * 100) + '%' : '' },
      { label: t('salaryControl.common.total'), value: money(e.tot || 0) }
    ]
  })

</script>

<template>
  <div class="flex flex-col gap-4">
    <template v-if="store.auditLoading || !ready">
      <ScSkeleton variant="chart2" chart-height="340px" />
      <ScSkeleton variant="chart" chart-height="360px" />
    </template>

    <EmptyState v-else-if="!store.vids.length" :text="$t('salaryControl.common.empty')" />

    <template v-else>
      <!-- KPI qatori — recip/flag per-xodim qiymatlar; derive tugaguncha skeleton -->
      <ScSkeleton v-if="store.auditLoading" variant="kpi" />
      <div v-else class="vids-kpi">
        <KpiTile v-for="k in kpis" :key="k.key" v-bind="k" />
      </div>

      <!-- Asosiy: Vidlar jadvali + turkum stacked bar (AGREGAT — store.vids, darhol) -->
      <Card :title="$t('salaryControl.vids.title')" :sub="$t('salaryControl.vids.sub')" :info="CHART.vid.sub" :icon="DataPie20Regular">
        <!-- DAS-21161: turkumlar tarkibi = bo'shliqli halqa + yon legenda (ingichka chiziq o'rniga) -->
        <DonutChart
          class="vid-donut"
          :items="donutItems"
          :total="mlnShort(totalVidSum).replace(/ mln$/, '')"
          :total-label="`${$t('content.mln')} ${$t('content.sum')}`"
        />

        <div class="vid-toolbar">
          <n-input
            v-model:value="search"
            size="small"
            clearable
            :placeholder="$t('salaryControl.vids.searchPh')"
            class="vid-search"
          />
          <button
            v-if="!search && filteredRows.length > 10"
            class="vid-showall"
            @click="showAll = !showAll"
          >
            {{ showAll ? $t('salaryControl.vids.showTop') : $t('salaryControl.vids.showAll') }}
          </button>
        </div>

        <n-data-table
          :columns="columns"
          :data="displayedRows"
          :row-props="rowProps"
          :pagination="showAll || search ? tablePagination : false"
          :bordered="false"
          size="small"
        />
        <p class="vid-hint">{{ $t('salaryControl.vids.rowHint') }}</p>
      </Card>

      <!-- Per-xodim tahlil (stk + mukofot scatter/strip) — derive tugaguncha skeleton -->
      <template v-if="store.auditLoading">
        <ScSkeleton variant="chart" chart-height="500px" />
        <ScSkeleton variant="chart2" chart-height="340px" />
      </template>
      <template v-else>
        <!-- Top 20 xodim oyligi tarkibi (stacked) -->
        <Card :title="stkTitle" :sub="stkSub" :info="stkSub" :icon="PersonMoney20Regular">
          <template #head>
            <div class="sc-legend sc-legend--head">
              <span v-for="g in STK_GROUPS" :key="g.label"><i class="sw" :style="{ background: `var(${g.token})` }"></i>{{ g.label }}</span>
            </div>
          </template>
          <EChart v-if="defer(1)" :option="stkOption" height="500px" />
        </Card>

        <!-- Mukofot tahlili bo'limi -->
        <div class="vids-section">
          <h3 class="vids-section-title">{{ $t('salaryControl.vids.bonusSection') }}</h3>
          <p class="vids-section-note">{{ $t('salaryControl.vids.bonusSectionNote') }}</p>
        </div>
        <div class="sc-grid2">
          <Card :title="$t('salaryControl.vids.scatter')" :sub="$t('salaryControl.vids.scatterSub')" :info="CHART.sc.sub" :icon="DataScatter20Regular">
            <template #head>
              <!-- Hisoblagich: holat bo'lsa qizil, 0 bo'lsa kulrang (umumiy chip ko'rinishi) -->
              <UIChip :tone="scatterRedCount ? 'red' : 'neutral'">
                {{ $t('salaryControl.vids.kpiFlagged') }}: {{ scatterRedCount.toLocaleString('ru-RU') }}
              </UIChip>
            </template>
            <EChart v-if="defer(2)" :option="scatterOption" height="340px" @chart-click="onPointClick" />
            <div class="sc-legend">
              <span><i class="sw" :style="{ background: 'var(--fig-icon-brand)' }"></i>Me'yorda</span>
              <span><i class="sw" :style="{ background: 'var(--fig-icon-red)' }"></i>Tekshirilishi kerak</span>
              <span><i class="sw sw--line" :style="{ background: 'var(--fig-text-tertiary)' }"></i>Mutanosib (100%)</span>
              <span><i class="sw sw--tri"></i>{{ $t('salaryControl.vids.overLimit') }}</span>
            </div>
            <p class="vid-rule">{{ $t('salaryControl.vids.scatterRule') }}</p>
          </Card>
          <Card :title="$t('salaryControl.vids.strip')" :sub="$t('salaryControl.vids.stripSub')" :info="CHART.strip.sub" :icon="DataTrending20Regular">
            <EChart v-if="defer(3)" :option="stripOption" height="340px" @chart-click="onPointClick" />
            <div class="vid-stripstats">
              <span v-for="s in stripStats" :key="s.g" class="vid-stripstat">
                <b>{{ s.g }}</b> · n={{ s.n }} · med {{ s.med }}%<span
                  v-if="s.red"
                  class="vid-red"
                >
                  · qizil {{ s.red }}</span>
              </span>
            </div>
            <div class="sc-legend">
              <span><i class="sw" :style="{ background: 'var(--fig-icon-brand)' }"></i>Me'yorda</span>
              <span><i class="sw" :style="{ background: 'var(--fig-icon-red)' }"></i>Tekshirilishi kerak</span>
              <span><i class="sw sw--tri"></i>{{ $t('salaryControl.vids.overLimit') }}</span>
            </div>
          </Card>
        </div>
      </template>
    </template>

    <!-- Click-to-detail: shu vidni olgan xodimlar ro'yxati + CSV eksport -->
    <n-drawer v-model:show="drawerOpen" :width="560" placement="right">
      <n-drawer-content :native-scrollbar="false" closable>
        <template #header>
          <div class="vid-dh">
            <span class="vid-dh-code">{{ drawerVid?.k }}</span>
            <span class="vid-dh-name">{{ drawerVid?.name }}</span>
          </div>
        </template>
        <div class="vid-dmeta">
          <span>{{ $t('salaryControl.vids.colSum') }}: <b>{{ formatMoney(drawerVid?.s || 0, { unit: 'mln' }) }}</b></span>
          <span>{{ $t('salaryControl.vids.colRecipients') }}: <b>{{ (drawerVid?.c || 0).toLocaleString('ru-RU') }}</b></span>
          <button class="vid-csv" @click="exportCsv">{{ $t('salaryControl.vids.exportCsv') }}</button>
        </div>
        <n-data-table
          :columns="drawerColumns"
          :data="drawerRows"
          :pagination="{ pageSize: 20 }"
          :bordered="false"
          size="small"
        />
      </n-drawer-content>
    </n-drawer>

    <!-- Nuqta bosilganda — xodim kartochkasi (click-to-detail) -->
    <n-drawer v-model:show="empOpen" :width="440" placement="right">
      <n-drawer-content :native-scrollbar="false" closable>
        <template #header>
          <span class="vid-dh-name">{{ empData ? normText(empData.fio) : '' }}</span>
        </template>
        <ul class="vid-emp">
          <li v-for="(d, i) in empDetail" :key="i">
            <span class="vid-emp-l">{{ d.label }}</span>
            <span class="vid-emp-v">{{ d.value }}</span>
          </li>
        </ul>
      </n-drawer-content>
    </n-drawer>
  </div>
</template>

<style scoped>
  .sc-grid2 {
    display: grid;
    /* DAS-16735: kontentga qarab stack (MacBook kabi tor kontent xavfsiz) — ilgari
       @media max-width:1280 window bo'yicha edi, MacBook'da 2 ustun tushib qolardi. */
    grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr));
    gap: 16px;
  }
  .sc-legend {
    display: flex;
    gap: 14px;
    font-size: 12px;
    color: var(--fig-text-secondary);
    margin-top: 6px;
    flex-wrap: wrap;
  }
  .sc-legend span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .sc-legend--head {
    margin-top: 0;
  }
  .sw {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    display: inline-block;
  }
  .sw--line {
    width: 16px;
    height: 0;
    border-radius: 0;
    border-top: 2px dashed var(--fig-text-tertiary);
    background: none !important;
  }

  /* —— KPI qatori —— */
  .vids-kpi {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }

  /* —— Mukofot tahlili bo'limi —— */
  .vids-section {
    margin-top: 4px;
  }
  .vids-section-title {
    font-size: 15px;
    font-weight: 600;
    color: var(--fig-text-primary);
  }
  .vids-section-note {
    font-size: 12px;
    color: var(--fig-text-tertiary);
    margin-top: 2px;
  }

  /* —— Turkum stacked bar —— */
  .vid-donut {
    margin: 2px 0 18px;
  }

  /* —— Jadval asboblari —— */
  .vid-toolbar {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
  .vid-search {
    width: 260px;
    max-width: 60%;
  }
  .vid-showall {
    border: 0.8px solid var(--fig-br-disable);
    background: var(--fig-bg-tertiary);
    color: var(--fig-text-secondary);
    border-radius: 8px;
    padding: 5px 12px;
    font: inherit;
    font-size: 12px;
    cursor: pointer;
    white-space: nowrap;
  }
  .vid-hint {
    margin-top: 8px;
    font-size: 12px;
    color: var(--fig-text-tertiary);
  }

  /* —— Jadval kataklari —— */
  :deep(.vid-cat-tag) {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: var(--fig-text-secondary);
    white-space: nowrap;
  }
  :deep(.vid-cat-dot) {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex: none;
  }
  :deep(.vid-sum-cell) {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 3px;
  }
  :deep(.vid-sum-val) {
    font-variant-numeric: tabular-nums;
  }
  :deep(.vid-mini) {
    width: 100%;
    height: 4px;
    border-radius: 2px;
    background: var(--fig-bg-tertiary);
    overflow: hidden;
  }
  :deep(.vid-mini-fill) {
    height: 100%;
    background: var(--fig-icon-brand);
    border-radius: 2px;
  }

  /* —— Drawer —— */
  .vid-dh {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .vid-dh-code {
    font-size: 12px;
    font-weight: 600;
    color: #fff;
    background: var(--fig-icon-brand);
    border-radius: 6px;
    padding: 1px 7px;
  }
  .vid-dh-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--fig-text-primary);
  }
  .vid-dmeta {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 12px;
    font-size: 13px;
    color: var(--fig-text-secondary);
  }
  .vid-dmeta b {
    color: var(--fig-text-primary);
  }
  .vid-csv {
    margin-left: auto;
    border: 0;
    background: var(--fig-icon-brand);
    color: #fff;
    border-radius: 8px;
    padding: 6px 14px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  /* —— Scatter/strip qo'shimcha —— */
  .sw--tri {
    width: 0 !important;
    height: 0 !important;
    border-radius: 0 !important;
    border-left: 5px solid transparent;
    border-right: 5px solid transparent;
    border-bottom: 9px solid var(--fig-text-tertiary);
    background: none !important;
  }
  .vid-rule {
    margin-top: 8px;
    font-size: 12px;
    color: var(--fig-text-tertiary);
    line-height: 16px;
  }
  .vid-stripstats {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-top: 8px;
    font-size: 12px;
    color: var(--fig-text-secondary);
  }
  .vid-stripstat b {
    color: var(--fig-text-primary);
  }
  .vid-red {
    color: var(--fig-text-red);
    font-weight: 600;
  }

  /* —— Xodim kartochkasi (drawer) —— */
  .vid-emp {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .vid-emp li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 2px;
    border-bottom: 0.8px solid var(--fig-br-disable);
    font-size: 13px;
  }
  .vid-emp-l {
    color: var(--fig-text-tertiary);
  }
  .vid-emp-v {
    color: var(--fig-text-primary);
    font-weight: 500;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
</style>
