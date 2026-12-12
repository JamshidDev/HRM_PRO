// Ovozli rejim signallari: Web Audio bilan sintez qilinadi (fayl kerak emas).
let ctx = null

const audio = () => {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

// Bitta yumshoq "qo'ng'iroqcha" tovushi: sinus + oktava ustki tonlar, tez hujum, eksponensial so'nish.
const bell = (c, freq, at, dur, gain) => {
  const out = c.createGain()
  out.gain.setValueAtTime(0.0001, at)
  out.gain.exponentialRampToValueAtTime(gain, at + 0.012)
  out.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  out.connect(c.destination)
  for (const [mul, g] of [
    [1, 1],
    [2, 0.18],
    [3, 0.06]
  ]) {
    const o = c.createOscillator()
    const og = c.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(freq * mul, at)
    og.gain.value = g
    o.connect(og).connect(out)
    o.start(at)
    o.stop(at + dur + 0.05)
  }
}

// start: ko'tariluvchi ikki nota · send: qisqa yumshoq "tik" · end: tushuvchi ikki nota · error: past ikki zarba.
const CUES = {
  start: [
    [659.25, 0, 0.35, 0.16],
    [987.77, 0.09, 0.5, 0.14]
  ],
  send: [[880, 0, 0.18, 0.08]],
  listen: [[1174.66, 0, 0.16, 0.05]],
  end: [
    [987.77, 0, 0.3, 0.13],
    [587.33, 0.1, 0.45, 0.13]
  ],
  error: [
    [233.08, 0, 0.22, 0.14],
    [196, 0.14, 0.3, 0.14]
  ]
}

export const playCue = (name) => {
  try {
    const c = audio()
    const t0 = c.currentTime + 0.01
    for (const [f, dt, dur, g] of CUES[name] || []) bell(c, f, t0 + dt, dur, g)
    return (Math.max(...(CUES[name] || [[0, 0, 0]]).map(([, dt, dur]) => dt + dur)) || 0) * 1000
  } catch {
    return 0
  }
}
