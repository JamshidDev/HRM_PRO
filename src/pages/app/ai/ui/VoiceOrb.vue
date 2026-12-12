<script setup>
  // Ovozli rejim shari: WebGL shader, ovoz chastotalariga (past/o'rta/yuqori) javob beradi.
  const props = defineProps({
    // Har kadrda o'qiladigan, reaktiv bo'lmagan obyekt: { low, mid, high, all }.
    levels: { type: Object, required: true },
    state: { type: String, default: 'idle' },
    size: { type: Number, default: 120 }
  })

  const canvasRef = ref(null)
  const fallback = ref(false)

  // HRM brend palitrasi: [asos, chuqur, bulut] — holatlar orasida silliq o'tiladi.
  const PALETTES = {
    idle: ['#98A2B3', '#667085', '#F2F4F7'],
    listening: ['#2E90FA', '#1570EF', '#EFF8FF'],
    thinking: ['#6172F3', '#3538CD', '#EEF4FF'],
    speaking: ['#1570EF', '#175CD3', '#F5FAFF'],
    error: ['#F04438', '#B42318', '#FEF3F2']
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const pal = PALETTES.idle.map(hex)

  const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`
  // Siluet — aniq doira; ichida pastdan oqib chiquvchi bulut/to'lqin, ovozga qarab ko'tariladi.
  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uLow, uMid, uHigh, uEnergy, uThink, uScale;
uniform vec3 uC1, uC2, uC3;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = m * p; a *= .5; }
  return v;
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - uRes) / min(uRes.x, uRes.y);
  float R = .74 * uScale;
  float r = length(uv);
  float aa = 2. / min(uRes.x, uRes.y);
  float inside = smoothstep(R + aa, R - aa, r);
  if (inside <= 0.) { gl_FragColor = vec4(0.); return; }

  vec2 q = uv / R;                       // doira ichida -1..1
  float t = uTime;

  // Asos: yuqoridan pastga yumshoq gradient.
  vec3 col = mix(uC1, uC2, smoothstep(-1., 1., q.y) * .55);

  // O'ylash: bulut maydoni markaz atrofida aylanadi.
  float rot = uThink * t * .9;
  mat2 Rm = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
  vec2 p = mix(q, Rm * q, uThink);

  // Bulut chizig'i: past chastota ko'taradi, o'rta chastota to'lqinlantiradi.
  float speed = .25 + uEnergy * .9 + uThink * .4;
  vec2 fp = vec2(p.x * 1.3, p.y * 1.1);
  float n = fbm(fp * 1.6 + vec2(t * speed, -t * speed * .35));
  float n2 = fbm(fp * 3.2 + vec2(-t * speed * 1.3, t * .2) + n);
  float level = -.55 + uLow * .55 + uThink * .35 + sin(t * .8) * .03;
  float wave = sin(p.x * 3.2 + t * (1.2 + uMid * 3.)) * (.05 + uMid * .12);
  float h = level + wave + (n - .5) * (.55 + uMid * .4) + (n2 - .5) * .25;
  float cloud = smoothstep(h + .18, h - .22, p.y);
  // Ichki yorug' qatlam — yuqori chastotada yorqinlashadi.
  float wisp = smoothstep(.55, .95, fbm(fp * 2.4 + vec2(t * speed * .7, t * .5) + n2)) * (.25 + uHigh * .6);

  col = mix(col, uC3, clamp(cloud * .92 + wisp * (1. - cloud) * .55, 0., 1.));

  // Hajm: chekka sal qoraroq, yuqori chapda yumshoq yaltirash.
  float rr = clamp(r / R, 0., 1.);
  col *= 1. - pow(rr, 6.) * .18;
  vec2 hl = q - vec2(-.35, .45);
  col += vec3(1.) * exp(-dot(hl, hl) * 4.) * .08;

  gl_FragColor = vec4(col, inside);
}`

  let gl = null
  let prog = null
  let raf = 0
  const u = {}
  const cur = { low: 0, mid: 0, high: 0, all: 0, think: 0 }

  const compile = (type, src) => {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh))
    return sh
  }

  const init = () => {
    const cv = canvasRef.value
    gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: true, alpha: true })
    if (!gl) throw new Error('webgl unavailable')
    prog = gl.createProgram()
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    for (const n of [
      'uRes',
      'uTime',
      'uLow',
      'uMid',
      'uHigh',
      'uEnergy',
      'uThink',
      'uScale',
      'uC1',
      'uC2',
      'uC3'
    ]) {
      u[n] = gl.getUniformLocation(prog, n)
    }
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  }

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const cv = canvasRef.value
    if (!cv || !gl) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(cv.clientWidth * dpr)
    if (cv.width !== w) {
      cv.width = w
      cv.height = w
    }
    gl.viewport(0, 0, w, w)

    // Ranglar va darajalar silliq: hujum tez, so'nish sekin.
    const target = (PALETTES[props.state] || PALETTES.idle).map(hex)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) pal[i][j] += (target[i][j] - pal[i][j]) * 0.05
    const L = props.levels
    for (const k of ['low', 'mid', 'high', 'all']) {
      const tv = L[k] || 0
      cur[k] += (tv - cur[k]) * (tv > cur[k] ? 0.3 : 0.07)
    }
    cur.think += ((props.state === 'thinking' ? 1 : 0) - cur.think) * 0.04
    const motion = reduceMotion ? 0.25 : 1

    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(u.uRes, w, w)
    gl.uniform1f(u.uTime, (now / 1000) * motion)
    gl.uniform1f(u.uLow, cur.low * motion)
    gl.uniform1f(u.uMid, cur.mid * motion)
    gl.uniform1f(u.uHigh, cur.high)
    gl.uniform1f(u.uEnergy, cur.all)
    gl.uniform1f(u.uThink, cur.think)
    // Ovoz kuchiga qarab shar sal kattalashadi (ChatGPT kabi), o'ylashda nafas oladi.
    gl.uniform1f(u.uScale, 0.94 + cur.all * 0.08 * motion + Math.sin(now / 650) * 0.012 * cur.think)
    gl.uniform3fv(u.uC1, pal[0])
    gl.uniform3fv(u.uC2, pal[1])
    gl.uniform3fv(u.uC3, pal[2])
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  onMounted(() => {
    try {
      init()
      raf = requestAnimationFrame(frame)
    } catch (e) {
      console.warn('voice orb fallback:', e?.message)
      fallback.value = true
    }
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(raf)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  })
</script>

<template>
  <div class="voice-orb-wrap" :data-state="state" :style="{ width: `${size}px` }">
    <canvas v-if="!fallback" ref="canvasRef" class="voice-orb-canvas"></canvas>
    <div v-else class="voice-orb-fallback"></div>
  </div>
</template>

<style scoped>
  .voice-orb-wrap {
    aspect-ratio: 1;
    display: grid;
    place-items: center;
  }
  .voice-orb-canvas {
    width: 100%;
    height: 100%;
  }
  .voice-orb-fallback {
    width: 74%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: linear-gradient(180deg, #2e90fa 45%, #eff8ff);
    animation: orb-breathe 3s ease-in-out infinite;
  }
  @keyframes orb-breathe {
    50% {
      transform: scale(1.05);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .voice-orb-fallback {
      animation: none;
    }
  }
</style>
