import type { Session } from '../../../packages/simulation/index.ts'
import { quests, questState, questTarget, type Text } from '../../../packages/simulation/quests.ts'
import { el, t } from './shared.ts'

const key = 'eldermoss-roots-tracked-quest'
const translate = (text: Text) => t(text[0], text[1])
export class QuestTracker {
  private selected = 'roots'
  private readonly journal = el<HTMLDialogElement>('quest-journal')
  constructor(private session: Session, private choose: (id: string) => void, private stop: () => void) {
    try {
      const saved = localStorage.getItem(key)
      if (saved && quests.some((q) => q.id === saved)) this.selected = saved
    } catch { /* Optional display preference. */ }
    el('objective').onclick = () => this.track()
    el('quest-log').onclick = () => {
      this.stop()
      this.journal.showModal()
      this.renderJournal()
    }
    this.refresh()
  }
  private get state() {
    return questState(this.session, quests.find((q) => q.id === this.selected) ?? quests[0])
  }
  track() {
    const { next } = this.state
    if (!next) return
    const id = questTarget(this.session, next)
    if (id) this.choose(id)
    else el('task').textContent = t('Nincs elérhető célpont.', 'No reachable target.')
  }
  refresh() {
    const state = this.state
    el('quest-title').textContent = translate(state.quest.title)
    const next = state.next
    el('task').textContent = next
      ? translate(next.title) + (next.total > 1 ? ' · ' + next.current + '/' + next.total : '')
      : t('Teljesítve! Nyisd meg a naplót.', 'Complete! Open the journal.')
    el('progress').textContent = state.completed + ' / ' + state.steps.length
    if (this.journal.open) this.renderJournal()
  }
  private renderJournal() {
    const list = el('quest-list')
    list.replaceChildren()
    for (const q of quests) {
      const state = questState(this.session, q)
      const section = document.createElement('section')
      const head = document.createElement('h3')
      head.textContent = translate(q.title) + ' · ' + state.completed + '/' + state.steps.length
      const category = document.createElement('div')
      category.className = 'quest-category'
      category.textContent = translate(q.category)
      const steps = document.createElement('ul')
      for (const step of state.steps) {
        const li = document.createElement('li')
        li.className = step.done ? 'quest-done' : ''
        li.textContent = (step.done ? '✓ ' : '○ ') + translate(step.title) + (step.total > 1 ? ' (' + step.current + '/' + step.total + ')' : '')
        steps.append(li)
      }
      const pin = document.createElement('button')
      pin.dataset.quest = q.id
      pin.textContent = q.id === this.selected ? t('Követve', 'Tracked') : t('Követés', 'Track')
      pin.setAttribute('aria-pressed', String(q.id === this.selected))
      pin.onclick = () => {
        this.selected = q.id
        try { localStorage.setItem(key, q.id) } catch { /* Optional preference. */ }
        this.journal.close()
        this.refresh()
      }
      section.append(category, head, steps, pin)
      list.append(section)
    }
  }
}
