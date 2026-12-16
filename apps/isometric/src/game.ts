import { CANVAS, Game, Scale } from 'phaser'
import type { Action } from '../../../packages/simulation/adventure.ts'
import { effects } from '../../../packages/simulation/index.ts'
import { gatheringSource, gatheringRemaining } from '../../../packages/simulation/professions.ts'
import { EconomyPanel } from './economy-panel.ts'
import { farmer, stations } from '../../../packages/simulation/economy.ts'
import { ProfessionPanel, materialName } from './profession-panel.ts'
import { QuestTracker } from './quest-tracker.ts'
import { characters, characterById } from '../../../packages/simulation/characters.ts'
import { villagerNames } from './village-art.ts'
import { Field } from './scene.ts'
import { SaveSlot } from './storage.ts'
import { t, el, label, common, icon, value, subject, eventText } from './shared.ts'
import './game.css'
async function init() {
  const slot = await SaveSlot.connect(true)
  const scene = new Field(slot)
  const { session } = scene
  const help = t('Irányítás', 'Controls')
  const intro = t('Érints meg egy célpontot vagy egy mezőt.', 'Tap a target or a tile to walk.')
  el('hud').innerHTML = `
    <div id="top">
      <div class="topline">
        <div class="identity"><div class="brand">Eldermoss</div><div class="over">${session.region === 'village' ? t('Mohafalva', 'Moss village') : t('Az erdő', 'The forest')}</div></div>
        <div class="controls"><button id="help" aria-label="${help}">${icon('help')}</button>
        <button id="locale"></button><a class="button" id="switch" aria-label="Developer Lab" href="/lab/">${icon('lab')}Lab</a></div>
      </div>
      <div class="vitals"><span id="hp"></span><span id="pos"></span><span id="save-status"></span></div>
      <div id="quest-header"><button id="objective"><span class="crest">${icon('leaf')}</span><span class="goal"><b id="quest-title"></b><span id="task"></span></span><span id="progress"></span></button><button id="quest-log" aria-label="${t('Küldetésnapló', 'Quest journal')}">${t('Napló', 'Log')}</button></div>
    </div>
    <div id="dock">
      <div id="target-bar"><div id="target-readout"><b id="name"></b><span id="value"></span></div><div id="feedback" aria-live="polite">${t('Az erdő ébred…', 'The forest stirs…')}</div></div>
      <div id="roots-panel"><div id="region-nav"><span>${session.region === 'village' ? t('Mohafalva · település', 'Moss village · settlement') : t('Erdei tisztás · vadon', 'Forest glade · wilderness')}</span>${session.region === 'village' ? `<button id="residents-open">${t('Lakók', 'Residents')}</button>` : ''}<button id="region-exit">${session.region === 'village' ? t('Erdő →', 'Forest →') : t('Falu →', 'Village →')}</button></div><div id="material-header"><div id="roots-bag"></div><button id="inventory-open">${t('Zsák', 'Bag')}</button><button id="profession-open">${t('Szakmák', 'Skills')}</button></div><div id="roots-story" aria-live="polite"></div><div id="roots-actions"></div></div>
      <div id="slots">${effects.map((name, i) => `<button data-cast="${name}" id="cast-${name}"><span>${icon(name)}</span>${label(name)}<kbd>${i + 1}</kbd></button>`).join('')}</div>
    </div>
    <dialog id="quest-journal"><form method="dialog"><button aria-label="${t('Bezárás', 'Close')}">${icon('close')}</button></form><h2>${t('Küldetésnapló', 'Quest journal')}</h2><p>${t('Válassz követendő küldetést. A felső sáv a következő célhoz vezet.', 'Choose a quest to track. The top banner guides you to the next objective.')}</p><div id="quest-list"></div></dialog>
    <dialog id="profession-dialog"><form method="dialog"><button aria-label="${t('Bezárás', 'Close')}">${icon('close')}</button></form><h2>${t('Szakmák', 'Professions')}</h2><div id="profession-list"></div><h2>${t('Nyersanyagok', 'Materials')}</h2><div id="material-list"></div></dialog>
    <dialog id="economy-dialog"><form method="dialog"><button aria-label="${t('Bezárás', 'Close')}">${icon('close')}</button></form><h2 id="economy-title"></h2><p id="economy-result" aria-live="polite"></p><div id="economy-list"></div></dialog>
    <dialog id="residents-dialog"><form method="dialog"><button aria-label="${t('Bezárás', 'Close')}">${icon('close')}</button></form><h2>${t('Mohafalva lakói', 'Moss village residents')}</h2><p>${t('Koppints egy lakóra, hogy odasétálj hozzá.', 'Tap a resident to walk to them.')}</p><div id="residents-list"></div></dialog>
    <dialog id="guide"><form method="dialog"><button aria-label="${t('Bezárás', 'Close')}">${icon('close')}</button></form>
      <div class="over">Eldermoss · Genesis</div><h2>${help}</h2>
      <p>${t('Bökj a talajra a sétához. Ha megérintesz egy szereplőt vagy tárgyat, a vándor odamegy hozzá. Az alsó gombokkal egyenként 20 erősségű hatást válthatsz ki.', 'Tap the ground to walk. Tap a character or object to approach it. Use the bottom buttons to apply an effect of strength 20.')}</p>
      <p>${t('A Naplóban válassz küldetést. A felső küldetéssáv elvezet a következő célhoz. Az élőholt épp fordítva reagál a gyógyításra és a fizikai hatásra, mint Eira.', 'Choose a quest in the journal. Tap the quest banner to approach the next target. Healing and physical effects work in reverse on the undead compared with Eira.')}</p>
      <p>${t('Billentyűzeten WASD vagy nyilak a mozgáshoz, Q E Z C az átlókhoz, szóköz a célhoz, 1–4 a hatásokhoz.', 'Move with WASD or arrows, use Q E Z C for diagonals, Space to approach a goal and 1–4 for effects.')}</p>
      <p>${t('A Labban ugyanezt a világot vizsgálhatod, exportálhatod vagy indíthatod újra.', 'Inspect, export or reset this world in the Lab.')}</p>
    </dialog>`
  common(slot)
  const guide = el<HTMLDialogElement>('guide')
  el('help').onclick = () => {
    scene.stopInput()
    guide.showModal()
  }
  const professionPanel = new ProfessionPanel(session.world, () => scene.stopInput())
  el('region-exit').onclick = () => scene.choose(session.gate)
  const residentsOpen = document.getElementById('residents-open')
  if (residentsOpen) residentsOpen.onclick = () => {
    scene.stopInput()
    const dialog = el<HTMLDialogElement>('residents-dialog')
    const list = el('residents-list')
    list.replaceChildren()
    for (const character of characters) {
      const row = document.createElement('button')
      row.dataset.resident = character.id
      const portrait = document.createElement('span')
      portrait.className = 'resident-portrait'
      portrait.style.backgroundPosition = (character.frame % 5) * 25 + '% ' + Math.floor(character.frame / 5) * 25 + '%'
      const name = document.createElement('span')
      name.textContent = character.name + ' · ' + t(character.hu, character.en)
      row.disabled = !session.world.get(character.id)
      row.onclick = () => { dialog.close(); scene.choose(character.id) }
      row.append(portrait, name)
      list.append(row)
    }
    dialog.showModal()
  }
  const tracker = new QuestTracker(session, (id) => scene.choose(id), () => scene.stopInput())
  for (const name of effects) el(`cast-${name}`).onclick = () => scene.cast(name)
  const economy = new EconomyPanel(session, () => scene.stopInput(), () => { updateRoots(); tracker.refresh(); void slot.save() })
  const hint = el('feedback')
  const actions: [Action, string, string][] = [
    ['gather', 'Gyűjtés', 'Gather'], ['forage', 'Növénygyűjtés', 'Forage'], ['craft', 'Lámpás készítése', 'Craft lantern'],
    ['plant', 'Kert telepítése', 'Plant garden'], ['harvest', 'Szüret', 'Harvest'],
    ['speak', 'Beszélgetés', 'Talk'], ['seal', 'Pecsét feloldása', 'Unlock seal'],
  ]
  const messages: Record<string, [string, string]> = {
    gathered: ['Nyersanyag a zsákban.', 'Resources gathered.'],
    'bag-full': ['A zsák megtelt.', 'Inventory full.'],
    depleted: ['Innen már gyűjtöttél.', 'Already gathered here.'],
    materials: ['Nincs elég nyersanyag.', 'Not enough resources.'],
    crafted: ['A lámpás elkészült.', 'Lantern crafted.'],
    planted: ['A tóparti kert elkészült.', 'Garden planted.'],
    harvested: ['Gyógyfű a zsákban.', 'Herb harvested.'],
    'plant-first': ['Előbb telepíts kertet.', 'Plant a garden first.'],
    'heal-first': ['Eira előbb gyógyuljon meg.', 'Heal Eira first.'],
    oath: ['Eira: Az erdő emlékezik. Bram készíthet lámpást, utána keresd az élőholt őrt!', 'Eira: The forest remembers. Bram can craft a lantern; then seek the undead guardian!'],
    'seal-hint': ['Kell Eira útmutatása, a lámpás és az őr teljes életereje. Vajon hogyan gyógyul?', 'You need Eira’s guidance, a lantern and the guardian at full health. How does it heal?'],
    sealed: ['A gyökérpecsét felnyílt! Az ereklye a tiéd. Valaki a túloldalról a nevedet suttogja…', 'The root seal opens! The relic is yours. Someone beyond whispers your name…'],
    already: ['Ezt már teljesítetted.', 'Already completed.'],
    approach: ['Menj közelebb!', 'Move closer!'],
    invalid: ['Itt ez nem lehetséges.', 'Not possible here.'],
  }
  let traveling = false
  function updateRoots() {
    const bag = session.world.get('player')?.components.inventory ?? {}
    el('roots-bag').textContent = t('Fa', 'Wood') + ': ' + (bag.wood ?? 0) + ' · ' + t('Kő', 'Stone') + ': ' + (bag.stone ?? 0) + ' · ' + t('Lámpás', 'Lantern') + ': ' + (bag.lantern ?? 0) + ' · ' + t('Gyógyfű', 'Herb') + ': ' + (bag.herb ?? 0)
    const target = session.world.get(scene.selected)
    const allowed: Action[] = target?.id === 'hearth' && !session.world.get('smith') ? ['craft'] : target?.id === 'pool' && !session.world.get('smith') ? ['plant', 'harvest'] : target?.id === 'eira' ? ['speak'] : target?.id === 'echo' ? ['seal'] : []
    if (target && session.region === 'forest') {
      for (const action of ['gather', 'forage'] as const) {
        if (gatheringSource(target, action)) allowed.unshift(action)
      }
    }
    el('roots-actions').replaceChildren()
    if (target?.kind === 'gate') {
      const button = document.createElement('button')
      button.id = 'travel-region'
      button.textContent = session.region === 'village' ? t('Belépés az erdőbe', 'Enter forest') : t('Vissza Mohafalvára', 'Return to village')
      button.disabled = traveling || !session.inReach(target.id)
      button.onclick = async () => {
        if (traveling) return
        if (slot.state === 'corrupt' || slot.state === 'conflict' || slot.state === 'temporary') { el('roots-story').textContent = t('Az utazáshoz működő mentés szükséges.', 'Travel needs working save storage.'); return }
        scene.stopInput()
        const previous = session.player
        if (!session.travel()) return
        traveling = true
        button.disabled = true
        el('roots-story').textContent = t('Új terület betöltése…', 'Loading new region…')
        await slot.save()
        if (slot.state === 'saved') location.reload()
        else { traveling = false; session.world.set('player', 'position', previous); updateRoots(); el('roots-story').textContent = t('Az utazás nem menthető.', 'Travel could not be saved.') }
      }
      el('roots-actions').append(button)
    }
    if (target && characterById[target.id]) {
      const button = document.createElement('button')
      button.id = 'village-talk'
      button.textContent = t('Beszélgetés', 'Talk')
      button.disabled = !session.inReach(target.id)
      button.onclick = () => {
        const lines: Record<string, [string,string]> = {
          smith: ['Bram: Hozz fát és követ, elkészítem a szerszámaidat.', 'Bram: Bring wood and stone and I can make your tools.'],
          cook: ['Mira: Friss fűszerek illatát hozza a szél az erdőből.', 'Mira: The wind carries the scent of fresh herbs from the forest.'],
          merchant: ['Orin: Növényi rostból zsinórt, gyantából kötőanyagot készítünk.', 'Orin: We can turn plant fibres into cord and resin into binder.'],
          'villager-anna': ['Anna: Négy ágyás vár. Hozz vad gyógyfüvet vagy nádat!', 'Anna: Four plots await. Bring wild herbs or reeds!'],
          'villager-borin': ['Borin: A tisztás felé vezető út a falu szélén van.', 'Borin: The path to the glade is at the edge of town.'],
          'villager-lina': ['Lina: A virágok ma különösen szépek.', 'Lina: The flowers are especially lovely today.'],
        }
        const character = characterById[target.id]
        const line = lines[target.id]
        if (line) el('roots-story').textContent = t(line[0],line[1])
        else if (character) el('roots-story').textContent = character.name + ': ' + t(character.dialogue[0], character.dialogue[1])
      }
      el('roots-actions').append(button)
      if (stations[target.id]) {
        const service = document.createElement('button')
        service.id = 'station-open'
        service.textContent = target.id === farmer ? t('Kert – 4 ágyás', 'Garden – 4 plots') : t('Crafting', 'Crafting')
        service.disabled = !session.inReach(target.id)
        service.onclick = () => economy.open(target.id)
        el('roots-actions').append(service)
      }
    }
    for (const [action, hu, en] of actions) {
      if (!allowed.includes(action)) continue
      const btn = document.createElement('button')
      btn.textContent = action === 'craft' ? t('Lámpás (4 fa + 2 kő)', 'Lantern (4 wood + 2 stone)') : t(hu, en)
      const source = target && (action === 'gather' || action === 'forage') ? gatheringSource(target, action) : undefined
      if (source && target && (action === 'gather' || action === 'forage')) {
        btn.textContent = t(hu, en) + ': ' + Object.entries(source.yields).filter(([, n]) => n !== undefined).map(([id, n]) => n + ' ' + materialName(id)).join(', ')
      }
      btn.dataset.action = action
      btn.disabled = !session.inReach(scene.selected)
      if (source && target && (action === 'gather' || action === 'forage')) {
        btn.dataset.gatherLabel = btn.textContent ?? ''
        btn.dataset.node = target.id
        const remaining = gatheringRemaining(session.world, target.id, action)
        btn.disabled ||= remaining > 0
        if (remaining > 0) btn.textContent += ` · ${remaining}s`
      }
      btn.onclick = () => {
        const result = session.interact(scene.selected, action)
        const message = result === 'materials' && action === 'craft' ? [t('A lámpáshoz 4 fa és 2 kő kell. A küldetéssáv megkeresi a következő lelőhelyet.', 'The lantern needs 4 wood and 2 stone. The quest banner locates the next resource.'), ''] : messages[result] ?? messages.invalid
        el('roots-story').textContent = result === 'gathered' && source ? Object.entries(source.yields).filter(([, n]) => n !== undefined).map(([id, n]) => '+' + n + ' ' + materialName(id)).join(' · ') + ' · +' + source.xp + ' XP' : message[1] ? t(message[0], message[1]) : message[0]
        updateRoots()
        professionPanel.render()
        tracker.refresh()
        void slot.save()
      }
      el('roots-actions').append(btn)
    }
    if (!el('roots-story').textContent && session.region === 'village') el('roots-story').textContent = t('Üdv Mohafalván! Fedezd fel a falut, vagy indulj az erdőbe.', 'Welcome to Moss village! Explore town or head to the forest.')
    if (!el('roots-story').textContent) el('roots-story').textContent = bag.relic ? t('A gyökérpecsét nyitva.', 'The root seal is open.') : t('Koppints a küldetéssávra a következő célhoz.', 'Tap the quest banner to find the next objective.')
  }
  window.setInterval(() => {
    economy.tick()
    for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-gather-label]')) {
      const action = btn.dataset.action
      const id = btn.dataset.node
      if (!id || (action !== 'gather' && action !== 'forage')) continue
      const remaining = gatheringRemaining(session.world, id, action)
      btn.textContent = (btn.dataset.gatherLabel ?? '') + (remaining > 0 ? ` · ${t('Kimerült', 'Depleted')} ${remaining}s` : '')
      btn.disabled = remaining > 0 || !session.inReach(id)
    }
  }, 500)
  scene.notify = (feedback) => {
    updateRoots()
    const hero = session.world.get('player')
    if (!hero) return
    if (feedback === 'ready') document.body.dataset.ready = 'true'
    const { x, y } = session.player
    el('pos').innerHTML = `${icon('pin') + x} · ${y}`
    el('hp').innerHTML = icon('heart') + value(hero)
    tracker.refresh()
    const selected = session.world.get(scene.selected)
    el('target-readout').hidden = !selected
    const npc = selected && villagerNames[selected.id]
    el('name').textContent = npc ? t(npc.hu,npc.en) : selected?.kind === 'gate' ? t('Átjáró', 'Trail gate') : selected?.kind === 'house' ? t('Ház', 'House') : selected ? subject(selected) : ''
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
                  ? selected.kind === 'gate' ? t('Az átjáró nyitva áll.', 'The gate is ready.') : selected.kind === 'villager' ? t('Beszélgess vele!', 'Talk to this villager!') : t('Válassz hatást!', 'Choose an effect!')
                  : approaching
                : intro
  }
  window.addEventListener('keydown', (e) => {
    if (traveling || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return
    const key = e.key.toLowerCase()
    if (e.repeat) {
      if (key.startsWith('arrow') || key === ' ') e.preventDefault()
      return
    }
    if (key === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      tracker.track()
    } else if (/^[1-4]$/.test(key)) scene.cast(effects[Number(key) - 1])
    else if (scene.key(key, true)) {
      e.preventDefault()
      // Movement returns keyboard focus to the field, not the previously closed journal.
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
    }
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
