import { defineStore } from 'pinia'
import router from '@/router/index.js'
import { AppPaths, useAppSetting } from '@/utils/index.js'
import { customTheme } from '@/assets/theme/theme.js'
import i18n from '@/i18n/index.js'
import updateLocale from 'dayjs/plugin/updateLocale'
import dayjs from 'dayjs'
import { getActivePinia } from 'pinia'
import { useAccountStore } from '@/store/modules/app/accountStore.js'
import { findAppFont, fontStack, loadAppFont } from '@/utils/appFonts.js'
import { SEASONAL_MODES, seasonForSidebarTheme } from '@/utils/seasonalThemes.js'

dayjs.extend(updateLocale)
dayjs.updateLocale('uz', {
  months: [
    'Yanvar',
    'Fevral',
    'Mart',
    'Aprel',
    'May',
    'Iyun',
    'Iyul',
    'Avgust',
    'Sentabr',
    'Oktabr',
    'Noyabr',
    'Dekabr'
  ],
  monthsShort: [
    'Yanvar',
    'Fevral',
    'Mart',
    'Aprel',
    'May',
    'Iyun',
    'Iyul',
    'Avgust',
    'Sentabr',
    'Oktabr',
    'Noyabr',
    'Dekabr'
  ],
  weekdays: ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
  weekdaysShort: ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan']
})

const prefersDarkMedia = window.matchMedia('(prefers-color-scheme: dark)')
const systemPrefersDark = () => prefersDarkMedia.matches

export const useAppStore = defineStore('appStore', {
  state: () => ({
    appConfig: {
      signatureLogin: true
    },
    mapLocation: {
      center: [69.240562, 41.311081],
      zoom: 12
    },
    mapMarker: [
      {
        coords: [69.240562, 41.311081],
        name: 'Tashkent'
      }
    ],
    theme: customTheme(),
    themeMode: 'system',
    sidebarTheme: useAppSetting.defaultSidebarTheme,
    // Mavsumiy bezaklar rejimlari { new_year: 'on' | 'off' } — admin «Mavsumiy bezaklar» sahifasida
    // yoqadi / o'chiradi (GET /v1/seasonal-themes). Kalit yo'q = 'off'. Sana yo'q — o'chirilguncha turadi.
    seasonalModes: {},
    seasonalLoading: false,
    seasonalSavingKey: null,
    uiStyle: useAppSetting.defaultUiStyle,
    soundEnabled: true,
    screenFilter: useAppSetting.defaultScreenFilter,
    fontScale: useAppSetting.defaultFontScale,
    fontFamily: useAppSetting.defaultFontFamily,
    profileSettingsVisible: false,
    skipReset: true,
    wrongPinsLoading: false,
    hasTeleportedContent: false
  }),

  actions: {
    _downloadWrongWorkerPins() {
      this.wrongPinsLoading = true
      $ApiService.logService
        ._wrongWorkerPins()
        .then((res) => {
          const blob = new Blob([res.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `wrong-worker-pins-${dayjs().format('YYYY-MM-DD')}.xlsx`
          link.click()
          window.URL.revokeObjectURL(url)
          window.$message?.success(i18n.global.t('homePage.downloaded'))
        })
        .catch(() => {
          window.$message?.error(i18n.global.t('homePage.downloadFailed'))
        })
        .finally(() => {
          this.wrongPinsLoading = false
        })
    },
    _logOutApp() {
      localStorage.removeItem('telegramPopup')
      localStorage.removeItem(useAppSetting.tokenKey)
      // Keyingi foydalanuvchiga oldingi akkaunt holati qolmasin.
      ;[
        useAppSetting.accountUserId,
        useAppSetting.accountRoleScopeKey,
        useAppSetting.mustChangeKey,
        useAppSetting.lastActivityKey,
        useAppSetting.aiSavedKey,
        'permOverride',
        'secretKey'
      ].forEach((k) => localStorage.removeItem(k))
      sessionStorage.clear()
      // accountStore'da `skipReset: true` — quyidagi reset() uni chetlab o'tadi,
      // shuning uchun ruxsatlar aniq tozalanadi (aks holda keyingi foydalanuvchiga sizadi).
      useAccountStore().clearPermissions()
      router?.push(AppPaths.Login)
      getActivePinia().reset()
    },

    applyTheme() {
      const resolved =
        this.themeMode === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : this.themeMode
      const html = document.documentElement
      html.setAttribute('data-theme', resolved)
      this.theme = customTheme()
    },
    setThemeMode(mode) {
      this.themeMode = mode
      localStorage.setItem(useAppSetting.themeKey, mode)
      this.applyTheme()
    },

    applySidebarTheme() {
      document.documentElement.setAttribute('data-sidebar-theme', this.sidebarTheme)
    },
    setSidebarTheme(theme) {
      this.sidebarTheme = theme
      localStorage.setItem(useAppSetting.sidebarThemeKey, theme)
      this.applySidebarTheme()
    },
    // «Dizayn uslubi»: data-ui-style atributi CSS tokenlarini almashtiradi, naive tema qayta hisoblanadi.
    applyUiStyle() {
      document.documentElement.setAttribute('data-ui-style', this.uiStyle)
      this.theme = customTheme()
    },
    setUiStyle(style) {
      this.uiStyle = style
      localStorage.setItem(useAppSetting.uiStyleKey, style)
      this.applyUiStyle()
    },
    setSoundEnabled(value) {
      this.soundEnabled = value
      localStorage.setItem(useAppSetting.soundEnabledKey, value ? '1' : '0')
    },

    applyScreenFilter() {
      const filterClasses = { grayscale: 'bwMode', 'low-brightness': 'lowMode', 'high-brightness': 'highMode' }
      const html = document.documentElement
      html.classList.remove('bwMode', 'lowMode', 'highMode')
      const cls = filterClasses[this.screenFilter]
      if (cls) html.classList.add(cls)
    },
    setScreenFilter(value) {
      this.screenFilter = value
      localStorage.setItem(useAppSetting.screenFilterKey, value)
      this.applyScreenFilter()
    },

    applyFontScale() {
      document.documentElement.style.fontSize = `${100 + this.fontScale / 2}%`
    },
    setFontScale(value) {
      this.fontScale = value
      localStorage.setItem(useAppSetting.fontScaleKey, value)
      this.applyFontScale()
    },

    // Tanlangan shrift `--app-font` orqali butun ilovaga beriladi (overwrite.scss)
    applyFontFamily() {
      const font = findAppFont(this.fontFamily)
      const html = document.documentElement
      if (font.family) {
        loadAppFont(font)
        html.style.setProperty('--app-font', fontStack(font))
      } else {
        html.style.removeProperty('--app-font')
      }
    },
    setFontFamily(key) {
      this.fontFamily = findAppFont(key).key
      localStorage.setItem(useAppSetting.fontFamilyKey, this.fontFamily)
      this.applyFontFamily()
    },

    resetProfileSettings() {
      this.setScreenFilter(useAppSetting.defaultScreenFilter)
      this.setFontScale(useAppSetting.defaultFontScale)
      this.setFontFamily(useAppSetting.defaultFontFamily)
      this.setSidebarTheme(useAppSetting.defaultSidebarTheme)
      this.setUiStyle(useAppSetting.defaultUiStyle)
    },

    openProfileSettings() {
      this.profileSettingsVisible = true
    },

    // Mavsumiy bezaklar rejimlari (ochiq endpoint, login sahifasida ham). Xato / API yo'q — hammasi 'off'
    _loadSeasonalThemes() {
      this.seasonalLoading = true
      return $ApiService.seasonalThemeService
        ._index()
        .then((res) => {
          const list = Array.isArray(res.data?.data) ? res.data.data : []
          const modes = {}
          list.forEach((item) => {
            if (item?.key && SEASONAL_MODES.includes(item.mode)) modes[item.key] = item.mode
          })
          this.seasonalModes = modes
          this._checkSeasonalSidebarTheme()
        })
        .catch(() => {})
        .finally(() => {
          this.seasonalLoading = false
        })
    },
    // Admin sahifasidan mavzuni yoqish / o'chirish: 'on' | 'off'
    _saveSeasonalTheme(key, mode) {
      this.seasonalSavingKey = key
      return $ApiService.seasonalThemeService
        ._update({ key, data: { mode } })
        .then(() => {
          this.seasonalModes = { ...this.seasonalModes, [key]: mode }
          this._checkSeasonalSidebarTheme()
        })
        .finally(() => {
          this.seasonalSavingKey = null
        })
    },
    // Mavzu o'chgan bo'lsa, saqlanib qolgan bayramona sidebar mavzusi odatiy mavzuga qaytariladi
    _checkSeasonalSidebarTheme() {
      const season = seasonForSidebarTheme(this.sidebarTheme)
      if (season && !this.seasonalOn(season)) {
        this.setSidebarTheme(useAppSetting.defaultSidebarTheme)
      }
    },

    initApp() {
      const savedMode = localStorage.getItem(useAppSetting.themeKey) || 'system'
      i18n.global.locale =
        localStorage.getItem(useAppSetting.languageKey) || useAppSetting.defaultLanguage

      this.themeMode = savedMode
      this.applyTheme()

      this.sidebarTheme =
        localStorage.getItem(useAppSetting.sidebarThemeKey) || useAppSetting.defaultSidebarTheme
      this.applySidebarTheme()
      // Bayramona mavzu tekshiruvi faqat server javobidan keyin (_loadSeasonalThemes ichida): oldin tekshirilsa,
      // rejimlar hali bo'sh (= o'chiq) bo'lib, «Yangi yil» mavzusini tanlagan foydalanuvchi har yangilashda uni yo'qotardi
      this._loadSeasonalThemes()

      this.uiStyle = localStorage.getItem(useAppSetting.uiStyleKey) || useAppSetting.defaultUiStyle
      this.applyUiStyle()

      this.soundEnabled = localStorage.getItem(useAppSetting.soundEnabledKey) !== '0'

      this.screenFilter =
        localStorage.getItem(useAppSetting.screenFilterKey) || useAppSetting.defaultScreenFilter
      this.applyScreenFilter()

      this.fontScale =
        parseInt(localStorage.getItem(useAppSetting.fontScaleKey), 10) ||
        useAppSetting.defaultFontScale
      this.applyFontScale()

      this.fontFamily = findAppFont(localStorage.getItem(useAppSetting.fontFamilyKey)).key
      this.applyFontFamily()

      prefersDarkMedia.addEventListener('change', () => {
        if (this.themeMode === 'system') {
          this.applyTheme()
        }
      })

      dayjs.locale(i18n.global.locale)
    }
  },

  getters: {
    isDark: (state) =>
      state.themeMode === 'system' ? systemPrefersDark() : state.themeMode === 'dark',
    // Mavsumiy mavzu yoqilganmi — admin yoqqan bo'lsa (kalit yo'q → o'chiq)
    seasonalOn: (state) => (key) => state.seasonalModes[key] === 'on',
    // Yangi yil bezaklari (login qori, Sozlamalardagi «Yangi yil» sidebar mavzusi)
    newYearOn() {
      return this.seasonalOn('new_year')
    }
  }
})
