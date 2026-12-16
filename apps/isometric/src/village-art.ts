import type { Scene } from 'phaser'
import { generateTiles, noise, type Region } from '../../../packages/simulation/regions.ts'
import { project } from './projection.ts'

const villagers: Record<string, { hu: string; en: string; color: string; frame: number; role: string }> = {
  smith: { hu: 'Bram, a kovács', en: 'Bram, the blacksmith', color: '#97644d', frame: 0, role: 'smith' },
  cook: { hu: 'Mira, a szakács', en: 'Mira, the cook', color: '#d3c7a2', frame: 3, role: 'cook' },
  merchant: { hu: 'Orin, a kereskedő', en: 'Orin, the merchant', color: '#767c99', frame: 0, role: 'merchant' },
  'villager-anna': { hu: 'Anna, a gazda', en: 'Anna, the farmer', color: '#8a9b71', frame: 3, role: 'farmer' },
  'villager-borin': { hu: 'Borin', en: 'Borin', color: '#8a8770', frame: 0, role: 'villager' },
  'villager-lina': { hu: 'Lina', en: 'Lina', color: '#ac8178', frame: 3, role: 'villager' },
}
export const villagerNames = villagers
const houses: Record<string, { hue: number; brightness: number; sign: string }> = {
  'smith-house': { hue: -8, brightness: .91, sign: 'smith' },
  'cook-house': { hue: 12, brightness: 1.05, sign: 'cook' },
  'merchant-house': { hue: -22, brightness: .97, sign: 'merchant' },
  'home-east': { hue: 22, brightness: .92, sign: '' },
  'home-north': { hue: 0, brightness: .97, sign: '' },
  'home-south': { hue: 35, brightness: .88, sign: '' },
}
function canvas(scene: Scene, key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const g = cv.getContext('2d')
  if (!g) throw Error('Canvas 2D')
  paint(g)
  scene.textures.addCanvas(key, cv)
}
// Use the exact original forest atlas. Copy a single frame, not neighboring sprites.
function frame(scene: Scene, g: CanvasRenderingContext2D, index: number, x: number, y: number, w: number, h = w) {
  const img = scene.textures.get('forest').getSourceImage() as HTMLImageElement
  g.drawImage(img, (index % 4) * 256, Math.floor(index / 4) * 256, 256, 256, x, y, w, h)
}
function ellipse(g: CanvasRenderingContext2D, col: string, x: number, y: number, rx: number, ry: number) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  g.fillStyle = col
  g.fill()
}
function shadow(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  g.save()
  g.translate(x, y)
  g.scale(rx, ry)
  const grad = g.createRadialGradient(0, 0, .1, 0, 0, 1)
  grad.addColorStop(0, '#14271988')
  grad.addColorStop(1, '#14271900')
  ellipse(g, '#14271900', 0, 0, 1, 1)
  g.fillStyle = grad
  g.fill()
  g.restore()
}
function sign(g: CanvasRenderingContext2D, role: string, x: number, y: number) {
  g.save()
  g.translate(x, y)
  g.rotate(-.08)
  g.shadowColor = '#201c16aa'
  g.shadowBlur = 4
  const grad = g.createLinearGradient(0, -13, 0, 13)
  grad.addColorStop(0, '#aa8150')
  grad.addColorStop(1, '#553e2d')
  g.fillStyle = grad
  g.beginPath()
  g.roundRect(-17, -13, 34, 26, 4)
  g.fill()
  g.shadowBlur = 0
  g.strokeStyle = '#d7bb79'
  g.lineWidth = 2
  g.stroke()
  g.strokeStyle = '#f6d69a'
  g.fillStyle = '#e2c48e'
  g.lineWidth = 3
  g.lineCap = 'round'
  g.beginPath()
  if (role === 'smith') {
    g.moveTo(-7, 8); g.lineTo(5, -6); g.stroke()
    g.fillRect(-2, -8, 12, 6)
  } else if (role === 'cook') {
    g.ellipse(0, 2, 9, 6, 0, 0, Math.PI * 2); g.stroke()
    g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke()
    g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(-4, -7, 0, -4); g.stroke()
  } else {
    g.moveTo(-9,-5);g.lineTo(9,-5);g.lineTo(7,8);g.lineTo(-7,8);g.closePath();g.stroke()
    g.beginPath();g.arc(0,-5,5,Math.PI,0);g.stroke()
  }
  g.restore()
}
export function villageTextures(scene: Scene) {
  for (const [id, h] of Object.entries(houses)) canvas(scene, id, 320, 320, (g) => {
    shadow(g, 160, 290, 142, 25)
    g.filter = `hue-rotate(${h.hue}deg) brightness(${h.brightness}) saturate(.88)`
    frame(scene, g, 5, 15, 0, 290)
    g.filter = 'none'
    if (h.sign === 'smith') frame(scene, g, 8, 207, 220, 94)
    if (h.sign === 'cook') frame(scene, g, 10, 4, 225, 82)
    if (h.sign === 'merchant') frame(scene, g, 11, 219, 225, 79)
    if (h.sign) sign(g, h.sign, 230, 160)
    frame(scene, g, 14, 8, 245, 60)
  })
  // Original hand-painted character silhouettes, selectively recolored instead of geometric replacements.
  for (const [id, v] of Object.entries(villagers)) canvas(scene, id, 256, 256, (g) => {
    frame(scene, g, v.frame, 0, 0, 256)
    g.globalCompositeOperation = 'source-atop'
    g.globalAlpha = .24
    g.fillStyle = v.color
    g.fillRect(0, 0, 256, 256)
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    if (v.role !== 'villager' && v.role !== 'farmer') sign(g, v.role, 206, 177)
    if (v.role === 'farmer') frame(scene, g, 10, 178, 174, 76)
  })
  canvas(scene, 'gate-sprite', 256, 256, (g) => frame(scene, g, 15, 0, 0, 256))
  canvas(scene, 'wind-grass', 256, 256, (g) => frame(scene, g, 14, 0, 0, 256))
  canvas(scene, 'wind-flower', 256, 256, (g) => frame(scene, g, 14, 0, 0, 256))
}
export function villageGround(scene: Scene, seed: number) {
  const tiles = generateTiles(seed, 'village')
  const minX = -160, minY = 160
  canvas(scene, 'village-ground', 2240, 1480, (g) => {
    const grass = scene.textures.get('grass').getSourceImage() as HTMLImageElement
    g.drawImage(grass, 0, 0, 2240, 1480)
    g.fillStyle = '#082f29a6'
    g.fillRect(0, 0, 2240, 1480)
    g.translate(-minX, -minY)
    // Keep the original painted meadow continuous across tile edges.
    const corners = [{ x: 19.5, y: -.5 }, { x: 36.5, y: -.5 }, { x: 36.5, y: 16.5 }, { x: 19.5, y: 16.5 }]
    g.save()
    g.beginPath()
    for (const [i, corner] of corners.entries()) {
      const p = project(corner)
      if (i) g.lineTo(p.x, p.y)
      else g.moveTo(p.x, p.y)
    }
    g.closePath()
    g.clip()
    // Source crop excludes the original winding road; the new road follows the village grid.
    g.drawImage(grass, 90, 130, 365, 860, 110, 430, 1700, 890)
    g.fillStyle = '#24452c30'
    g.fillRect(110, 430, 1700, 890)
    for (const tile of tiles) {
      const p = project(tile), w = 48, h = 24
      if (tile.type === 'grass') {
        const d = noise(seed, tile.x, tile.y, 31)
        const light = g.createRadialGradient(p.x, p.y, 1, p.x, p.y, 39)
        light.addColorStop(0, d > .5 ? '#d9da8533' : '#1a412b33')
        light.addColorStop(1, '#416a3300')
        g.fillStyle = light
        g.fillRect(p.x - 39, p.y - 39, 78, 78)
        continue
      }
      g.save()
      g.beginPath()
      g.moveTo(p.x, p.y - h)
      g.lineTo(p.x + w, p.y)
      g.lineTo(p.x, p.y + h)
      g.lineTo(p.x - w, p.y)
      g.closePath()
      g.clip()
      // Painted ochre path from the same texture as the forest, with mossy edges.
      const sy = 260 + Math.floor(noise(seed, tile.x, tile.y, 8) * 380)
      g.drawImage(grass, 558, sy, 105, 85, p.x - w, p.y - h, w * 2, h * 2)
      g.fillStyle = tile.type === 'plaza' ? '#b7a48139' : '#634b3020'
      g.fillRect(p.x - w, p.y - h, w * 2, h * 2)
      if (tile.type === 'plaza') {
        for (let i = 0; i < 4; i++) {
          const dx = (noise(seed, tile.x, tile.y, i + 41) - .5) * 46
          const dy = (noise(seed, tile.x, tile.y, i + 51) - .5) * 22
          ellipse(g, '#524a3855', p.x + dx, p.y + dy + 2, 13, 5)
          ellipse(g, '#c2b58b88', p.x + dx, p.y + dy, 12, 4)
        }
      }
      g.restore()
    }
    g.restore()
  })
  scene.add.image(minX, minY, 'village-ground').setOrigin(0, 0).setDepth(-2000)
}
export function ambient(scene: Scene, seed: number, region: Region, occupied: Set<string>) {
  for (const tile of generateTiles(seed, region)) {
    if (tile.decor === 'none' || occupied.has(tile.x + ',' + tile.y)) continue
    const p = project(tile)
    const n = noise(seed, tile.x, tile.y, 22)
    const size = tile.decor === 'flower' ? 35 + n * 15 : 27 + n * 13
    const body = scene.add.image(p.x + (n - .5) * 25, p.y + 8, 'forest', 14)
      .setOrigin(.5, .88).setDisplaySize(size, size).setDepth(p.y - 2)
    if (tile.decor === 'grass') body.setTint(0xb7d498)
    scene.tweens.add({ targets: body, angle: -3 + n * 2, scaleY: body.scaleY * 1.04, duration: 1300 + n * 900, yoyo: true, repeat: -1, delay: n * 1200 })
  }
}
