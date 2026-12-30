// Ovozli rejim shakli, suyuq tomchi: uch qatlamli yumshoq shakl (Canvas 2D).
// s = { c: [och, to'q], l: ovoz 0..1, p: faza, t: vaqt, think: 0..1 }.
// Faza (p) tezlikka qarab yig'iladi: holat almashganda harakat sakramaydi.
const rgb = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`
const TAU = Math.PI * 2

export const drawOrb = (g, w, { c, l, p, t, think }) => {
  const R = w * 0.28
  for (let k = 2; k >= 0; k--) {
    g.beginPath()
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * TAU
      const bend =
        Math.sin(a * 3 + p * (1.4 + k * 0.4) + k) * 0.55 +
        Math.sin(a * 2 - p * 1.1 + k * 2) * 0.8 +
        Math.sin(a * 5 + t * 3) * 0.5 * think
      const r = R * (1 + k * 0.13 + l * 0.15) + w * (0.012 + l * 0.045) * bend
      g.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r)
    }
    const alpha = [1, 0.3, 0.15][k]
    const fill = g.createLinearGradient(0, w * 0.2, 0, w * 0.8)
    fill.addColorStop(0, rgb(c[0], alpha))
    fill.addColorStop(1, rgb(c[1], alpha))
    g.fillStyle = fill
    g.fill()
  }
  g.fillStyle = 'rgba(255,255,255,.28)'
  g.beginPath()
  g.ellipse(w * 0.42, w * 0.37, w * 0.09, w * 0.045, -0.6, 0, TAU)
  g.fill()
}
