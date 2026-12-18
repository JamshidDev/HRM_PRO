<script setup>
  // «Umumiy» KPI kartalari. Korxona tanlanганда — maketdagi 6 ta boy KPI (sub-qatorlar
  // bilan): jami/MHTF, xodimlar/to'liq oy, o'rtacha/median, kartaga/soliq, shubhali,
  // belgilangan holatlar. Korxona tanlanmaganda — yengil summary endpoint ko'rsatkichlari.
  import { computed } from 'vue'
  import icons from '@/assets/icons'
  import i18n from '@/i18n/index.js'
  import { useSalaryControlStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import { mlnText, riskFindings, suspiciousSum } from '../helpers.js'
  import { mhtfFot } from '../engine.js'
  import { KPI, KPI_BASIC } from '../explain.js'
  import ScSkeleton from './ScSkeleton.vue'
  import KpiTile from './KpiTile.vue'

  const { t } = i18n.global
  const store = useSalaryControlStore()
  const money0 = (v) => Utils.formatNumberToMoney(Math.round(Number(v) || 0))

  // Ikonkalar fig to'plamidan (16px, to'ldirilgan); karta ko'rinishi KpiTile'da.
  const ICONS = {
    money: icons.figAccWallet,
    users: icons.figUsers,
    avg: icons.figAccChart,
    card: icons.figAccCard,
    warn: icons.figAccWarning,
    flag: icons.figAccFlag,
    minus: icons.figReceiptMinus,
    building: icons.figAccBank
  }

  // «2497 mln» → { num: '2497', unit: 'mln so'm' } (dashboard kartasidagi kabi birlik kichik).
  const mlnParts = (v) => ({ num: mlnText(v).replace(/ mln$/, ''), unit: `${t('content.mln')} ${t('content.sum')}` })

  // «O'tgan oyga ▲ %» (DAS-21161, accountant dashboard KpiCard bilan bir xil qator).
  // Ikkala oy ham BITTA manbadan (summary endpoint) — foiz o'zaro solishtiriladigan bo'lsin.
  const prevDelta = (field) => {
    const prev = store.prevSummary
    // Joriy oy xulosasi hali yuklanmoqda — `summary` eski filtrniki, solishtirmaymiz.
    if (!prev || store.summaryLoading) return null
    const cur = store.summary ?? {}
    if (field === 'avg') {
      const a = cur.employee_count ? cur.total_accrued / cur.employee_count : null
      const b = prev.employee_count ? prev.total_accrued / prev.employee_count : null
      return shown(a === null || b === null ? null : Utils.compareDelta(a, b))
    }
    if (!(field in cur)) return null
    return shown(Utils.compareDelta(cur[field], prev[field]))
  }
  // O'tgan oy 0 bo'lsa foiz yo'q — qator umuman chiqmaydi (bo'sh qiymatli qator emas).
  const shown = (d) => (d && d.percent !== null ? d : null)

  // Boy KPI'lar dashboard (per-xodim) ma'lumotini talab qiladi — korxona tanlanganда.
  const hasRich = computed(() => store.people.length > 0)

  // —— Boy 6 KPI (maket `// KPIs`, satr 234-249) ——————————————————————————
  const richCards = computed(() => {
    const people = store.people
    // DAS-16732: KPI va Overview grafik/jadval BIR manbadan — info:true (ma'lumot)
    // holatlar shubhali summa va belgilangan holatlardan CHIQARILADI (riskFindings).
    const Fall = store.scFindings
    const F = riskFindings(Fall)
    const kpi = store.dashKpi || {}
    const tots = people.filter((p) => (p.tot || 0) > 0).map((p) => p.tot).sort((a, b) => a - b)
    const n = tots.length
    const tot = kpi.tot || people.reduce((a, p) => a + (p.tot || 0), 0)
    const fot = people.reduce((a, p) => a + mhtfFot(p), 0)
    const card = kpi.card || people.reduce((a, p) => a + (p.card || 0), 0)
    const tax = people.reduce((a, p) => a + (p.tax || 0), 0)
    const med = n ? tots[Math.floor(n / 2)] : 0
    const maxTot = n ? tots[n - 1] : 0
    const nW = people.filter((p) => (p.tot || 0) > 0 && (p.b004 || 0) > 0 && p.ok && p.b004 >= p.ok * 0.99).length
    // Shubhali summa — barcha xavf (info emas) holatlar summasi; Overview "Shubhali
    // summa" grafigi bilan AYNAN bir xil (suspiciousSum helperi).
    const hiSum = suspiciousSum(Fall)
    const hiPeople = new Set(F.map((f) => f.fio)).size

    return [
      { key: 'tot', delta: prevDelta('total_accrued'), tint: 'blue', icon: 'money', label: KPI.tot.label, info: KPI.tot.info, ...mlnParts(tot), rows: [['MHTF', mlnText(fot)], ['MHTFdan tashqari', mlnText(tot - fot)]] },
      { key: 'n', delta: prevDelta('employee_count'), tint: 'indigo', icon: 'users', label: KPI.n.label, info: KPI.n.info, num: String(n), rows: [["To'liq oy ishlaganlar", String(nW)], ["Qolganlar (ta'til, qisman)", String(n - nW)]] },
      { key: 'avg', delta: prevDelta('avg'), tint: 'green', icon: 'avg', label: KPI.avg.label, info: KPI.avg.info, ...mlnParts(n ? tot / n : 0), rows: [['Median', mlnText(med)], ['Eng yuqori', mlnText(maxTot)]] },
      { key: 'card', delta: prevDelta('total_net'), tint: 'amber', icon: 'card', label: KPI.card.label, info: KPI.card.info, ...mlnParts(card), rows: [["Daromad solig'i", mlnText(tax)], ['Boshqa ushlanmalar', mlnText(tot - card - tax)]] },
      { key: 'susp', tint: 'red', icon: 'warn', label: KPI.suspicious.label, info: KPI.suspicious.info, ...mlnParts(hiSum), rows: [['Belgilangan holatlar', String(F.length)], ['Xodimlar soni', String(hiPeople)]] }
    ]
  })

  // —— Yengil (korxonasiz) summary kartalari ——————————————————————————————
  const basicCards = computed(() => {
    const d = store.summary ?? {}
    return [
      { key: 'accrued', delta: prevDelta('total_accrued'), label: t('salaryControl.kpi.accrued'), num: money0(d.total_accrued), tint: 'blue', icon: 'money', info: KPI_BASIC.accrued },
      { key: 'employees', delta: prevDelta('employee_count'), label: t('salaryControl.kpi.employees'), num: money0(d.employee_count), tint: 'indigo', icon: 'users', info: KPI_BASIC.employees },
      { key: 'net', delta: prevDelta('total_net'), label: t('salaryControl.kpi.net'), num: money0(d.total_net), tint: 'green', icon: 'card', info: KPI_BASIC.net },
      { key: 'deduction', delta: prevDelta('total_deduction'), label: t('salaryControl.kpi.deduction'), num: money0(d.total_deduction), tint: 'amber', icon: 'minus', info: KPI_BASIC.deduction },
      { key: 'orgs', label: t('salaryControl.kpi.orgs'), num: money0(d.org_count), tint: 'red', icon: 'building', info: KPI_BASIC.orgs }
    ]
  })
</script>

<template>
  <ScSkeleton v-if="store.summaryLoading && !hasRich" variant="kpi" :count="5" />

  <!-- Korxona tanlangan: boy KPI; korxonasiz: yengil summary. Ko'rinish = KpiTile (= dashboard KpiCard). -->
  <div v-else class="kpi-grid" :class="{ 'kpi-grid--rich': hasRich }">
    <KpiTile
      v-for="card in hasRich ? richCards : basicCards"
      :key="card.key"
      :label="card.label"
      :info="card.info"
      :tint="card.tint"
      :icon="ICONS[card.icon]"
      :num="card.num"
      :unit="card.unit"
      :rows="card.rows"
      :delta="card.delta"
    />
  </div>
</template>

<style scoped>
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }
  .kpi-grid--rich {
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  }
</style>
