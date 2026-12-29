// Xodimning mukofotlari → medallar. Faqat rasmi tayyor (old, orqa, 3D) medallar chiqadi, qolgan mukofotlar
// rasmi qilinmaguncha hech qayerda ko'rsatilmaydi (28.12.2026).
//
// Yangi medal qo'shish:
// 1) `assets/images/awards/`: `<nom>.webp` (lentasi bilan), `<nom>Disc.webp` (kichik belgi), `<nom>Back.webp` (orqasi);
// 2) `assets/models/medals/<nom>.glb` (3D, ixtiyoriy);
// 3) pastdagi `AWARDS` ga bitta qator.
import { RECORD_STATUS, normalizeStatus } from '@/pages/hrm/_shared/recordStatus.js'

const byName = (files, ext) =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop().replace(ext, ''), url]))

const images = byName(import.meta.glob('@/assets/images/awards/*.webp', { eager: true, import: 'default' }), '.webp')
// Bu yerda faqat manzili olinadi, modelning o'zi (~1 MB) oyna ochilganda yuklanadi.
const models = byName(
  import.meta.glob('@/assets/models/medals/*.glb', { eager: true, query: '?url', import: 'default' }),
  '.glb'
)

// Tartib = darajasi: birinchi turgani oldin chiqadi.
// [`GET /v1/hr/incentives/awards` dagi id, rasm nomi, qo'lda yozilgan nomdan tanish (`normalize` dan keyin)]
const AWARDS = [
  [24, 'dostlik', /d[oў]stlik\W* o?rden|д[ўу]стлик[^а-я]* орден/],
  [44, 'shuhrat', /shu[hx]rat\W* medal|шу[ҳх]рат[^а-я]* медал/],
  [104, 'faxriyTemiryolchi', /faxriy temir ?yol ?chi|фахрий темир ?й[ўу]л ?чи/],
  // id'si hali noma'lum (null): faqat nomidan taniladi. Yubileyga berilgan pul yoki sovg'a medal emas.
  [null, 'konstitutsiya30', /^(?!.*(pul |sov[gğ]a|munosabat|пул |сов[ғг]а|муносабат)).*(konstitutsiya\D*30|конституция\D*30)/],
  [null, 'konstitutsiya25', /^(?!.*(pul |sov[gğ]a|munosabat|пул |сов[ғг]а|муносабат)).*(konstitutsiya\D*25|конституция\D*25)/],
  [null, 'sogliqniSaqlash', /so[gğ]li[qk]ni sa[qk]lash alochi|со[ғг]ли[қк]ни са[қк]лаш аъ?лочи/]
]
// Nomi o'xshash, lekin boshqa mukofot: «Oliy darajali “Do'stlik” ordeni», yorliq va diplomlar
const OTHER = /oliy darajali|олий даражали|yorli[qgğ]|ёрли|diplom|диплом/

// Eski yozuvlarda mukofot nomi qo'lda yozilgan: turli apostroflar, «x/h», kirill.
const normalize = (name) =>
  String(name ?? '')
    .toLowerCase()
    .replace(/[ʻʼ‘’`´']/g, '')
    .replace(/\s+/g, ' ')
    // Lotincha so'z ichiga adashib yozilgan kirillcha «о» («Dо‘stlik»)
    .replace(/([a-z])о|о(?=[a-z])/g, '$1o')

const findAward = (id, name) => {
  const byId = AWARDS.findIndex(([awardId]) => awardId === Number(id))
  if (byId >= 0) return byId
  const text = normalize(name)
  return OTHER.test(text) ? -1 : AWARDS.findIndex(([, , re]) => re.test(text))
}

/**
 * Mukofotlar ro'yxatidan rasmi tayyor medallar, darajasi bo'yicha.
 * Element: `{ award_id?, gift | name, date?, status? }`; bekor qilingani tashlab yuboriladi.
 */
export const workerMedals = (items) =>
  (Array.isArray(items) ? items : [])
    .filter((v) => normalizeStatus(v.status) !== RECORD_STATUS.cancelled)
    .map((v) => {
      const name = v.gift || v.name || ''
      const rank = findAward(v.award_id, name)
      const image = AWARDS[rank]?.[1]
      if (!images[image]) return null
      return {
        rank,
        name,
        date: v.date || null,
        image: images[image],
        disc: images[`${image}Disc`],
        back: images[`${image}Back`],
        model: models[image]
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.rank - b.rank)
