// Medalning 3D sahnasi (three.js). Faqat 3D oyna ochilganda yuklanadi, ilovaning qolgan qismiga ta'sir qilmaydi.
// Model tuzilishi: `ribbon` (lenta) + `swing` (halqa va medal, halqa atrofida tebranadi).
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const TURN = Math.PI * 2
const MAX_TILT = 0.9
const MIN_ZOOM = 0.7
const MAX_ZOOM = 3.2
const clamp = (v, min, max) => Math.min(Math.max(v, min), max)

// Metall shu yorug' panellarni aks ettiradi: [eni, bo'yi, x, y, z, yorqinlik, rang]
const PANELS = [
  [9, 5, -4, 8, 6, 7, 0xfff6e8],
  [3, 10, -10, 1, 3, 5, 0xffffff],
  [2.4, 10, 10, 2, 2, 6, 0xeaf1ff],
  [7, 3, 3, -8, 6, 1.4, 0xffe2bd],
  [5, 5, 2, 2, 12, 1.1, 0xffffff],
  [12, 3, 0, 6, -9, 2.5, 0xffffff]
]

const disposeTree = (root) =>
  root.traverse((o) => {
    if (!o.isMesh) return
    o.geometry.dispose()
    for (const value of Object.values(o.material)) if (value?.isTexture) value.dispose()
    o.material.dispose()
  })

const createEnvironment = (renderer) => {
  const studio = new THREE.Scene()
  studio.background = new THREE.Color(0.17, 0.165, 0.16)
  for (const [w, h, x, y, z, light, color] of PANELS) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(light), side: THREE.DoubleSide })
    )
    panel.position.set(x, y, z)
    panel.lookAt(0, 0, 0)
    studio.add(panel)
  }
  const generator = new THREE.PMREMGenerator(renderer)
  const target = generator.fromScene(studio, 0.02)
  generator.dispose()
  disposeTree(studio)
  return target
}

/** `calm` = foydalanuvchi harakatni kamaytirgan: burilish darrov, tebranishsiz. WebGL bo'lmasa xato tashlaydi. */
export const createMedalScene = (canvas, { calm = false } = {}) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.VSMShadowMap

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 120)
  const environment = createEnvironment(renderer)
  scene.environment = environment.texture

  const light = new THREE.DirectionalLight(0xfff3e0, 1.9)
  light.position.set(-3.5, 6.5, 13)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, { left: -7, right: 7, top: 8, bottom: -9, near: 1, far: 32 })
  Object.assign(light.shadow, { radius: 22, blurSamples: 20, bias: -0.0006, normalBias: 0.04 })
  scene.add(light)

  // Orqadagi «devor»: o'zi ko'rinmaydi, faqat soyani tutadi
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.17 }))
  wall.position.z = -3.6
  wall.receiveShadow = true
  scene.add(wall)

  const holder = new THREE.Group()
  scene.add(holder)

  // now = hozirgi, to = boradigan holat; swing = tebranish burchagi va tezligi
  const now = { ry: 0, rx: 0, zoom: 1 }
  const to = { ry: -0.35, rx: 0.06, zoom: 1 }
  const swing = { z: 0, vz: 0, x: 0, vx: 0 }
  let model = null
  let size = { w: 6, h: 10 }
  let distance = 20
  let frames = 2 // chizilishi kerak bo'lgan kadrlar: tinch turganda hech narsa chizilmaydi
  let rafId = 0
  let last = performance.now()
  let disposed = false

  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const tan = Math.tan((camera.fov * Math.PI) / 360)
    distance = Math.max(size.h / 2 / tan / 0.86, (size.w + 0.6) / 2 / tan / camera.aspect / 0.9)
    frames = 2
  }

  const step = (dt) => {
    const k = calm ? 1 : 1 - Math.exp(-dt * 5.5)
    now.ry += (to.ry - now.ry) * k
    now.rx += (to.rx - now.rx) * k
    now.zoom += (to.zoom - now.zoom) * k
    if (!calm) {
      swing.vz += (-swing.z * 38 - swing.vz * 2.2) * dt
      swing.z = clamp(swing.z + swing.vz * dt * 6, -0.22, 0.22)
      swing.vx += (-swing.x * 38 - swing.vx * 2.6) * dt
      swing.x = clamp(swing.x + swing.vx * dt * 6, -0.15, 0.15)
    }
    const moving =
      Math.abs(to.ry - now.ry) +
      Math.abs(to.rx - now.rx) +
      Math.abs(to.zoom - now.zoom) +
      Math.abs(swing.z) +
      Math.abs(swing.vz) +
      Math.abs(swing.x) +
      Math.abs(swing.vx)
    if (moving > 0.0008) frames = 2
  }

  const draw = () => {
    holder.rotation.set(now.rx, now.ry, 0)
    model?.getObjectByName('swing')?.rotation.set(swing.x, 0, swing.z)
    camera.position.set(0, 0, distance / now.zoom)
    renderer.render(scene, camera)
  }

  const loop = (time) => {
    step(Math.min(0.05, Math.max(0, time - last) / 1000))
    last = time
    if (frames > 0) {
      frames--
      draw()
    }
    rafId = requestAnimationFrame(loop)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  rafId = requestAnimationFrame(loop)

  return {
    async load(url) {
      const { scene: root } = await new GLTFLoader().loadAsync(url)
      if (disposed) return disposeTree(root)
      const box = new THREE.Box3().setFromObject(root)
      root.position.y = -box.getCenter(new THREE.Vector3()).y
      size = { w: box.max.x - box.min.x, h: box.max.y - box.min.y }
      const anisotropy = renderer.capabilities.getMaxAnisotropy()
      root.traverse((o) => {
        if (!o.isMesh) return
        o.castShadow = true
        o.receiveShadow = true
        for (const key of ['map', 'normalMap', 'roughnessMap']) {
          if (o.material[key]) o.material[key].anisotropy = anisotropy
        }
      })
      model = root
      holder.add(root)
      // Yon tomondan burilib chiqadi va halqasida tebranadi
      if (!calm) {
        now.ry = to.ry - 1.5
        swing.vz = 0.05
      }
      resize()
    },
    /** Sudrash: px bo'yicha siljish */
    drag(dx, dy) {
      to.ry += dx * 0.009
      to.rx = clamp(to.rx + dy * 0.006, -MAX_TILT, MAX_TILT)
      swing.vz += dx * 0.0007
      swing.vx += dy * 0.0005
    },
    /** Oldi (false) yoki orqasi (true): eng yaqin tomonga buriladi */
    face(back) {
      const angle = back ? Math.PI : 0
      to.ry = angle + Math.round((to.ry - angle) / TURN) * TURN
      to.rx = 0.04
    },
    spin() {
      to.ry += TURN
      swing.vz += 0.05
    },
    zoom(factor) {
      to.zoom = clamp(to.zoom * factor, MIN_ZOOM, MAX_ZOOM)
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(rafId)
      observer.disconnect()
      disposeTree(scene)
      environment.dispose()
      light.shadow.map?.dispose()
      renderer.dispose()
      // Brauzer bir vaqtda ~16 ta WebGL oynaga ruxsat beradi: darrov bo'shatamiz
      renderer.forceContextLoss()
    }
  }
}
