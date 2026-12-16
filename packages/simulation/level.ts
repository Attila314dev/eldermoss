import neutral from '../content/neutral.json' with { type: 'json' }
import definitions from '../content/templates.json' with { type: 'json' }

// Tiled isometric object layers use square units of tileheight on both axes.
// Keep the document's numeric ids private to Tiled. The stable object name is the save id.
export function readLevel(file: typeof neutral) {
  const { width, height, tilewidth, tileheight } = file
  if (
    file.type !== 'map' ||
    file.orientation !== 'isometric' ||
    file.infinite ||
    ![width, height, tilewidth, tileheight].every((n) => Number.isSafeInteger(n) && n > 0)
  )
    throw Error('Invalid map header')
  const cells = (name: string) => {
    const matches = file.layers.filter((layer) => layer.name === name && layer.type === 'objectgroup')
    if (matches.length !== 1) throw Error(`Expected one ${name} layer`)
    return matches[0].objects.map((object) => {
      const x = Math.floor(object.x / tileheight),
        y = Math.floor(object.y / tileheight)
      if (!object.point || x < 0 || x >= width || y < 0 || y >= height || !Number.isInteger(x + y))
        throw Error('Invalid point')
      return { id: object.name, kind: object.type, x, y }
    })
  }
  const instances = cells('entities')
  const waterTiles = cells('water').map((p) => [p.x, p.y])
  const ids = new Set(instances.map((obj) => obj.id))
  if (
    ['player', 'oak', 'pool', 'hearth', 'eira', 'echo'].some((id) => !ids.has(id)) ||
    ids.size !== instances.length ||
    instances.some((i) => !Object.hasOwn(definitions.templates, i.kind))
  )
    throw Error('Invalid actor layer')
  if (
    !waterTiles.length ||
    new Set(waterTiles.map(([x, y]) => x + width * y)).size !== waterTiles.length
  )
    throw Error('Invalid water layer')
  return { ...definitions, width, height, tilewidth, tileheight, instances, waterTiles }
}
export const map = readLevel(neutral)
