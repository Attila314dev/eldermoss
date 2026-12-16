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
      this.renderJournal(false)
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
  private renderJournal(preserve = true) {
    const list = el('quest-list')
    const previous = new Map(Array.from(list.querySelectorAll<HTMLDetailsElement>('details[data-quest-id]'), (node) => [node.dataset.questId, { open: node.open, done: node.dataset.done }]))
    list.replaceChildren()
    const states = quests.map((q) => questState(this.session, q)).sort((a, b) => Number(a.done) - Number(b.done))
    for (const state of states) {
      const q = state.quest
      const section = document.createElement('details')
      section.dataset.questId = q.id
      section.dataset.done = String(state.done)
      const old = previous.get(q.id)
      section.open = preserve && old && old.done === String(state.done) ? old.open : !state.done
      const head = document.createElement('summary')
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
      const summaryText = document.createElement('span')
      summaryText.className = 'quest-summary-text'
      summaryText.textContent = head.textContent
      head.textContent = ''
      if (state.done) summaryText.textContent = '✓ ' + summaryText.textContent
      head.append(summaryText)
      section.append(head, category, steps, pin)
      list.append(section)
    }
  }
}
