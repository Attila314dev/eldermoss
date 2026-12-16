import '@fontsource/nunito-sans/latin-700.css'
import '@fontsource/nunito-sans/latin-ext-700.css'
import '@fontsource/alegreya/latin-700.css'
import '@fontsource/alegreya/latin-ext-700.css'
import '@fontsource/cinzel/latin-700.css'
import './theme.css'
import type { DomainEvent, Entity } from '@eldermoss/core'
import type { SaveSlot } from './storage.ts'
export function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw Error(`Missing element ${id}`)
  return node as T
}
let english = false
try {
  english = localStorage.getItem('genesis-language') === 'en'
} catch {}
export const t = (hu: string, en: string) => (english ? en : hu)
document.documentElement.lang = t('hu', 'en')
const names: Record<string, string> = {
  hero: t('Vándor', 'Wanderer'),
  human: t('Ember', 'Human'),
  undead: t('Élőholt', 'Undead'),
  tree: t('Fa', 'Tree'),
  rock: t('Szikla', 'Rock'),
  pond: t('Tó', 'Pond'),
  campfire: t('Tábortűz', 'Campfire'),
  physical: t('Fizikai', 'Physical'),
  healing: t('Gyógyítás', 'Heal'),
  water: t('Víz', 'Water'),
  fire: t('Tűz', 'Fire'),
  burning: t('Lángol', 'Burning'),
  wood: t('Faanyag', 'Wood'),
  stone: t('Kő', 'Stone'),
  saved: t('Mentve', 'Saved'),
  saving: t('Mentés…', 'Saving…'),
  temporary: t('Csak memóriában • exportálj a Labban', 'Memory only • export in Lab'),
  corrupt: t('Sérült mentés • az írás szünetel', 'Invalid save • writing paused'),
  conflict: t('Másik lap mentett • töltsd újra', 'Another tab saved • reload'),
  blocked: t('Akadály', 'Blocked'),
  moved: t('Lépés', 'Moved'),
  ignored: t('Nincs reakció', 'No reaction'),
  created: t('Létrehozva', 'Created'),
  registered: t('Regisztrálva', 'Registered'),
  applied: t('Alkalmazva', 'Applied'),
  set: t('Beállítva', 'Set'),
  unset: t('Törölve', 'Unset'),
  removed: t('Eltávolítva', 'Removed'),
}
export const label = (k: string) => names[k] ?? k
export const subject = (e: Entity) =>
  e.id === 'eira' ? t('Eira · ember', 'Eira · human') : label(e.kind)
export function value(e: Entity) {
  const c = e.components
  if (c.health) return `${c.health.value} / ${c.health.max} HP`
  if (c.heat !== undefined) return t('Hő ', 'Heat ') + c.heat
  if (c.statuses?.includes('burning')) return label('burning')
  return label(c.material ?? e.kind)
}
export function eventText(e: DomainEvent) {
  const change =
    e.after !== undefined
      ? `${e.before} → ${e.after}`
      : e.status
        ? label(e.status)
        : e.at
          ? [e.at.x, e.at.y].join(', ')
          : ''
  return [label(e.type), e.key && label(e.key), change].filter(Boolean).join(' · ')
}
export function common(slot: SaveSlot) {
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
  const status = el('save-status')
  slot.onChange = () => {
    status.textContent = label(slot.state)
    status.dataset.state = slot.state
  }
  slot.onChange()
  el('locale').textContent = t('EN', 'HU')
  el('locale').onclick = async () => {
    try {
      localStorage.setItem('genesis-language', t('en', 'hu'))
    } catch {
      return
    }
    await slot.flush()
    location.reload()
  }
  const link = el<HTMLAnchorElement>('switch')
  link.onclick = async (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    await slot.flush()
    location.assign(link.href)
  }
  if (import.meta.env.PROD && 'serviceWorker' in navigator)
    navigator.serviceWorker.register('/sw.js').catch(() => {
      document.body.dataset.offline = 'unavailable'
    })
}
export const paths: Record<string, string> = {
  lab: 'M9 3h6 M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3 M7 14q3-2 5 0t5 0',
  back: 'M20 12H4 M11 5l-7 7 7 7',
  physical: 'M13 2 4 14h7l-1 8 10-13h-8z',
  healing: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  fire: 'M12 2c1 6-7 7-7 13a7 7 0 0 0 14 0c0-3-1-6-3-7l-1 3c0-4-1-7-3-9Z M12 14c-3 3-3 6 0 8 3-2 3-5 0-8Z',
  water: 'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13Z M8.7 15q0 3 3 3',
  heart: 'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',
  pin: 'M12 22c-2-3-8-9-8-13a8 8 0 1 1 16 0c0 4-6 10-8 13Z M9 9a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  leaf: 'M4 20c1-8 7-7 11-12 M6 16C-1 3 15 7 21 2c0 16-6 21-15 14Z',
  close: 'M6 6l12 12M6 18 18 6',
  help: 'M9 8a3.3 3.3 0 1 1 5 3c-1 .6-2 1-2 3 M12 18v.1 M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
}
export function icon(name: string) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
