import { type Point, type Obj, W, H, pools } from '../engine/map.ts'
import { type Game } from '../engine/journey.ts'
import { type Fight, radius } from '../engine/combat.ts'
type C = CanvasRenderingContext2D
const atlases: Record<string, string> = { f: 'forest', t: 'town', p: 'pets', e: 'foes', g: 'glade' }
const imgs: Record<string, HTMLImageElement> = {}
// Small offsets account for the guardian's antlers crossing the atlas grid.
const bounds: Record<string, [number, number, number, number]> = {
  f9: [256, 512, 256, 225],
  f13: [256, 739, 256, 283],
  f11: [768, 512, 256, 240],
  f15: [768, 756, 256, 268],
}
export const art = (k: string) => (window as any).__art?.[k] || '/art/' + k + '.webp'
export const picture = (k: string) => {
  const n = Number(k.slice(1)),
    d = k[0] === 'f' ? 4 : 5
  return (
    '<i class="art" style="background-image:url(' +
    art(atlases[k[0]]) +
    ');background-size:' +
    d * 100 +
    '%;background-position:' +
    ((n % d) / (d - 1)) * 100 +
    '% ' +
    (Math.floor(n / d) / (d - 1)) * 100 +
    '%"></i>'
  )
}
export const loaded = Promise.all(
  Object.entries(atlases).map(async ([k, v]) => {
    const im = new Image()
    im.src = art(v)
    await im.decode()
    imgs[k] = im
  }),
)
function sprite(c: C, key: string, x: number, y: number, w: number, flip = false, sy = 1) {
  const im = imgs[key[0]],
    cols = key[0] === 'f' ? 4 : 5,
    n = Number(key.slice(1)),
    d = im.width / cols
  c.save()
  c.translate(x, y)
  c.scale(flip ? -1 : 1, sy)
  const [u, v, a, b] = bounds[key] || [(n % cols) * d, Math.floor(n / cols) * d, d, d]
  c.drawImage(im, u + 1, v + 1, a - 2, b - 2, -w / 2, -0.91 * w, w, w)
  c.restore()
}
function oval(c: C, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, 7)
  c.fill()
}
function halo(c: C, x: number, y: number, r: number, a: string, b = 'transparent') {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, a)
  g.addColorStop(1, b)
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function tag(c: C, x: number, y: number, text: string, color: string) {
  c.font = '800 16px "Nunito Sans", sans-serif'
  const w = c.measureText(text).width + 22
  c.beginPath()
  c.roundRect(x - w / 2, y - 14, w, 27, 13)
  c.fillStyle = '#061d1aeb'
  c.fill()
  c.strokeStyle = color
  c.lineWidth = 1.3
  c.stroke()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y + 0.5)
}
export type Floater = Point & { text: string; time: number; color: string }
export class World {
  c: C
  floor = document.createElement('canvas')
  stamp = ''
  width = 490
  height = 830
  cx = 560
  cy = 690
  zoom = 1
  fx: Floater[] = []
  left = false
  up = false
  canvas: HTMLCanvasElement
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.c = canvas.getContext('2d', { alpha: false })!
    this.resize()
  }
  resize() {
    const { width: w, height: h } = this.canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio, 2.4)
    this.canvas.width = w * dpr
    this.canvas.height = h * dpr
    this.zoom = Math.max(w / 504, h / 973)
    this.width = w / this.zoom
    this.height = h / this.zoom
    this.c.setTransform(this.zoom * dpr, 0, 0, this.zoom * dpr, 0, 0)
  }
  from(x: number, y: number) {
    const rect = this.canvas.getBoundingClientRect()
    return {
      x: this.cx - this.width / 2 + (x - rect.left) / this.zoom,
      y: this.cy - this.height / 2 + (y - rect.top) / this.zoom,
    }
  }
  float(p: Point, text: string, color = '#fff0a4') {
    this.fx.push({ x: p.x, y: p.y - 80, text, color, time: performance.now() })
  }
  terrain(s: Game) {
    const key = s.area + s.region
    if (key === this.stamp) return
    this.stamp = key
    this.floor.width = W
    this.floor.height = H
    const c = this.floor.getContext('2d')!
    let seed = 488 + s.region
    function rnd() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const cave = s.area === 'ruin'
    c.filter = cave
      ? 'brightness(.43) saturate(.55) hue-rotate(70deg)'
      : s.area === 'home'
        ? 'sepia(.2)'
        : [
            'saturate(.88) brightness(.93)',
            'hue-rotate(55deg) brightness(.75)',
            'hue-rotate(-59deg) saturate(1.35)',
            'hue-rotate(96deg) brightness(.70)',
            'hue-rotate(129deg) saturate(.53) brightness(1.2)',
            'hue-rotate(190deg) brightness(.58)',
          ][s.region]
    c.save()
    if (s.region % 2 && s.area === 'wild') {
      c.translate(W, 0)
      c.scale(-1, 1)
    }
    c.drawImage(imgs.g, 0, 0, W, H)
    c.restore()
    c.filter = 'none'
    if (cave) {
      for (let j = 0; j < 24; j++)
        for (let i = 0; i < 19; i++) {
          const x = i * 68 - 34 * (j % 2),
            y = j * 48
          c.fillStyle = 'rgba(81,118,116,' + (0.06 + rnd() * 0.19) + ')'
          c.strokeStyle = '#10212a90'
          c.beginPath()
          c.roundRect(x, y, 66, 46, 4)
          c.fill()
          c.stroke()
        }
      for (let i = 0; i < 12; i++) {
        const x = 560 + Math.cos((i * Math.PI) / 6) * 156,
          y = 221 + Math.sin((i * Math.PI) / 6) * 133
        oval(c, x, y, 15, 12, '#233d41')
        oval(c, x, y, 9, 7, '#cfa95d')
        halo(c, x, y, 34, '#f9b72a9e')
      }
    }
    for (const [x, y, w, h] of pools(s)) {
      for (let i = 0; i < 5; i++)
        oval(
          c,
          x,
          y,
          w + 13 - i * 3,
          h + 13 - i * 3,
          ['#1b391c5c', '#b6ab60', '#445f36', '#223e38', '#1c5451'][i],
        )
      c.save()
      c.clip()
      const g = c.createRadialGradient(x - 23, y, 0, x, y, h)
      g.addColorStop(0, cave ? '#001d25' : '#0a4951')
      g.addColorStop(0.8, cave ? '#155055' : '#178381')
      g.addColorStop(1, '#52b9a2')
      c.fillStyle = g
      c.fillRect(x - w, y - h, 2 * w, 2 * h)
      for (let i = 0; i < 300; i++)
        oval(
          c,
          x + (rnd() - 0.5) * 2 * w,
          y + (rnd() - 0.5) * 2 * h,
          1 + rnd() * 14,
          rnd() * 1.8,
          '#92ecdc3a',
        )
      c.restore()
      for (let i = 0; i < 76; i++) {
        const a = rnd() * Math.PI * 2,
          u = x + Math.sin(a) * (w + 7),
          v = y + Math.cos(a) * (h + 5),
          r = 3 + rnd() * 8
        oval(c, u, v, r, r * 0.75, '#183229')
        oval(c, u, v - 2, r * 0.95, r * 0.6, cave ? '#526968' : rnd() < 0.7 ? '#75884a' : '#aaab84')
        oval(c, u - r * 0.1, v - 4, r * 0.65, r * 0.33, '#daefbc33')
        if (!cave && i % 3 === 0) sprite(c, 'f14', u, v + 6, 21 + rnd() * 25)
      }
      for (let i = 0; i < 9; i++) {
        const a = rnd() * 6.28,
          u = x + Math.sin(a) * (w - 22),
          v = y + Math.cos(a) * (h - 23)
        oval(c, u, v, 10, 7, '#4e944c')
        oval(c, u, v - 2, 9, 5, '#87b757')
        if (i % 3 === 0) oval(c, u, v - 6, 5, 4, '#ffd3c7')
      }
    }
    for (let i = 0; i < 80; i++) {
      const edge = i % 4,
        x = edge < 2 ? rnd() * W : edge === 2 ? rnd() * 64 : W - rnd() * 67,
        y = edge < 2 ? (edge === 1 ? H - rnd() * 20 : rnd() * 90) : rnd() * H
      sprite(c, cave ? 'f9' : 'f4', x, y + 40, 95 + rnd() * 114, i % 2 === 1)
    }
    for (const [x, y, w] of cave
      ? [
          [255, 322, 90],
          [831, 388, 90],
          [380, 806, 80],
          [732, 755, 100],
          [289, 965, 137],
          [876, 948, 100],
        ]
      : [
          [272, 790, 152],
          [892, 926, 132],
          [793, 414, 113],
          [343, 404, 138],
          [790, 1080, 166],
          [438, 230, 121],
          [188, 249, 150],
          [988, 838, 120],
          [148, 663, 172],
          [130, 362, 113],
          [917, 395, 124],
          [833, 684, 109],
        ]) {
      sprite(c, cave ? 'f9' : 'f4', s.area === 'wild' && s.region % 2 ? W - x : x, y, w)
    }
    for (let i = 0; i < 55; i++) {
      const x = rnd() * W,
        y = rnd() * H
      if (
        (x < 335 || x > 776) &&
        pools(s).every(([u, v, w, h]) => Math.hypot((x - u) / w, (y - v) / h) > 1)
      )
        sprite(c, cave ? 'f8' : 'f14', x, y, 18 + rnd() * 30)
    }
    if (cave)
      for (const y of [265, 580, 804])
        for (const x of [310, 809]) {
          halo(c, x, y, 86, '#fcb74b87')
          sprite(c, 'f15', x, y, 68)
        }
  }
  draw(
    s: Game,
    all: Obj[],
    aim: Obj | undefined,
    route: Point[],
    focus: Obj | undefined,
    move: boolean,
    f: Fight | undefined,
    t: number,
    labels: (o: Obj) => string,
    stick?: Point[],
  ) {
    this.terrain(s)
    const c = this.c,
      w = this.width,
      h = this.height,
      now = Date.now(),
      a = s.reduce ? 0 : t / 1000
    this.cx = Math.min(W - w * 0.5, Math.max(w * 0.5, s.x))
    this.cy = Math.min(H - h * 0.3, Math.max(h * 0.3, s.y - h * 0.055))
    c.fillStyle = '#092424'
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(w / 2 - this.cx, h / 2 - this.cy)
    // Reflect the tree fringe behind the HUD on long screens.
    for (const [sign, edge] of [
      [-1, 0],
      [1, H],
    ]) {
      if (sign * (this.cy - edge) + h / 2 <= 0) continue
      c.save()
      c.translate(0, edge * 2)
      c.scale(1, -1)
      c.drawImage(this.floor, 0, 0)
      c.restore()
      const grad = c.createLinearGradient(0, edge, 0, edge + sign * 190)
      grad.addColorStop(0, '#051c201f')
      grad.addColorStop(0.33, '#051c20a1')
      grad.addColorStop(1, '#051c20eb')
      c.fillStyle = grad
      c.fillRect(0, edge, W, sign * 350)
    }
    c.drawImage(this.floor, 0, 0)
    if (!f && route.length) {
      c.setLineDash([2, 10])
      c.lineWidth = 3.5
      c.strokeStyle = '#fffab5bf'
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(s.x, s.y)
      for (const p of route) c.lineTo(p.x, p.y)
      c.stroke()
      c.setLineDash([])
      const p = route.at(-1)!
      oval(c, p.x, p.y, 14, 7, '#f8e98866')
      c.stroke()
    }
    if (f && (f.wind || f.pulse)) {
      const rad = radius(f)
      oval(c, f.aim.x, f.aim.y, rad, rad, '#ff432c63')
      c.lineWidth = 2.8
      c.strokeStyle = '#ffddab'
      c.stroke()
      oval(
        c,
        f.aim.x,
        f.aim.y,
        rad * (1 - Math.min(1, f.wind)),
        rad * (1 - Math.min(1, f.wind)),
        '#ff3e2855',
      )
    }
    const drawObject = (o: Obj) => {
      if (Math.abs(o.x - this.cx) > w / 2 + 99 || Math.abs(o.y - this.cy) > h / 2 + 161) return
      const active = f?.o.id === o.id,
        hot = !f && (aim?.id === o.id || focus?.id === o.id),
        wait = (s.timers[o.id] || 0) > now
      const drift =
        o.k === 'enemy' || o.k === 'wildpet' || o.k === 'boss' ? Math.sin(a * 2 + o.x) * 3 : 0
      c.save()
      if (wait) c.globalAlpha = 0.4
      if (f && !active) c.globalAlpha = 0.48
      oval(c, o.x, o.y + 1, o.size * 0.39, o.size * 0.117, '#0c231777')
      if (hot || active) {
        c.lineWidth = 2.3
        c.strokeStyle = active ? '#ff837b' : '#fbe69c'
        c.stroke()
        halo(c, o.x, o.y - 16, o.size * 0.86, active ? '#d9353059' : '#ffe77f7d')
      }
      if (active && f!.hit) c.filter = 'brightness(1.7)'
      sprite(
        c,
        o.sprite,
        o.x + (active && f!.hit && !s.reduce ? Math.sin(a * 48) * 4 : 0),
        o.y + drift,
        o.size,
      )
      c.restore()
      if (f) return
      if (aim?.id === o.id) {
        const v = o.y - o.size - 21 + Math.sin(a * 3) * 4
        tag(c, o.x, v, labels(o), '#ffe197')
        c.fillStyle = '#ffe197'
        c.beginPath()
        c.moveTo(o.x - 7, v + 17)
        c.lineTo(o.x + 7, v + 17)
        c.lineTo(o.x, v + 25)
        c.fill()
      } else if (o.k === 'enemy' || (o.k === 'boss' && !s.guard[s.region])) {
        oval(c, o.x, o.y - o.size + 1, 6, 6, '#541d1b')
        oval(c, o.x, o.y - o.size, 3.8, 3.8, '#ff7662')
      } else if (wait) {
        tag(c, o.x, o.y - 25, Math.ceil((s.timers[o.id] - now) / 1000) + 's', '#cdeace')
      } else if (o.k === 'plant' || o.k === 'chest' || o.k === 'wildpet') {
        c.fillStyle = '#fff3ac'
        c.font = 'bold 20px serif'
        c.fillText('✦', o.x + o.size * 0.27, o.y - o.size * 0.82 + Math.sin(a * 3 + o.y) * 2)
      }
    }
    const ordered = all.map((o) => (o.id === f?.o.id ? f.o : o)).sort((a, b) => a.y - b.y)
    for (const o of ordered) if (o.y < s.y) drawObject(o)
    const bounce = move ? Math.sin(a * 17) * 3 : Math.sin(a * 3) * 1.5
    if (s.bond[s.buddy] || s.area === 'wild') {
      const px = s.x + (this.left ? 1 : -1) * 46,
        py = s.y + 16
      oval(c, px, py, 15, 5, '#0d2f2285')
      if (s.stage[s.buddy]) halo(c, px, py - 15, 44, s.stage[s.buddy] === 2 ? '#ffdc62c9' : '#78ffe1af')
      sprite(c, 'p' + s.buddy, px, py + Math.sin(a * 4) * 3, 42 + 7 * s.stage[s.buddy], this.left)
    }
    oval(c, s.x, s.y, 27, 9, '#0418098a')
    if (f?.shield) halo(c, s.x, s.y - 32, 68, '#b3ffffed')
    c.save()
    if (f?.hurt) c.filter = 'brightness(1.5) sepia(1) saturate(4)'
    sprite(c, this.up && move ? 'f1' : 'f0', s.x, s.y + bounce, 79, this.left, 1 + bounce * 0.008)
    c.restore()
    if (f?.hit) {
      c.beginPath()
      const rad = Math.atan2(f.o.y - s.y, f.o.x - s.x)
      c.arc(s.x, s.y - 26, 65, rad - 0.9, rad + 0.9)
      c.strokeStyle = '#fff8ab'
      c.lineWidth = 5
      c.stroke()
    }
    for (const o of ordered) if (o.y >= s.y) drawObject(o)
    for (const effect of this.fx) {
      const age = (t - effect.time) / 1050
      c.globalAlpha = Math.max(0, 1 - age ** 3)
      tag(c, effect.x, effect.y - age * 46, effect.text, effect.color)
      c.globalAlpha = 1
    }
    this.fx = this.fx.filter((e) => t - e.time < 1050)
    c.restore()
    for (let i = 1; i <= 27; i++) {
      const x = (i * 111.7 + Math.sin(a * 0.5 + i) * 19) % w,
        y = (i * 203.4 + Math.cos(a * 0.75 + i) * 21) % h
      const glow = ['#fffac9', '#9bffda', '#ff8451', '#c4b8ff', '#f2ffff', '#ff8bd6'][s.region]
      const drift = s.region === 4 ? (y + a * 28) % h : y
      halo(c, x, drift, 8, glow + '6a')
      oval(c, x, drift, 1.3, 1.3, glow)
    }
    const g = c.createRadialGradient(w / 2, h * 0.49, w * 0.18, w / 2, h * 0.49, h * 0.57)
    g.addColorStop(0, '#07262500')
    g.addColorStop(0.69, '#04231e32')
    g.addColorStop(1, '#021713ee')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    if (stick) {
      const [p, q] = stick
      oval(c, p.x, p.y, 49, 49, '#07231d99')
      c.lineWidth = 2
      c.strokeStyle = '#e2d9a8'
      c.stroke()
      oval(c, q.x, q.y, 21, 21, '#efd59ac9')
    }
  }
}
