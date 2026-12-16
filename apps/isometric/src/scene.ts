import { Scene, type GameObjects } from 'phaser'
import type { Entity, Point, DomainEvent } from '@eldermoss/core'
import { map, type Session } from '../../../packages/simulation/index.ts'
import { gatheringSource, gatheringRemaining } from '../../../packages/simulation/professions.ts'
import { plotState, farmSlots, farmer } from '../../../packages/simulation/economy.ts'
import { regionAt, noise } from '../../../packages/simulation/regions.ts'
import { villageTextures, villageGround, ambient, villagerNames } from './village-art.ts'
import { project, tileAt } from './projection.ts'
import { terrain } from './terrain.ts'
import type { SaveSlot } from './storage.ts'
const forest = new URL('../../../public/art/forest.webp', import.meta.url).href
const glade = new URL('../../../public/art/glade.webp', import.meta.url).href
const art: Record<string, [string, number, number]> = {
  hero: ['forest', 0, 77],
  human: ['forest', 3, 78],
  undead: ['grove', 2, 80],
  tree: ['grove', 3, 154],
  rock: ['grove', 4, 92],
  pond: ['grove', 7, 59],
  campfire: ['grove', 0, 80],
}
const dirs: Record<string, [number, number]> = {
  w: [-1, -1],
  s: [1, 1],
  a: [-1, 1],
  d: [1, -1],
  arrowup: [-1, -1],
  arrowdown: [1, 1],
  arrowleft: [-1, 1],
  arrowright: [1, -1],
  q: [-1, 0],
  e: [0, -1],
  z: [0, 1],
  c: [1, 0],
}
type View = { body: GameObjects.Image; shade: GameObjects.Ellipse; flame?: GameObjects.Image; outline?: GameObjects.Image; depleted?: boolean; timer?: GameObjects.Text }
type Feedback = 'blocked' | 'approach' | 'select' | 'ready' | DomainEvent
export class Field extends Scene {
  readonly session: Session
  readonly slot: SaveSlot
  private views = new Map<string, View>()
  private player?: View
  private halo?: GameObjects.Ellipse
  private cover: GameObjects.Image[] = []
  private plots: GameObjects.Image[] = []
  private plotLabels: GameObjects.Text[] = []
  private ring?: GameObjects.Ellipse
  private destination?: GameObjects.Ellipse
  private trail?: GameObjects.Graphics
  private path: Point[] = []
  private held = new Set<string>()
  private moving = false
  private nextKey = 0
  private initialized = false
  private lastTap?: { id: string; time: number }
  selected = ''
  notify: (feedback?: Feedback) => void = () => {}
  constructor(store: SaveSlot) {
    super('neutral')
    this.session = store.session
    this.slot = store
  }
  preload() {
    this.load.image('grass', glade)
    this.load.image('characters', '/art/characters.webp')
    this.load.spritesheet('forest', forest, { frameWidth: 256, frameHeight: 256 })
    this.load.spritesheet('grove', '/art/grove.webp', { frameWidth: 418, frameHeight: 418 })
  }
  private plant(x: number, y: number, frame: number, size: number, key = 'grove') {
    const p = project({ x, y })
    return this.add
      .image(p.x, p.y + 5, key, frame)
      .setOrigin(0.5, 0.92)
      .setDisplaySize(size, size)
      .setDepth(p.y)
  }
  // Canvas renderer: cache an alpha-mask silhouette rather than relying on a WebGL-only shader.
  private outlineKey(body: GameObjects.Image) {
    const key = `outline-${body.texture.key}-${body.frame.name}`
    if (this.textures.exists(key)) return key
    const cv = document.createElement('canvas')
    cv.width = cv.height = 144
    const g = cv.getContext('2d')
    if (!g) throw Error('Canvas 2D')
    const src = body.texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement
    const f = body.frame
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6
      g.drawImage(src, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 8 + Math.cos(a) * 3, 8 + Math.sin(a) * 3, 128, 128)
    }
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = '#f6df92'
    g.fillRect(0, 0, 144, 144)
    this.textures.addCanvas(key, cv)
    return key
  }
  private drawFarm() {
    for (let i = 0; i < farmSlots; i++) {
      const x = 25 + i % 2, y = 9 + Math.floor(i / 2)
      const p = project({ x, y })
      const bed = this.add.graphics().setDepth(-250)
      bed.fillStyle(0x4b3225, .96).lineStyle(2, 0xc3a574, .9)
      bed.beginPath().moveTo(p.x, p.y - 20).lineTo(p.x + 39, p.y).lineTo(p.x, p.y + 20).lineTo(p.x - 39, p.y).closePath().fillPath().strokePath()
      for (let j = -1; j <= 1; j++) bed.lineStyle(2, 0x85603c, .9).lineBetween(p.x - 20 + j * 9, p.y - 8 - j * 4, p.x + 20 + j * 9, p.y + 8 - j * 4)
      this.plots.push(this.plant(x, y, 14, 44, 'forest').setVisible(false))
      this.plotLabels.push(this.add.text(p.x, p.y + 8, '', { fontFamily: 'Georgia', fontSize: '13px', color: '#fff2bf', stroke: '#32271c', strokeThickness: 3 }).setOrigin(.5).setDepth(p.y + 2))
    }
  }
  private refreshEconomy() {
    for (const [id, view] of this.views) {
      const entity = this.session.world.get(id)
      if (!entity || this.session.region !== 'forest') continue
      const actions = (['gather', 'forage'] as const).filter((action) => gatheringSource(entity, action))
      if (!actions.length) continue
      const remaining = actions.map((action) => gatheringRemaining(this.session.world, id, action))
      view.depleted = remaining.every((seconds) => seconds > 0) && entity.kind !== 'pond'
      const wait = Math.max(...remaining)
      view.timer?.setText(wait > 0 ? `${wait}s` : '').setVisible(wait > 0)
      view.outline?.setVisible(!view.depleted)
      if (entity.kind !== 'tree' && entity.kind !== 'rock') view.body.setAlpha(view.depleted ? .25 : 1)
    }
    for (let i = 0; i < this.plots.length; i++) {
      const plot = plotState(this.session.world, i)
      this.plots[i].setVisible(Boolean(plot.crop)).setDisplaySize(plot.remaining ? 28 : 48, plot.remaining ? 28 : 48)
      this.plotLabels[i].setText(plot.crop ? plot.remaining ? `${plot.remaining}s` : '✓' : String(i + 1))
    }
  }
  create() {
    villageTextures(this)
    if (this.session.region === 'village') {
      villageGround(this, this.session.world.seed)
      // Original forest canopy frames soften the village boundary; never obstruct the gate.
      for (let i = 0; i <= 16; i += 2) {
        this.plant(19.2, i, 4, 125 + (i % 3) * 12, 'forest')
        this.plant(20 + i, -0.9, 4, 135, 'forest')
        if (i !== 8) this.plant(36.8, i, 14, 62, 'forest')
        this.plant(20 + i, 16.9, 14, 65, 'forest')
      }
      // Painted wood piles, herbs and small lantern posts next to the fixed buildings.
      for (const [x, y, frame, size] of [[24.8, 4.7, 8, 58], [30.1, 5.2, 10, 52], [23.9, 12.5, 11, 48], [27.1, 7.1, 15, 65], [29.8, 9.7, 14, 45], [31.5, 12.2, 14, 52]]) {
        this.plant(x, y, frame, size, 'forest')
      }
    }
    else {
    terrain(this, this.session.world.seed)
    for (let i = -1; i <= Math.max(map.width, map.height); i++) {
      for (const [x, y] of [
        [i, -1.15],
        [-1.1, i],
        [i, map.height + 0.4],
        [map.width + 0.4, i],
      ]) {
        const top = x < 0 || y < 0
        this.plant(x, y, top ? 3 : 6, top ? 175 + (i % 3) * 16 : 104)
        if (i % 2 === 0) this.plant(x + 0.28, y + 0.45, 6, 78)
      }
    }
    for (const [x, y, size] of [
      [4.7, 7.7, 62],
      [6.8, 3.8, 69],
      [11.3, 8.4, 49],
      [11.5, 10, 57],
      [4, 4.7, 64],
      [11.6, 13, 64],
      [8.8, 4.4, 54],
      [3.3, 10, 63],
      [6, 10.5, 65],
      [14.5, 14, 77],
      [3.6, 5.7, 56],
      [8.5, 14, 61],
      [7.6, 2, 68],
    ])
      this.plant(x, y, 6, size)
    for (const [x, y, size] of [
      [8.9, 10.5, 61],
      [8, 11.4, 56],
      [10.5, 12.5, 73],
    ])
      this.plant(x, y, 5, size)
    this.plant(9.7, 11.5, 7, 43)
    this.plant(3.2, 6, 8, 90)
    this.plant(12.5, 11, 8, 97)
    }
    const actors = this.session.world.all.filter((e) => e.components.position && regionAt(e.components.position) === this.session.region)
    const occupied = new Set(actors.map((e) => (e.components.position?.x ?? 0) + ',' + (e.components.position?.y ?? 0)))
    if (this.session.region === 'village') {
      for (let i = 0; i < farmSlots; i++) occupied.add(`${25 + i % 2},${9 + Math.floor(i / 2)}`)
      this.drawFarm()
    }
    ambient(this, this.session.world.seed, this.session.region, occupied)
    this.trail = this.add.graphics().setDepth(-300)
    this.destination = this.add
      .ellipse(0, 0, 40, 19, 0xffed91, 0.3)
      .setStrokeStyle(2, 0xfff4af)
      .setDepth(-200)
      .setVisible(false)
    this.ring = this.add
      .ellipse(0, 0, 80, 37, 0xfce690, 0.28)
      .setStrokeStyle(3, 0xffef99)
      .setDepth(-201)
      .setVisible(false)
    for (const e of actors) this.drawEntity(e)
    this.refreshEconomy()
    this.time.addEvent({ delay: 400, loop: true, callback: () => this.refreshEconomy() })
    if (!this.player) throw Error('Missing hero')
    const camera = this.cameras.main
    const resize = () =>
      camera.setZoom(Math.max(0.66, Math.min(1.48, this.scale.width / 415, this.scale.height / 740)))
    resize()
    this.scale.on('resize', resize)
    camera.startFollow(this.player.body, false, 0.17, 0.17, 0, 4)
    camera.centerOn(this.player.body.x, this.player.body.y)
    this.input.on('pointerdown', (pointer: { x: number; y: number }) => {
      if (!document.querySelector('dialog[open]')) this.pick(camera.getWorldPoint(pointer.x, pointer.y))
    })
    for (let n = 0; n < 37; n++) {
      const shift = this.session.region === 'village' ? project({x:20,y:0}) : {x:0,y:0}
      const dot = this.add
        .circle(shift.x + ((n * 181) % 790) - 395, shift.y + 135 + ((n * 79) % 512), 1 + (n % 2), 0xfffa99, 0.8)
        .setDepth(1300)
      this.tweens.add({
        targets: dot,
        x: dot.x + 15,
        y: dot.y - 25,
        alpha: 0.04,
        duration: 1900 + (n % 8) * 200,
        yoyo: true,
        repeat: -1,
        delay: n * 89,
      })
    }
    this.initialized = true
    this.notify('ready')
  }
  private drawEntity(e: Entity) {
    const pos = e.components.position
    if (!pos) return
    const rosterCharacter = Boolean(villagerNames[e.id])
    const custom = e.kind === 'house' || rosterCharacter || e.kind === 'gate'
    const [key, frame, size] = custom ? [e.kind === 'gate' ? 'gate-sprite' : e.id, 0, e.kind === 'house' ? 184 : e.kind === 'gate' ? 95 : 76] as const : art[e.kind]
    const p = project(pos)
    const shade = this.add
      .ellipse(p.x, p.y + 3, size * 0.7, size * 0.205, 0x112f20, e.kind === 'pond' ? 0 : 0.37)
      .setDepth(p.y - 1)
    const body = custom ? this.add.image(p.x, p.y + 5, key).setOrigin(.5,.92).setDisplaySize(size,size).setDepth(p.y) : this.plant(pos.x, pos.y, frame, size, key)
    if (e.kind === 'tree' || e.kind === 'rock' || e.kind === 'house') this.cover.push(body)
    if (rosterCharacter) {
      const n = noise(this.session.world.seed,pos.x,pos.y,18)
      this.tweens.add({targets:body,x:body.x+8+n*7,y:body.y-2,angle:2,duration:1100+n*900,yoyo:true,repeat:-1,delay:n*1200})
      const name = villagerNames[e.id]
      if (name && ['smith','cook','merchant',farmer].includes(e.id)) this.add.text(p.x,p.y-70, name.hu.split(',')[0],{fontFamily:'Georgia',fontSize:'14px',color:'#ffe6b1',stroke:'#273528',strokeThickness:4}).setOrigin(.5).setDepth(p.y+4)
    }
    const view: View = { body, shade }
    if (e.id !== 'player' && e.kind !== 'house') {
      view.outline = this.add.image(body.x, body.y, this.outlineKey(body))
        .setOrigin(.5, (8 + 128 * body.originY) / 144).setDisplaySize(size * 1.125, size * 1.125).setDepth(body.depth - .1).setAlpha(.8)
    }
    if (this.session.region === 'forest' && (gatheringSource(e, 'gather') || gatheringSource(e, 'forage'))) {
      view.timer = this.add.text(p.x, p.y - size * .72, '', { fontFamily: 'Georgia', fontSize: '15px', color: '#e9d39b', stroke: '#26372a', strokeThickness: 4 }).setOrigin(.5).setDepth(p.y + 3).setVisible(false)
    }
    this.views.set(e.id, view)
    if (e.id === 'player') {
      this.player = view
      this.halo = this.add
        .ellipse(0, 0, 64, 28, 0xfff4a8, 0.24)
        .setStrokeStyle(2, 0xfffaad, 0.94)
        .setDepth(-199)
        .setName('halo')
    }
    if (['eira', 'echo', 'hearth'].includes(e.id)) {
      const gem = this.add
        .rectangle(p.x, p.y - size - 6, 9, 9, 0xffdd76)
        .setStrokeStyle(2, 0x513f1a)
        .setAngle(45)
        .setDepth(p.y + 2)
      this.tweens.add({ targets: gem, y: gem.y - 5, yoyo: true, duration: 950, repeat: -1 })
    }
    this.refresh(e.id)
  }
  private refresh(id: string) {
    const view = this.views.get(id),
      e = this.session.world.get(id)
    if (!view || !e) return
    const { body } = view
    if (e.kind === 'campfire') {
      body.setFrame(e.components.heat === 0 ? 1 : 0)
      view.outline?.setTexture(this.outlineKey(body))
    }
    if (e.components.statuses?.includes('burning') && !view.flame)
      view.flame = this.add
        .image(body.x, body.y - 55, 'grove', 0)
        .setDisplaySize(78, 78)
        .setDepth(body.depth + 1)
    const flame = view.flame ?? (e.kind === 'campfire' ? body : undefined)
    if (flame && e.components.heat !== 0 && !this.tweens.isTweening(flame)) {
      this.tweens.add({
        targets: flame,
        scaleY: flame.scaleY * 1.07,
        duration: 235,
        yoyo: true,
        repeat: -1,
      })
    } else if (flame && e.components.heat === 0) this.tweens.killTweensOf(flame)
  }
  private pick(p: Point) {
    const sorted = [...this.views.entries()].sort((a, b) => b[1].body.depth - a[1].body.depth)
    for (const [id, { body }] of sorted) {
      const b = body.getBounds()
      if (!b.contains(p.x, p.y)) continue
      const x = Math.floor((p.x - b.x) / body.scaleX),
        y = Math.floor((p.y - b.y) / body.scaleY)
      if (
        (this.textures.getPixelAlpha(
          body.flipX ? body.width - 1 - x : x,
          y,
          body.texture.key,
          body.frame.name,
        ) ?? 0) < 32
      )
        continue
      if (this.lastTap?.id === id && this.time.now - this.lastTap.time < 220) return
      this.lastTap = { id, time: this.time.now }
      this.choose(id)
      return
    }
    const to = tileAt(p)
    if (this.session.region === 'village' && to.x >= 25 && to.x <= 26 && to.y >= 9 && to.y <= 10) {
      this.choose(farmer)
      return
    }
    const target = this.session.at(to)
    if (target) this.choose(target.id)
    else this.walk(to, '')
  }
  choose(id: string) {
    const p = this.session.world.get(id)?.components.position
    if (!this.initialized || !p) return
    if (regionAt(p) !== this.session.region) {
      const gate = this.session.world.get(this.session.gate)?.components.position
      if (gate) this.walk(gate, this.session.gate)
      return
    }
    this.walk(p, id)
  }
  private walk(p: Point, id: string) {
    const path = this.session.route(p)
    this.held.clear()
    this.path = path ?? []
    this.selected = path ? id : ''
    this.redraw()
    this.notify(path ? undefined : 'blocked')
  }
  private redraw() {
    const view = this.views.get(this.selected)
    this.ring?.setVisible(Boolean(view))
    if (view) this.ring?.setPosition(view.body.x, view.shade.y)
    this.trail?.clear()
    this.destination?.setVisible(this.path.length > 0)
    for (const step of this.path) {
      const p = project(step)
      this.trail?.fillStyle(0xfff9b9, 0.93).fillCircle(p.x, p.y, 3)
      this.destination?.setPosition(p.x, p.y)
    }
  }
  cast(effect: string) {
    if (!this.selected) {
      this.notify('select')
      return
    }
    if (this.moving || !this.session.inReach(this.selected)) {
      this.notify('approach')
      return
    }
    const ev = this.session.apply(this.selected, effect, 20)
    this.refresh(this.selected)
    const view = this.views.get(this.selected)
    if (view && ev.type === 'applied') {
      const change = (ev.after ?? 0) - (ev.before ?? 0)
      const msg = change > 0 ? `+${change}` : ev.status ? '✦' : String(change)
      const txt = this.add
        .text(view.body.x, view.body.y - 76, msg, {
          fontFamily: 'Georgia',
          fontSize: '25px',
          fontStyle: 'bold',
          color: change < 0 ? '#ffb399' : '#eeffaf',
          stroke: '#183e26',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(1500)
      this.tweens.add({
        targets: txt,
        y: txt.y - 42,
        alpha: 0,
        duration: 1150,
        onComplete: () => txt.destroy(),
      })
    }
    this.notify(ev)
    void this.slot.save()
  }
  key(key: string, down: boolean) {
    if (!this.initialized || !Object.hasOwn(dirs, key)) return false
    if (!down) {
      this.held.delete(key)
      return true
    }
    this.path = []
    this.selected = ''
    this.redraw()
    this.held.add(key)
    this.nextKey = 0
    this.update(this.time.now)
    return true
  }
  stopInput() {
    this.held.clear()
    this.path = []
    this.redraw()
  }
  update(time: number) {
    const view = this.player
    if (!view) return
    const { body, shade } = view
    this.halo?.setPosition(body.x, body.y - 2)
    if (body.depth !== body.y - 5) {
      body.setDepth(body.y - 5)
      shade.setDepth(body.y - 6)
    }
    for (const prop of this.cover) {
      const overlaps =
        prop.y > body.y &&
        prop.y - body.y < prop.displayHeight * 0.85 &&
        Math.abs(prop.x - body.x) < prop.displayWidth * 0.4
      const depleted = [...this.views.values()].some((v) => v.body === prop && v.depleted)
      prop.setAlpha(depleted ? .24 : overlaps ? .42 : 1)
    }
    for (const actor of this.views.values()) {
      const sprite = actor.body
      actor.outline?.setPosition(sprite.x, sprite.y).setDisplaySize(sprite.displayWidth * 1.125, sprite.displayHeight * 1.125).setAngle(sprite.angle).setFlipX(sprite.flipX).setDepth(sprite.depth - .1).setAlpha(sprite.alpha * .8)
    }
    if (this.moving || document.querySelector('dialog[open]')) return
    let dest: Point | undefined
    const from = this.session.player
    if (this.held.size && time >= this.nextKey) {
      let dx = 0,
        dy = 0
      for (const key of this.held) {
        dx += dirs[key][0]
        dy += dirs[key][1]
      }
      this.nextKey = time + 173
      if (dx || dy) dest = { x: from.x + Math.sign(dx), y: from.y + Math.sign(dy) }
    } else dest = this.path.shift()
    if (!dest) return
    if (!this.session.step(dest)) {
      this.path = []
      this.redraw()
      this.notify('blocked')
      void this.slot.save()
      return
    }
    this.moving = true
    const p = project(dest)
    body.setFrame(p.y < body.y - 5 ? 1 : 0).setFlipX(p.x < body.x)
    this.redraw()
    this.tweens.add({ targets: shade, x: p.x, y: p.y + 3, duration: 155 })
    this.tweens.add({
      targets: body,
      x: p.x,
      y: p.y + 5,
      duration: 155,
      onUpdate: (tween: { progress: number }) => {
        body.setAngle(Math.sin(tween.progress * Math.PI * 2) * 4)
      },
      onComplete: () => {
        this.moving = false
        body.setAngle(0)
        this.notify()
      },
    })
    void this.slot.save()
    this.notify()
  }
}
