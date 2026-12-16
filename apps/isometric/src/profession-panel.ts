import type { World } from '@eldermoss/core'
import { materials, professions, professionState } from '../../../packages/simulation/professions.ts'
import { el, t } from './shared.ts'

export function materialName(id: string) {
  const name = materials.find((m) => m.id === id)?.name
  return name ? t(name[0], name[1]) : id
}
export class ProfessionPanel {
  private readonly dialog = el<HTMLDialogElement>('profession-dialog')
  constructor(private world: World, private stop: () => void) {
    el('profession-open').onclick = () => {
      this.stop()
      this.render()
      this.dialog.showModal()
    }
  }
  render() {
    const skills = el('profession-list')
    skills.replaceChildren()
    for (const p of professions) {
      const state = professionState(this.world, p.id)
      const row = document.createElement('section')
      row.dataset.profession = p.id
      const title = document.createElement('b')
      title.textContent = t(p.name[0], p.name[1]) + ' · ' + t('Szint ', 'Lv. ') + state.level
      const xp = document.createElement('span')
      xp.textContent = state.next === undefined ? state.xp + ' XP · MAX' : state.xp + ' / ' + state.next + ' XP'
      const bar = document.createElement('progress')
      bar.max = state.next === undefined ? 1 : state.next - state.floor
      bar.value = state.next === undefined ? 1 : state.xp - state.floor
      bar.setAttribute('aria-label', t(p.name[0], p.name[1]))
      row.append(title, xp, bar)
      skills.append(row)
    }
    const list = el('material-list')
    list.replaceChildren()
    const bag = this.world.get('player')?.components.inventory ?? {}
    for (const m of materials) {
      const row = document.createElement('section')
      row.dataset.material = m.id
      const name = document.createElement('b')
      name.textContent = materialName(m.id)
      const count = document.createElement('span')
      count.textContent = String(bag[m.id] ?? 0)
      const source = document.createElement('small')
      source.textContent = t(m.source[0], m.source[1])
      row.append(name, count, source)
      list.append(row)
    }
  }
}
