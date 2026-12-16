import type { Session } from '../../../packages/simulation/index.ts'
import { craftingTree, crops, farmSlots, inventory, items, plotState, recipeState, recipes, stacks, stations, type CraftNode } from '../../../packages/simulation/economy.ts'
import { t, el } from './shared.ts'

export const itemName = (id: string) => {
  const item = items.find((i) => i.id === id)
  return item ? t(item.name[0], item.name[1]) : id
}
const stationName = (id: string) => {
  const name = stations[id]
  return name ? t(name[0], name[1]) : id
}
const categories = { material: ['Nyersanyagok', 'Materials'], component: ['Alkatrészek', 'Components'], food: ['Étel és ital', 'Food & drink'], tool: ['Szerszámok', 'Tools'], quest: ['Küldetéstárgyak', 'Quest items'] } as const
const resultText = (result: string) => ({
  crafted: t('Elkészült!', 'Crafted!'), planted: t('Elültetve.', 'Planted.'), harvested: t('Leszüretelve!', 'Harvested!'),
  materials: t('Hiányzik alapanyag.', 'Missing materials.'), growing: t('Még növekszik.', 'Still growing.'),
  approach: t('Menj közelebb!', 'Move closer!'), invalid: t('Most nem lehetséges.', 'Not available.'),
})[result] ?? result
export class EconomyPanel {
  private station = ''
  private readonly dialog = el<HTMLDialogElement>('economy-dialog')
  constructor(private session: Session, private stop: () => void, private changed: () => void) {
    el('inventory-open').onclick = () => this.open('inventory')
  }
  open(station: string) {
    this.stop()
    this.station = station
    el('economy-result').textContent = ''
    this.render()
    if (!this.dialog.open) this.dialog.showModal()
  }
  tick() {
    if (!this.dialog.open || this.station !== 'villager-anna') return
    for (let i = 0; i < farmSlots; i++) {
      const plot = plotState(this.session.world, i)
      const row = el('economy-list').querySelector<HTMLElement>(`[data-plot="${i}"]`)
      if (!plot.crop || !row) continue
      const status = row.querySelector<HTMLElement>('.plot-status')
      const harvest = row.querySelector<HTMLButtonElement>('[data-harvest]')
      if (status) status.textContent = plot.remaining ? `${plot.remaining}s` : t('Érett', 'Ready')
      if (harvest) harvest.disabled = plot.remaining > 0
    }
  }
  private commit(result: string) {
    el('economy-result').textContent = resultText(result)
    if (['crafted', 'planted', 'harvested'].includes(result)) this.changed()
    this.render()
  }
  private tree(node: CraftNode): HTMLLIElement {
    const li = document.createElement('li')
    const have = inventory(this.session.world)[node.id] ?? 0
    li.textContent = `${node.amount}× ${itemName(node.id)} · ${t('van', 'have')}: ${have}${node.station ? ' · ' + stationName(node.station) : ''}`
    if (node.children.length) {
      const ul = document.createElement('ul')
      for (const child of node.children) ul.append(this.tree(child))
      li.append(ul)
    }
    return li
  }
  private render() {
    const list = el('economy-list')
    list.replaceChildren()
    const world = this.session.world
    const bag = inventory(world)
    el('economy-title').textContent = this.station === 'inventory' ? t('Hátizsák', 'Inventory') : stationName(this.station)
    if (this.station === 'inventory') {
      const all = stacks(world)
      for (const [category, name] of Object.entries(categories)) {
        const group = all.filter((x) => x.category === category)
        if (!group.length) continue
        const title = document.createElement('h3')
        title.textContent = t(name[0], name[1])
        const grid = document.createElement('div')
        grid.className = 'stack-grid'
        for (const item of group) {
          const row = document.createElement('section')
          row.dataset.stack = item.id
          const label = document.createElement('b')
          label.textContent = itemName(item.id)
          const count = document.createElement('strong')
          count.textContent = `×${item.count}`
          const desc = document.createElement('small')
          desc.textContent = t(item.description[0], item.description[1])
          row.append(label, count, desc)
          grid.append(row)
        }
        list.append(title, grid)
      }
      if (!all.length) list.textContent = t('A hátizsák üres. Gyűjts az erdőben!', 'Your bag is empty. Gather in the forest!')
      return
    }
    if (this.station === 'villager-anna') {
      const grid = document.createElement('div')
      grid.className = 'farm-grid'
      for (let i = 0; i < farmSlots; i++) {
        const plot = plotState(world, i)
        const row = document.createElement('section')
        row.dataset.plot = String(i)
        const title = document.createElement('b')
        title.textContent = `${t('Ágyás', 'Plot')} ${i + 1}`
        row.append(title)
        if (plot.crop) {
          const name = document.createElement('span')
          name.textContent = itemName(plot.crop.output)
          const status = document.createElement('span')
          status.className = 'plot-status'
          const button = document.createElement('button')
          button.dataset.harvest = String(i)
          button.textContent = t('Szüret', 'Harvest')
          button.onclick = () => this.commit(this.session.harvest(i))
          row.append(name, status, button)
        } else {
          const empty = document.createElement('small')
          empty.textContent = t('Üres', 'Empty')
          row.append(empty)
          for (const crop of crops) {
            const button = document.createElement('button')
            button.dataset.crop = crop.id
            button.textContent = `${itemName(crop.output)} · ${crop.seconds}s`
            button.title = `1× ${itemName(crop.input)} / ${itemName(crop.alternative)}`
            button.disabled = !(bag[crop.input] > 0 || bag[crop.alternative] > 0)
            button.onclick = () => this.commit(this.session.plant(i, crop.id))
            row.append(button)
          }
        }
        grid.append(row)
      }
      const note = document.createElement('p')
      note.textContent = t('Gyógyfű: 1 mag vagy vad gyógyfű → 3 kerti gyógyfű. Nád: 1 nád → 3 nád.', 'Herb: 1 seed or wild herb → 3 herbs. Reed: 1 reed → 3 reeds.')
      list.append(note, grid)
      this.tick()
      // The first render precedes showModal(), so also initialize the controls here.
      for (const row of grid.querySelectorAll<HTMLElement>('[data-plot]')) {
        const plot = plotState(world, Number(row.dataset.plot))
        const status = row.querySelector<HTMLElement>('.plot-status')
        const harvest = row.querySelector<HTMLButtonElement>('[data-harvest]')
        if (status) status.textContent = plot.remaining ? `${plot.remaining}s` : t('Érett', 'Ready')
        if (harvest) harvest.disabled = plot.remaining > 0
      }
      return
    }
    for (const recipe of recipes.filter((r) => r.station === this.station)) {
      const state = recipeState(world, recipe)
      const row = document.createElement('section')
      row.className = 'recipe-card'
      const title = document.createElement('b')
      title.textContent = `${itemName(recipe.output)} ×${recipe.amount} · ${t('van', 'have')}: ${state.owned}`
      row.append(title)
      for (const input of state.inputs) {
        const line = document.createElement('span')
        line.className = input.have >= input.need ? 'ingredient-ready' : 'ingredient-missing'
        line.textContent = `${input.have >= input.need ? '✓' : '○'} ${itemName(input.id)} ${input.have}/${input.need}`
        row.append(line)
      }
      const details = document.createElement('details')
      const summary = document.createElement('summary')
      summary.textContent = t('Crafting tree', 'Crafting tree')
      const ul = document.createElement('ul')
      ul.append(this.tree(craftingTree(recipe.output, recipe.amount)))
      details.append(summary, ul)
      const button = document.createElement('button')
      button.dataset.recipe = recipe.id
      button.textContent = t('Elkészítés', 'Craft')
      button.disabled = !state.ready
      button.onclick = () => this.commit(this.session.craft(this.station, recipe.id))
      row.append(details, button)
      list.append(row)
    }
  }
}
