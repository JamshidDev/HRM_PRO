import { defineStore, getActivePinia } from 'pinia'
import i18n from '@/i18n/index.js'
import router from '@/router/index.js'
import { AppPaths, useAppSetting, appPermissions, setErrorReporterUser } from '@/utils/index.js'
import Utils from '@/utils/Utils.js'
import { useEimzoGateStore } from '@/features/eimzoGate/eimzoGateStore.js'
import { useSocketStore } from '@/store/modules/app/socketStore.js'
import { useDashboardStore } from '@/store/modules/hrm/dashboardStore.js'
import { runScopeReset } from '@/utils/scopeReset.js'

const { t } = i18n.global

// Jonli ulanishli store'lar: rol almashganda reset qilinsa socket yopilmay qoladi va qayta ochiladi.
const KEEP_ON_ROLE_CHANGE = new Set([
  'useSocketStore',
  'liveChatStore',
  'liveCallStore',
  'notificationStore'
])

/**
 * Joriy (rol + tashkilot) scope kaliti. Bitta foydalanuvchi bir nechta rol bilan
 * ishlashi mumkin (`_changeRole`), shuning uchun rolga bog'liq lokal sozlamalar
 * (sidebar pin/tartibi) shu qiymat bo'yicha ajratiladi.
 *
 * `role_id` yetarli emas: bir xil rol turli tashkilotda boshqa menyu demakdir,
 * shuning uchun `roleList` dagi kabi kompozit kalit ishlatiladi.
 */
const roleScopeOf = (data) => {
  const roleId = data?.role?.id
  const orgId = data?.organization?.id
  if (roleId == null && orgId == null) return 'norole'
  return `${roleId ?? 'none'}-${orgId ?? 'none'}`
}

/**
 * sessionStorage'dagi ruxsat ro'yxatini XAVFSIZ o'qiydi.
 *
 * Nega kerak: ilgari `_index()` `role?.permissions?.map(...)` natijasini to'g'ridan-to'g'ri
 * yozardi. Rol `null` bo'lsa bu `undefined` bo'lib, `JSON.stringify(undefined)` → `undefined`,
 * ya'ni storage'ga `"undefined"` SATRI tushardi. Keyingi `JSON.parse("undefined")` esa
 * exception tashlab, har bir permission tekshiruvini yiqitardi. Bunday "zaharlangan"
 * qiymat allaqachon tarqalgan build'lardan foydalanuvchilarda qolgan bo'lishi mumkin,
 * shuning uchun uni shu yerda tozalaymiz.
 */
/**
 * Parol siyosati. Ikkala raqam ham bir joyda: profildagi forma (`PasswordForm.vue`)
 * va bosh sahifadagi ogohlantirish (`PasswordExpiryAlert.vue`) shu yerga tayanadi.
 *   MAX  — parol amal qilish muddati (backend ham shu muddatdan keyin
 *          `/user/profile` javobida `must_change: true` qaytaradi);
 *   WARN — shuncha kundan oshgach bosh sahifada ogohlantirish chiqadi.
 */
export const PASSWORD_MAX_AGE_DAYS = 30
export const PASSWORD_WARN_AFTER_DAYS = 25

const readStoredPermissions = () => {
  try {
    const raw = sessionStorage.getItem(useAppSetting.appPermission)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    sessionStorage.removeItem(useAppSetting.appPermission)
    return []
  }
}

export const useAccountStore = defineStore('accountStore', {
  state: () => ({
    account: null,
    saveLoading: false,
    loading: false,
    // Loader ekranida nima bo'layotganini ko'rsatish uchun: 'boot' (hisob va
    // ruxsatlar yuklanishi) yoki 'logout'. Ilgari loader matnsiz edi va
    // foydalanuvchi nima kutayotganini bilmasdi.
    loadingKind: 'boot',
    activeTab: 1,
    tabs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    // Profil > Xavfsizlik: web kirish usullari (`/user/profile` javobidan).
    // Har element {enabled, editable}; hozircha faqat `password` tahrirlanadi.
    loginMethods: null,
    loginMethodLoading: null,
    payload: {
      password: null
    },
    orgPayload: {
      command_address: null,
      city_id: null,
      address: null
    },
    region_id: null,
    accountImage: null,
    organizationVisible: false,
    activeRole: null,
    roleLoading: false,
    roleList: [],
    // Sahifa yangilanganda bir marta hidratsiya qilinadi. Ilgari bu `[]` edi va har bir
    // `checkPermission` chaqiruvi sessionStorage'ni qayta o'qib parse qilardi.
    permissions: readStoredPermissions(),
    // Shu tab hayoti davomida profil (va u bilan ruxsatlar) serverdan olindimi.
    // Storage'dan hidratsiya buni `true` qilmaydi — har tab ochilishida bir marta
    // yangilanadi, aks holda admin rolni o'zgartirsa eski ruxsatlar qolib ketardi.
    permissionsLoaded: false,
    storageUpdate: 1,
    pn: appPermissions,
    skipReset: true,
    // Hisob/rol almashganda oshadi — PageContent sahifani qayta mount qiladi.
    scopeVersion: 0,
    districtList: [],
    districtLoading: false,
    orgLoading: false,
    notificationList: [],
    notifyLoading: false,
    unReadNotificationCount: 0,
    // Faol rol barcha korxonalarni qamraydi (global rol yoki «Global» biriktiruv).
    scopeGlobal: false,
    mustChangePassword: localStorage.getItem(useAppSetting.mustChangeKey) === '1',
    changePasswordLoading: false
  }),
  getters: {
    /**
     * Ruxsatlarning keshlangan Set'i. `permissions` o'zgarmaguncha qayta hisoblanmaydi.
     * Ilgari har tekshiruv sessionStorage.getItem + JSON.parse qilardi — sidebar'ning
     * bitta render'i ~600 elementli massivni yuzlab marta parse qilishga olib kelardi.
     */
    permissionSet: (state) => new Set(state.permissions),

    /** Aniq slug bo'yicha tekshiruv. Yon ta'sirsiz — template'da bemalol ishlatiladi. */
    checkPermission: (state) => (permission) => state.permissionSet.has(permission),

    /**
     * KO'RISH ruxsati: bare slug YOKI uning '-read' varianti.
     *
     * `navigations.js` tarixan bare slug saqlaydi (`hr-workers`), fine-grained
     * migratsiyadan keyin esa rollar `hr-workers-read` oladi. Ikkovini ham qamraymiz.
     * Bu qoida SIDEBAR va ROUTER uchun yagona manba — ilgari u ikki joyda takrorlanardi.
     *
     * Massiv berilsa — "kamida bittasi" qoidasi: tabli sahifa (masalan «Mas'ul
     * xodimlar») bitta tabga ruxsat bo'lsa ham ochiladi va menyuda ko'rinadi.
     */
    canView: (state) => (prefix) => {
      const one = (p) => state.checkPermission(p) || state.checkPermission(`${p}-read`)
      return Array.isArray(prefix) ? prefix.some(one) : one(prefix)
    },

    /** `canDo('hr-workers', 'write')` — slug'ni qo'lda yig'ish o'rniga. */
    canDo: (state) => (prefix, action) => state.checkPermission(`${prefix}-${action}`),

    /**
     * Amalni bajarishdan oldingi qo'riqchi: rad etilsa «Ruxsat berilmagan» modali chiqadi.
     * DIQQAT: yon ta'sirli — `v-if` / `computed` ichida ISHLATILMASIN, aks holda
     * har render'da modal chiqadi. Ko'rinish uchun `checkPermission`/`canView` ishlatiladi.
     */
    checkAction: (state) => (permission) => {
      if (!state.checkPermission(permission)) {
        $Alert({ type: 'forbidden' })
        return false
      }
      return true
    },
    /**
     * Parolning yoshi (kun). `/user/profile` TAYYOR son qaytaradi
     * (`password_changed_days`) — sana emas, shuning uchun bu yerda hech narsa
     * hisoblanmaydi. Maydon kelmasa `null`: bunday holda hisob KO'RSATILMAYDI,
     * faqat umumiy qoida qoladi (soxta raqam chiqarmaslik uchun).
     */
    passwordAgeDays: (state) => {
      const days = state.account?.password_changed_days
      return typeof days === 'number' && days >= 0 ? days : null
    },

    /** Muddat tugashiga qolgan kun; 0 yoki manfiy — muddat o'tgan. */
    passwordDaysLeft() {
      return this.passwordAgeDays == null ? null : PASSWORD_MAX_AGE_DAYS - this.passwordAgeDays
    },

    /** Backend `must_change` bergan bo'lsa ham muddat o'tgan hisoblanadi. */
    passwordExpired() {
      return this.mustChangePassword || (this.passwordDaysLeft != null && this.passwordDaysLeft <= 0)
    },

    /** Bosh sahifadagi ogohlantirish shu bo'lganda chiqadi. */
    passwordExpiringSoon() {
      return (
        this.passwordExpired ||
        (this.passwordAgeDays != null && this.passwordAgeDays > PASSWORD_WARN_AFTER_DAYS)
      )
    },

    fullName: (state) => Utils.combineFullName(state.account?.worker),
    userPhoto: (state) => state.account?.worker?.photo,
    telegramPopupVisible: (state) => {
      if (state.storageUpdate) {
        return (
          state.account?.telegram_account === 0 &&
          !localStorage.getItem(useAppSetting.telegramPopup)
        )
      }
    }
  },
  actions: {
    /**
     * Rolni SIMULYATSIYA qilish (faqat dev build'da).
     *
     * Ilgari `isModeDev` localhost'da hamma ruxsatni ochib berardi — natijada
     * permissionlarni lokalda umuman sinab bo'lmasdi. Uning o'rniga endi aniq
     * ruxsat ro'yxatini majburlash mumkin:
     *   localStorage.setItem('permOverride', JSON.stringify(['hr','hr-workers-read']))
     * Tozalash: localStorage.removeItem('permOverride')
     */
    applyDevPermissionOverride() {
      if (!import.meta.env.DEV) return
      const raw = localStorage.getItem('permOverride')
      if (!raw) return
      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) this.permissions = parsed
      } catch {
        localStorage.removeItem('permOverride')
      }
    },

    /**
     * Chiqishda ruxsatlarni ANIQ tozalaydi.
     * `skipReset: true` bo'lgani uchun `getActivePinia().reset()` bu store'ni chetlab
     * o'tadi — ya'ni chiqmasdan boshqa foydalanuvchi kirsa, eski ruxsatlar qolib ketardi.
     */
    clearPermissions() {
      this.permissions = []
      this.permissionsLoaded = false
      this.account = null
      // Telegram log xabarlarida oldingi foydalanuvchi ko'rinib qolmasin.
      setErrorReporterUser(null)
      sessionStorage.removeItem(useAppSetting.appPermission)
      // Dashboard skipReset'da — oldingi hisobning korxona filtri keyingisiga qolmasin.
      useDashboardStore().$reset()
      runScopeReset()
      // Keyingi foydalanuvchi/rol o'z scope'i aniqlanmaguncha eski kalitni
      // ishlatib yubormasin.
      localStorage.removeItem(useAppSetting.accountRoleScopeKey)
    },

    _logOut(callback) {
      this.loadingKind = 'logout'
      this.loading = true
      $ApiService.accountService
        ._logOut()
        .then(() => {
          callback?.()
        })
        // Token allaqachon eskirgan bo'lsa backend 401 qaytaradi — interceptor
        // tokenni o'chirib login'ga yo'naltiradi, bu yerda xatoni yutamiz.
        .catch(() => {})
        .finally(() => {
          this.loading = false
        })
    },
    incrementUnReadCount() {
      this.unReadNotificationCount++
    },
    _markRead(data, callback = null) {
      if (!data?.all && !data?.ids?.length) return
      this.notifyLoading = true
      $ApiService.exportService
        ._markRead({ data })
        // Belgilangach badge soni serverdan qayta olinadi.
        .then(() => this._fetchUnReadNotificationCount())
        .finally(() => {
          this.notifyLoading = false
          callback?.()
        })
    },
    _fetchTask() {
      this.notifyLoading = true
      $ApiService.exportService
        ._tasks({ params: { page: 1, per_page: 10 } })
        .then((res) => {
          this.notificationList = res.data.data.data
        })
        .finally(() => {
          this.notifyLoading = false
        })
    },
    _fetchUnReadNotificationCount() {
      this.notifyLoading = true
      $ApiService.exportService
        ._unReadCount()
        .then((res) => {
          this.unReadNotificationCount = res.data.data.count
        })
        .finally(() => {
          this.notifyLoading = false
        })
    },
    _getOrgInfo() {
      this.orgLoading = true
      $ApiService.accountService
        ._orgInfo()
        .then((res) => {
          this.orgPayload.command_address = res.data.data.command_name
          this.orgPayload.address = res.data.data.address
          this.orgPayload.city_id = res.data.data?.city?.id || null
          if (res.data.data.city) {
            this.region_id = res.data.data.city?.region?.id || null
            this.getDistrict()
          }
        })
        .finally(() => {
          this.orgLoading = false
        })
    },
    updateOrgInfo() {
      this.orgLoading = true
      const data = {
        ...this.orgPayload
      }
      $ApiService.accountService
        ._updateOrgInfo({ data })
        .then((res) => {
          this._getOrgInfo()
        })
        .finally(() => {
          this.orgLoading = false
        })
    },
    _index(callback) {
      const startDate = Date.now()
      this.loadingKind = 'boot'
      this.loading = true
      return $ApiService.accountService
        ._index({ data: this.payload })
        .then((res) => {
          this.payload = { ...res.data.data.worker, password: null }
          this.account = { ...res.data.data }
          // Telegram log xabariga ism-familiya va rol qo'shiladi (errorReporter store'ni
          // import qila olmaydi — aylanma bog'liqlik, shuning uchun bu yerdan beriladi).
          // `filter(Boolean)`: `middle_name` bo'sh bo'lsa "undefined" yozilib qolmasin.
          const logWorker = res.data.data.worker
          setErrorReporterUser({
            id: res.data.data.id ?? logWorker?.id,
            fullName: [logWorker?.last_name, logWorker?.first_name, logWorker?.middle_name]
              .filter(Boolean)
              .join(' '),
            role: res.data.data.role?.name
          })
          // Rolga bog'liq lokal sozlamalar kaliti — rol almashsa (`_changeRole`)
          // shu yerda yangilanadi va sidebar o'z sozlamalarini qayta o'qiydi.
          localStorage.setItem(useAppSetting.accountRoleScopeKey, roleScopeOf(res.data.data))
          // `?? []` MAJBURIY: rol biriktirilmagan foydalanuvchida `role` null bo'lib,
          // ilgari storage'ga `"undefined"` satri yozilar va keyingi parse yiqilardi.
          this.scopeGlobal = Boolean(res.data.data.role?.scope_global)
          const rolePermissions = res.data.data.role?.permissions
          this.permissions = Array.isArray(rolePermissions)
            ? rolePermissions.map((v) => v.name)
            : []
          sessionStorage.setItem(useAppSetting.appPermission, JSON.stringify(this.permissions))
          this.applyDevPermissionOverride()
          this.permissionsLoaded = true
          // must_change endi login javobida EMAS — profil (/user/profile) qaytaradi.
          // true → parol muddati o'tgan. Ilgari bu MAJBURIY modal ochardi (login'dan
          // keyin yopib bo'lmasdi) — modal OLIB TASHLANDI; bayroq faqat profil
          // sahifasidagi "Parol" tabini belgilash uchun qoladi (`profile/ui/Tabs.vue`).
          // eimzoGate: iqtisod bo'limi E-IMZO tasdig'i holati profil bilan keladi.
          useEimzoGateStore()._apply(res.data.data.eimzo_gate)
          // Sahifa qayta yuklanganda ham socket ulansin (telefondan sessiya tugatilsa darhol chiqish uchun).
          // Login oqimi (callback bilan) socketni o'zi ochadi — ikki ulanish bo'lmasin.
          const socketStore = useSocketStore()
          if (!callback && !socketStore.socket) {
            socketStore.initSocket(localStorage.getItem(useAppSetting.tokenKey), res.data.data.id)
          }
          this.loginMethods = res.data.data.login_methods ?? null
          this.mustChangePassword = res.data.data.must_change === true
          if (this.mustChangePassword) {
            localStorage.setItem(useAppSetting.mustChangeKey, '1')
          } else {
            localStorage.removeItem(useAppSetting.mustChangeKey)
          }
          callback?.(this.account)
        })
        .finally(() => {
          // Loader kamida 500ms ko'rinadi — tez javobda ekran chaqnab o'tmasin.
          // Ilgari shartdan keyin `this.loading = false` SHARTSIZ turardi, ya'ni
          // u darhol ishlab, kechiktirish mantiqini butunlay bekor qilardi.
          const remaining = 500 - (Date.now() - startDate)
          if (remaining > 0) {
            setTimeout(() => {
              this.loading = false
            }, remaining)
            return
          }
          this.loading = false
        })
    },
    changeRegion() {
      this.orgPayload.city_id = null
      this.getDistrict()
    },
    getDistrict() {
      this.districtLoading = true
      $ApiService.districtService
        ._index({ params: { page: 1, per_page: 1000, region_id: this.region_id } })
        .then((res) => {
          this.districtList = res.data.data.data
        })
        .finally(() => {
          this.districtLoading = false
        })
    },
    _update() {
      let data = { ...this.payload, photo: null }
      $ApiService.accountService
        ._update({ data })
        .then((res) => {
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    // Joriy parol majburiy — backend tekshiradi (xato bo'lsa 422).
    _changePassword(password, current_password) {
      this.changePasswordLoading = true
      return $ApiService.accountService
        ._update({ data: { password, current_password } })
        .then(() => {
          this.mustChangePassword = false
          localStorage.removeItem(useAppSetting.mustChangeKey)
        })
        .finally(() => {
          this.changePasswordLoading = false
        })
    },
    /**
     * Kirish usulini yoqish/o'chirish. Joriy parol MAJBURIY — yoqishda ham,
     * o'chirishda ham (sessiyasi o'g'irlangan bo'lsa hujumchi o'zgartira olmasin).
     * Backend javobida usullarning yangi holati keladi.
     */
    _updateLoginMethod({ method, enabled, current_password }) {
      this.loginMethodLoading = method
      return $ApiService.accountService
        ._updateLoginMethod({ data: { method, enabled, current_password } })
        .then((res) => {
          this.loginMethods = res.data.data
          return res.data.data
        })
        .finally(() => {
          this.loginMethodLoading = null
        })
    },
    _updateAvatar() {
      let data = {
        password: null,
        first_name: this.account.first_name,
        last_name: this.account.last_name,
        middle_name: this.account.middle_name,
        user: this.account.uuid,
        photo: this.accountImage
      }
      $ApiService.accountService
        ._update({ data })
        .then((res) => {
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _roles() {
      this.roleLoading = true
      $ApiService.accountService
        ._roles()
        .then((res) => {
          this.roleList = []
          res.data.data.map((v) => {
            v.organizations.forEach((x) => {
              // Kompozit kalit: role_id-org_id (bir xil org'да bir nechta rol
              // bo'lganда ajratish uchun). Active = backend `current` (is_active).
              const key = `${v.id}-${x.id}`
              if (x.current) {
                this.activeRole = key
              }
              this.roleList.push({ ...x, role_id: v.id, role: v.name, key })
            })
          })
        })
        .finally(() => {
          this.roleLoading = false
        })
    },
    _changeRole(item) {
      // Active rolni ko'chirish: org + aniq role_id (bir xil org'даgi rollarni
      // ajratish uchun). Backend is_active'ni shu (role, org)ga o'rnatadi.
      let data = {
        organization_id: item.id,
        role_id: item.role_id
      }
      $ApiService.accountService._changeRole({ data }).then(async () => {
        // Avval sahifadan chiqiladi — ochiq sahifa (kamera, taymer) o'zini yopib ulgursin.
        await router.push(AppPaths.Home).catch(() => {})
        // Hisob almashganda eski korxona/bo'lim ro'yxatlari (tree select, filtrlar) qayta yuklansin.
        getActivePinia().storesToReset?.forEach((st) => {
          if (!KEEP_ON_ROLE_CHANGE.has(st.$id)) st.$reset()
        })
        useDashboardStore().$reset()
        runScopeReset()
        this.scopeVersion++
        this._index()
      })
    },
    resetForm() {
      this.payload.password = null
      this.payload.first_name = null
      this.payload.last_name = null
      this.payload.middle_name = null
      this.payload.user = null
      this.payload.photo = null
    },
    openRoleModal() {
      this.organizationVisible = true
      this._roles()
    },
    changeAccount(item) {
      if (item.key !== this.activeRole) {
        this.activeRole = item.key
        this._changeRole(item)
      }
    },
    hideTelegramPopup() {
      localStorage.setItem(useAppSetting.telegramPopup, 1)
      this.storageUpdate++
    }
  }
})
