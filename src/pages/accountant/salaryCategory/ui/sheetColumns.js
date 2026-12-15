// Ish haqi fondi jadvali ustunlari — ikkala tab (oy / korxona kesimi) shu bitta ro'yxatdan chiziladi.
// Har kichik guruh (`sub`) = 2 ta ustun: `<prefix>_worker_count` va `<prefix>_salary_fund`.
// `label: null` — guruhning o'zi bitta kichik guruh (sarlavha 2 qatorni egallaydi).
// Tartib tahrirlash formasidagi bilan bir xil (ilgari korxona tabida «Boshqa ishlar» ustunlari
// sarlavhaga mos kelmasdi).
export const SHEET_GROUPS = [
  { key: 'all', label: 'salaryCategory.label.all', subs: [{ prefix: 'result', label: null }] },
  {
    key: 'external',
    label: 'salaryCategory.label.external',
    subs: [{ prefix: 'external', label: null }]
  },
  {
    key: 'capital',
    label: 'salaryCategory.label.capital',
    subs: [
      { prefix: 'capital_society', label: 'salaryCategory.label.forOrganization' },
      { prefix: 'capital_own_use', label: 'salaryCategory.label.forOwn' },
      { prefix: 'capital_foreign_company', label: 'salaryCategory.label.forForeign' }
    ]
  },
  {
    key: 'construction',
    label: 'salaryCategory.label.construction',
    subs: [
      { prefix: 'construction_society', label: 'salaryCategory.label.forOrganization' },
      { prefix: 'construction_own_use', label: 'salaryCategory.label.forOwn' },
      { prefix: 'construction_foreign_company', label: 'salaryCategory.label.forForeign' }
    ]
  },
  {
    key: 'other',
    label: 'salaryCategory.label.other',
    subs: [
      { prefix: 'other_own_use', label: 'salaryCategory.label.forLogistic' },
      { prefix: 'other_foreign_company', label: 'salaryCategory.label.forForeign' },
      { prefix: 'other_society', label: 'salaryCategory.label.forOther' }
    ]
  },
  {
    key: 'fromIt',
    label: 'salaryCategory.label.fromIt',
    subs: [
      { prefix: 'temporary_contract', label: 'salaryCategory.label.fixed-term' },
      { prefix: 'civil_contract', label: 'salaryCategory.label.contract' },
      { prefix: 'freelancer', label: 'salaryCategory.label.Housekeeper' }
    ]
  }
]

// Barg ustunlar (chapdan o'ngga): { key, kind: 'workers' | 'fund', group, sub }
export const SHEET_COLUMNS = SHEET_GROUPS.flatMap((group) =>
  group.subs.flatMap((sub) => [
    { key: `${sub.prefix}_worker_count`, kind: 'workers', group, sub },
    { key: `${sub.prefix}_salary_fund`, kind: 'fund', group, sub }
  ])
)

// API qiymatlarni turlicha yuboradi: «17 935 062.00», «1,320», «0». Hammasi bitta ko'rinishga
// keltiriladi: minglar bo'sh joy bilan, kasr qismi API'dagidek nuqta bilan (1 320 · 17 935 062.00).
// Bo'sh qiymat bo'sh qoladi (jadvalda «—» qo'yilmaydi).
const toNumber = (value) => {
  if (value === null || value === undefined || value === '') return null
  const raw = String(value).replace(/[\s\u00a0,]/g, '')
  const n = Number(raw)
  return Number.isFinite(n) ? { n, decimals: (raw.split('.')[1] || '').length } : null
}

export const formatCell = (value) => {
  if (value === null || value === undefined || value === '') return ''
  const parsed = toNumber(value)
  if (!parsed) return String(value)
  const [int, frac] = Math.abs(parsed.n).toFixed(parsed.decimals).split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${parsed.n < 0 ? '-' : ''}${grouped}${frac ? '.' + frac : ''}`
}

export const isZero = (value) => toNumber(value)?.n === 0
