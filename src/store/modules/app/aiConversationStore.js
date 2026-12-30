import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { useAccountStore } from '@/store/modules/index.js'
import { useAppSetting } from '@/utils/index.js'
import { v4 as uuidv4 } from 'uuid'
import Utils from '@/utils/Utils.js'
import { dpopProof } from '@/service/dpop.js'
import { AppPaths } from '@/utils/AppPaths.js'
import { isSudo } from '@/features/impersonation/sudoState.js'
import { currentTokenId } from '@/features/sessionEnded/sessionEnded.js'
const apiUrl = import.meta.env.VITE_API_URL

// Tozalangan suhbat chegarasi (shu kungi oxirgi savol id'si) — sahifa yangilansa ham eski xabarlar qaytmasin.
const clearedKey = () => `ai-chat-cleared:${useAccountStore().account?.uuid ?? ''}`
const clearedId = (date) => {
  try {
    const saved = JSON.parse(localStorage.getItem(clearedKey()))
    return saved?.date === date ? Number(saved.id) || 0 : 0
  } catch {
    return 0
  }
}

// Aida o'zbek, rus va ingliz tillarida javob beradi.
const aidaLang = () => (['ru', 'en'].includes(i18n.global.locale) ? i18n.global.locale : 'uz')

// Foydalanuvchi yozgan matn: HTML emas, faqat qatorlari saqlanadi.
const plainHtml = (text) =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')

// Foydalanuvchi turgan HRM sahifasi; AI sahifasining o'zi hisobga olinmaydi.
const currentPage = () => {
  const path = window.location.pathname
  return path.startsWith(AppPaths.AIConversation) ? undefined : path
}

// Saqlangan savollar va pin qilingan kunlar faqat shu seansga tegishli: token boshqa bo'lsa (boshqa odam
// kirgan) o'chiriladi. Sudo'da admin ro'yxatiga tegilmaydi. BACKEND: doimiy saqlash uchun endpoint kerak.
const SAVED_LIMIT = 20
const readSaved = (field) => {
  if (isSudo()) return []
  try {
    const saved = JSON.parse(localStorage.getItem(useAppSetting.aiSavedKey))
    if (!saved) return []
    if (saved.token === currentTokenId()) return Array.isArray(saved[field]) ? saved[field] : []
  } catch {
    // buzilgan yozuv quyida o'chiriladi
  }
  localStorage.removeItem(useAppSetting.aiSavedKey)
  return []
}
const writeSaved = ({ saved, pinned }) => {
  if (isSudo()) return
  localStorage.setItem(
    useAppSetting.aiSavedKey,
    JSON.stringify({ token: currentTokenId(), items: saved, pins: pinned })
  )
}

let questionsReqId = 0
let listRequest = null

export const useAIConversationStore = defineStore('AIConversationStore', {
  state: () => ({
    loading: false,
    searchOpen: false, // ochiq suhbat ichida qidirish
    editing: null, // { key, draft }: tahrirlanayotgan savol
    saved: readSaved('items'),
    pinned: readSaved('pins'),
    payload: {
      question: null
    },
    today: Utils.timeToZone(new Date()),
    controller: null,
    renderResponse: '',
    messages: [
      // {
      //     id:1,
      //     bot:true,
      //     text:"Salom. Men HRM Pro Bot.",
      //     photo:'https://lineone.piniastudio.com/images/avatar/avatar-12.jpg',
      // },
    ],

    questionList: [],
    questionLoading: false,
    questionParams: {
      page: 1,
      per_page: 15,
      date: null
    },
    totalQuestion: 0,

    list: [],
    listLoading: false,
    listParams: {
      page: 1,
      per_page: 20
    },
    totalList: 0,

    historyMode: false,
    archiveMessage: [],
    scrollHeight: 0,
    scrollContainer: null,
    threadDir: 0, // -1 = eskiroq kunga, 1 = yangiroq kunga o'tildi
    threadVersion: 0, // boshqa kun ochilganda suhbat yumshoq almashadi

    visible: false,

    voiceMode: false,
    audio: null,
    speakingKey: null,

    suggestions: [],
    newChatLoading: false,
    chatSummary: null
  }),
  actions: {
    openModal() {
      this.visible = true
    },
    closeModal() {
      this.visible = false
      this.voiceMode = false
      this.stopSpeaking()
    },

    // Aida SSE: data: "<json matn>" | [HEARD=..] | [META=..] | [LOG_ID=..] | [DONE]
    async readAidaStream(response) {
      if (!response.ok && response.status !== 200) throw new Error(`HTTP ${response.status}`)
      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      const time = Utils.timeOnlyHour(new Date())
      let buffer = ''
      let msg = { id: null, bot: true, text: '', photo: ' ', time, key: uuidv4(), meta: null, fresh: true }
      const render = () => {
        if (!msg.text && !msg.meta) return // bo'sh pufak ko'rinmasin
        const index = this.messages.findIndex((m) => m.key === msg.key)
        this.messages[index < 0 ? this.messages.length : index] = { ...msg }
        this.scrollToAnswer()
      }
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6)
          if (data === '[DONE]') return msg
          if (data.startsWith('[HEARD=')) {
            const heard = JSON.parse(data.slice(7, -1))
            if (heard)
              this.messages.push({
                bot: false,
                voice: true,
                text: plainHtml(heard),
                question: heard,
                photo: useAccountStore().userPhoto,
                time,
                key: uuidv4(),
                fresh: true // faqat hozir kelgan xabar animatsiya bilan chiqadi
              })
          } else if (data.startsWith('[META=')) {
            msg.meta = JSON.parse(data.slice(6, -1))
            render()
          } else if (data.startsWith('[LOG_ID=')) {
            msg.id = Number(data.slice(8, -1))
            render()
          } else if (data.startsWith('"')) {
            msg.text = DOMPurify.sanitize(marked.parse(JSON.parse(data)))
            render()
          }
        }
      }
      return msg
    },

    // Pastga suradi, lekin uzun javobda savol yuqorida qoladi: o'qish boshidan boshlanadi.
    async scrollToAnswer() {
      await nextTick()
      const box = this.scrollContainer
      if (!box) return
      const question = [...box.querySelectorAll('[data-question]')].pop()
      const end = box.scrollHeight - box.clientHeight
      const top = question
        ? question.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12
        : end
      box.scrollTo({ top: Math.min(end, top), behavior: 'smooth' })
    },

    // Ekrandan javob kutishni to'xtatadi.
    stopAnswer() {
      this.controller?.abort()
    },

    // Javob kelmadi yoki to'xtatildi: `retry` bo'lsa qayta yuborish tugmasi chiqadi.
    pushFailed(error, retry = null) {
      const stopped = error?.name === 'AbortError'
      if (!stopped) console.error('AI error:', error)
      this.messages.push({
        bot: true,
        failed: stopped ? 'stopped' : 'error',
        retry,
        key: uuidv4(),
        fresh: true // faqat hozir kelgan xabar animatsiya bilan chiqadi
      })
      this.scrollToAnswer()
    },
    async retry(message) {
      if (this.loading) return
      this.messages = this.messages.filter((m) => m.key !== message.key)
      await this.conversation(message.retry)
    },

    async aidaFetch(path, body, contentType) {
      const token = localStorage.getItem(useAppSetting.tokenKey) || null
      const url = `${apiUrl}/api/v1/ai/${path}`
      this.controller = new AbortController()
      const { signal } = this.controller
      const proof = await dpopProof('POST', url, token).catch(() => null)
      return fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': contentType,
          'X-Auth-Type': 'sanctum',
          Accept: 'text/event-stream',
          Authorization: 'Bearer ' + token,
          ...(proof ? { DPoP: proof } : {})
        },
        mode: 'cors',
        signal,
        body
      })
    },

    async conversation(data) {
      this.voiceMode = false // matnli va ovozli savol bir vaqtda ketmasin
      this.loading = true
      try {
        const response = await this.aidaFetch(
          'ask',
          JSON.stringify({ ...data, sahifa: currentPage() }),
          'application/json'
        )
        const msg = await this.readAidaStream(response)
        if (!msg.text && !msg.meta) throw new Error('empty answer')
        this.addToday()
      } catch (error) {
        this.pushFailed(error, data)
      } finally {
        this.loading = false
      }
    },

    // Variant chipi: shu amal bo'yicha qayta so'raladi.
    async sendVariant(variant) {
      if (this.loading) return
      this.messages.push({
        bot: false,
        text: plainHtml(variant.nomi),
        question: variant.nomi,
        photo: useAccountStore().userPhoto,
        time: Utils.timeOnlyHour(new Date()),
        key: uuidv4(),
        fresh: true // faqat hozir kelgan xabar animatsiya bilan chiqadi
      })
      await this.conversation({ question: variant.nomi, amal_id: variant.id })
    },

    // Taklif chipi: tayyor savol bir bosishda yuboriladi.
    async sendSuggestion(text) {
      if (this.loading) return
      this.payload.question = text
      await this.sendMessage()
    },

    // Yulduzcha: savolni saqlash yoki olib tashlash.
    toggleSaved(question) {
      const text = question?.trim()
      if (!text) return
      this.saved = this.saved.includes(text)
        ? this.saved.filter((item) => item !== text)
        : [text, ...this.saved].slice(0, SAVED_LIMIT)
      writeSaved(this)
    },
    // Eski kun ochiq bo'lsa, so'rovsiz bugungi suhbatga qaytadi (yangi savol eski kunga tushmasin).
    async leaveHistory() {
      if (!this.historyMode) return
      // «Bugun» ochiq: ekrandagi suhbatning o'zi davom etadi.
      if (this.questionParams.date === this.today && !this.questionLoading) {
        this.historyMode = false
        return
      }
      questionsReqId++
      this.questionLoading = false
      this.stopSpeaking()
      this.historyMode = false
      this.threadDir = 1
      this.questionParams.date = this.today
      this.questionParams.page = 1
      this.messages = [...this.archiveMessage]
      this.threadVersion++
      await nextTick()
    },
    // Saqlangan savol doim bugungi suhbatda so'raladi.
    async askSaved(text) {
      if (this.loading) return
      await this.leaveHistory()
      await this.sendSuggestion(text)
    },

    // Yuborilgan savol yozish maydoniga qaytadi. Serverda savolni o'zgartirish yo'q: tuzatilgani yangi
    // savol bo'lib ketadi, eskisi joyida qoladi.
    async startEdit(message) {
      if (this.loading || this.voiceMode || !message.question) return
      // Yozib turilgan matn yo'qolmaydi: bekor qilinsa qaytadi.
      const draft = this.editing ? this.editing.draft : this.payload.question
      await this.leaveHistory()
      this.payload.question = message.question
      this.editing = { key: message.key, draft }
    },
    cancelEdit() {
      if (!this.editing) return
      this.payload.question = this.editing.draft
      this.editing = null
    },

    // Foydalanuvchi roliga va odatiga mos savollar; kelmasa — umumiylari ko'rinadi.
    async loadSuggestions() {
      try {
        const res = await $ApiService.aiConversationService.suggestions({
          data: { til: aidaLang(), sahifa: currentPage() }
        })
        this.suggestions = Array.isArray(res.data?.data) ? res.data.data : []
      } catch {
        this.suggestions = []
      }
    },

    // «Tozalash»: ekran darhol bo'shaydi, Aida eski suhbat xulosasini yangisiga o'tkazadi.
    // Eski savollar chat tarixida qoladi.
    async newChat() {
      if (this.loading || this.newChatLoading) return
      this.cancelEdit()
      this.searchOpen = false
      this.stopSpeaking()
      const lastId = Math.max(
        clearedId(this.today),
        ...[...this.archiveMessage, ...this.messages].map((m) => Number(m.id) || 0)
      )
      localStorage.setItem(clearedKey(), JSON.stringify({ date: this.today, id: lastId }))
      this.historyMode = false
      this.archiveMessage = []
      this.questionParams.date = this.today
      this.questionParams.page = 1
      this.totalQuestion = 0
      this.messages = []
      this.threadDir = 0
      questionsReqId++ // yuklanayotgan kun tozalangan ekranga qaytmasin
      this.questionLoading = false
      this.chatSummary = null
      this.newChatLoading = true
      try {
        const res = await $ApiService.aiConversationService.newChat()
        this.chatSummary = res.data?.data?.xulosa || null
      } catch (error) {
        console.error('AI new chat error:', error)
      } finally {
        this.newChatLoading = false
      }
      this.loadSuggestions()
    },

    // Ovozli savol: 16 kHz mono Int16 PCM → Aida; javob xabari qaytadi.
    async sendVoice(pcm) {
      this.loading = true
      try {
        const response = await this.aidaFetch('voice', pcm.buffer, 'application/octet-stream')
        const msg = await this.readAidaStream(response)
        if (msg.id) this.addToday()
        return msg
      } catch (error) {
        this.pushFailed(error)
        return null
      } finally {
        this.loading = false
      }
    },

    // TTS audio blob URL (ovozli rejim analizator bilan o'zi ijro etadi).
    async speechUrl(id) {
      const res = await $ApiService.aiConversationService.speech({ id })
      return URL.createObjectURL(res.data)
    },

    openVoiceMode() {
      this.stopSpeaking()
      this.cancelEdit()
      this.voiceMode = true
    },
    closeVoiceMode() {
      this.voiceMode = false
    },

    stopSpeaking() {
      this.audio?.pause()
      this.audio = null
      this.speakingKey = null
    },

    // Chat rejimi: javobni ovozda o'qish; qayta bosilsa to'xtaydi.
    async speak(message) {
      const same = this.speakingKey === message?.key
      this.stopSpeaking()
      if (same || !message?.id) return
      this.speakingKey = message.key
      try {
        const audio = new Audio(await this.speechUrl(message.id))
        this.audio = audio
        audio.onended = () => this.stopSpeaking()
        await audio.play()
      } catch (error) {
        this.speakingKey = null
        console.error('AI speech error:', error)
      }
    },

    async sendMessage(e) {
      const store = useAccountStore()
      e?.preventDefault()
      if (this.payload.question?.trim() && !this.loading) {
        const data = { question: this.payload.question.trim() }
        this.messages.push({
          bot: false,
          text: plainHtml(data.question),
          question: data.question,
          photo: store.userPhoto,
          time: Utils.timeOnlyHour(new Date()),
          key: uuidv4(),
          fresh: true // faqat hozir kelgan xabar animatsiya bilan chiqadi
        })
        this.payload.question = ''
        this.editing = null
        this.scrollToAnswer()

        await this.conversation(data)
      }
    },

    // Chat tarixidan kunni ochish.
    openDay(date) {
      if (this.loading || (this.historyMode && date === this.questionParams.date)) return
      this.cancelEdit()
      this.voiceMode = false // ovozli savol eski kunga tushmasin
      // «Bugun» tarixdan ochilgan bo'lsa ham, unda berilgan savollar saqlanadi.
      if (!this.historyMode || (this.questionParams.date === this.today && !this.questionLoading))
        this.archiveMessage = [...this.messages]
      this.threadDir = date < this.questionParams.date ? -1 : 1
      this.historyMode = true
      this.questionParams.date = date
      this.questionParams.page = 1
      this.questions()
    },
    // Tarixdan bugungi suhbatga qaytish.
    backToToday() {
      this.threadDir = 1
      this.historyMode = false
      this.questionParams.date = this.today
      this.questionParams.page = 1
      this.questions()
    },
    // Kunning birinchi savolidan keyin «Bugun» tarixda darrov paydo bo'ladi (ro'yxat qayta so'ralmaydi).
    addToday() {
      if (!this.list.some((item) => item.date === this.today)) this.list.unshift({ date: this.today })
    },
    togglePin(date) {
      this.pinned = this.pinned.includes(date)
        ? this.pinned.filter((item) => item !== date)
        : [date, ...this.pinned]
      writeSaved(this)
    },
    // Kun suhbati oddiy matn ko'rinishida (nusxalash uchun).
    async dayText(date) {
      const res = await $ApiService.aiConversationService.questions({ params: { date, page: 1 } })
      const all = Array.isArray(res.data.data) ? res.data.data : res.data.data?.data || []
      return [...all]
        .reverse()
        .map((item) => `${item.question ?? ''}\n\n${item.answer ?? ''}`.trim())
        .join('\n\n---\n\n')
    },

    questions(infinity = false) {
      // Kunlar tez almashtirilsa, kechikkan eski javob tashlab yuboriladi.
      const reqId = ++questionsReqId
      this.stopSpeaking()
      this.questionLoading = true
      $ApiService.aiConversationService
        .questions({ params: this.questionParams })
        .then(async (res) => {
          if (reqId !== questionsReqId) return
          let data = []
          // Backend sana bo'yicha massiv qaytaradi (paginatsiyasiz).
          const all = Array.isArray(res.data.data) ? res.data.data : res.data.data?.data || []
          const after = this.historyMode ? 0 : clearedId(this.questionParams.date)
          const list = after ? all.filter((item) => Number(item.id) > after) : all
          ;[...list].reverse().forEach((item) => {
            data.push(this.generateMessage(item.question, false, item))
            data.push(this.generateMessage(item.answer, true, item))
          })

          this.totalQuestion = after ? list.length : (res.data.data?.total ?? list.length)

          this.messages = infinity ? [...data, ...this.messages] : data
          if (!infinity) this.threadVersion++

          await nextTick()
          this.scrollContainer?.scrollTo({
            top: infinity
              ? this.scrollContainer.scrollHeight - this.scrollHeight
              : this.scrollContainer.scrollHeight
          })
        })
        .finally(() => {
          if (reqId === questionsReqId) this.questionLoading = false
        })
    },
    getList(infinity = false) {
      this.listLoading = true
      listRequest = $ApiService.aiConversationService
        .list({ params: this.listParams })
        .then((res) => {
          // NestJS massiv qaytaradi, eski API — { data, pagination }.
          const body = res.data.data
          const data = Array.isArray(body) ? body : body?.data || []
          this.totalList = body?.pagination?.total ?? data.length
          this.list = infinity ? [...this.list, ...data] : data
        })
        .finally(() => {
          this.listLoading = false
        })
      return listRequest
    },
    // Kalendar uchun hamma kunlar kerak: ro'yxat sahifalab kelsa, qolgani ham olinadi.
    async loadAllDays() {
      try {
        if (this.listLoading) await listRequest
        while (this.totalList > this.list.length) {
          const loaded = this.list.length
          // Xatodan keyin ham sahifa tashlab ketilmasin.
          this.listParams.page = Math.floor(loaded / this.listParams.per_page) + 1
          await this.getList(true)
          if (this.list.length === loaded) return
        }
      } catch {
        // Xato matnini so'rovning o'zi ko'rsatadi; yuklangan kunlar tanlanaveradi.
      }
    },
    generateMessage(message, isBot, item) {
      const store = useAccountStore()
      return {
        id: item.id,
        bot: isBot,
        text: isBot ? DOMPurify.sanitize(marked.parse(message ?? '')) : plainHtml(message),
        question: isBot ? undefined : message,
        photo: isBot ? ' ' : store.userPhoto,
        like: item.like,
        meta: isBot ? (item.meta ?? null) : null,
        voice: !isBot && item.kind === 'voice',
        time: Utils.timeOnlyHour(item.created_at || item.date),
        key: uuidv4()
      }
    },
    // 2 = foydali, 3 = foydasiz. Saqlanmasa eski holat qaytadi.
    like(key, isLike) {
      const message = this.messages.find((v) => v.key === key)
      const like = isLike ? 2 : 3
      if (!message || message.like === like) return
      const old = message.like
      message.like = like
      $ApiService.aiConversationService.like({ id: message.id, data: { like } }).catch(() => {
        message.like = old
      })
    }
  }
})
