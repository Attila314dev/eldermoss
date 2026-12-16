import { map } from '../../../packages/simulation/index.ts'
import { noise } from '../../../packages/simulation/regions.ts'
import { project } from './projection.ts'
import type { Scene } from 'phaser'
// Bake static terrain once. The scene and hit tests share the same world-to-diamond projection.
export function terrain(scene: Scene, seed = 314) {
  const width = 2200,
    height = 1400,
    left = -width / 2,
    top = -316
  const cv = document.createElement('canvas')
  cv.width = width
  cv.height = height
  const g = cv.getContext('2d')
  if (!g) throw Error('Canvas 2D')
  const grass = scene.textures.get('grass').getSourceImage() as HTMLImageElement
  g.drawImage(grass, 0, 0, width, height)
  g.fillStyle = 'rgba(2,37,35,.57)'
  g.fillRect(0, 0, width, height)
  g.translate(-left, -top)
  const w = map.tilewidth / 2,
    h = map.tileheight / 2
  g.save()
  g.beginPath()
  g.moveTo(0, -h)
  g.lineTo(map.width * w, (map.width - 1) * h)
  g.lineTo(0, (map.width + map.height - 1) * h)
  g.lineTo(-map.height * w, (map.height - 1) * h)
  g.closePath()
  g.strokeStyle = '#e7d77b'
  g.lineWidth = 5
  g.stroke()
  g.clip()
  g.drawImage(grass, -860, -100, 1720, 1010)
  g.fillStyle = 'rgba(14,72,48,.15)'
  g.fillRect(-900, -100, 1800, 1020)
  for (let x = 0; x < map.width; x++)
    for (let y = 0; y < map.height; y++) {
      const p = project({ x, y })
      g.beginPath()
      g.moveTo(p.x, p.y - h)
      g.lineTo(p.x + w, p.y)
      g.lineTo(p.x, p.y + h)
      g.lineTo(p.x - w, p.y)
      g.closePath()
      g.fillStyle = ['rgba(234,250,146,.07)', 'rgba(0,53,35,.07)', 'rgba(214,221,125,.09)', 'rgba(15,76,45,.09)'][Math.floor(noise(seed,x,y,2)*4)]
      g.fill()
      g.strokeStyle = 'rgba(255,244,171,.23)'
      g.lineWidth = 0.9
      g.stroke()
    }
  g.restore()
  // Trace the outside edges of adjacent water cells as one rounded shoreline.
  const sides = new Map<string, [number, number]>()
  const coord = (x: number, y: number) => [x, y].join(',')
  for (const [x, y] of map.waterTiles) {
    for (const [dx, dy, x1, y1, x2, y2] of [
      [0, -1, x, y, x + 1, y],
      [1, 0, x + 1, y, x + 1, y + 1],
      [0, 1, x + 1, y + 1, x, y + 1],
      [-1, 0, x, y + 1, x, y],
    ]) {
      if (!map.waterTiles.some(([i, j]) => i === x + dx && j === y + dy))
        sides.set(coord(x1, y1), [x2, y2])
    }
  }
  const points: ReturnType<typeof project>[] = []
  for (let node = sides.values().next().value; node;) {
    const [x, y] = node,
      k = coord(x, y)
    points.push(project({ x: x - 0.5, y: y - 0.5 }))
    node = sides.get(k)
    sides.delete(k)
    if (!sides.size) break
  }
  g.beginPath()
  const last = points[points.length - 1],
    first = points[0]
  g.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2)
  points.forEach((v, i) => {
    const dst = points[(i + 1) % points.length]
    g.quadraticCurveTo(v.x, v.y, (v.x + dst.x) / 2, (v.y + dst.y) / 2)
  })
  g.closePath()
  g.lineJoin = 'round'
  for (const [sw, col] of [
    [17, '#659044'],
    [10, '#b8b860'],
    [5, '#4a6244'],
    [2, '#cff5b9'],
  ] as const) {
    g.lineWidth = sw
    g.strokeStyle = col
    g.stroke()
  }
  const pool = map.instances.find((i) => i.id === 'pool')
  if (!pool) throw Error('Pond required')
  const p = project(pool)
  const water = g.createRadialGradient(p.x, p.y, 5, p.x, p.y, 132)
  water.addColorStop(0, '#136c7a')
  water.addColorStop(0.58, '#32aaa5')
  water.addColorStop(1, '#93e0ac')
  g.fillStyle = water
  g.fill()
  g.save()
  g.clip()
  g.strokeStyle = '#c9f8d898'
  g.lineWidth = 1.5
  for (let i = 0; i < 80; i++) {
    const x = p.x + ((i * 83) % 302) - 151,
      y = p.y + ((i * 41) % 115) - 57
    g.beginPath()
    g.ellipse(x, y, 4 + (i % 11), 1 + (i % 3), 0, 0.1, 2.4)
    g.stroke()
  }
  g.restore()
  scene.textures.addCanvas('land', cv)
  scene.add.image(left, top, 'land').setOrigin(0, 0).setDepth(-2000)
}
