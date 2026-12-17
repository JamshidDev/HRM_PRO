// «BS ta'til limiti» — karta va «Ko'rish» oynasi uchun umumiy hisoblar (DAS-21175).

// Limitga yaqin zona boshlanishi (61–89 kun).
export const NEAR_FROM = 61

// Rang zonasi: 0–60 yashil, 61–89 to'q sariq, limit va undan ko'pi qizil.
export const unpaidZone = (days, limit) => (days >= limit ? 'over' : days >= NEAR_FROM ? 'near' : 'ok')

export const unpaidPercent = (days, limit) => Math.min(100, Math.round((days / limit) * 100))

export const unpaidOverBy = (days, limit) => Math.max(0, days - limit)

// Backend `full_name` ni bitta satr beradi: «Familiya Ism Otasining ismi (qizi/o'g'li)».
// UIUser alohida qismlarni kutadi — birinchi so'z familiya, ikkinchisi ism, qolgani otasining ismi.
export const splitFullName = (fullName) => {
  const [lastName = '', firstName = '', ...rest] = (fullName || '').trim().split(/\s+/)
  return { lastName, firstName, middleName: rest.join(' ') }
}
