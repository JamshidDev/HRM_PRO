<script setup>
  /**
   * «2026-yil yakunlari» banneri: aylanadigan hajmli logotip.
   *
   * Logotip bitta <canvas> da chiziladi. Ilgari 15 ta ustma-ust <img> (CSS 3D + filter) edi: har biri videokartada
   * alohida qatlam bo'lib, Chrome sahifaning boshqa joylarini (archa yonini) qoraytirib qo'yardi.
   */
  import logo from '@/assets/images/yearReview/uty.webp'

  const LAYERS = 15
  const DEPTH = 1 / 300 // qatlamlar orasi, logotip eniga nisbatan
  const FIRST_DELAY = 3000
  const PAUSE = 4800
  const SPIN = 3200
  const HOVER_SPIN = 1600
  const SPINS = 3 // to'xtovsiz aylansa, ochiq turgan sahifa doim yuk bo'lardi

  const canvasRef = ref(null)
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  let face = null // old / orqa yuzi (yorqin)
  let side = null // ichki qatlamlar (to'q)
  let raf = 0
  let timer = 0
  let sizeObserver = null

  const tinted = (img, filter) => {
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    const g = c.getContext('2d')
    g.filter = filter
    g.drawImage(img, 0, 0)
    return c
  }

  // angle: 0 … 2π. Qatlamlar uzoqdan yaqinga chiziladi
  const draw = (angle) => {
    const canvas = canvasRef.value
    if (!canvas || !face) return
    const g = canvas.getContext('2d')
    const { width: W, height: H } = canvas
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, W, H)
    g.imageSmoothingQuality = 'high'
    for (let k = 0; k < LAYERS; k++) {
      const n = cos >= 0 ? k : LAYERS - 1 - k
      const z = (n - (LAYERS - 1) / 2) * DEPTH * W
      g.setTransform(cos, 0, 0, 1, W / 2 + z * sin, 0)
      g.drawImage(n === 0 || n === LAYERS - 1 ? face : side, -W / 2, 0, W, H)
    }
  }

  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

  const spin = (duration, onDone) => {
    if (raf || !face) return
    let start = 0
    const step = (now) => {
      start ||= now
      const t = Math.min((now - start) / duration, 1)
      draw(ease(t) * Math.PI * 2)
      raf = t < 1 ? requestAnimationFrame(step) : 0
      if (!raf) onDone?.()
    }
    raf = requestAnimationFrame(step)
  }

  const autoSpin = (left, delay) => {
    if (left) timer = setTimeout(() => spin(SPIN, () => autoSpin(left - 1, PAUSE)), delay)
  }

  const onHover = () => {
    if (!still) spin(HOVER_SPIN)
  }

  const resize = () => {
    const canvas = canvasRef.value
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(canvas.offsetWidth * dpr)
    canvas.height = Math.round(canvas.offsetHeight * dpr)
    draw(0)
  }

  onMounted(async () => {
    const img = new Image()
    img.src = logo
    await img.decode().catch(() => null)
    if (!canvasRef.value || !img.naturalWidth) return
    face = tinted(img, 'brightness(1.12) contrast(1.05)')
    side = tinted(img, 'brightness(0.62) saturate(1.1)')
    sizeObserver = new ResizeObserver(resize)
    sizeObserver.observe(canvasRef.value)
    if (!still) autoSpin(SPINS, FIRST_DELAY)
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(raf)
    clearTimeout(timer)
    sizeObserver?.disconnect()
  })
</script>

<template>
  <span class="year-banner" @mouseenter="onHover">
    <span class="year-banner__coin" aria-hidden="true">
      <canvas ref="canvasRef" class="year-banner__logo"></canvas>
    </span>
    <span class="year-banner__text">
      HRM PRO<br />2026-yil<br />yakunlari<br />
      <span class="year-banner__more">Ko'rish</span>
    </span>
  </span>
</template>

<style scoped>
  .year-banner {
    position: absolute;
    inset: 0;
    container-type: size;
    text-align: left;
    color: #fff;
    background: linear-gradient(100deg, #0b49b8, #1478dc 55%, #1b8fe6);
  }

  .year-banner__text {
    position: absolute;
    top: 50%;
    left: 6cqw;
    translate: 0 -50%;
    font-size: 5.6cqw;
    font-weight: 700;
    line-height: 1.12;
    letter-spacing: -0.02em;
  }

  .year-banner__more {
    display: inline-block;
    margin-top: 2.2cqw;
    padding: 1.3cqw 3cqw;
    border-radius: 2.4cqw;
    font-size: 2.9cqw;
    font-weight: 600;
    letter-spacing: 0;
    color: #0b49b8;
    background: #fff;
  }

  .year-banner__coin {
    --w: 60cqh;
    position: absolute;
    top: 50%;
    right: 9cqw;
    width: var(--w);
    aspect-ratio: 393 / 518;
    translate: 0 -50%;
  }

  .year-banner__coin::before {
    content: '';
    position: absolute;
    inset: -14% -34%;
    border-radius: 50%;
    background: radial-gradient(
      closest-side,
      rgb(214 240 255 / 0.62),
      rgb(150 215 255 / 0.25) 55%,
      transparent
    );
  }

  .year-banner__logo {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
</style>
