// 42 namunasi: ta'tillar grafigidagi qatorlar (ismlar o'ylab topilgan, «bugun» — 30.12.2026).
import { REASONS as CAUSES } from '../extend/data.js'

// MK 229: beshta sabab va kech xabar berilgan holat.
export const REASONS = [
  ...CAUSES,
  { value: 'notice', label: "Ta'til haqida 15 kun oldin xabar berilmagan", text: 'ta’til boshlanishi haqida belgilangan muddatda xabardor qilinmaganligi', articles: [228] }
]

// used — shu davrdan buyruq bilan berilgan kunlar.
const plan = (id, month, all_days, more = {}) => ({ id, year: 2027, month, all_days, period_from: '2026-08-01', period_to: '2027-08-01', ...more })
export const WORKERS = [
  { id: 1, name: 'Namunayev Alisher Valiyevich', post: 'Muhandis', sex: 'm', note: 'kasallik',
    plans: [plan(11, '2027-01', 21)], fill: { reason: 'sick', doc: 'AB 1204567', month: '2027-03' } },
  { id: 2, name: 'Sinovova Dilnoza Karimovna', post: 'Bosh mutaxassis', sex: 'f', note: "homiladorlik va tug'ish ta'tili, keyingi ish yiliga o'tadi",
    plans: [plan(21, '2027-02', 24)], fill: { reason: 'maternity', doc: 'AB 1206120', month: '2027-09' } },
  { id: 3, name: "Testov Jasur Baxtiyor o'g'li", post: 'Chilangar', sex: 'm', note: '15 kun oldin xabar berilmagan',
    plans: [plan(31, '2027-01', 21)], fill: { reason: 'notice', month: '2027-02' } },
  { id: 4, name: 'Misolov Karim Olimovich', post: 'Texnik', sex: 'm', note: 'ikki davri bor, biridan 14 kun berilgan',
    plans: [
      plan(41, '2027-03', 24, { used: 14, order: { number: '312-T' }, period_from: '2025-08-01', period_to: '2026-08-01' }),
      plan(42, '2027-06', 21)
    ],
    fill: { plan: 42, reason: 'study', doc: '118', month: '2027-07' } },
  { id: 5, name: 'Farzandov Sardor Alisherovich', post: 'Texnolog', sex: 'm', note: "4 kun ijtimoiy, keyingi ish yiliga suriladi",
    plans: [plan(51, '2027-01', 28, { social: 4, period_from: '2026-04-01', period_to: '2027-04-01' })],
    fill: { reason: 'sick', doc: 'AB 1205002', month: '2027-04' } },
  { id: 8, name: 'Bolalarova Nigora Rustamovna', post: 'Iqtisodchi', sex: 'f', note: '4 kun ijtimoiy, shu ish yili ichida suriladi',
    plans: [plan(81, '2027-01', 28, { social: 4 })], fill: { reason: 'duty', doc: '27', month: '2027-05' } },
  { id: 9, name: 'Oyo‘rtayev Jamol Anvarovich', post: 'Elektromexanik', sex: 'm', note: '4 kun ijtimoiy, ish yili yangi oy o‘rtasida tugaydi',
    plans: [plan(91, '2027-01', 28, { social: 4, period_from: '2026-04-15', period_to: '2027-04-15' })],
    fill: { reason: 'sick', doc: 'AB 1207345', month: '2027-04' } },
  { id: 11, name: 'Eskiyev Ravshan Qodirovich', post: 'Slesar', sex: 'm', note: "ish yili ancha oldin tugagan",
    plans: [plan(111, '2027-05', 25, { social: 4, period_from: '2024-04-01', period_to: '2025-04-01' })],
    fill: { reason: 'duty', doc: '31', month: '2027-08' } },
  { id: 6, name: 'Safarov Umid Tohirovich', post: 'Muhandis', sex: 'm', note: "ta'til buyrug'i chiqqan",
    plans: [plan(61, '2027-01', 21, { used: 21, order: { number: '446-T' } })] },
  { id: 10, name: 'Loyihayev Anvar Botirovich', post: 'Payvandchi', sex: 'm', note: 'grafik tasdiqlanmagan',
    plans: [plan(1010, '2027-03', 21, { draft: true })] },
  { id: 7, name: 'Ishchiyev Botir Rustamovich', post: 'Haydovchi', sex: 'm', note: "grafikda oy yo'q", plans: [] }
]
// 30 talik chegarani sinash uchun qo'shimcha xodimlar.
for (let i = 1; i <= 24; i++) {
  WORKERS.push({
    id: 100 + i, name: `Namunaviy Xodim ${String(i).padStart(2, '0')}`, post: 'Montyor', sex: 'm', note: 'oddiy holat',
    plans: [plan(1000 + i, '2027-01', 21)],
    fill: { reason: 'sick', doc: `AB 13${String(i).padStart(5, '0')}`, month: `2027-0${2 + (i % 5)}` }
  })
}
