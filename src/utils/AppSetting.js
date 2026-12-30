// Til tanlovidan olib tashlangan tillar: «Ўзб» (kirill, `uz_kr`) va eski lotin «O'zb» (`uz`).
// Ularni tanlagan foydalanuvchi yangi alifboga (`uz_new`) o'tkaziladi. Shu fayl tilni o'qiydigan
// har bir moduldan oldin yuklanadi, shuning uchun almashtirish shu yerda (DAS-21013).
// `uz.json` manba bo'lib qoladi: `uz_new` undan yasaladi.
const REMOVED_LANGS = ['uz', 'uz_kr']
const LANGUAGE_KEY = 'app-language'
if (REMOVED_LANGS.includes(localStorage.getItem(LANGUAGE_KEY))) {
  localStorage.setItem(LANGUAGE_KEY, 'uz_new')
}

export const useAppSetting = {
  defaultLanguage: 'uz_new',
  languageKey: LANGUAGE_KEY,
  themeKey: 'app-theme',
  defaultThemeKey: 'light',
  tokenKey: 'app-token',
  // Oxirgi muvaffaqiyatli so'rov: `<token id>|<vaqt>` (features/sessionEnded).
  lastActivityKey: 'app-last-activity',
  // AI chatda saqlangan savollar: `{ token: <token id>, items: [] }`, faqat shu seans uchun.
  aiSavedKey: 'ai-saved-questions',
  accountUserId: 'account-user-id',
  telegramPopup: 'telegramPopup',
  yearReviewInviteKey: 'year-review-2026-invite',
  noAvailableImage: '/no-picture.png',
  appLogoUrl: '/main-logo.svg',
  datePicketFormat: 'dd.MM.yyyy',
  timePicketFormat: 'dd.MM.yyyy hh:mm',
  signatureUseType: {
    idCard: 'idcard',
    pfx: 'pfx'
  },
  appPermission: 'appPermission',
  mustChangeKey: 'must-change-password',
  soundEnabledKey: 'app-sound-enabled',
  // Brauzer qurilma id — push shu qatorga bog'lanadi (login + logout header'i).
  deviceUuidKey: 'app-device-uuid',
  // Ruxsat bir marta so'raladi; token o'zgarmasa qayta yuborilmaydi.
  pushAskedKey: 'app-push-asked',
  pushTokenKey: 'app-push-token',
  sidebarThemeKey: 'app-sidebar-theme',
  uiStyleKey: 'app-ui-style',
  defaultUiStyle: 'default',
  // Joriy (rol + tashkilot) juftligi — `accountStore._index()` yozadi, chiqishda
  // o'chiriladi. Sidebar sozlamalari shu bo'yicha ajratiladi: bitta foydalanuvchi
  // ikki rol bilan ishlaganda menyu tartibi aralashib ketmasin.
  accountRoleScopeKey: 'account-role-scope',
  // Sidebar menyusidagi pin/tartib sozlamalari. Foydalanuvchi id'si va rol
  // scope'i bilan qo'shilib to'liq kalit yasaladi:
  // `app-sidebar-menu:<userId>:<roleId>-<orgId>`.
  sidebarMenuPrefsKey: 'app-sidebar-menu',
  defaultSidebarTheme: 'mint',
  screenFilterKey: 'app-screen-filter',
  defaultScreenFilter: 'none',
  fontScaleKey: 'app-font-scale',
  defaultFontScale: 0,
  fontFamilyKey: 'app-font-family',
  defaultFontFamily: 'system',
  // Login sahifasi hero panelidagi mavsumiy dekoratsiya.
  // Build vaqtida VITE_SEASON orqali qo'lda belgilanadi (admin tahrirlab, qayta deploy qiladi;
  // sana asosida avtomatik hisoblanmaydi). Ruxsat etilgan qiymatlar: spring | summer | autumn | winter | null.
  loginSeason: ['spring', 'summer', 'autumn', 'winter'].includes(import.meta.env.VITE_SEASON)
    ? import.meta.env.VITE_SEASON
    : null
}

/**
 * Backend'ga yuboriladigan til kodi.
 * `uz_new` (takomillashtirilayotgan lotin alifbosi) va `kaa` (qoraqalpoqcha) faqat frontend
 * tarjimasi — backend ularni bilmaydi, shuning uchun o'zbekcha (`uz`) so'raladi.
 */
const FRONTEND_ONLY_LANGS = ['uz_new', 'kaa']
export const backendLanguage = (lang) => (FRONTEND_ONLY_LANGS.includes(lang) ? 'uz' : lang)

/**
 * Parolni tiklash Telegram boti.
 *
 * Ikki joyda kerak: login sahifasidagi tiklash formasi (`loginnew/ui/ResetForm.vue`)
 * va parol muddati o'tganda chiqadigan ogohlantirishlar (bosh sahifa + profil).
 * Ilgari manzil faqat `ResetForm.vue` ichida qattiq yozilgan edi.
 *
 * `?start=reset` — Telegram deep-link: bot ochilganda "START" darhol yuboriladi.
 */
const isProdMode = import.meta.env.MODE === 'production'

export const resetBotHandle = isProdMode ? '@hrmpro_robot' : '@dev_hrm_pro_robot'
export const resetBotUrl = isProdMode
  ? 'https://t.me/hrmpro_robot?start=reset'
  : 'https://t.me/dev_hrm_pro_robot?start=reset'
