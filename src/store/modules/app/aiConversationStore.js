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
const apiUrl = import.meta.env.VITE_API_URL

const { t } = i18n.global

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

// Foydalanuvchi turgan HRM sahifasi; AI sahifasining o'zi hisobga olinmaydi.
const currentPage = () => {
  const path = window.location.pathname
  return path.startsWith(AppPaths.AIConversation) ? undefined : path
}

export const useAIConversationStore = defineStore('AIConversationStore', {
  state: () => ({
    loading: false,
    payload: {
      question: null
    },
    today: Utils.timeToZone(new Date()),
    controller: new AbortController(),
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
    async readAidaStream(response, voice = false) {
      if (!response.ok && response.status !== 200) throw new Error(`HTTP ${response.status}`)
      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      const time = Utils.timeOnlyHour(new Date())
      let buffer = ''
      let botIndex = voice ? null : this.messages.length
      let msg = { id: null, bot: true, text: '', photo: ' ', time, key: uuidv4(), meta: null }
      const render = () => {
        if (botIndex === null) botIndex = this.messages.length
        this.messages[botIndex] = { ...msg, key: msg.key }
        nextTick(() =>
          this.scrollContainer?.scrollTo({
            top: this.scrollContainer.scrollHeight,
            behavior: 'smooth'
          })
        )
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
                text: heard,
                photo: useAccountStore().userPhoto,
                time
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

    async aidaFetch(path, body, contentType) {
      const token = localStorage.getItem(useAppSetting.tokenKey) || null
      const url = `${apiUrl}/api/v1/ai/${path}`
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
        body
      })
    },

    async conversation(data) {
      this.loading = true
      try {
        const response = await this.aidaFetch(
          'ask',
          JSON.stringify({ ...data, sahifa: currentPage() }),
          'application/json'
        )
        await this.readAidaStream(response)
      } catch (error) {
        console.error('AI stream error:', error)
      } finally {
        this.loading = false
      }
    },

    // Variant chipi: shu amal bo'yicha qayta so'raladi.
    async sendVariant(variant) {
      if (this.loading) return
      this.messages.push({
        bot: false,
        text: variant.nomi,
        photo: useAccountStore().userPhoto,
        time: Utils.timeOnlyHour(new Date())
      })
      await this.conversation({ question: variant.nomi, amal_id: variant.id })
    },

    // Taklif chipi: tayyor savol bir bosishda yuboriladi.
    async sendSuggestion(text) {
      if (this.loading) return
      this.payload.question = text
      await this.sendMessage()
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
      this.stopSpeaking()
      const lastId = Math.max(
        clearedId(this.today),
        ...(this.historyMode ? this.archiveMessage : this.messages).map((m) => Number(m.id) || 0)
      )
      localStorage.setItem(clearedKey(), JSON.stringify({ date: this.today, id: lastId }))
      this.historyMode = false
      this.archiveMessage = []
      this.questionParams.date = this.today
      this.questionParams.page = 1
      this.totalQuestion = 0
      this.messages = []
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
        return await this.readAidaStream(response, true)
      } catch (error) {
        console.error('AI voice error:', error)
        return null
      } finally {
        this.loading = false
      }
    },

    // Gapirayotganda ko'rsatiladigan matn (faqat tanish — savol yuborilmaydi, tarixga yozilmaydi).
    async transcribe(pcm) {
      const response = await this.aidaFetch(
        'voice/transcribe',
        pcm.buffer,
        'application/octet-stream'
      )
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return String((await response.json())?.data?.text ?? '')
    },

    // TTS audio blob URL (ovozli rejim analizator bilan o'zi ijro etadi).
    async speechUrl(id) {
      const res = await $ApiService.aiConversationService.speech({ id })
      return URL.createObjectURL(res.data)
    },

    openVoiceMode() {
      this.stopSpeaking()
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
      if (this.payload.question.trim().length > 0 && !this.loading) {
        const data = {
          ...this.payload
        }
        this.messages.push({
          bot: false,
          text: this.payload.question,
          photo: store.userPhoto,
          time: Utils.timeOnlyHour(new Date())
        })
        this.payload.question = ''
        await nextTick()
        this.scrollContainer.scrollTo({
          top: this.scrollContainer.scrollHeight,
          behavior: 'smooth'
        })

        await this.conversation(data)
      }
    },

    questions(infinity = false) {
      this.questionLoading = true
      $ApiService.aiConversationService
        .questions({ params: this.questionParams })
        .then(async (res) => {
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

          await nextTick()
          this.scrollContainer.scrollTo({
            top: infinity
              ? this.scrollContainer.scrollHeight - this.scrollHeight
              : this.scrollContainer.scrollHeight
          })
        })
        .finally(() => {
          this.questionLoading = false
        })
    },
    getList(infinity = false) {
      this.listLoading = true
      $ApiService.aiConversationService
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
    },
    generateMessage(message, isBot, item) {
      const store = useAccountStore()
      return {
        id: item.id,
        bot: isBot,
        text: DOMPurify.sanitize(marked.parse(message)),
        photo: isBot ? ' ' : store.userPhoto,
        like: item.like,
        meta: isBot ? (item.meta ?? null) : null,
        voice: !isBot && item.kind === 'voice',
        time: Utils.timeOnlyHour(item.created_at || item.date),
        key: uuidv4()
      }
    },
    like(key, isLike) {
      const index = this.messages.findIndex((v) => v.key === key)
      const id = this.messages[index].id
      this.messages[index].like = isLike ? 2 : 3
      $ApiService.aiConversationService
        .like({ id, data: { like: isLike ? 2 : 3 } })
        .then((res) => {})
    }
  }
})
