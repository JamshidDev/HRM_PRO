import { defineStore } from 'pinia'
import { currentTokenId, endSessionIfForeign } from '@/features/sessionEnded/sessionEnded.js'
import { isSudo } from '@/features/impersonation/sudoState.js'
import { useAppSetting } from '@/utils/index.js'
import io from 'socket.io-client'
import { dpopProof } from '@/service/dpop.js'
const socketUrl = import.meta.env.VITE_SOCKET_URL
const socketSecret = import.meta.env.VITE_SOCKET_SECRET
import { useNotify } from '@/composables/useNotify'
import { useNotificationSound } from '@/composables/useNotificationSound.js'
import { eventBus, Events } from '@/utils/index.js'
import { pickI18nText } from '@/utils/i18nText.js'
import { useAppStore } from '@/store/modules/app/appStore.js'
import { useNotificationStore } from '@/store/modules/chat/notificationStore.js'
import dayjs from 'dayjs'

const allowedEvents = [
  Events.APPLICATION_GENERATED,
  Events.COMMAND_GENERATED,
  Events.CERTIFICATED_GENERATED,
  Events.TASK_COMPLETED
]
const allowedAlertTypes = ['success', 'error', 'info', 'warning']

// Hozir ochiq socket — store'dan TASHQARIDA saqlanadi. `getActivePinia().reset()` (login, rol almashtirish,
// «admin sifatida kirish») store'dagi `socket` ni null qiladi, lekin ulanishni uzmaydi — eski socket
// «yetim» bo'lib ishlayverardi va keyingi `initSocket` dan so'ng har bildirishnoma IKKI marta kelardi.
let liveSocket = null
const closeLiveSocket = () => {
  if (!liveSocket) return
  liveSocket.removeAllListeners()
  liveSocket.disconnect()
  liveSocket = null
}

export const useSocketStore = defineStore('useSocketStore', {
  state: () => ({
    socket: null,
    currentUserId: null,
    onlineUsers: new Map(),
    idleTimer: null,
    allOnlineUsers: [],
    userVisible: false,
    reactionEmojiEv: null,
    counts: {
      confirmation: {},
      hr: {}
    }
  }),
  getters: {
    getCategoryTotal: (state) => (category) => {
      const fields = state.counts[category]
      if (!fields) return 0
      return Object.values(fields).reduce((sum, val) => sum + val, 0)
    },
    getCount: (state) => (category, field) => {
      return state.counts[category]?.[field] || 0
    }
  },
  actions: {
    initSocket(token, userId) {
      // «User nomidan kirish»da socket ochilmaydi — user online bo'lmasin, xabarlar o'qilmasin.
      if (isSudo()) return
      const appStore = useAppStore()
      const notificationSound = useNotificationSound()
      const notificationStore = useNotificationStore()

      // Bir vaqtda faqat bitta ulanish: eskisi (yetim bo'lsa ham) yopiladi.
      closeLiveSocket()
      this.currentUserId = userId
      this.socket = io(socketUrl, {
        // Har (qayta) ulanishda yangi DPoP imzo — token brauzer kalitiga bog'langan.
        auth: (cb) => {
          dpopProof('GET', '/socket.io/', token)
            .catch(() => null)
            .then((dpop) => cb({ userId, token, secret: socketSecret, ...(dpop ? { dpop } : {}) }))
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        // Chat uchun ulanish to'xtamasligi kerak — urinishlar cheklanmaydi.
        reconnectionAttempts: Infinity,
        transports: ['websocket']
      })

      // Server rad etsa socket.io o'zi qayta ulanmaydi — soat HTTP javobidan moslangach yangi imzo bilan qayta (≤3).
      let deniedRetries = 0
      const socket = this.socket
      liveSocket = socket
      socket.on('connect_error', () => {
        if (socket.active || deniedRetries >= 3) return
        deniedRetries += 1
        setTimeout(() => {
          if (this.socket === socket && !socket.connected) socket.connect()
        }, 2000 * deniedRetries)
      })

      this.socket.on('connect', () => {
        deniedRetries = 0
        console.info('<=== Socket connected:', this.socket.id + '===>')

        this.setupIdleDetection()
        this.getAllOnlineUsers()
        import('@/store/modules/chat/liveChatStore.js').then((m) => m.useLiveChatStore().onSocketConnect(this.socket))
        import('@/store/modules/chat/liveCallStore.js').then((m) => m.useLiveCallStore().onSocketConnect(this.socket))
      })

      this.socket.on('disconnect', () => {
        console.error('>>> Socket disconnected <<<')
      })

      this.socket.on('user:online', (data) => {
        this.addUserToOnlineUsers(data.user)
      })

      this.socket.on('user:offline', (data) => {
        this.removeUserFromOnlineUsers(data.user)
      })

      this.socket.on('notification', (data) => {
        // Shu brauzer sessiyasi yopildi — alert faqat boshqa qurilma chiqargan bo'lsa.
        if (data?.type === 'session_revoked') {
          endSessionIfForeign(data, data.token_id)
          this.reconnectIfTokenChanged(data.token_id)
          return
        }
        // Xabar turi: yangi payload'da `type` (= action.type), eskisida `alert`.
        const alertType = allowedAlertTypes.includes(data?.type)
          ? data.type
          : allowedAlertTypes.includes(data?.alert)
            ? data.alert
            : null

        if (alertType) {
          if (appStore.soundEnabled) {
            const soundByAlert = { error: 'error', warning: 'notice', info: 'notice' }
            notificationSound.play(soundByAlert[alertType] || 'success')
          }

          // title/message — {uz,ru,en} obyekt; toast joriy tilda ko'rsatiladi.
          useNotify().notify(pickI18nText(data.title), alertType, {
            meta: {
              ...data,
              title: pickI18nText(data.title),
              message: pickI18nText(data.message),
              alert: alertType
            },
            // Rasmli xabar uzoqroq turadi — o'qishga ulgurish uchun.
            duration: data.duration || (data.image_url ? 8000 : undefined),
            persistent: false
          })

          // Qo'ng'iroq panelga JONLI «tushadi» (drop-animatsiya) — toast bilan birga.
          // data.title/message {uz,ru,en} obyekt saqlanadi (widget o'zi tilga o'giradi).
          if (data.id) {
            notificationStore._addUnread({
              id: data.id,
              created_at: dayjs().format('YYYY-MM-DD HH:mm:ss'),
              read_at: null,
              data: { ...data, alert: alertType }
            })
          }
        }

        if (allowedEvents.includes(data.type)) {
          eventBus.emit(data.type, data)
        }

        if (data.type === Events.DOCUMENT_COUNT) {
          this.updateCount(data.counts)
        }
      })

      this.socket.on('online_users', (data) => {
        // Server ro'yxati — yagona manba: uzilishda o'tkazib yuborilgan offline'lar tozalanadi.
        this.allOnlineUsers = []
        for (let key in data) {
          const user = data[key]
          this.addUserToOnlineUsers(user)
        }
      })

      this.socket.on('emoji', (data) => {
        if (!this.reactionEmojiEv) return
        this.reactionEmojiEv(data)
      })
    },

    getAllOnlineUsers() {
      if (!this.socket) return
      this.socket.emit('get_online_users')
    },
    sendNotification(data) {
      if (!this.socket) return
      this.socket.emit('emoji', data)
    },
    registerCallback(callback) {
      this.reactionEmojiEv = callback
    },

    setOnline(userId) {
      this.currentUserId = userId
      if (!this.socket) this.initSocket()
      this.socket.emit('user:online', userId)
    },
    setupIdleDetection() {
      ;['mousedown', 'keydown', 'scroll', 'touchstart'].forEach((event) => {
        document.addEventListener(event, () => this.resetIdleTimer())
      })

      this.resetIdleTimer()
    },

    resetIdleTimer() {
      clearTimeout(this.idleTimer)
      this.idleTimer = setTimeout(
        () => {
          console.error('user:inactive')
          if (this.socket && this.currentUserId) {
            this.socket.emit('user:inactive', this.currentUserId)
          }
        },
        30 * 60 * 1000
      ) // 30 minutes
    },
    // Har ulanish (socketId) alohida yozuv: web/mobil va har brauzer alohida ko'rinadi.
    onlineKey(user) {
      return user.socketId ?? `user-${user.id}`
    },
    addUserToOnlineUsers(user) {
      const key = this.onlineKey(user)
      const index = this.allOnlineUsers.findIndex((v) => this.onlineKey(v) === key)
      if (index === -1) this.allOnlineUsers.push(user)
      else this.allOnlineUsers.splice(index, 1, { ...this.allOnlineUsers[index], ...user })
    },
    removeUserFromOnlineUsers(user) {
      // socketId bo'lsa — faqat shu ulanish; bo'lmasa (eski server) — userning hammasi.
      this.allOnlineUsers = user.socketId
        ? this.allOnlineUsers.filter((v) => v.socketId !== user.socketId)
        : this.allOnlineUsers.filter((v) => Number(v.id) !== Number(user.id))
    },
    setOffline() {
      if (this.socket && this.currentUserId) {
        this.socket.disconnect()
      }
    },
    updateCount(data) {
      Object.entries(data).forEach(([type, fields]) => {
        if (!this.counts[type]) {
          this.counts[type] = {}
        }
        this.counts[type] = { ...this.counts[type], ...fields }
      })
    },
    // Boshqa tabda qayta kirildi — server eski socketni uzadi, yangi token bilan qayta ulanamiz.
    reconnectIfTokenChanged(tokenId) {
      setTimeout(() => {
        const token = localStorage.getItem(useAppSetting.tokenKey)
        const userId = Number(localStorage.getItem(useAppSetting.accountUserId)) || this.currentUserId
        if (!token || !userId || String(tokenId) === currentTokenId()) return
        this.disconnect()
        this.initSocket(token, userId)
      }, 3000)
    },
    disconnect() {
      if (this.socket && this.socket !== liveSocket) this.socket.disconnect()
      closeLiveSocket()
      this.socket = null
    }
  }
})
