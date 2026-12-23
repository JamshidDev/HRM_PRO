<script setup>
  // «Umumiy» tab — holatlar turi/summa grafiklari + tekshirilishi kerak bo'lgan
  // holatlar reestri (D.F). Manba: store.scFindings.
  import { ref, computed, h } from 'vue'
  import i18n from '@/i18n/index.js'
  import { useSalaryControlStore } from '@/store/modules/index.js'
  import { Warning20Regular, Money20Regular, DocumentSearch20Regular } from '@vicons/fluent'
  import {
    money,
    money2,
    mlnShort,
    sharePct,
    riskFindings,
    suspiciousByCat
  } from '../helpers.js'
  import { CHART, SECTION } from '../explain.js'
  import { useDeferMount } from '../useDeferMount.js'
  import Card from './Card.vue'
  import RankList from './RankList.vue'
  import { UISegmentTabs } from '@/components/index.js'
  import ScSkeleton from './ScSkeleton.vue'
  import StatusBadge from './StatusBadge.vue'

  const { t } = i18n.global
  const store = useSalaryControlStore()
  // Tab almashishda qotishni kamaytirish — og'ir render bir kadr kechiktiriladi.
  const { ready } = useDeferMount()

  const SEV = ['Yuqori', 'O‘rta', 'Past']
  const SEV_TOKEN = { Yuqori: '--fig-icon-red', 'O‘rta': '--fig-icon-orange', Past: '--fig-icon-amber' }
  const SEV_RANK = { Yuqori: 0, 'O‘rta': 1, Past: 2 }
  const sevTone = (s) => (s === 'Yuqori' ? 'red' : s === 'O‘rta' ? 'orange' : 'amber')

  // —— Filtrlar ————————————————————————————————————————————————————————
  const sev = ref('')
  const q = ref('')
  const chips = computed(() => [
    { v: '', label: t('salaryControl.findings.all') },
    { v: 'Yuqori', label: t('salaryControl.findings.high') },
    { v: 'O‘rta', label: t('salaryControl.findings.mid') },
    { v: 'Past', label: t('salaryControl.findings.low') }
  ])

  // —— Xodim bo'yicha guruhlash — bitta xodim bir necha holatda bo'lsa bitta qator;
  // eng yuqori xavf darajasi; holatlar turi teglari; summa TAKROR qo'shilmaydi
  // (eng katta olinadi). shaxs kaliti (f.pk) bo'yicha aniq guruhlash; yo'q bo'lsa F.I.O.+lavozim.
  const grouped = computed(() => {
    const map = new Map()
    // DAS-16732: jadval "Belgilangan holatlar" KPI bilan mos — info:true (ma'lumot)
    // holatlar chiqariladi (riskFindings).
    for (const f of riskFindings(store.scFindings)) {
      const key = f.pk || `${f.fio || ''}||${f.lav || ''}`
      let g = map.get(key)
      if (!g) {
        g = { fio: f.fio || '', lav: f.lav || '', cats: [], sev: f.sev, summa: 0, txt: f.txt }
        map.set(key, g)
      }
      if (!g.cats.includes(f.cat)) g.cats.push(f.cat)
      if ((SEV_RANK[f.sev] ?? 9) < (SEV_RANK[g.sev] ?? 9)) {
        g.sev = f.sev
        g.txt = f.txt
      }
      g.summa = Math.max(g.summa, f.summa || 0)
    }
    return [...map.values()]
  })

  const rows = computed(() => {
    const query = q.value.trim().toLowerCase()
    return grouped.value
      .filter(
        (g) =>
          (!sev.value || g.sev === sev.value) &&
          (!query || g.fio.toLowerCase().includes(query))
      )
      .sort((a, b) => (SEV_RANK[a.sev] - SEV_RANK[b.sev]) || b.summa - a.summa)
  })

  const totalSum = computed(() => rows.value.reduce((a, g) => a + (g.summa || 0), 0))

  const columns = computed(() => [
    {
      title: t('salaryControl.risk.table.fio'),
      key: 'fio',
      minWidth: 260,
      ellipsis: { tooltip: true },
      render: (r) =>
        h('div', { class: 'sc-fio-cell' }, [
          h(StatusBadge, { tone: sevTone(r.sev), label: r.sev }),
          h('b', { class: 'sc-fio' }, r.fio)
        ])
    },
    {
      title: t('salaryControl.risk.table.position'),
      key: 'lav',
      minWidth: 180,
      ellipsis: { tooltip: true },
      render: (r) => r.lav || t('salaryControl.common.notSet')
    },
    {
      title: t('salaryControl.findings.byType'),
      key: 'cats',
      minWidth: 200,
      render: (r) =>
        h(
          'div',
          { class: 'sc-tags' },
          r.cats.map((c) => h('span', { class: 'sc-tag' }, c))
        )
    },
    {
      title: t('salaryControl.common.sum'),
      key: 'summa',
      align: 'right',
      width: 160,
      // DAS-16735: Summa ustuni teglar ostida ko'rinmay qolmasin — o'ngga mahkamlanadi.
      fixed: 'right',
      className: 'sc-num',
      render: (r) => money2(r.summa)
    }
  ])

  const pagination = { pageSize: 50, showSizePicker: true, pageSizes: [50, 100, 200] }

  // «Soni» / «Summa» almashtirgichi — ikkala reyting bitta kartada (DAS-21161).
  const catMode = ref('count')
  const catTabs = computed(() => [
    { id: 'count', name: t('salaryControl.common.count') },
    { id: 'sum', name: t('salaryControl.common.sumMln') }
  ])

  // —— Reyting: holatlar turi bo'yicha (xavf darajasi kesimida, bitta bar ichida 3 rang) ——
  // DAS-21161: gorizontal ECharts bar o'rniga RankList (nomlar kesilmaydi, qiymat ko'rinadi).
  const catCountItems = computed(() => {
    // DAS-16732: info:true (ma'lumot) holatlar belgilangan holatlar sonidan chiqariladi —
    // KPI "Belgilangan holatlar" bilan bir xil manba (riskFindings).
    const risks = riskFindings(store.scFindings)
    const total = risks.length || 1
    const cats = [...new Set(risks.map((f) => f.cat))]
    const sevLabel = {
      Yuqori: t('salaryControl.findings.high'),
      'O‘rta': t('salaryControl.findings.mid'),
      Past: t('salaryControl.findings.low')
    }
    return cats
      .map((c) => {
        const items = risks.filter((f) => f.cat === c)
        const n = SEV.map((s) => items.filter((f) => f.sev === s).length)
        return { c, n, total: items.length }
      })
      .sort((a, b) => b.total - a.total)
      .map((r) => ({
        key: r.c,
        label: r.c,
        value: r.total,
        text: money(r.total),
        pct: sharePct(r.total, total),
        segments: SEV.map((s, i) => ({ value: r.n[i], color: `var(${SEV_TOKEN[s]})` })),
        tip: {
          title: r.c,
          lines: [
            ...SEV.map((s, i) => [sevLabel[s], money(r.n[i])]).filter((l, i) => r.n[i] > 0),
            [t('salaryControl.common.total'), money(r.total)]
          ]
        }
      }))
  })

  // —— Reyting: shubhali summa — muammo turi bo'yicha (mln) ————————————————
  const catSumItems = computed(() => {
    // DAS-16732: Shubhali summa KPI bilan AYNAN bir manba (suspiciousByCat — info emas).
    const arr = suspiciousByCat(store.scFindings)
    const total = arr.reduce((a, r) => a + (r.v || 0), 0) || 1
    return arr.map((r) => ({
      key: r.c,
      label: r.c,
      value: r.v,
      text: mlnShort(r.v),
      pct: sharePct(r.v, total),
      tip: { title: r.c, lines: [[t('salaryControl.common.sum'), money2(r.v)]] }
    }))
  })
</script>

<template>
  <template v-if="store.dashboardLoading || !ready">
    <ScSkeleton variant="chart" chart-height="380px" />
    <ScSkeleton variant="table" />
  </template>

  <template v-else>
    <!-- DAS-21161: «Soni» / «Summa» — bitta karta, sarlavhada almashtirgich (2 ta karta o'rniga) -->
    <Card
      :title="CHART.catc.title"
      :sub="catMode === 'count' ? CHART.catc.sub : CHART.cats.sub"
      :info="catMode === 'count' ? CHART.catc.sub : CHART.cats.sub"
      :icon="catMode === 'count' ? Warning20Regular : Money20Regular"
    >
      <template #head>
        <div class="sc-cat-head">
          <div v-if="catMode === 'count'" class="sc-legend">
            <span><i class="sw" :style="{ background: 'var(--fig-icon-red)' }"></i>{{ $t('salaryControl.findings.high') }}</span>
            <span><i class="sw" :style="{ background: 'var(--fig-icon-orange)' }"></i>{{ $t('salaryControl.findings.mid') }}</span>
            <span><i class="sw" :style="{ background: 'var(--fig-icon-amber)' }"></i>{{ $t('salaryControl.findings.low') }}</span>
          </div>
          <UISegmentTabs v-model="catMode" :tabs="catTabs" size="sm" />
        </div>
      </template>
      <RankList :items="catMode === 'count' ? catCountItems : catSumItems" />
    </Card>

    <Card
      :title="$t('salaryControl.findings.title')"
      :sub="$t('salaryControl.findings.count', { count: rows.length, sum: money(totalSum) })"
      :info="SECTION.summary.info"
      :icon="DocumentSearch20Regular"
    >
      <template #head>
        <button
          class="sc-export"
          :disabled="store.exporting === 'findings'"
          @click="store._export('findings')"
        >
          {{ store.exporting === 'findings' ? $t('salaryControl.common.exporting') : $t('salaryControl.common.export') }}
        </button>
      </template>
      <div class="sc-filters">
        <button
          v-for="c in chips"
          :key="c.v"
          class="sc-chip"
          :aria-pressed="sev === c.v"
          @click="sev = c.v"
        >
          {{ c.label }}
        </button>
        <n-input
          v-model:value="q"
          size="small"
          clearable
          :placeholder="$t('salaryControl.common.search')"
          class="sc-search"
        />
      </div>
      <n-data-table
        :columns="columns"
        :data="rows"
        :pagination="pagination"
        :bordered="false"
        :scroll-x="800"
        size="small"
      />
    </Card>
  </template>
</template>

<style scoped>
  .sc-cat-head {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
  }
  .sc-legend {
    display: flex;
    gap: 14px;
    font-size: 12px;
    color: var(--fig-text-secondary);
    flex-wrap: wrap;
  }
  .sc-legend span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .sw {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    display: inline-block;
  }
  .sc-filters {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
    margin-bottom: 12px;
  }
  .sc-chip {
    border: 0;
    background: var(--fig-bg-tertiary);
    color: var(--fig-text-secondary);
    border-radius: 10px;
    padding: 6px 14px;
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }
  .sc-chip[aria-pressed='true'] {
    background: var(--fig-icon-brand);
    color: #fff;
    font-weight: 600;
  }
  .sc-search {
    width: 220px;
    max-width: 100%;
  }
  .sc-export {
    border: 0;
    background: var(--fig-icon-brand);
    color: #fff;
    border-radius: 10px;
    padding: 7px 14px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  .sc-export:disabled {
    opacity: 0.6;
    cursor: default;
  }
  :deep(.sc-fio-cell) {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  :deep(.sc-fio) {
    color: var(--fig-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  :deep(.sc-tags) {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  :deep(.sc-tag) {
    background: var(--fig-bg-tertiary);
    color: var(--fig-text-secondary);
    border-radius: 6px;
    padding: 1px 8px;
    font-size: 12px;
    white-space: nowrap;
  }
  :deep(.sc-num) {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
</style>
