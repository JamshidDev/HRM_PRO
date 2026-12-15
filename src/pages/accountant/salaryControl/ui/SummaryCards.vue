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
  import InfoHint from './InfoHint.vue'

  const { t } = i18n.global
  const store = useSalaryControlStore()
  const money0 = (v) => Utils.formatNumberToMoney(Math.round(Number(v) || 0))

  // Dashboard kartasidagi kabi: to'ldirilgan 16px ikonka (fig to'plami), chip foni va rang.
  const VARIANTS = {
    blue: { tint: 'bg-fig-blue-100', color: '--fig-icon-brand' },
    indigo: { tint: 'bg-fig-indigo-100', color: '--fig-icon-indigo' },
    green: { tint: 'bg-fig-green-100', color: '--fig-icon-green' },
    amber: { tint: 'bg-fig-amber-100', color: '--fig-icon-amber' },
    red: { tint: 'bg-fig-red-100', color: '--fig-icon-red' },
    orange: { tint: 'bg-fig-orange-100', color: '--fig-icon-orange' }
  }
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
      { key: 'tot', tint: 'blue', icon: 'money', label: KPI.tot.label, info: KPI.tot.info, ...mlnParts(tot), rows: [['MHTF', mlnText(fot)], ['MHTFdan tashqari', mlnText(tot - fot)]] },
      { key: 'n', tint: 'indigo', icon: 'users', label: KPI.n.label, info: KPI.n.info, num: String(n), rows: [["To'liq oy ishlaganlar", String(nW)], ["Qolganlar (ta'til, qisman)", String(n - nW)]] },
      { key: 'avg', tint: 'green', icon: 'avg', label: KPI.avg.label, info: KPI.avg.info, ...mlnParts(n ? tot / n : 0), rows: [['Median', mlnText(med)], ['Eng yuqori', mlnText(maxTot)]] },
      { key: 'card', tint: 'amber', icon: 'card', label: KPI.card.label, info: KPI.card.info, ...mlnParts(card), rows: [["Daromad solig'i", mlnText(tax)], ['Boshqa ushlanmalar', mlnText(tot - card - tax)]] },
      { key: 'susp', tint: 'red', icon: 'warn', label: KPI.suspicious.label, info: KPI.suspicious.info, ...mlnParts(hiSum), rows: [['Belgilangan holatlar', String(F.length)], ['Xodimlar soni', String(hiPeople)]] }
    ]
  })

  // —— Yengil (korxonasiz) summary kartalari ——————————————————————————————
  const basicCards = computed(() => {
    const d = store.summary ?? {}
    return [
      { key: 'accrued', label: t('salaryControl.kpi.accrued'), num: money0(d.total_accrued), tint: 'blue', icon: 'money', info: KPI_BASIC.accrued },
      { key: 'employees', label: t('salaryControl.kpi.employees'), num: money0(d.employee_count), tint: 'indigo', icon: 'users', info: KPI_BASIC.employees },
      { key: 'net', label: t('salaryControl.kpi.net'), num: money0(d.total_net), tint: 'green', icon: 'card', info: KPI_BASIC.net },
      { key: 'deduction', label: t('salaryControl.kpi.deduction'), num: money0(d.total_deduction), tint: 'amber', icon: 'minus', info: KPI_BASIC.deduction },
      { key: 'orgs', label: t('salaryControl.kpi.orgs'), num: money0(d.org_count), tint: 'red', icon: 'building', info: KPI_BASIC.orgs }
    ]
  })
</script>

<template>
  <ScSkeleton v-if="store.summaryLoading && !hasRich" variant="kpi" :count="5" />

  <!-- Korxona tanlangan: boy 6 KPI; korxonasiz: yengil summary. Ko'rinish = `dashboard/ui/KpiCard.vue`. -->
  <div v-else class="kpi-grid" :class="{ 'kpi-grid--rich': hasRich }">
    <div
      v-for="card in hasRich ? richCards : basicCards"
      :key="card.key"
      class="relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl bg-fig-block shadow-card px-1 pt-1.5 pb-1"
    >
      <!-- o'ng yuqoridagi xira suv belgisi (dashboard: 64px ramka, rangli, pastga so'nadi) -->
      <span
        aria-hidden="true"
        class="kpi-mark pointer-events-none absolute top-2 right-2 flex h-20 w-20 items-center justify-center select-none"
        :style="{ color: `var(${VARIANTS[card.tint].color})` }"
      >
        <component :is="ICONS[card.icon]" class="h-[60px] w-[60px]" />
      </span>

      <div class="relative flex items-center gap-2 px-2">
        <span class="shrink-0 rounded-full p-1" :class="VARIANTS[card.tint].tint">
          <span class="flex h-5 w-5 items-center justify-center" :style="{ color: `var(${VARIANTS[card.tint].color})` }">
            <component :is="ICONS[card.icon]" class="h-5 w-5" />
          </span>
        </span>
        <p class="truncate text-[14px] leading-[18px] font-medium text-fig-text-tertiary">{{ card.label }}</p>
        <InfoHint :text="card.info" class="shrink-0" />
      </div>

      <p class="relative px-2 whitespace-nowrap">
        <span class="text-[20px] leading-[26px] font-semibold text-fig-text-primary tabular-nums">{{ card.num }}</span>
        <span v-if="card.unit" class="text-[12px] leading-4 text-fig-text-tertiary"> {{ card.unit }}</span>
      </p>

      <!-- `mt-auto`: qo'shni karta balandroq bo'lsa ham panel pastda qoladi -->
      <div v-if="card.rows" class="mt-auto flex flex-col gap-1.5 rounded-xl bg-fig-bg-secondary px-3 py-1.5">
        <div v-for="(r, i) in card.rows" :key="i" class="flex items-start justify-between gap-2">
          <p class="min-w-0 flex-1 text-[12px] leading-4 text-fig-text-tertiary">{{ r[0] }}</p>
          <p class="shrink-0 text-right text-[12px] leading-4 font-semibold whitespace-nowrap text-fig-text-primary">
            {{ r[1] }}
          </p>
        </div>
      </div>
    </div>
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
  /* Suv belgisi: dashboard'dagi kabi tepada 16% rang, pastga qarab butunlay yo'qoladi. */
  .kpi-mark {
    opacity: 0.16;
    mask-image: linear-gradient(to bottom, #000 0%, transparent 100%);
  }
</style>
