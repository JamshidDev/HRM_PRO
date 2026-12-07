import { defineStore } from 'pinia'
import dayjs from 'dayjs'
import i18n from '@/i18n/index.js'
import { notificationBanner } from '@/components/notify/notificationKind.js'
const { t } = i18n.global
// Standart rasmning yuklangan URL'i (tur bo'yicha) — sahifa yangilanguncha saqlanadi.
const defaultImageUrls = {}
// Ko'p tilli matn: bo'sh qolgan tillar yuborilmaydi (ixtiyoriy ru / en). `uz` = yangi alifbodagi o'zbekcha.
const langText = (value = {}) =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === 'string' && v.trim()))

export const useNotificationStore = defineStore('notificationStore', {
  state: () => ({
    list: [],
    userNotifications: [],
    userUnreadNotifications: [],
    userNotificationsLoading: false,
    userUnreadNotificationsLoading: false,
    // Ro'yxat yuklanmadi — panel / drawer'da «Qayta urinish» holati.
    userNotificationsError: false,
    userUnreadNotificationsError: false,
    viewingNotification: null,
    loading: false,
    saveLoading: false,
    userUnreadNotificationsCount: 0,
    // Panel ro'yxati jami (o'qilgan + o'qilmagan) — cheksiz scroll uchun.
    userUnreadNotificationsTotal: 0,
    // Drawer tarixi: o'qilmaganlar birinchi, qidiruv, sahifalab yuklash.
    userNotificationsParams: {
      page: 1,
      per_page: 20,
      search: null
    },
    userUnreadNotificationsParams: {
      page: 1,
      per_page: 15,
      search: null
    },
    userNotificationsTotal: 0,
    showLoading: false,
    visible: false,
    totalItems: 0,
    structureCheck: [],
    // Push loglari (yuborish tarixi + rejalashtirilgan navbat)
    pushLogs: [],
    pushLogsTotal: 0,
    pushLogsLoading: false,
    pushLogsParams: {
      page: 1,
      per_page: 15,
      status: null
    },
    // Yuborish rejimi: 'topic' (FCM topic: all/hr/economist) yoki 'manual' (userlarni tanlab).
    mode: 'topic',
    payload: {
      filter: {
        organizations: [],
        roles: []
      },
      all: false,
      unCheck: [],
      // Ko'p tilli — {uz, ru, en}. Bo'sh boshlanadi; «Tayyor xabar» bilan to'ldirish mumkin.
      title: { uz: '', ru: '', en: '' },
      message: { uz: '', ru: '', en: '' },
      organizations: [],
      userIds: [],
      // action — hozircha faqat {type (xabar turi)}; page/params keyin. Default 'info'.
      action: { type: 'info' },
      // Topic rejimi uchun tanlangan topic kodi.
      topic: 'all',
      // Qurilma turi — faqat qo'lda yuborishda; ikkalasi ham standart yoqiq.
      platforms: ['mobile', 'web'],
      // Rejalashtirilgan yuborish vaqti (null = darhol).
      scheduled_at: null,
      // Admin o'z rasmi (File). null = qabul qiluvchida xabar turiga qarab standart rasm chiqadi.
      image: null
    },
    params: {
      page: 1,
      per_page: 15,
      search: null
    }
  }),
  actions: {
    _userUnreadNotificationsCount() {
      $ApiService.notificationService
        ._user_index({
          params: {
            count: true,
            read_at: true
          }
        })
        .then((res) => {
          this.userUnreadNotificationsCount = res.data.data
        })
    },
    _userUnreadNotifications() {
      // Eskirgan javob (panel qayta ochilib, ro'yxat yangidan so'ralgan) tashlab yuboriladi.
      const reqId = (this._unreadReqId = (this._unreadReqId || 0) + 1)
      this.userUnreadNotificationsLoading = true
      this.userUnreadNotificationsError = false
      $ApiService.notificationService
        ._user_index({ params: { ...this.userUnreadNotificationsParams, unread_first: true } })
        .then((res) => {
          if (reqId !== this._unreadReqId) return
          this.userUnreadNotificationsTotal = res.data.data.total || 0
          // Jonli qo'shilgan (socket) yozuvlar bilan takrorlanmasin — dedup (id bo'yicha).
          const fresh = (res.data.data.data || []).filter(
            (n) => !this.userUnreadNotifications.some((i) => i.id === n.id)
          )
          this.userUnreadNotifications.push(...fresh)
        })
        .catch(() => {
          if (reqId === this._unreadReqId) this.userUnreadNotificationsError = true
        })
        .finally(() => {
          if (reqId === this._unreadReqId) this.userUnreadNotificationsLoading = false
        })
    },
    // Yangi o'qilmagan bildirishnomani ro'yxat BOSHIGA qo'shadi (panelga jonli
    // «tushadi», drop-animatsiya bilan). Takror (id) bo'lsa — qo'shmaymiz.
    _addUnread(item) {
      if (!item?.id) return
      if (this.userUnreadNotifications.some((i) => i.id === item.id)) return
      this.userUnreadNotifications.unshift(item)
      this.userUnreadNotificationsTotal++
      this.userUnreadNotificationsCount++
      // Drawer tarixi ochiq bo'lsa — u yerga ham tepaga.
      if (this.userNotifications.length && !this.userNotifications.some((i) => i.id === item.id)) {
        this.userNotifications.unshift(item)
        this.userNotificationsTotal++
      }
    },
    // reset — birinchi sahifadan qayta; aks holda keyingi sahifa qo'shiladi.
    _user_index(reset = false) {
      if (reset) {
        this.userNotificationsParams.page = 1
        this.userNotifications = []
      }
      const { search, page, per_page } = this.userNotificationsParams
      const params = { page, per_page, unread_first: true }
      if (search) params.search = search
      // Qidiruv tez o'zgarsa eski javob yangi natijalar orasiga aralashmasin.
      const reqId = (this._historyReqId = (this._historyReqId || 0) + 1)
      this.userNotificationsLoading = true
      this.userNotificationsError = false
      $ApiService.notificationService
        ._user_index({ params })
        .then((res) => {
          if (reqId !== this._historyReqId) return
          const rows = (res.data.data.data || []).filter(
            (n) => !this.userNotifications.some((i) => i.id === n.id)
          )
          this.userNotifications.push(...rows)
          this.userNotificationsTotal = res.data.data.total || 0
        })
        .catch(() => {
          if (reqId === this._historyReqId) this.userNotificationsError = true
        })
        .finally(() => {
          if (reqId === this._historyReqId) this.userNotificationsLoading = false
        })
    },
    // Ko'rish hisobi — xato foydalanuvchiga ko'rsatilmaydi.
    _view_notification(id) {
      $ApiService.notificationService._user_view({ id }).catch(() => {})
    },
    _mark_read(payload = { ids: [], all: false }, callback) {
      if (!payload?.all && !payload?.ids.length) return
      $ApiService.notificationService
        ._user_read({
          data: payload
        })
        .then(() => {
          // Ro'yxatda qoladi, faqat o'qilgan deb belgilanadi; son serverdan.
          const now = dayjs().format('YYYY-MM-DD HH:mm:ss')
          ;[...this.userUnreadNotifications, ...this.userNotifications].forEach((i) => {
            if (!i.read_at && (payload.all || payload.ids?.includes(i.id))) i.read_at = now
          })
          this._userUnreadNotificationsCount()
        })
        .finally(() => {
          callback?.()
        })
    },
    _index() {
      this.loading = true
      $ApiService.notificationService
        ._index({ params: this.params })
        .then((res) => {
          this.list = res.data.data.data
          this.totalItems = res.data.data.total
        })
        .finally(() => {
          this.loading = false
        })
    },
    // Rasm avval yuklanadi, qaytgan URL `image_url` bo'lib ketadi. Yuklanmasa xabar ham yuborilmaydi.
    // O'z rasmi bo'lmasa — tur bo'yicha standart (ko'k / yashil …) rasm yuklanadi: aks holda telefon
    // (FCM) rasmsiz qolardi, chunki standart rasm faqat veb ichida chizilardi.
    async _uploadImage() {
      let file = this.payload.image
      if (!file) {
        const alert = this.payload.action?.type || 'info'
        if (defaultImageUrls[alert]) return defaultImageUrls[alert]
        const banner = notificationBanner({ alert })
        if (!banner) return undefined
        const blob = await fetch(banner.light).then((r) => r.blob())
        file = new File([blob], `notification-${alert}.webp`, { type: 'image/webp' })
      }
      const data = new FormData()
      data.append('image', file)
      const res = await $ApiService.notificationService._upload_image({ data })
      const url = res.data?.data?.url
      // Standart rasm bir marta yuklanadi — keyingi yuborishlarda shu URL qayta ishlatiladi.
      if (!this.payload.image && url) defaultImageUrls[this.payload.action?.type || 'info'] = url
      return url
    },
    async _send() {
      this.saveLoading = true
      let image_url
      try {
        image_url = await this._uploadImage()
      } catch {
        this.saveLoading = false
        return
      }
      let payload = {
        type: 'notification',
        title: langText(this.payload.title),
        message: langText(this.payload.message),
        userId: undefined,
        filter: undefined,
        // action — {type, page, params}. alert = action.type (backend backward-compat).
        alert: this.payload.action.type,
        action: this.payload.action,
        platforms: this.payload.platforms,
        scheduled_at: this.payload.scheduled_at || undefined,
        image_url
      }
      if (this.payload.userIds.length > 1) {
        payload.filter = {
          userIds: this.payload.userIds,
          all: this.payload.all,
          unCheck: this.payload.unCheck,
          organizations: this.payload.filter.organizations.map((i) => i.id).toString() || undefined,
          roles: this.payload.filter.roles.join(',') || undefined
        }
        $ApiService.notificationService
          ._send_batch({ data: payload })
          .then(() => {
            this.resetForm()
            this._push_logs()
          })
          .finally(() => {
            this.saveLoading = false
          })
      } else if (this.payload.userIds?.[0]) {
        payload.userId = this.payload.userIds[0]
        $ApiService.notificationService
          ._send({ data: payload })
          .then(() => {
            this.resetForm()
            this._push_logs()
          })
          .finally(() => {
            this.saveLoading = false
          })
      }
    },
    // Tayyor hisobot — matnsiz, faqat qabul qiluvchilar (har biri o'z korxonasi hisobotini oladi).
    _send_report(report) {
      this.saveLoading = true
      const data = {
        report,
        platforms: this.payload.platforms,
        filter: {
          userIds: this.payload.userIds,
          all: this.payload.all,
          unCheck: this.payload.unCheck,
          organizations: this.payload.filter.organizations.map((i) => i.id).toString() || undefined,
          roles: this.payload.filter.roles.join(',') || undefined
        }
      }
      $ApiService.notificationService
        ._send_report({ data })
        .then(() => {
          this.resetForm()
          this._push_logs()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    async _send_topic() {
      this.saveLoading = true
      let image_url
      try {
        image_url = await this._uploadImage()
      } catch {
        this.saveLoading = false
        return
      }
      const payload = {
        topic: this.payload.topic,
        type: 'notification',
        title: langText(this.payload.title),
        message: langText(this.payload.message),
        alert: this.payload.action.type,
        action: this.payload.action,
        scheduled_at: this.payload.scheduled_at || undefined,
        image_url
      }
      $ApiService.notificationService
        ._send_topic({ data: payload })
        .then(() => {
          this.resetForm()
          this._push_logs()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _push_logs() {
      this.pushLogsLoading = true
      $ApiService.notificationService
        ._push_logs({ params: this.pushLogsParams })
        .then((res) => {
          this.pushLogs = res.data.data.data
          this.pushLogsTotal = res.data.data.total
        })
        .finally(() => {
          this.pushLogsLoading = false
        })
    },
    _cancel_push(id, callback) {
      $ApiService.notificationService
        ._cancel_push({ id })
        .then(() => {
          this._push_logs()
        })
        .finally(() => {
          callback?.()
        })
    },
    openVisible(data) {
      this.visible = data
    },
    setViewingNotification(item) {
      this.viewingNotification = item
      if (item?.id) {
        this._mark_read({
          ids: [item.id]
        })
      }
    },
    resetForm() {
      this.mode = 'topic'
      this.payload.filter.organizations = []
      this.payload.filter.roles = []
      this.payload.all = false
      this.payload.unCheck = []
      this.payload.title = { uz: '', ru: '', en: '' }
      this.payload.message = { uz: '', ru: '', en: '' }
      this.payload.organizations = []
      this.payload.userIds = []
      this.payload.action = { type: 'info' }
      this.payload.topic = 'all'
      this.payload.platforms = ['mobile', 'web']
      this.payload.scheduled_at = null
      this.payload.image = null
    }
  }
})
