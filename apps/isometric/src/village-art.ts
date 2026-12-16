import type { Scene } from 'phaser'
import { generateTiles, noise, type Region } from '../../../packages/simulation/regions.ts'
import { project } from './projection.ts'

const villagers: Record<string, { hu: string; en: string; color: string; hair: string; role: string }> = {
  smith: { hu: 'Bram, a kovács', en: 'Bram, the blacksmith', color: '#843f30', hair: '#49332a', role: 'smith' },
  cook: { hu: 'Mira, a szakács', en: 'Mira, the cook', color: '#e5cda4', hair: '#a65b38', role: 'cook' },
  merchant: { hu: 'Orin, a kereskedő', en: 'Orin, the merchant', color: '#78508e', hair: '#ccb17e', role: 'merchant' },
  'villager-anna': { hu: 'Anna', en: 'Anna', color: '#54794c', hair: '#b98342', role: 'villager' },
  'villager-borin': { hu: 'Borin', en: 'Borin', color: '#526b9a', hair: '#594534', role: 'villager' },
  'villager-lina': { hu: 'Lina', en: 'Lina', color: '#b46f68', hair: '#342c35', role: 'villager' },
}
export const villagerNames = villagers
const roofs: Record<string, string> = {
  'smith-house': '#8b4536', 'cook-house': '#c08b4d', 'merchant-house': '#65558e',
  'home-east': '#547a69', 'home-north': '#986944', 'home-south': '#6e8653',
}
function canvas(scene: Scene, key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  const g = cv.getContext('2d')
  if (!g) throw Error('Canvas 2D')
  paint(g)
  scene.textures.addCanvas(key, cv)
}
function poly(g: CanvasRenderingContext2D, color: string, pts: number[][], stroke?: string) {
  g.beginPath()
  pts.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y) })
  g.closePath()
  g.fillStyle = color; g.fill()
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke() }
}
function rect(g: CanvasRenderingContext2D, col: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = col; g.fillRect(x, y, w, h)
}
function ellipse(g: CanvasRenderingContext2D, col: string, x: number, y: number, rx: number, ry: number) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill()
}
export function villageTextures(scene: Scene) {
  for (const [id, roof] of Object.entries(roofs)) canvas(scene, id, 220, 220, (g) => {
    ellipse(g, '#263d2b88', 114, 191, 93, 19)
    // Timber-and-plaster walls, two faces and a steep gabled roof.
    poly(g, '#bda77c', [[22,100],[113,145],[113,194],[22,150]], '#514735')
    poly(g, '#e1c594', [[113,145],[198,101],[198,150],[113,194]], '#514735')
    poly(g, '#6d4937', [[22,100],[22,150],[31,154],[31,105]])
    poly(g, '#73513a', [[105,141],[105,190],[113,194],[113,145]])
    poly(g, '#7b573b', [[190,105],[190,154],[198,150],[198,101]])
    poly(g, '#7b573b', [[22,140],[113,184],[198,140],[198,150],[113,194],[22,150]])
    poly(g, '#432e26', [[127,158],[150,147],[150,175],[127,187]])
    poly(g, '#9a6842', [[131,160],[146,152],[146,174],[131,182]])
    ellipse(g, '#f2cc7d', 142,169,2,2)
    for (const [x,y] of [[43,125],[76,141]]) {
      poly(g, '#433c32', [[x,y],[x+19,y+9],[x+19,y+27],[x,y+18]])
      poly(g, '#efcb7a', [[x+3,y+4],[x+16,y+11],[x+16,y+22],[x+3,y+15]])
    }
    poly(g, '#5e4231', [[12,103],[108,151],[210,101],[111,44]], '#483329')
    poly(g, roof, [[12,103],[61,30],[160,77],[108,151]], '#49372c')
    poly(g, roof, [[61,30],[111,7],[210,101],[160,77]], '#49372c')
    poly(g, '#352f2b55', [[61,30],[111,7],[210,101],[160,77]])
    for (let i=0;i<6;i++) {
      const t=i/6
      g.strokeStyle='#312b2850'; g.lineWidth=2; g.beginPath()
      g.moveTo(12+49*t,103-73*t);g.lineTo(108+52*t,151-74*t);g.stroke()
    }
    poly(g, '#8b7662', [[141,42],[156,49],[156,83],[141,76]])
    poly(g, '#b39b7c', [[156,49],[168,43],[168,76],[156,83]])
    poly(g, '#594d42', [[141,42],[153,36],[168,43],[156,49]])
    if (id === 'smith-house' || id === 'cook-house' || id === 'merchant-house') {
      poly(g, '#4d3728', [[158,122],[184,110],[184,136],[158,148]])
      poly(g, '#e9c78a', [[162,125],[180,116],[180,134],[162,143]])
      g.strokeStyle='#573a29';g.lineWidth=3;g.beginPath();g.moveTo(167,135);g.lineTo(175,122);g.stroke()
      if(id==='smith-house') rect(g,'#573a29',169,123,9,4)
      if(id==='cook-house') ellipse(g,'#573a29',171,130,5,4)
      if(id==='merchant-house') ellipse(g,'#573a29',171,130,5,5)
    }
  })
  for (const [id, v] of Object.entries(villagers)) canvas(scene, id, 96, 112, (g) => {
    ellipse(g,'#26372988',48,100,22,6)
    rect(g,'#47382e',33,80,11,18);rect(g,'#47382e',52,80,11,18)
    ellipse(g,'#302c29',36,98,8,4);ellipse(g,'#302c29',59,98,8,4)
    poly(g,v.color,[[29,44],[64,44],[70,80],[49,91],[25,80]],'#453c35')
    rect(g,'#4e3d31',29,73,36,6);rect(g,'#d7b16b',44,73,8,6)
    ellipse(g,v.color,24,59,8,17);ellipse(g,v.color,71,59,8,17)
    ellipse(g,'#d9aa83',24,72,6,7);ellipse(g,'#d9aa83',71,72,6,7)
    ellipse(g,'#d9aa83',48,31,20,23)
    ellipse(g,v.hair,48,20,21,14)
    rect(g,v.hair,28,21,6,19);rect(g,v.hair,62,21,6,19)
    ellipse(g,'#3b302b',40,32,2,2);ellipse(g,'#3b302b',56,32,2,2)
    if(v.role==='smith') { poly(g,'#5b5149',[[38,47],[58,47],[62,76],[34,76]]);rect(g,'#777c7d',73,53,17,9);rect(g,'#724d33',79,58,4,22) }
    if(v.role==='cook') { ellipse(g,'#f4ecda',48,11,23,11);rect(g,'#f4ecda',29,10,38,10);poly(g,'#faf1da',[[37,47],[59,47],[64,79],[32,79]]) }
    if(v.role==='merchant') { poly(g,'#e1ba76',[[24,20],[72,20],[60,8],[37,8]]);ellipse(g,'#b88c4d',66,76,10,12) }
  })
  canvas(scene,'gate-sprite',120,120,(g)=>{
    ellipse(g,'#263d2b88',60,106,38,8)
    rect(g,'#6d5035',20,31,10,72);rect(g,'#6d5035',90,31,10,72)
    poly(g,'#9b7950',[[11,26],[60,5],[109,26],[99,45],[21,45]],'#5a3c29')
    poly(g,'#efcd86',[[35,26],[69,26],[69,20],[88,32],[69,43],[69,37],[35,37]])
  })
  canvas(scene,'wind-grass',48,48,(g)=>{
    for(let i=0;i<7;i++){
      g.beginPath();g.moveTo(24,43);g.quadraticCurveTo(8+i*5,25,5+i*6,7+(i%3)*7)
      g.strokeStyle=['#73924b','#8cb85d','#416e3c'][i%3];g.lineWidth=2+i%2;g.stroke()
    }
  })
  canvas(scene,'wind-flower',48,48,(g)=>{
    for(let i=0;i<3;i++){const x=12+i*11,y=10+(i%2)*8;g.beginPath();g.moveTo(24,43);g.lineTo(x,y);g.strokeStyle='#648844';g.lineWidth=2;g.stroke();for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ellipse(g,['#f8e5a1','#e6afbb','#c6a9ed'][i],x+Math.cos(a)*4,y+Math.sin(a)*4,3,3)}ellipse(g,'#e4b54a',x,y,3,3)}
  })
}
export function villageGround(scene: Scene, seed: number) {
  const tiles = generateTiles(seed, 'village')
  const minX=100, minY=390
  canvas(scene,'village-ground',1800,1000,(g)=>{
    g.translate(-minX,-minY)
    for(const tile of tiles) {
      const p=project(tile), w=48,h=24
      const palette=tile.type==='plaza'?['#bcb397','#b5a98b','#c2b99f','#a99d85']:tile.type==='road'?['#a28b64','#b29a70','#a99169','#bba47b']:['#567944','#62864a','#698c50','#527542']
      poly(g,palette[tile.shade],[[p.x,p.y-h],[p.x+w,p.y],[p.x,p.y+h],[p.x-w,p.y]],'#4b63363b')
      if(tile.type==='plaza'||tile.type==='road'){
        g.strokeStyle='#625e4438';g.lineWidth=1;g.beginPath();g.moveTo(p.x-w/2,p.y-h/2);g.lineTo(p.x+w/2,p.y+h/2);g.moveTo(p.x+w/2,p.y-h/2);g.lineTo(p.x-w/2,p.y+h/2);g.stroke()
      }
      for(let i=0;i<4;i++){const dx=(noise(seed,tile.x,tile.y,i+9)-.5)*43;const dy=(noise(seed,tile.x,tile.y,i+14)-.5)*16;ellipse(g,'#f1e4a126',p.x+dx,p.y+dy,1.8,1)}
    }
  })
  scene.add.image(minX,minY,'village-ground').setOrigin(0,0).setDepth(-2000)
}
export function ambient(scene: Scene, seed: number, region: Region, occupied: Set<string>) {
  for(const tile of generateTiles(seed,region)){
    if(tile.decor==='none'||occupied.has(tile.x+','+tile.y))continue
    const p=project(tile)
    const n=noise(seed,tile.x,tile.y,22)
    const body=scene.add.image(p.x+(n-.5)*25,p.y+8,tile.decor==='flower'?'wind-flower':'wind-grass').setOrigin(.5,.9).setDisplaySize(22+n*12,22+n*12).setDepth(p.y-2)
    scene.tweens.add({targets:body,angle:5+n*8,duration:900+n*850,yoyo:true,repeat:-1,delay:n*1200})
  }
}
