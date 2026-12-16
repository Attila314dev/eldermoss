import { CANVAS, Game, Scale } from 'phaser'
import type { Action } from '../../../packages/simulation/adventure.ts'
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
        <div class="identity"><div class="brand">Eldermoss</div><div class="over">Roots of Life &nbsp; · &nbsp; Neutral</div></div>
        <div class="controls"><button id="help" aria-label="${help}">${icon('help')}</button>
        <button id="locale"></button><a class="button" id="switch" aria-label="Developer Lab" href="/lab/">${icon('lab')}Lab</a></div>
      </div>
      <div class="vitals"><span id="hp"></span><span id="pos"></span><span id="save-status"></span></div>
      <button id="objective"><span class="crest">${icon('leaf')}</span><span class="goal"><b>${t('A tisztás próbája', 'Trial of the glade')}</b><span id="task"></span></span><span id="progress"></span></button>
    </div>
    <div id="dock">
      <div id="target-bar"><div id="target-readout"><b id="name"></b><span id="value"></span></div><div id="feedback" aria-live="polite">${t('Az erdő ébred…', 'The forest stirs…')}</div></div>
      <div id="roots-panel"><div id="roots-bag"></div><div id="roots-story" aria-live="polite"></div><button id="roots-next"></button><div id="roots-actions"></div></div>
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
  const actions: [Action, string, string][] = [
    ['gather', 'Gyűjtés', 'Gather'], ['craft', 'Lámpás készítése', 'Craft lantern'],
    ['plant', 'Kert telepítése', 'Plant garden'], ['harvest', 'Szüret', 'Harvest'],
    ['speak', 'Beszélgetés', 'Talk'], ['seal', 'Pecsét feloldása', 'Unlock seal'],
  ]
  const messages: Record<string, [string, string]> = {
    gathered: ['Nyersanyag a zsákban.', 'Resources gathered.'],
    depleted: ['Innen már gyűjtöttél.', 'Already gathered here.'],
    materials: ['Nincs elég nyersanyag.', 'Not enough resources.'],
    crafted: ['A lámpás elkészült.', 'Lantern crafted.'],
    planted: ['A tóparti kert elkészült.', 'Garden planted.'],
    harvested: ['Gyógyfű a zsákban.', 'Herb harvested.'],
    'plant-first': ['Előbb telepíts kertet.', 'Plant a garden first.'],
    'heal-first': ['Eira előbb gyógyuljon meg.', 'Heal Eira first.'],
    oath: ['Eira: Az erdő emlékezik. Készíts lámpást, és keresd az élőholt őrt!', 'Eira: The forest remembers. Craft a lantern and seek the undead guardian!'],
    'seal-hint': ['Kell Eira útmutatása, a lámpás és az őr teljes életereje. Vajon hogyan gyógyul?', 'You need Eira’s guidance, a lantern and the guardian at full health. How does it heal?'],
    sealed: ['A gyökérpecsét felnyílt! Az ereklye a tiéd. Valaki a túloldalról a nevedet suttogja…', 'The root seal opens! The relic is yours. Someone beyond whispers your name…'],
    already: ['Ezt már teljesítetted.', 'Already completed.'],
    approach: ['Menj közelebb!', 'Move closer!'],
    invalid: ['Itt ez nem lehetséges.', 'Not possible here.'],
  }
  function updateRoots() {
    const bag = session.world.get('player')?.components.inventory ?? {}
    el('roots-bag').textContent = t('Fa', 'Wood') + ': ' + (bag.wood ?? 0) + ' · ' + t('Kő', 'Stone') + ': ' + (bag.stone ?? 0) + ' · ' + t('Lámpás', 'Lantern') + ': ' + (bag.lantern ?? 0) + ' · ' + t('Gyógyfű', 'Herb') + ': ' + (bag.herb ?? 0)
    const next = el<HTMLButtonElement>('roots-next')
    const needed = !bag.oath
      ? 'eira'
      : !bag.lantern && (bag.wood ?? 0) < 4
        ? session.world.all.find((e) => e.kind === 'tree' && !bag['gathered-' + e.id])?.id
        : !bag.lantern && (bag.stone ?? 0) < 2
          ? session.world.all.find((e) => e.kind === 'rock' && !bag['gathered-' + e.id])?.id
          : !bag.lantern ? 'hearth' : !bag.relic ? 'echo' : undefined
    next.hidden = Boolean(bag.relic)
    next.disabled = !needed
    next.textContent = !bag.oath ? t('→ Eira: gyógyítás és beszélgetés', '→ Eira: heal and talk')
      : !bag.lantern ? t('→ Lámpás: fa ', '→ Lantern: wood ') + Math.min(bag.wood ?? 0, 4) + '/4 · ' + t('kő ', 'stone ') + Math.min(bag.stone ?? 0, 2) + '/2' + (needed === 'hearth' ? t(' · készítés', ' · craft') : '')
      : t('→ Élőholt őr: gyógyítás és pecsét', '→ Undead guardian: restore and seal')
    next.onclick = () => { if (needed) scene.choose(needed) }
    const target = session.world.get(scene.selected)
    const allowed = target?.kind === 'tree' || target?.kind === 'rock' ? ['gather'] : target?.id === 'hearth' ? ['craft'] : target?.id === 'pool' ? ['plant', 'harvest'] : target?.id === 'eira' ? ['speak'] : target?.id === 'echo' ? ['seal'] : []
    el('roots-actions').replaceChildren()
    for (const [action, hu, en] of actions) {
      if (!allowed.includes(action)) continue
      const btn = document.createElement('button')
      btn.textContent = action === 'craft' ? t('Lámpás (4 fa + 2 kő)', 'Lantern (4 wood + 2 stone)') : t(hu, en)
      btn.disabled = !session.inReach(scene.selected)
      btn.onclick = () => {
        const result = session.interact(scene.selected, action)
        const message = result === 'materials' && action === 'craft' ? [t('A lámpáshoz 4 fa és 2 kő kell. A nyílgomb megkeresi a következő lelőhelyet.', 'The lantern needs 4 wood and 2 stone. The arrow button locates the next resource.'), ''] : messages[result] ?? messages.invalid
        el('roots-story').textContent = message[1] ? t(message[0], message[1]) : message[0]
        updateRoots()
        void slot.save()
      }
      el('roots-actions').append(btn)
    }
    if (!el('roots-story').textContent) el('roots-story').textContent = bag.relic ? t('A gyökérpecsét nyitva.', 'The root seal is open.') : t('Gyógyítsd meg Eirát, beszélj vele, gyűjts fát és követ.', 'Heal Eira, talk to her, gather wood and stone.')
  }
  scene.notify = (feedback) => {
    updateRoots()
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
