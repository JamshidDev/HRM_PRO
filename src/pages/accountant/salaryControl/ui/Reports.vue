<script setup>
  // «Hisobotlar» tab — vedomost vs NDFL-4/5/INPS solishtiruvi (store.rc, 4 qator).
  import { computed } from 'vue'
  import i18n from '@/i18n/index.js'
  import { useSalaryControlStore } from '@/store/modules/index.js'
  import { money } from '../helpers.js'
  import { useDeferMount } from '../useDeferMount.js'
  import { mhtfFot } from '../engine.js'
  import { SECTION } from '../explain.js'
  import { DocumentTable20Regular } from '@vicons/fluent'
  import Card from './Card.vue'
  import ScSkeleton from './ScSkeleton.vue'

  const { t } = i18n.global
  const store = useSalaryControlStore()
  // Tab almashishda qotishni kamaytirish — render bir kadr kechiktiriladi.
  const { ready } = useDeferMount()

  const rc = computed(() => store.rc || {})

  // DAS-16732: vedomost tomoni «Umumiy» tab bilan AYNAN bir manbadan (store.people +
  // mhtfFot) hisoblanadi — backend `rc.fot` (= jami hisoblangan) MHTF deb noto'g'ri
  // ko'rsatilardi, `rc.non` esa doim 0 edi. Endi:
  //   MHTF = Σ mhtfFot(p)                    — Umumiy MHTF bilan mos
  //   MHTFga kirmaydigan = jami − MHTF       — bo'sh qolmaydi
  //   Daromad solig'i + INPS = Σ tax + Σ inps — INPS (883) ham qo'shiladi
  const ved = computed(() => {
    const people = store.people || []
    const kpi = store.dashKpi || {}
    const tot = Number(kpi.tot) || people.reduce((a, p) => a + (Number(p.tot) || 0), 0)
    const fot = people.reduce((a, p) => a + mhtfFot(p), 0)
    const tax = people.reduce((a, p) => a + (Number(p.tax) || 0), 0)
    const inps = people.reduce((a, p) => a + (Number(p.inps) || 0), 0)
    return {
      fot,
      non: Math.max(0, tot - fot),
      tax: tax + inps, // Daromad solig'i (882−883) + INPS (883)
      inps
    }
  })

  // Tashqi hisobotlar (NDFL-4/5, INPS) tomoni ulanganmi — hammasi 0 bo'lsa, solishtiruv
  // mumkin emas (farq = butun vedomost bo'lib SOXTA ⚠ chiqardi). Shu holda faqat
  // vedomost ko'rsatiladi + izoh.
  const hasReportSide = computed(() => {
    const r = rc.value
    return (r.n4 || 0) + (r.n5 || 0) + (r.ntax || 0) + (r.ip || 0) > 0
  })

  // Har qator: [nom, vedomost qiymati, hisobot qiymati, manba izohi, benign?]
  // benign=true — farq bo'lsa ham xato deb belgilanmaydi (me'yorda).
  const rows = computed(() => {
    const r = rc.value
    const v = ved.value
    const hasRep = hasReportSide.value
    return [
      { label: t('salaryControl.reports.rowFot'), ved: v.fot || 0, rep: r.n4 || 0, src: t('salaryControl.reports.withN4') },
      { label: t('salaryControl.reports.rowNon'), ved: v.non || 0, rep: r.n5 || 0, src: t('salaryControl.reports.withN5'), benign: true },
      { label: t('salaryControl.reports.rowTax'), ved: v.tax || 0, rep: r.ntax || 0, src: t('salaryControl.reports.withN4') },
      { label: t('salaryControl.reports.rowInps'), ved: v.inps || 0, rep: r.ip || 0, src: t('salaryControl.reports.withInps') }
    ].map((x) => {
      const diff = x.ved - x.rep
      // Tashqi tomon yo'q bo'lsa farq belgilanmaydi (solishtiradigan narsa yo'q).
      const bad = hasRep && Math.abs(diff) > 1000 && !x.benign
      return { ...x, diff, bad }
    })
  })
</script>

<template>
  <ScSkeleton v-if="store.dashboardLoading || !ready" variant="table" />
  <Card v-else :title="$t('salaryControl.reports.title')" :sub="$t('salaryControl.reports.sub')" :info="SECTION.reports.info" :icon="DocumentTable20Regular">
    <p v-if="!hasReportSide" class="sc-note">
      {{ $t('salaryControl.reports.noExternal') }}
    </p>
    <div class="sc-scroll">
      <table class="sc-tbl">
        <thead>
          <tr>
            <th>{{ $t('salaryControl.reports.indicator') }}</th>
            <th class="num">{{ $t('salaryControl.reports.vedomost') }}</th>
            <th class="num">{{ $t('salaryControl.reports.report') }}</th>
            <th class="num">{{ $t('salaryControl.reports.diff') }}</th>
          </tr>
        </thead>
        <tbody>
          <!-- DAS-21161: farqli qator qizil fon bilan ajralib turadi; farq ▲ (vedomost ko'p) / ▼ (kam) -->
          <tr v-for="(r, i) in rows" :key="i" :class="{ 'sc-row--bad': r.bad }">
            <td>
              <b>{{ r.label }}</b>
              <div class="sc-muted">{{ r.src }}</div>
            </td>
            <td class="num">{{ money(r.ved) }}</td>
            <td class="num">{{ hasReportSide ? money(r.rep) : '' }}</td>
            <td
              class="num"
              :class="hasReportSide ? (r.bad ? 'sc-diff--bad' : 'sc-diff--ok') : 'sc-muted'"
            >
              <template v-if="hasReportSide && r.bad">{{ r.diff > 0 ? '▲' : '▼' }} {{ money(Math.abs(r.diff)) }}</template>
              <template v-else-if="hasReportSide">✓ {{ money(r.diff) }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </Card>
</template>

<style scoped>
  .sc-note {
    margin-bottom: 12px;
    padding: 10px 14px;
    border-radius: 12px;
    background: var(--fig-bg-brand-surface);
    border: 0.8px solid var(--fig-blue-300);
    color: var(--fig-text-secondary);
    font-size: 13px;
    line-height: 1.5;
  }
  .sc-scroll {
    overflow: auto;
    border-radius: 12px;
    border: 0.8px solid var(--fig-br-disable);
  }
  .sc-tbl {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: 13px;
  }
  .sc-tbl th {
    text-align: left;
    color: var(--fig-text-tertiary);
    font-weight: 600;
    font-size: 12px;
    padding: 11px 12px;
    border-bottom: 1px solid var(--fig-br-disable);
    background: var(--fig-block-header-bg);
    white-space: nowrap;
  }
  .sc-tbl td {
    padding: 12px;
    border-bottom: 1px solid var(--fig-br-disable);
    color: var(--fig-text-secondary);
  }
  .sc-tbl td b {
    color: var(--fig-text-primary);
  }
  .sc-tbl .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .sc-muted {
    color: var(--fig-text-tertiary);
    font-size: 12px;
    margin-top: 3px;
  }
  .sc-row--bad td {
    background: color-mix(in srgb, var(--fig-icon-red) 7%, transparent);
  }
  .sc-row--bad td:first-child {
    box-shadow: inset 3px 0 0 var(--fig-icon-red);
  }
  .sc-diff--bad {
    color: var(--fig-text-red);
    font-weight: 600;
  }
  .sc-diff--ok {
    color: var(--fig-text-green);
    font-weight: 600;
  }
</style>
