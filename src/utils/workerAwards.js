// Xodimning davlat va soha mukofotlari → medal turi. Pul mukofoti, faxriy yorliq, sovg'a kabilar medal emas.
import icons from '@/assets/icons'
import { RECORD_STATUS, normalizeStatus } from '@/pages/hrm/_shared/recordStatus.js'

// Tartib = darajasi: birinchi turgani ro'yxatda (avatar ustida) ko'rinadi.
const KINDS = ['hero', 'order', 'title', 'medal', 'railway', 'badge']

const KIND_ICONS = {
  hero: icons.figAwardHero,
  order: icons.figAwardOrder,
  title: icons.figAwardTitle,
  medal: icons.figAwardMedal,
  railway: icons.figAwardRailway,
  badge: icons.figAwardBadge
}

// Haqiqiy mukofot rasmlari (manba va litsenziya: assets/images/awards/CREDITS.txt).
// `<nom>.webp` = lentasi bilan to'liq, `<nom>Disc.webp` = faqat medalning o'zi (kichik belgi uchun),
// `<nom>Back.webp` = orqa tomoni (bo'lsa medal aylanadi).
const files = import.meta.glob('@/assets/images/awards/*.webp', { eager: true, import: 'default' })
const images = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.webp', ''), url])
)

// CC BY-SA rasmlar: muallif foydalanuvchiga ko'rinishi shart.
const CREDIT = 'Rasm: Transoxsiana, CC BY-SA 4.0'

// [id, rasm nomi, qo'lda yozilgan nomdan tanish, muallif]. Rasmi yo'q mukofotda chizilgan `KIND_ICONS` chiqadi.
const AWARD_IMAGES = [
  [1, 'qahramon', /ozbekiston qahramoni/, CREDIT],
  [10, 'oliyDostlik', /oliy darajali \W*dostlik/],
  [11, 'mustaqillik', /mustaqillik\W* orden/],
  [14, 'amirTemur', /amir temur\W* orden/],
  [15, 'jaloliddinManguberdi', /jaloliddin manguberdi/],
  [16, 'buyukXizmatlari', /buyuk xizmatlari uchun/, CREDIT],
  [17, 'elYurtHurmati', /el-? ?yurt hurmati/],
  [18, 'fidokorona', /fidokorona xizmatlari uchun/],
  [19, 'mehnatShuhrati', /mehnat shu[hx]rati/],
  [20, 'soglomAvlod', /(^|[^i])i darajali \W*soglom avlod uchun/],
  [22, 'shonSharaf1', /(^|[^i])i darajali \W*shon-? ?sharaf/],
  [24, 'dostlik', /dostlik\W* o?rden/],
  [25, 'salomatlik1', /(^|[^i])i darajali \W*salomatlik/],
  [26, 'salomatlik2', /ii darajali \W*salomatlik/],
  [27, 'mardlik', /mardlik\W* orden/],
  [28, 'faxriyMurabbiy', /faxriy murabbiy/],
  [41, 'jasorat', /jasorat\W* medal/],
  [42, 'sodiqXizmatlari', /sodiq xizmatlari uchun/],
  [44, 'shuhrat', /shu[hx]rat\W* medal/],
  [45, 'soglomTurmush', /soglom turmush/],
  [104, 'faxriyTemiryolchi', /faxriy temir ?yol ?chi/]
]

// `GET /v1/hr/incentives/awards` dagi id'lar.
const kindById = (id) => {
  if (id === 1) return 'hero'
  if (id >= 10 && id <= 28) return 'order'
  if (id >= 40 && id <= 45) return 'medal'
  if (id >= 60 && id <= 94) return 'title'
  if (id === 104) return 'railway'
  return null
}

// Eski yozuvlarda mukofot nomi qo'lda yozilgan: turli apostroflar, «x/h», kirill.
const normalize = (name) =>
  String(name ?? '')
    .toLowerCase()
    .replace(/[ʻʼ‘’`´']/g, '')
    .replace(/\s+/g, ' ')

const NOT_MEDAL = /yorliq|yorliğ|ёрли|diplom|диплом|pul mukofot|пул мукофот/
const KIND_BY_NAME = [
  ['railway', /faxriy temir ?yol ?chi|фахрий темир ?й[ўу]л ?чи/],
  ['hero', /ozbekiston qahramoni|[ўу]збекистон қаҳрамони/],
  ['order', /o?rden|орден/],
  ['medal', /medal|медал|mard oglon/],
  ['badge', /nishon|нишон/],
  [
    'title',
    /respublikasi(da)? xizmat k[oо]rsatgan|xalq (artisti|baxshisi|yozuvchisi|rassomi|ustasi|shoiri|oqituvchisi|hofizi)|(sanat|fan) arbobi|ozbekiston iftixori/
  ]
]

const kindByName = (name) => {
  const text = normalize(name)
  if (!text || NOT_MEDAL.test(text)) return null
  return KIND_BY_NAME.find(([, re]) => re.test(text))?.[0] ?? null
}

/**
 * Mukofotlar ro'yxatidan faqat medallar, darajasi bo'yicha.
 * Element: `{ award_id?, gift | name, date?, status? }`; bekor qilingani tashlab yuboriladi.
 */
export const workerMedals = (items) =>
  (Array.isArray(items) ? items : [])
    .filter((v) => normalizeStatus(v.status) !== RECORD_STATUS.cancelled)
    .map((v) => {
      const name = v.gift || v.name || ''
      const id = Number(v.award_id)
      const kindFromId = kindById(id)
      const kind = kindFromId || kindByName(name)
      if (!kind) return null
      const [, image, , credit] =
        AWARD_IMAGES.find(([awardId, , re]) => (kindFromId ? awardId === id : re.test(normalize(name)))) || []
      return {
        kind,
        name,
        date: v.date || null,
        icon: KIND_ICONS[kind],
        image: images[image],
        disc: images[`${image}Disc`],
        back: images[`${image}Back`],
        credit
      }
    })
    .filter(Boolean)
    .sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind))
