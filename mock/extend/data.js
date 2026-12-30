// 43 namunasi: har xodimda boshqa holat (ismlar o'ylab topilgan, «bugun» — 30.12.2026).
// Qo'shimcha dam olish kuni ta'til kuniga kiradi, bayram kirmaydi.
export const EXTRA_OFF = ['2026-12-31', '2027-03-22']
export const HOLIDAYS = { '2027-01-01': 'Yangi yil', '2027-03-08': 'Xotin-qizlar kuni', '2027-03-21': "Navro'z bayrami" }

// Asoslar MK 229 birinchi qismidan; doc — so'raladigan hujjat nomi.
export const REASONS = [
  { value: 'sick', label: 'Vaqtincha mehnatga qobiliyatsizlik', period: 'Kasallik davri', doc: 'Kasallik varaqasi raqami', text: 'vaqtincha mehnatga qobiliyatsiz bo‘lganligi', basis: 'mehnatga qobiliyatsizlik varaqasi' },
  { value: 'maternity', label: "Homiladorlik va tug'ish ta'tili boshlanishi", period: "Homiladorlik va tug'ish ta'tili", doc: 'Tibbiy hujjat raqami', text: 'homiladorlik va tug‘ish ta’tilida bo‘lishi', basis: 'mehnatga qobiliyatsizlik varaqasi', sex: 'f' },
  { value: 'study', label: "O'quv ta'tiliga to'g'ri kelishi", period: "O'quv ta'tili davri", doc: 'Chaqiruv xati raqami', text: 'o‘quv ta’tilida bo‘lishi', basis: 'o‘quv yurtining chaqiruv xati' },
  { value: 'duty', label: 'Davlat yoki jamoat majburiyatini bajarish', period: 'Majburiyat davri', doc: 'Chaqiruv hujjati raqami', text: 'davlat yoki jamoat majburiyatini bajarishi', basis: 'chaqiruv hujjati' },
  { value: 'agreement', label: "Jamoa shartnomasidagi boshqa hol", period: 'Sabab davri', doc: 'Shartnoma bandi', text: 'jamoa shartnomasida nazarda tutilgan holat yuzaga kelganligi', basis: 'jamoa shartnomasi' }
]

const order = (number, date) => ({ number, date })
// fill — «Namuna» tugmasi to'ldiradigan qiymatlar; next — keyingi tasdiqlangan ta'til.
export const WORKERS = [
  { id: 1, name: 'Namunayev Alisher Valiyevich', post: 'Muhandis', sex: 'm', note: "kasallik ta'til ichida tugagan",
    leaves: [{ id: 11, from: '2026-12-07', to: '2026-12-30', all_day: 24, period_from: '2026-05-01', period_to: '2027-05-01', order: order('412-T', '2026-12-01') }],
    fill: { reason: 'sick', from: '2026-12-14', to: '2026-12-18', doc: 'AB 1204567' } },
  { id: 2, name: 'Sinovova Dilnoza Karimovna', post: 'Bosh mutaxassis', sex: 'f', note: "kasallik ta'tildan keyin ham davom etgan",
    leaves: [{ id: 21, from: '2026-12-07', to: '2026-12-27', all_day: 21, period_from: '2026-06-01', period_to: '2027-06-01', order: order('430-T', '2026-12-01') }],
    fill: { reason: 'sick', from: '2026-12-24', to: '2026-12-29', doc: 'AB 1204981' } },
  { id: 3, name: "Testov Jasur Baxtiyor o'g'li", post: 'Chilangar', sex: 'm', note: "kasallik ta'tildan oldin boshlangan",
    leaves: [{ id: 31, from: '2026-12-14', to: '2027-01-04', all_day: 21, period_from: '2026-02-01', period_to: '2027-02-01', order: order('405-T', '2026-12-04') }],
    fill: { reason: 'sick', from: '2026-12-10', to: '2026-12-17', doc: 'AB 1203310' } },
  { id: 4, name: 'Misolov Karim Olimovich', post: 'Texnik', sex: 'm', note: "ikki ta'tili bor",
    leaves: [
      { id: 42, from: '2026-12-21', to: '2027-01-04', all_day: 14, period_from: '2026-03-01', period_to: '2027-03-01', order: order('441-T', '2026-12-15') },
      { id: 41, from: '2026-11-02', to: '2026-11-15', all_day: 14, period_from: '2025-03-01', period_to: '2026-03-01', order: order('355-T', '2026-10-27') }
    ],
    fill: { leave: 41, reason: 'duty', from: '2026-11-09', to: '2026-11-11', doc: '77' } },
  { id: 5, name: 'Farzandov Sardor Alisherovich', post: 'Texnolog', sex: 'm', note: "ijtimoiy ta'til kunlari bor",
    leaves: [{ id: 51, from: '2026-12-08', to: '2027-01-05', all_day: 28, social: 4, period_from: '2026-05-01', period_to: '2027-05-01', order: order('401-T', '2026-12-02') }],
    fill: { reason: 'sick', from: '2026-12-21', to: '2026-12-25', doc: 'AB 1205002' } },
  { id: 6, name: 'Boshlov Anvar Sobirovich', post: 'Elektrik', sex: 'm', note: "keyingi ta'tiliga to'g'ri kelib qoladi",
    leaves: [{ id: 61, from: '2026-12-14', to: '2026-12-27', all_day: 14, period_from: '2026-05-01', period_to: '2027-05-01', order: order('431-T', '2026-12-08') }],
    next: { from: '2027-01-04', to: '2027-01-13', number: '446-T' },
    fill: { reason: 'study', from: '2026-12-16', to: '2026-12-27', doc: '118' } },
  { id: 8, name: 'Safarov Umid Tohirovich', post: 'Muhandis', sex: 'm', note: "xizmat safariga to'g'ri kelib qoladi",
    leaves: [{ id: 81, from: '2026-12-10', to: '2026-12-23', all_day: 14, period_from: '2026-05-01', period_to: '2027-05-01', order: order('428-T', '2026-12-04') }],
    next: { from: '2026-12-28', to: '2026-12-30', number: '97-X', trip: true },
    fill: { reason: 'sick', from: '2026-12-14', to: '2026-12-18', doc: 'AB 1204400' } },
  { id: 7, name: 'Ishchiyev Botir Rustamovich', post: 'Haydovchi', sex: 'm', note: "ta'tili yo'q", leaves: [] }
]
