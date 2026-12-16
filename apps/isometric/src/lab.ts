import type { Entity } from '@eldermoss/core'
import { Session, map, effects } from '../../../packages/simulation/index.ts'
import { SaveSlot } from './storage.ts'
import { t, el, label, common, icon, value, subject, eventText } from './shared.ts'
import './lab.css'
async function init() {
  const slot = await SaveSlot.connect()
  const title = t('Reakciópróba', 'Reaction test')
  el('lab').innerHTML = `
    <header><a id="switch" class="button" href="/">${icon('back')}${t('Pálya', 'Field')}</a><span class="brand">Eldermoss</span><button id="locale"></button></header>
    <div class="mast"><div><div class="over">Genesis &nbsp; / &nbsp; Neutral</div><h1>Developer Lab</h1></div><div id="save-status" role="status"></div></div>
    <div class="columns"><div>
      <section><h2>${icon('lab')}${title}</h2>
      <form id="effect-form"><label>${t('Célpont', 'Target')}<select id="target"></select></label>
      <div class="row"><label>${t('Hatás', 'Effect')}<select id="effect"></select></label>
      <label>${t('Erősség', 'Strength')}<input id="strength" required type="number" step="1" min="1" max="100" value="20" inputmode="numeric"/></label></div>
      <button class="primary" id="apply">${t('Hatás alkalmazása', 'Apply effect')}</button></form>
      <output id="result" aria-live="polite"></output>
      <hr><div class="row"><label>${t('Új entitás', 'New entity')}<select id="template"></select></label><button id="spawn">＋ ${t('Létrehozás', 'Spawn')}</button></div>
      </section>
      <section><div class="summary"><h2 id="name"></h2><strong id="value"></strong></div>
      <h3>${t('Komponensek', 'Components')}</h3><dl id="props"></dl>
      <details><summary>${t('Nyers adatok', 'Raw data')} · JSON</summary><pre id="raw"></pre></details>
      </section>
      </div><div>
      <section><div class="summary"><h2>${t('Eseménynapló', 'Event log')}</h2><strong id="sequence"></strong></div><ol id="events"></ol></section>
      <section><div class="summary"><h2>${t('Világállapot', 'World state')}</h2><strong id="seed-now"></strong></div>
      <p>${t('A pálya és a Lab közös helyi mentést használ. Minden lépés és hatás automatikusan mentődik.', 'The field and Lab share one local save. Each step and effect saves automatically.')}</p>
      <div class="row"><button id="save">${t('Mentés', 'Save')}</button><button id="load">${t('Betöltés', 'Load')}</button></div>
      <div class="row"><button id="export">Export JSON</button><button id="import">Import JSON</button></div>
      <input hidden id="file" type="file" accept=".json,application/json">
      <output id="data-message" role="status"></output><hr>
      <form id="reset-form" class="row"><label>Seed<input id="seed" required type="number" inputmode="numeric" min="0" max="4294967295" step="1"></label><button id="reset">${t('Új világ', 'Reset world')}</button></form>
      </section></div></div>
      <footer><span>Genesis · schema 1</span><a href="/NOTICE.txt">${t('Licencek', 'Licences')}</a></footer>`
  common(slot)
  const sel = el<HTMLSelectElement>('target'),
    effect = el<HTMLSelectElement>('effect'),
    template = el<HTMLSelectElement>('template')
  const result = el('result'),
    info = el('data-message'),
    file = el<HTMLInputElement>('file'),
    seed = el<HTMLInputElement>('seed')
  for (const name of effects) effect.add(new Option(label(name), name))
  for (const kind of map.spawnable) template.add(new Option(label(kind), kind))
  function describe(e: Entity) {
    el('name').textContent = subject(e)
    el('value').textContent = value(e)
    el('raw').textContent = JSON.stringify(e, null, 2)
    const props = el('props')
    props.replaceChildren()
    for (const [key, v] of Object.entries(e.components)) {
      const term = document.createElement('dt'),
        data = document.createElement('dd')
      term.textContent = key
      data.textContent = typeof v === 'object' ? JSON.stringify(v) : String(v)
      props.append(term, data)
    }
  }
  function show() {
    const w = slot.session.world
    const e = w.get(sel.value)
    if (e) describe(e)
    el('sequence').textContent = `#${w.sequence}`
    const events = el('events')
    events.replaceChildren()
    for (const event of [...w.events].reverse()) {
      const li = document.createElement('li'),
        id = document.createElement('span')
      id.textContent = `#${event.seq}  ${event.id}`
      li.append(id, eventText(event))
      events.append(li)
    }
    events.scrollTop = 0
  }
  function refresh(id = 'eira') {
    sel.replaceChildren()
    const w = slot.session.world
    for (const e of w.all) sel.add(new Option(`${subject(e)} · ${e.id}`, e.id))
    sel.value = id
    seed.value = String(w.seed)
    el('seed-now').textContent = `Seed ${w.seed}`
    result.textContent = ''
    show()
  }
  refresh()
  sel.onchange = () => {
    result.textContent = ''
    show()
  }
  el('effect-form').onsubmit = (event) => {
    event.preventDefault()
    const ev = slot.session.apply(
      sel.value,
      effect.value,
      el<HTMLInputElement>('strength').valueAsNumber,
    )
    result.textContent = eventText(ev)
    show()
    void slot.save()
  }
  el('spawn').onclick = () => {
    try {
      const id = slot.session.spawn(template.value)
      refresh(id)
      result.textContent = `${label('created')} · ${id}`
      void slot.save()
    } catch {
      result.textContent = t('Nincs szabad mező a közelben.', 'No nearby free tile.')
    }
  }
  el('save').onclick = async () => {
    await slot.save()
    info.textContent = label(slot.state)
  }
  el('load').onclick = async () => {
    await slot.flush()
    location.reload()
  }
  el('export').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([slot.session.serialize()], { type: 'application/json' }))
    a.download = `genesis-${slot.session.world.seed}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  const replace = async (next: Session) => {
    if (!confirm(t('Lecseréled az aktuális Genesis-világot?', 'Replace your current Genesis world?')))
      return
    if (await slot.replace(next)) refresh()
    info.textContent = label(slot.state)
  }
  el('import').onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    try {
      if (f.size > 1000000) throw Error('Size')
      await replace(Session.restore(await f.text()))
    } catch {
      info.textContent = t('Hibás fájl. A világ változatlan.', 'Invalid file. World unchanged.')
    }
  }
  el('reset-form').onsubmit = (e) => {
    e.preventDefault()
    void replace(Session.start(seed.valueAsNumber))
  }
}
void init()
