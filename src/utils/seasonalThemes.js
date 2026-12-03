// Mavsumiy / bayramona bezaklar ro'yxati — admin «Mavsumiy bezaklar» sahifasi shu ro'yxatni ko'rsatadi.
// Yangi bayram yoki fasl qo'shish: shu yerga bitta obyekt + locale `seasonalThemesPage.themes.<key>` + o'z bezak
// komponentlari (`components/effects/`), ular `appStore.seasonalOn('<key>')` bo'yicha chiqadi.
//
// Har mavzu rejimi (backend saqlaydi): 'on' — yoqilgan, 'off' — o'chirilgan. Sana YO'Q: admin yoqsa,
// o'chirguncha turadi. Saqlanmagan kalit = 'off'.

export const SEASONAL_MODES = ['on', 'off']

// Bezak chiqadigan joylar (jadvaldagi «Qayerda» ustuni)
export const SEASONAL_PLACES = {
  login: 'login', // login sahifasi — hammaga darhol
  sidebar: 'sidebar' // Sozlamalarda sidebar mavzusi — har kim o'zi tanlaydi
}

export const SEASONAL_THEMES = [
  {
    key: 'new_year',
    icon: '🎄',
    places: [SEASONAL_PLACES.login, SEASONAL_PLACES.sidebar],
    // Faqat mavzu yoqilganda Sozlamalarda ko'rinadigan sidebar mavzulari
    sidebarThemes: ['newyear']
  }
]

export const findSeasonalTheme = (key) => SEASONAL_THEMES.find((th) => th.key === key) || null

// Sidebar mavzusi qaysi mavsumiy mavzuga tegishli (yo'q bo'lsa null)
export const seasonForSidebarTheme = (sidebarTheme) =>
  SEASONAL_THEMES.find((th) => th.sidebarThemes?.includes(sidebarTheme))?.key || null
