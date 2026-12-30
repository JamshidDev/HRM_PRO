<script setup>
  import { Dismiss24Regular, MicOff24Regular, Mic24Regular } from '@vicons/fluent'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import VoiceOrb from './VoiceOrb.vue'
  import { playCue } from './voiceCues.js'

  const { t } = i18n.global
  const store = useAIConversationStore()

  // Ovozli suhbat: tinglash → jimlikda yuborish → o'ylash → gapirish → yana tinglash.
  const state = ref('idle') // idle | listening | thinking | loading | speaking | error
  const muted = ref(false)
  const caption = ref('')

  const SPEECH_RMS = 0.02 // gap boshlandi deb hisoblanadigan ovoz darajasi
  const SILENCE_MS = 1200 // gapdan keyingi jimlik — yuborish signali
  const MAX_MS = 60_000 // Aida STT chegarasi
  const MIN_SPEECH_MS = 500

  let ctx = null
  let micStream = null
  let micSource = null
  let micAnalyser = null
  let recorder = null
  let chunks = []
  let speechStart = 0
  let lastVoice = 0
  let audioEl = null
  let outAnalyser = null
  let raf = 0
  let closed = false
  let vadMuteUntil = 0 // signal tovushi mikrofonga gap bo'lib tushmasligi uchun
  const freq = new Uint8Array(128)
  const wave = new Uint8Array(256)
  // Shar uchun chastota darajalari (reaktiv emas — har kadrda o'qiladi).
  const levels = { low: 0, mid: 0, high: 0, all: 0 }

  const stateLabel = computed(() => {
    if (muted.value && state.value === 'listening') return t('aiConversation.voice.muted')
    return t(`aiConversation.voice.state.${state.value}`)
  })
  // Shar uchun holat: ovoz yuklanayotganda ham «o'ylash» harakati davom etadi.
  const orbState = computed(() => {
    if (muted.value && state.value === 'listening') return 'idle'
    return state.value === 'loading' ? 'thinking' : state.value
  })

  const ensureCtx = async () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') await ctx.resume()
  }

  const startMic = async () => {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    })
    micSource = ctx.createMediaStreamSource(micStream)
    micAnalyser = ctx.createAnalyser()
    micAnalyser.fftSize = 256
    micAnalyser.smoothingTimeConstant = 0.75
    micSource.connect(micAnalyser)
    recorder = ctx.createScriptProcessor(4096, 1, 1)
    recorder.onaudioprocess = (e) => {
      if (state.value === 'listening' && !muted.value && speechStart) {
        chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))
      }
      e.outputBuffer.getChannelData(0).fill(0)
    }
    micSource.connect(recorder)
    recorder.connect(ctx.destination)
  }

  const listen = (cue) => {
    if (closed) return
    if (cue) vadMuteUntil = performance.now() + playCue(cue) + 150
    chunks = []
    speechStart = 0
    lastVoice = 0
    state.value = 'listening'
  }

  // Float32 (ctx.sampleRate) → 16 kHz Int16 PCM.
  const toPcm16 = (parts, rate) => {
    const total = parts.reduce((n, c) => n + c.length, 0)
    const ratio = rate / 16000
    const n = Math.floor(total / ratio)
    const pcm = new Int16Array(n)
    let pi = 0
    let ci = 0
    let base = 0
    for (let i = 0; i < n; i++) {
      const src = Math.floor(i * ratio)
      while (src >= base + parts[pi].length) {
        base += parts[pi].length
        pi++
      }
      ci = src - base
      const v = Math.max(-1, Math.min(1, parts[pi][ci]))
      pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff
    }
    return pcm
  }

  const finishUtterance = async () => {
    const parts = chunks
    chunks = []
    state.value = 'thinking'
    caption.value = ''
    const pcm = toPcm16(parts, ctx.sampleRate)
    // Backend 0.5 s dan qisqa yozuvni rad etadi — yubormay qayta tinglaymiz.
    if (pcm.length < 8000) return listen()
    playCue('send')
    const msg = await store.sendVoice(pcm)
    if (closed) return
    if (!msg?.id) {
      // null = so'rov yiqildi (sababi chatda ko'rinadi), id'siz javob = gap eshitilmadi.
      caption.value = msg ? t('aiConversation.voice.tooShort') : ''
      listen()
      return
    }
    await speak(msg.id)
  }

  const speak = async (id) => {
    state.value = 'loading' // matn chatda chiqdi, ovozi yuklanyapti
    try {
      const url = await store.speechUrl(id)
      if (closed) return URL.revokeObjectURL(url)
      audioEl = new Audio(url)
      const src = ctx.createMediaElementSource(audioEl)
      outAnalyser = ctx.createAnalyser()
      outAnalyser.fftSize = 256
      outAnalyser.smoothingTimeConstant = 0.7
      src.connect(outAnalyser)
      outAnalyser.connect(ctx.destination)
      audioEl.onended = () => {
        stopSpeaking()
        listen('listen')
      }
      state.value = 'speaking'
      await audioEl.play()
    } catch (e) {
      console.error('voice speak error', e)
      listen()
    }
  }

  const stopSpeaking = () => {
    if (audioEl) {
      audioEl.onended = null
      audioEl.pause()
      URL.revokeObjectURL(audioEl.src)
    }
    audioEl = null
    outAnalyser = null
  }

  // Doira bosilsa: gapirayotgan bo'lsa to'xtatib tinglaydi, tinglayotgan bo'lsa yuboradi.
  const onOrbClick = () => {
    if (state.value === 'speaking') {
      stopSpeaking()
      listen()
    } else if (state.value === 'listening' && speechStart) {
      finishUtterance()
    }
  }

  const rms = () => {
    micAnalyser.getByteTimeDomainData(wave)
    let sum = 0
    for (let i = 0; i < wave.length; i++) {
      const v = (wave[i] - 128) / 128
      sum += v * v
    }
    return Math.sqrt(sum / wave.length)
  }

  // VAD: gap boshlanishi va undan keyingi jimlikni kuzatadi.
  const tickVad = (now) => {
    if (state.value !== 'listening' || muted.value || !micAnalyser || now < vadMuteUntil) return
    const level = rms()
    if (level > SPEECH_RMS) {
      if (!speechStart) {
        speechStart = now
        caption.value = ''
      }
      lastVoice = now
    }
    if (speechStart) {
      const spoke = lastVoice - speechStart
      if ((now - lastVoice > SILENCE_MS && spoke > MIN_SPEECH_MS) || now - speechStart > MAX_MS) {
        finishUtterance()
      } else if (now - lastVoice > SILENCE_MS) {
        speechStart = 0
        chunks = []
      }
    }
  }

  // Moslashuvchan kuchaytirish: so'nggi cho'qqiga nisbatan normallash (jim mikrofonda ham jonli).
  let peak = 0.2
  const micBtnRef = ref(null)

  const readLevels = () => {
    const mic = state.value === 'listening' && !muted.value
    const an = state.value === 'speaking' ? outAnalyser : mic ? micAnalyser : null
    if (!an) {
      levels.low = levels.mid = levels.high = levels.all = 0
    } else {
      an.getByteFrequencyData(freq)
      const avg = (from, to) => {
        let sum = 0
        for (let i = from; i < to; i++) sum += freq[i]
        return sum / (to - from) / 255
      }
      // fftSize 256 → 128 bin; nutq energiyasi asosan 1–48 binlarda.
      const raw = [avg(1, 6), avg(6, 20), avg(20, 48)]
      const top = Math.max(...raw)
      peak = Math.max(top, peak * 0.995, mic ? 0.12 : 0.2)
      const gain = (mic ? 1.35 : 1.1) / peak
      // Fon shovqinini kesish: juda past signal animatsiyani qimirlatmaydi.
      const gate = (v) => Math.min(1, Math.max(0, v * gain - 0.08) / 0.92)
      levels.low = gate(raw[0])
      levels.mid = gate(raw[1])
      levels.high = gate(raw[2])
      levels.all = Math.min(1, levels.low * 0.5 + levels.mid * 0.35 + levels.high * 0.15)
    }
    micBtnRef.value?.style.setProperty('--lvl', mic ? levels.all.toFixed(3) : '0')
  }

  const loop = (now) => {
    raf = requestAnimationFrame(loop)
    tickVad(now)
    readLevels()
  }

  const toggleMute = () => {
    muted.value = !muted.value
    micStream?.getAudioTracks().forEach((tr) => (tr.enabled = !muted.value))
    if (muted.value) {
      speechStart = 0
      chunks = []
    }
  }

  const close = () => {
    playCue('end')
    store.closeVoiceMode()
  }

  onMounted(async () => {
    raf = requestAnimationFrame(loop)
    try {
      await ensureCtx()
      await startMic()
      listen('start')
    } catch (e) {
      console.error('voice mode mic error', e)
      state.value = 'error'
      playCue('error')
      caption.value = t('aiConversation.voice.micDenied')
    }
  })

  onBeforeUnmount(() => {
    closed = true
    cancelAnimationFrame(raf)
    stopSpeaking()
    recorder?.disconnect()
    micSource?.disconnect()
    micStream?.getTracks().forEach((tr) => tr.stop())
    ctx?.close()
  })
</script>

<template>
  <div class="voice-dock">
    <div class="voice-dock__row">
      <button
        type="button"
        class="voice-dock__orb"
        :disabled="!['speaking', 'listening'].includes(state)"
        :aria-label="state === 'speaking' ? $t('aiConversation.voice.interrupt') : stateLabel"
        @click="onOrbClick"
      >
        <VoiceOrb :levels="levels" :state="orbState" />
      </button>

      <div class="voice-dock__text">
        <div aria-live="polite">
          <Transition name="voice-text" mode="out-in">
            <p :key="stateLabel" class="voice-dock__state">{{ stateLabel }}</p>
          </Transition>
        </div>
        <p v-if="caption" class="voice-dock__caption">{{ caption }}</p>
        <button
          v-if="state === 'speaking'"
          type="button"
          class="voice-dock__interrupt"
          @click="onOrbClick"
        >
          {{ $t('aiConversation.voice.interrupt') }}
        </button>
        <p v-else-if="state === 'listening' && !muted && !caption" class="voice-dock__caption">
          {{ $t('aiConversation.voice.listenHint') }}
        </p>
      </div>

      <button
        ref="micBtnRef"
        type="button"
        :disabled="state === 'error'"
        class="voice-dock__btn voice-dock__btn--mic"
        :class="muted ? 'is-muted' : state === 'listening' ? 'is-live' : ''"
        :aria-pressed="muted"
        :aria-label="$t(muted ? 'aiConversation.voice.unmute' : 'aiConversation.voice.mute')"
        :title="$t(muted ? 'aiConversation.voice.unmute' : 'aiConversation.voice.mute')"
        @click="toggleMute"
      >
        <n-icon size="22">
          <MicOff24Regular v-if="muted" />
          <Mic24Regular v-else />
        </n-icon>
      </button>
      <button
        type="button"
        class="voice-dock__btn voice-dock__btn--end"
        :aria-label="$t('aiConversation.voice.end')"
        :title="$t('aiConversation.voice.end')"
        @click="close"
      >
        <n-icon size="22"><Dismiss24Regular /></n-icon>
      </button>
    </div>
  </div>
</template>

<style scoped>
  /* Yozish maydoni o'rnida turadi: suhbat matnini yopmaydi. */
  .voice-dock {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
    padding: 12px 16px;
    border-radius: 24px;
    border: 1px solid var(--surface-line);
    background: var(--surface-section);
  }
  .voice-dock__row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .voice-dock__orb {
    flex-shrink: 0;
    width: clamp(84px, 24vw, 128px);
    border-radius: 50%;
    cursor: pointer;
    transition: transform 0.25s ease;
  }
  .voice-dock__orb:disabled {
    cursor: default;
  }
  .voice-dock__orb:not(:disabled):active {
    transform: scale(0.97);
  }
  .voice-dock__orb:focus-visible,
  .voice-dock__btn:focus-visible,
  .voice-dock__interrupt:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .voice-text-enter-active,
  .voice-text-leave-active {
    transition:
      opacity 0.14s ease,
      transform 0.14s ease;
  }
  .voice-text-enter-from {
    opacity: 0;
    transform: translateY(5px);
  }
  .voice-text-leave-to {
    opacity: 0;
    transform: translateY(-5px);
  }
  .voice-dock__text {
    min-height: 58px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    flex: 1;
    min-width: 0;
  }
  .voice-dock__state {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--color-textColor0);
  }
  .voice-dock__caption {
    margin: 2px 0 0;
    font-size: 13px;
    line-height: 1.45;
    color: var(--color-textColor2);
  }
  .voice-dock__interrupt {
    margin-top: 8px;
    padding: 6px 12px;
    white-space: nowrap;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
  }
  .voice-dock__interrupt:hover {
    background: color-mix(in srgb, var(--primary-color) 20%, transparent);
  }
  .voice-dock__btn {
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    cursor: pointer;
    color: var(--color-textColor1);
    background: var(--surface-line);
    transition:
      background-color 0.15s ease,
      color 0.15s ease;
  }
  .voice-dock__btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  /* Faol mikrofon: ovoz darajasiga qarab kengayuvchi halqa (--lvl har kadrda yangilanadi). */
  .voice-dock__btn--mic {
    --lvl: 0;
    margin-right: 6px;
    position: relative;
  }
  .voice-dock__btn--mic.is-live {
    background: #d1e9ff;
    color: #1570ef;
    box-shadow:
      0 0 0 calc(2px + var(--lvl) * 9px) rgba(46, 144, 250, 0.22),
      0 0 0 calc(2px + var(--lvl) * 16px) rgba(46, 144, 250, 0.08);
  }
  .voice-dock__btn--mic.is-live::after {
    content: '';
    position: absolute;
    inset: -2px;
    border-radius: 50%;
    border: 2px solid rgba(46, 144, 250, 0.35);
    animation: mic-live 1.8s ease-out infinite;
  }
  @keyframes mic-live {
    to {
      transform: scale(1.6);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .voice-dock__btn--mic.is-live::after {
      animation: none;
    }
  }
  [data-theme='dark'] .voice-dock__btn--mic.is-live {
    background: rgba(46, 144, 250, 0.18);
    color: #84caff;
  }
  .voice-dock__btn.is-muted {
    background: #fee4e2;
    color: #d92d20;
  }
  .voice-dock__btn--end {
    background: var(--primary-color);
    color: #fff;
  }
  @media (max-width: 479.98px) {
    .voice-dock {
      padding: 12px;
    }
    .voice-dock__row {
      gap: 8px;
    }
    .voice-dock__orb {
      width: 72px;
    }
    .voice-dock__state {
      font-size: 15px;
    }
    .voice-dock__caption {
      font-size: 12px;
    }
    .voice-dock__btn--mic {
      margin-right: 2px;
    }
  }
</style>
