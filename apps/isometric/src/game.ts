import { CANVAS, Game, Scale } from 'phaser'
import { effects } from '../../../packages/simulation/index.ts'
import { Field } from './scene.ts'
import { SaveSlot } from './storage.ts'
import { t, el, label, common, icon, value, subject, eventText } from './shared.ts'
import './game.css'
async function init() {
  const slot = await SaveSlot.connect()
  const scene = new Field(slot)
  const { session } = scene
  const help = t('Irányítás', 'Controls')
  const intro = t('Érints meg egy célpontot vagy egy mezőt.', 'Tap a target or a tile to walk.')
  el('hud').innerHTML = `
    <div id="top">
      <div class="topline">
        <div class="identity"><div class="brand">Eldermoss</div><div class="over">Genesis &nbsp; · &nbsp; Neutral</div></div>
        <div class="controls"><button id="help" aria-label="${help}">${icon('help')}</button>
        <button id="locale"></button><a class="button" id="switch" aria-label="Developer Lab" href="/lab/">${icon('lab')}Lab</a></div>
      </div>
      <div class="vitals"><span id="hp"></span><span id="pos"></span><span id="save-status"></span></div>
      <button id="objective"><span class="crest">${icon('leaf')}</span><span class="goal"><b>${t('A tisztás próbája', 'Trial of the glade')}</b><span id="task"></span></span><span id="progress"></span></button>
    </div>
    <div id="dock">
      <div id="target-bar"><div id="target-readout"><b id="name"></b><span id="value"></span></div><div id="feedback" aria-live="polite">${t('Az erdő ébred…', 'The forest stirs…')}</div></div>
      <div id="slots">${effects.map((name, i) => `<button data-cast="${name}" id="cast-${name}"><span>${icon(name)}</span>${label(name)}<kbd>${i + 1}</kbd></button>`).join('')}</div>
    </div>
    <dialog id="guide"><form method="dialog"><button aria-label="${t('Bezárás', 'Close')}">${icon('close')}</button></form>
      <div class="over">Eldermoss · Genesis</div><h2>${help}</h2>
      <p>${t('Bökj a talajra a sétához. Ha megérintesz egy szereplőt vagy tárgyat, a vándor odamegy hozzá. Az alsó gombokkal egyenként 20 erősségű hatást válthatsz ki.', 'Tap the ground to walk. Tap a character or object to approach it. Use the bottom buttons to apply an effect of strength 20.')}</p>
      <p>${t('A felső próbasáv elvezet a következő célhoz. Az élőholt épp fordítva reagál a gyógyításra és a fizikai hatásra, mint Eira.', 'Tap the trial banner to approach the next target. Healing and physical effects work in reverse on the undead compared with Eira.')}</p>
      <p>${t('Billentyűzeten WASD vagy nyilak a mozgáshoz, Q E Z C az átlókhoz, szóköz a célhoz, 1–4 a hatásokhoz.', 'Move with WASD or arrows, use Q E Z C for diagonals, Space to approach a goal and 1–4 for effects.')}</p>
      <p>${t('A Labban ugyanezt a világot vizsgálhatod, exportálhatod vagy indíthatod újra.', 'Inspect, export or reset this world in the Lab.')}</p>
    </dialog>`
  common(slot)
  const guide = el<HTMLDialogElement>('guide')
  el('help').onclick = () => {
    scene.stopInput()
    guide.showModal()
  }
  const goals = [
    {
      id: 'eira',
      task: t('Gyógyítsd meg Eirát', 'Heal Eira'),
      done: () => session.world.get('eira')?.components.health?.value === 100,
    },
    {
      id: 'echo',
      task: t('Töltsd fel az élőholt életerejét', 'Restore the undead to full health'),
      done: () => session.world.get('echo')?.components.health?.value === 100,
    },
    {
      id: 'hearth',
      task: t('Oltsd el a tábortüzet', 'Put out the campfire'),
      done: () => session.world.get('hearth')?.components.heat === 0,
    },
  ]
  function track() {
    const goal = goals.find((g) => !g.done())
    if (goal) scene.choose(goal.id)
    else scene.choose('oak')
  }
  el('objective').onclick = track
  for (const name of effects) el(`cast-${name}`).onclick = () => scene.cast(name)
  const hint = el('feedback')
  scene.notify = (feedback) => {
    const hero = session.world.get('player')
    if (!hero) return
    if (feedback === 'ready') document.body.dataset.ready = 'true'
    const { x, y } = session.player
    el('pos').innerHTML = `${icon('pin') + x} · ${y}`
    el('hp').innerHTML = icon('heart') + value(hero)
    const goal = goals.find((g) => !g.done())
    el('progress').textContent = `${goals.filter((g) => g.done()).length} / 3`
    el('task').textContent =
      goal?.task ?? t('Sikerült! Próbáld ki a tölgyet is.', 'Complete! Try the oak next.')
    const selected = session.world.get(scene.selected)
    el('target-readout').hidden = !selected
    el('name').textContent = selected ? subject(selected) : ''
    el('value').textContent = selected ? value(selected) : ''
    const approaching = t('Úton a célponthoz…', 'Approaching…')
    hint.textContent =
      typeof feedback === 'object'
        ? eventText(feedback)
        : feedback === 'blocked'
          ? t('Arra nem lehet lépni.', 'That path is blocked.')
          : feedback === 'select'
            ? t('Előbb érints meg egy célpontot.', 'Tap a target first.')
            : feedback === 'approach'
              ? approaching
              : selected
                ? session.inReach(selected.id)
                  ? t('Válassz hatást!', 'Choose an effect!')
                  : approaching
                : intro
  }
  window.addEventListener('keydown', (e) => {
    if (guide.open || e.altKey || e.ctrlKey || e.metaKey) return
    const key = e.key.toLowerCase()
    if (e.repeat) {
      if (key.startsWith('arrow') || key === ' ') e.preventDefault()
      return
    }
    if (key === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      track()
    } else if (/^[1-4]$/.test(key)) scene.cast(effects[Number(key) - 1])
    else if (scene.key(key, true)) e.preventDefault()
  })
  window.addEventListener('keyup', (e) => scene.key(e.key.toLowerCase(), false))
  window.addEventListener('blur', () => scene.stopInput())
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
  new Game({
    type: CANVAS,
    parent: 'field',
    backgroundColor: '#102a22',
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Scale.RESIZE, width: '100%', height: '100%' },
    scene: [scene],
  })
}
void init()
