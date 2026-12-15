import '@fontsource/cinzel/latin-600.css'
import '@fontsource/alegreya/latin-600.css'
import '@fontsource/alegreya/latin-ext-600.css'
import '@fontsource/nunito-sans/latin-700.css'
import '@fontsource/nunito-sans/latin-ext-700.css'
import '@fontsource/nunito-sans/latin-800.css'
import '@fontsource/nunito-sans/latin-ext-800.css'
import './theme.css'
import hu from '../content/hu/lore.ts'
import en from '../content/en/lore.ts'
import * as J from './engine/journey.ts'
import { type Point, type Obj, dist, objects, path, walkable, goal } from './engine/map.ts'
import * as X from './engine/expedition.ts'
import * as C from './engine/combat.ts'
import * as P from './save/profiles.ts'
import { World, loaded, picture } from './ui/world.ts'
import { chime, icon, music } from './ui/decor.ts'
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const title = $('title'),
  hud = $('hud'),
  shade = $('shade'),
  sheet = $('sheet'),
  canvas = $<HTMLCanvasElement>('field'),
  world = new World(canvas)
let s = J.base(),
  slots: P.Slot[] = [],
  slot = 0,
  playing = false,
  ok = false,
  queued = Promise.resolve(),
  saved = false
let obs: Obj[] = [],
  route: Point[] = [],
  target: Obj | undefined,
  near: Obj | undefined,
  selected: Obj | undefined,
  fight: C.Fight | undefined
let panel = '',
  ptr: Point[] | undefined,
  drag: Point | undefined,
  timer = 0,
  lastHUD = '',
  lastSave = 0,
  lastFrame = 0,
  picked = 0,
  readOnly = false,
  pending: J.Game | undefined
const keys = new Set<string>()
const t = (h: string, e: string) => (s.lang === 'hu' ? h : e),
  lore = () => (s.lang === 'hu' ? hu : en)
const ns = (h: string, e: string) => t(h, e).split('|')
const names = () =>
  ns(
    'Bogyó|Faág|Érc|Gyógyfű|Harmat|Arany|Gyógytea|Szívszikra',
    'Berry|Branch|Ore|Herb|Dew|Gold|Healing tea|Heart spark',
  )
const item = (k: J.Item) => names()[J.mats.indexOf(k)]
const image = (k: J.Item) => ['f10', 'f8', 'f9', 'f14', 'f7', '', '', ''][J.mats.indexOf(k)]
const mat = (k: J.Item) =>
  image(k) ? picture(image(k)) : icon(k === 'coin' ? 'coin' : k === 'tea' ? 'tea' : 'star')
const titleOf = (r: number) =>
  ns(
    'Malomszeg|Nádszűrő|Fújtató|Élő kéreg|Tükörlencse|Visszacsapó szelep',
    'Mill pins|Reed filter|Bellows|Living bark|Mirror lens|Return valve',
  )[r]
const recipe = (k: J.Recipe) =>
  [
    titleOf(s.region),
    item('tea'),
    ...ns(
      'Mohaköpeny|Fénylámpás|Kunyhó|Csali|Lápi ellenméreg|Parázscsizma|Déramulett|Harmat',
      'Moss cloak|Sun lantern|Cottage|Lure|Marsh antidote|Ember boots|Frost amulet|Dew',
    ),
  ][J.recipes.indexOf(k)]
const button = (a: string, html: string, cls = '', off = false, label = '') =>
  '<button type="button" class="' +
  cls +
  '" data-a="' +
  a +
  '" ' +
  (off ? 'disabled ' : '') +
  (label ? 'aria-label="' + label + '"' : '') +
  '>' +
  html +
  '</button>'
const row = (text: string, tail: string, sub = '', im = '') =>
  '<div class="row">' +
  im +
  '<div class="grow"><b>' +
  text +
  '</b>' +
  (sub ? '<small>' + sub + '</small>' : '') +
  '</div>' +
  tail +
  '</div>'
const head = (x: string) => '<h3>' + x + '</h3>'
const txt = (x: string) => '<p>' + x + '</p>'
const primary = (a: string, x: string, off = false) => button(a, x, 'gold wide', off)
const yes = (n: boolean) => (n ? '✓' : '○')
const storageName = () => t('Mentések', 'Save slots')
const homeName = () => t('Mohafalva', 'Mosswick')
const closeName = () => t('Bezárás', 'Close')
const bagName = () => t('Zsák', 'Bag')
const workshop = () => t('Műhely', 'Craft')
const petName = () => t('Társak', 'Pets')
const journalName = () => t('Napló', 'Journal')
const mapName = () => t('Térkép', 'Map')
const settingsName = () => t('Beállítások', 'Settings')
const goLabel = () => t('Mutasd az utat', 'Lead the way')
const levelName = (g: J.Game) => J.level(g) + t('. szint', ' LV')
const costView = (c: J.Cost) =>
  '<span class="cost">' +
  J.mats
    .filter((k) => c[k])
    .map(
      (k) =>
        '<span class="' +
        (s.bag[k] < c[k]! ? 'low' : 'met') +
        '">' +
        mat(k) +
        item(k) +
        ' ' +
        s.bag[k] +
        '/' +
        c[k] +
        '</span>',
    )
    .join('') +
  '</span>'
const loot = (c: J.Cost) =>
  J.mats
    .filter((k) => c[k])
    .map((k) => '+' + c[k] + ' ' + item(k))
    .join('  ·  ')
function msg(text: string) {
  const box = $('toast')
  box.hidden = false
  box.textContent = text
  clearTimeout(timer)
  timer = window.setTimeout(() => (box.hidden = true), 2400)
}
function warn(text: string) {
  $('warning').hidden = false
  $('warning').textContent = text
}
function save() {
  if (!playing || readOnly) return
  s.stamp = Date.now()
  lastSave = s.stamp
  const game = structuredClone(s),
    i = slot
  saved = false
  queued = queued
    .then(async () => {
      if (!readOnly) {
        await P.write(String(i), slots[i], game)
        saved = true
      }
    })
    .catch(() => {
      readOnly = true
      warn(
        t(
          'Nem menthető. Exportáld a mentést a beállításoknál!',
          'Save failed. Export your progress in settings.',
        ),
      )
    })
}
function titlePage() {
  document.documentElement.lang = s.lang
  const g = slots[slot]?.game
  title.hidden = false
  hud.hidden = true
  title.innerHTML =
    '<header>' +
    button('lang', s.lang === 'hu' ? 'EN' : 'HU', 'round') +
    button('sound', icon(s.sound ? 'sound' : 'mute'), 'round', false, t('Hang', 'Sound')) +
    '</header>' +
    '<div class="wordmark"><div class="mark">✦</div><h1>Eldermoss</h1><div class="subtitle">Echoes of the Hollow</div></div>' +
    '<div class="start">' +
    (g ? '<div class="summary">' + lore().region[g.region] + ' · ' + levelName(g) + '</div>' : '') +
    primary(
      'play',
      icon('play') + (g ? t('Folytatás', 'Continue') : t('Kaland indítása', 'Begin journey')),
      !ok,
    ) +
    button('slots', icon('save') + storageName() + ' · ' + (slot + 1), 'faint') +
    '<small>ALPHA &nbsp;·&nbsp; 0.1.0</small></div>'
}
function locationName() {
  return s.area === 'home'
    ? homeName()
    : s.area === 'ruin'
      ? lore().ruin[s.region]
      : lore().region[s.region]
}
function objective() {
  const r = s.region
  if (s.area === 'home') return t('Gondozd a kertet vagy térj vissza.', 'Tend the garden or return.')
  return {
    talk: t(
      'Keresd meg ' + ['Eirát', 'Corvint', 'Bramet', 'Ilyent', 'Astridot', 'Thorne-t'][r] + '!',
      'Find ' + J.guides[r],
    ),
    trial: lore().trial[r],
    craft: t('Készítsd el', 'Craft') + ' · ' + titleOf(r),
    enter: t('Keresd a kaput északon.', 'Find the northern gate.'),
    echo: t('Vizsgáld meg a kék kristályt.', 'Examine the blue crystal.'),
    sentinels:
      t('Csillapítsd le a két őrszemet.', 'Calm both sentries.') + ' ' + (s.seals[r] ? 1 : 0) + '/2',
    pipes: t('Állítsd be a zsilipeket.', 'Adjust the sluices.') + ' ' + s.route[r] + '/3',
    boss: lore().boss[r] + ' · ' + t('törd meg a zárlatot', 'break the seal'),
    repair: t('Indítsd újra a visszaáramlást.', 'Restore the flow.'),
    clear:
      r < 5
        ? t('Indulj tovább', 'Travel to') + ' · ' + lore().region[r + 1]
        : t('A kör bezárult. Szabad játék.', 'The circle is complete. Free play.'),
  }[J.stage(s)]
}
function objName(o: Obj) {
  const r = s.region
  return {
    guide: J.guides[r],
    plant: o.m ? item(o.m) : '',
    home: s.area === 'home' ? recipe('house') : homeName(),
    gate: lore().ruin[r],
    enemy: t('Őrszem', 'Sentry'),
    boss: s.guard[r] ? t('Kapuszerkezet', 'Gate') : lore().boss[r],
    valve: t('Zsilip', 'Sluice'),
    echo: t('Emlék', 'Echo'),
    chest: t('Láda', 'Chest'),
    exit: t('Vissza', 'Return'),
    friend: J.names[o.n],
    garden: t('Kert', 'Garden'),
    work: workshop(),
    well: t('Forrás', 'Spring'),
    wildpet: J.pets[o.n],
    stone: t('Útjelző', 'Signpost'),
    nest: petName(),
  }[o.k]
}
function hudView(force = false) {
  if (!playing) return
  const f = fight,
    next = target || near,
    g = J.stage(s),
    now = Date.now()
  const key = [
    s.hp,
    s.xp,
    s.bag.coin,
    s.bag.tea,
    s.area,
    s.region,
    next?.id,
    s.lang,
    g,
    s.seals[s.region],
    s.route[s.region],
    !!f,
    f?.hp,
    f?.charge,
    !!f?.dodge,
    !!f?.cd,
    !!f?.wind,
    saved,
  ].join('|')
  if (lastHUD === key && !force) return
  lastHUD = key
  const mp = J.maxHP(s)
  const nav = (a: string, ic: string, label: string) =>
    button(a, icon(ic) + '<span>' + label + '</span>', 'nav')
  const health =
    '<div class="life">' +
    picture('f0') +
    '<b>' +
    J.level(s) +
    '</b><div><div class="bar"><i style="width:' +
    (100 * s.hp) / mp +
    '%"></i><span>' +
    s.hp +
    ' / ' +
    mp +
    '</span></div><div class="xp"><i style="width:' +
    (100 * (s.xp - 35 * (J.level(s) - 1) ** 2)) / (35 * (2 * J.level(s) - 1)) +
    '%"></i></div></div></div>'
  hud.innerHTML =
    '<div class="top">' +
    health +
    '<div class="spacer"></div><span class="money">' +
    icon('coin') +
    s.bag.coin +
    '</span>' +
    button(
      f ? 'flee' : 'settings',
      icon(f ? 'back' : 'gear'),
      'round',
      false,
      f ? t('Menekülés', 'Flee') : settingsName(),
    ) +
    '</div>' +
    (f
      ? '<div class="bossbar">' +
        objName(f.o) +
        '<div class="bar"><i style="width:' +
        (100 * Math.max(0, f.hp)) / f.cap +
        '%"></i><span>' +
        Math.max(0, f.hp) +
        ' / ' +
        f.cap +
        '</span></div></div>' +
        (f.wind ? '<div class="alert">' + t('Térj ki!', 'Dodge!') + '</div>' : '') +
        '<nav class="battle">' +
        button('heal', icon('tea') + '<span>' + s.bag.tea + '</span>', 'combat', s.bag.tea === 0) +
        button(
          'dash',
          icon('dash') + '<span>' + t('Kitérés', 'Dodge') + '</span>',
          'combat',
          !!f.dodge,
        ) +
        button(
          'attack',
          icon('star') + '<span>' + t('Ütés', 'Hit') + '</span>',
          'combat golden',
          !!f.cd,
        ) +
        button(
          'burst',
          icon('leaf') + '<span>' + t('Erő', 'Burst') + ' ' + f.charge + '/3</span>',
          'combat',
          f.charge < 3 || !!f.cd,
        ) +
        '</nav>'
      : button(
          'track',
          icon('quest') +
            '<div><small>' +
            lore().chapter[s.region] +
            '</small><b>' +
            objective() +
            '</b></div>' +
            icon('arrow'),
          'quest',
        ) +
        '<div class="actions">' +
        button(
          'heal',
          icon('tea') + ' ' + s.bag.tea,
          'heal',
          s.bag.tea === 0 || s.hp >= mp,
          t('Gyógyulás', 'Heal'),
        ) +
        button('act', icon(next ? 'hand' : 'compass') + (next ? objName(next) : goLabel()), 'act') +
        '</div>' +
        '<nav>' +
        nav('map', 'map', mapName()) +
        nav('bag', 'bag', bagName()) +
        nav('craft', 'craft', workshop()) +
        nav('pet', 'pet', petName()) +
        nav('journal', 'book', journalName()) +
        '</nav>')
}
function popup(id: string, name: string, body: string, mandatory = false, keep = false) {
  const scroll = keep ? sheet.scrollTop : 0
  $('toast').hidden = true
  panel = id
  keys.clear()
  ptr = drag = undefined
  route = []
  target = undefined
  sheet.innerHTML =
    '<div class="sheethead"><h2>' +
    name +
    '</h2>' +
    (mandatory ? '' : button('close', icon('close'), 'round', false, closeName())) +
    '</div><div class="inside">' +
    body +
    '</div>'
  shade.hidden = false
  sheet.scrollTop = scroll
}
function hide() {
  if (['intro', 'end'].includes(panel) || (panel === 'choice' && !s.met[s.region])) return
  shade.hidden = true
  panel = ''
  hudView(true)
}
function dismiss() {
  panel = ''
  hide()
}
function story(id: string, name: string, im: string, body: string, actions: string, locked = false) {
  popup(id, name, '<div class="story">' + picture(im) + txt(body) + '</div>' + actions, locked)
}
function openSlots() {
  popup(
    'slots',
    storageName(),
    slots
      .map((p, i) => {
        const g = p.game
        return row(
          t('Profil ', 'Profile ') + (i + 1),
          button(
            'slot-' + i,
            p.bad ? t('Javítás', 'Recover') : g ? t('Betöltés', 'Load') : t('Új', 'New'),
            'smallbtn',
          ),
          p.bad
            ? t('Sérült mentés', 'Damaged save')
            : g
              ? levelName(g) + ' · ' + lore().region[g.region]
              : t('Üres', 'Empty'),
          picture(g ? 'p' + g.buddy : 'p24'),
        )
      })
      .join('') +
      txt(
        t(
          'A mentések ezen az eszközön maradnak. Másik böngészőhöz exportálj fájlt.',
          'Saves stay on this device. Export a file to switch browsers.',
        ),
      ) +
      button(
        'import',
        t('Mentés importálása a kijelölt profilba', 'Import into the selected slot') +
          ' · ' +
          (slot + 1),
        'wide',
      ),
  )
}
function settings() {
  const on = (yes: boolean) => (yes ? t('Be', 'On') : t('Ki', 'Off'))
  popup(
    'settings',
    settingsName(),
    row(t('Nyelv', 'Language'), button('lang', s.lang === 'hu' ? 'English' : 'Magyar')) +
      row(t('Zene és hangok', 'Music and effects'), button('sound', on(s.sound))) +
      row(
        t('Automatikus ütés', 'Auto attack'),
        button('assist', on(s.assist)),
        t('Kitérni továbbra is neked kell.', 'Dodge manually.'),
      ) +
      row(t('Kevesebb mozgás', 'Reduced motion'), button('reduce', on(s.reduce))) +
      head(storageName() + ' · ' + (slot + 1)) +
      txt(
        readOnly
          ? t('Csak olvasható', 'Read-only')
          : saved
            ? t('Automatikus mentés kész.', 'Autosaved.')
            : t('Mentés folyamatban…', 'Saving…'),
      ) +
      '<div class="pair">' +
      button('export', t('Exportálás', 'Export')) +
      button('import', t('Importálás', 'Import')) +
      '</div>' +
      (slots[slot].backup
        ? button('restore', t('Korábbi másolat visszaállítása', 'Restore backup'), 'wide')
        : '') +
      button('help', t('Irányítás és tippek', 'Controls and tips'), 'wide') +
      button('title', t('Vissza a főmenübe', 'Main menu'), 'wide'),
    false,
    panel === 'settings',
  )
}

function tutorial() {
  popup(
    'help',
    t('Útravaló', 'Field guide'),
    head(t('Indulás', 'Getting started')) +
      txt(
        t(
          'Bökj a talajra vagy húzd az ujjad a sétához. Egy tárgyra vagy szereplőre bökve a vándor odamegy és használja. A felső küldetéssáv megmutatja a következő lépést.',
          'Tap the ground or drag to walk. Tap an object or character to walk up and interact. Tap the quest at the top to find your next step.',
        ),
      ) +
      head(t('Utánpótlás', 'Supplies')) +
      txt(
        t(
          'A zsákban a nyersanyag mellett az iránytű elvezet a lelőhelyhez. A forrás ingyen gyógyít, a tea harc közben is működik. A faluban vess el egy bogyót, és 45 másodperc múlva szüretelhetsz.',
          'The compass in the bag leads you to resources. Springs heal for free. Tea works during combat. Sow one berry in the village and harvest after 45 seconds.',
        ),
      ) +
      head(t('Küzdelem', 'Battle')) +
      txt(
        t(
          'Bökj egy őrszemre. Maradj közel, üss háromszor, majd használd az erőt. A piros körből lépj ki vagy térj ki közvetlenül a becsapódás előtt. Balra fent látod az életed. Vereség után újrapróbálhatod.',
          'Tap a sentry. Stay close, strike three times and use burst. Leave red circles or dodge just before impact. Health is at the top left. You can retry after defeat.',
        ),
      ) +
      head(t('Billentyűzet', 'Keyboard')) +
      txt('WASD / ↑↓←→ · Space / E · Shift · Q · Esc') +
      primary('close', t('Indulás', 'Let’s go')),
  )
}
function bag() {
  const list = J.mats
    .map((m, i) =>
      row(
        item(m) + ' × ' + s.bag[m],
        i < 5
          ? button('seek-' + m, icon('compass'), 'round', false, t('Keresés', 'Find') + ' ' + item(m))
          : '',
        i < 5 ? t('Lelőhely keresése', 'Find a source') : '',
        mat(m),
      ),
    )
    .join('')
  popup(
    'bag',
    bagName(),
    '<div class="stats">' +
      icon('heart') +
      s.hp +
      ' / ' +
      J.maxHP(s) +
      ' · ' +
      t('Erő', 'Power') +
      ' ' +
      J.attack(s) +
      ' · ' +
      s.xp +
      ' XP</div>' +
      list +
      row(recipe('food') + ' × ' + s.snacks, button('craft', workshop())) +
      head(t('Felszerelés', 'Equipment')) +
      txt(
        s.gear.map(recipe).join(' · ') ||
          t('A műhelyben készíthetsz felszerelést.', 'Make equipment in the workshop.'),
      ) +
      head(t('Jártasságok', 'Masteries')) +
      ns(
        'Gyűjtés|Fakitermelés|Bányászat|Füvészet|Barkácsolás|Gondoskodás|Kertészet|Harc',
        'Foraging|Woodcutting|Mining|Herbalism|Crafting|Care|Farming|Combat',
      )
        .map((x, i) => row(x, '◆ ' + J.rank(s.skill[i])))
        .join(''),
  )
}
function craftMenu(keep = false) {
  const r = s.region
  const extra: J.Recipe[] = r === 1 ? ['antidote'] : r === 2 ? ['boots'] : r === 4 ? ['amulet'] : []
  const options: J.Recipe[] = ['pin', ...extra, 'tea', 'food', 'house', 'jacket', 'lantern', 'dew']
  const effects = ns(
    'A helyi kapuhoz|+40 élet|+24 maximális élet|+5 erő|Állandó otthon|Egy vad társ megszelídítése|Véd a lápi ködtől|Gyorsabb kitérés|+4 erő|Alakváltáshoz',
    'For the local gate|+40 health|+24 max health|+5 power|Permanent home|Befriend a wild pet|Protection from mist|Faster dodge|+4 power|For evolution',
  )
  popup(
    'craft',
    workshop(),
    options
      .map((k, i) => {
        const cost = J.craftCost(s, k),
          made = s.gear.includes(k) || (k === 'pin' && s.fixed[r])
        const need = J.mats.find((m) => s.bag[m] < (cost[m] || 0))
        const canMake = k !== 'pin' || s.met[r]
        const btn = made
          ? '✓'
          : !canMake
            ? button('track', J.guides[r])
            : need && image(need)
              ? button(
                  'seek-' + need,
                  icon('compass'),
                  'round',
                  false,
                  t('Keresés', 'Find') + ' ' + item(need),
                )
              : button('make-' + k, t('Készít', 'Make'), 'smallbtn', !!need)
        return row(recipe(k), btn, effects[J.recipes.indexOf(k)] + (made ? '' : costView(cost)))
      })
      .join('') +
      txt(
        t(
          'Az iránytű a hiányzó anyaghoz vezet. Az aranyat ládákban, kérésekért és küzdelemben szerezheted.',
          'The compass finds missing materials. Earn gold from chests, favours and combat.',
        ),
      ),
    false,
    keep,
  )
}
function petMenu(i = s.buddy, keep = false) {
  picked = i
  const st = s.stage[i],
    owned = s.pets.includes(i),
    req = (st + 1) * 3,
    cost = J.evoCost(s, i)
  const list = s.pets
    .map((p) =>
      button(
        'pet-' + p,
        picture('p' + p) + (p === s.buddy ? '✦' : s.helper === p ? '⚘' : ''),
        'tile' + (i === p ? ' selected' : ''),
      ),
    )
    .join('')
  const lead =
    '<div class="petshow stage' +
    st +
    '">' +
    picture('p' + i) +
    '<h2>' +
    J.pets[i] +
    '</h2>' +
    [t('Apróság', 'Hatchling'), t('Őriző', 'Guardian'), t('Ősi alak', 'Elder')][st] +
    ' · ' +
    t('Kötődés', 'Bond') +
    ' ' +
    s.bond[i] +
    '</div>'
  const helper = s.helper,
    qty = J.collect(s, Date.now())
  popup(
    'pet',
    petName() + ' · ' + s.pets.length + '/24',
    '<div class="tiles">' +
      list +
      '</div>' +
      lead +
      (!owned
        ? txt(
            t(
              'Készíts csalit a műhelyben, majd kínáld meg.',
              'Make a lure in the workshop and offer it.',
            ),
          ) +
          primary('adopt-' + i, recipe('food') + ' × ' + s.snacks, s.snacks < 1) +
          button('craft', workshop(), 'wide')
        : row(
            t('Etetés', 'Feed'),
            button('feed-' + i, t('Etetem', 'Feed'), 'smallbtn', !s.bag.berry),
            costView({ berry: 1 }),
            mat('berry'),
          ) +
          (s.bag.berry === 0
            ? button('seek-berry', icon('compass') + t('Bogyó keresése', 'Find berries'), 'wide')
            : '') +
          (st < 2
            ? row(
                t('Alakváltás', 'Evolve'),
                button(
                  'evolve-' + i,
                  t('Fejlődés', 'Evolve'),
                  'smallbtn',
                  s.bond[i] < req || !J.has(s, cost),
                ),
                s.bond[i] + ' / ' + req + ' ' + t('etetés', 'feeds') + costView(cost),
              )
            : '') +
          (i === s.buddy
            ? txt(
                t(
                  'Veled tart. Etetés után segít a harcban.',
                  'Travels with you. Feed to help in combat.',
                ) +
                  ' +' +
                  C.power(s),
              )
            : button('buddy-' + i, t('Legyen a társam', 'Travel together'), 'wide')) +
          head(t('Gyűjtő társ', 'Gathering helper')) +
          (helper >= 0
            ? row(
                J.pets[helper],
                button('collect', t('Átvesz', 'Claim') + ' ' + qty, 'smallbtn'),
                item(s.job) + ' · ' + Math.round((60000 / J.jobPeriod(s)) * 60) + t('/óra', '/hour'),
                picture('p' + helper),
              )
            : '') +
          (i !== s.buddy
            ? '<div class="tiles">' +
              J.mats
                .slice(0, 5)
                .map((m) =>
                  button(
                    'job-' + m,
                    mat(m),
                    'tile' + (s.helper === i && m === s.job ? ' selected' : ''),
                    false,
                    item(m),
                  ),
                )
                .join('') +
              '</div>'
            : txt(
                t(
                  'Szerezz egy második társat csalival. A pihenő társ legfeljebb 8 órán át gyűjt neked, bezárt játéknál is.',
                  'Use a lure to recruit a second pet. A resting pet gathers for up to 8 hours, even when the game is closed.',
                ),
              ))),
    false,
    keep,
  )
}
function expedition() {
  const x = t('Mellékgyökerek', 'Branch trails')
  if (!s.runActive) {
    story(
      'run',
      x,
      'f4',
      t(
        'A föld alatt minden út más. Hét elágazást járhatsz be hat szívvel. Hazafelé a társad viszi a zsákmányt. Ha elfogy a szíved, csak az úton talált holmik vesznek el.',
        'The roots shift below. Cross seven forks with six hearts. Return with your loot whenever you like. If you run out of hearts, only this trip’s loot is lost.',
      ),
      txt(
        t('Legmélyebb út', 'Best depth') +
          ' · ' +
          s.runBest +
          '/7 &nbsp; ' +
          t('Teljes utak', 'Clears') +
          ' · ' +
          s.runWins,
      ) +
        primary('startRun', t('Nekivágok', 'Venture out') + ' · ' + J.pets[s.buddy], !s.met[s.region]) +
        (!s.met[s.region] ? txt(t('Előbb keresd fel a vezetőt.', 'Meet the local guide first.')) : ''),
    )
    return
  }
  const cards = ns(
    'Világító gázló|Tüskés sövény|Borostyánbánya|Elhagyott odú|Pajzsmag|Pihenőforrás|Hajló liget|Vándorláda|Ködlejtő',
    'Radiant ford|Thorn hedge|Amber quarry|Empty burrow|Shield seed|Resting spring|Bending grove|Lost chest|Mist slope',
  )
  const im = ['f7', 'f10', 'f9', 'f5', 'p24', 't23', 'f4', 'f11', 'f6']
  const list = X.forks(s)
    .map((v, i) =>
      button(
        'fork-' + i,
        picture(im[v.id]) +
          '<b>' +
          cards[v.id] +
          '</b><strong class="' +
          (v.cost >= s.runHp ? 'low' : 'met') +
          '">' +
          (v.cost < 0 ? '+' : v.cost === 0 ? '' : '−') +
          Math.abs(v.cost) +
          ' ♥</strong><small>+' +
          v.qty +
          ' ' +
          item(v.drop) +
          (v.id === 4 ? ' · ' + t('Pajzs 2 körre', '2 turns of cover') : '') +
          (v.affinity ? ' · ✦' : '') +
          '</small>',
        'fork',
      ),
    )
    .join('')
  const complete = s.runStep === 7
  popup(
    'run',
    x + ' · ' + s.runStep + '/7',
    '<div class="hearts">' +
      '♥'.repeat(s.runHp) +
      '♡'.repeat(6 - s.runHp) +
      '</div>' +
      (complete
        ? txt(
            t(
              'A hetedik gyökér kivirágzott. A zsákodban egy szívszikra izzik.',
              'The seventh root has flowered. A heart spark glows inside your bag.',
            ),
          )
        : txt(
            t(
              'Válassz utat! A ✦ jelű ösvényen a társad már beleszámít az árba és a jutalomba.',
              'Choose a trail. On ✦ paths your companion’s bonus is included in cost and loot.',
            ),
          ) +
          '<div class="pair">' +
          list +
          '</div>') +
      txt(J.pets[s.runBuddy] + ' · ' + t('Pajzs', 'Cover') + ' ' + s.runBoost) +
      head(t('Úti zsákmány', 'Trail loot')) +
      txt(loot(X.spoils(s)) || '—') +
      primary('bank', t('Hazaviszem', 'Return with loot')) +
      (!complete ? button('close', t('Folytatás később', 'Pause trail'), 'wide') : ''),
  )
}
function mapMenu() {
  const r = s.region
  const pins = obs
    .map(
      (o) =>
        '<button data-a="find-' +
        o.id +
        '" class="pin ' +
        o.k +
        '" style="left:' +
        o.x / 11.2 +
        '%;top:' +
        o.y / 11 +
        '%" aria-label="' +
        objName(o) +
        '">' +
        picture(o.sprite) +
        '</button>',
    )
    .join('')
  popup(
    'map',
    locationName(),
    '<div class="mini">' +
      pins +
      '<i class="you" style="left:' +
      s.x / 11.2 +
      '%;top:' +
      s.y / 11 +
      '%"></i></div>' +
      txt(t('Bökj egy ikonra az odasétáláshoz.', 'Tap an icon to walk there.')) +
      '<div class="pair">' +
      button('wild', icon('leaf') + t('Vidék', 'Field')) +
      button('home', icon('home') + homeName()) +
      '</div>' +
      (s.fixed[r] && J.ready(s) ? button('ruin', lore().ruin[r], 'wide') : '') +
      button(
        'run',
        icon('compass') +
          t('Mellékgyökerek', 'Branch trails') +
          (s.runActive ? ' · ' + s.runStep + '/7' : ''),
        'wide',
      ) +
      head(t('Úti célok', 'Destinations')) +
      lore()
        .region.map((x, i) =>
          row(
            (i < s.done ? '✓ ' : '') + x,
            button('region-' + i, icon('arrow'), 'round', i > s.done, x),
            lore().chapter[i],
            picture('p' + 4 * i),
          ),
        )
        .join(''),
  )
}
function journal(keep = false) {
  const r = s.region
  popup(
    'journal',
    journalName(),
    head(r + 1 + ' · ' + lore().chapter[r]) +
      txt(objective()) +
      primary('track', goLabel()) +
      (s.met[r] ? txt(lore().meet[r]) : '') +
      (s.relic[r] ? txt(lore().echo[r]) : '') +
      (s.done > r ? txt(lore().after[r]) : '') +
      (r === 5
        ? txt(
            [
              yes(s.gear.includes('house')) + ' ' + recipe('house'),
              yes(!!s.harvest) + ' ' + t('Aratás', 'Harvest'),
              yes(!!s.fav.some(Boolean)) + ' ' + t('Kérés', 'Favour'),
              yes(!!s.bond[0]) + ' Mossling',
            ].join(' · '),
          )
        : '') +
      head(t('Falusi kérések', 'Village favours') + ' · ' + s.fav.filter(Boolean).length + '/30') +
      (s.met[r]
        ? lore()
            .favours.slice(r * 5, r * 5 + 5)
            .map((name, k) => {
              const i = r * 5 + k,
                c = J.favCosts[k],
                complete = s.fav[i]
              return row(
                name,
                complete ? '✓' : button('favor-' + i, t('Átad', 'Give'), 'smallbtn', !J.has(s, c)),
                J.names[3 * r + ((k + 1) % 3)] +
                  (complete
                    ? ''
                    : costView(c) +
                      '+6 ' +
                      item('coin') +
                      ' · +1 ' +
                      item('dew') +
                      (k === 4 ? ' · +1 ' + item('spark') : '')),
              )
            })
            .join('')
        : txt(t('Előbb beszélj a helyi vezetővel.', 'Talk to the guide first.'))) +
      head(t('Emlékek', 'Memories')) +
      lore()
        .chapter.map((x, i) => (s.done > i ? txt('<b>' + x + '</b><br>' + lore().after[i]) : ''))
        .join('') +
      (s.done === 6 ? txt(lore().epilogue) : '') +
      button('help', t('Segítség', 'Help'), 'wide'),
    false,
    keep,
  )
}
function gardenMenu() {
  const remain = Math.ceil((s.garden - Date.now()) / 1000)
  story(
    'garden',
    t('Nessa kertje', 'Nessa’s garden'),
    't22',
    s.garden
      ? remain > 0
        ? t('Még nő a palánta.', 'The seedling is growing.') + ' <b id="remaining">' + remain + ' s</b>'
        : t('Beérett a termés!', 'Ready for harvest!')
      : t(
          'Ültess egy bogyót. 45 másodperc múlva öt bogyót, két gyógyfüvet és egy csepp harmatot kapsz.',
          'Plant a berry. In 45 seconds harvest five berries, two herbs and one drop of dew.',
        ),
    primary(
      'garden',
      s.garden ? t('Szüret', 'Harvest') : t('Ültetés', 'Sow') + ' · ' + s.bag.berry + ' / 1',
      s.garden ? remain > 0 : !s.bag.berry,
    ),
  )
}
function puzzle() {
  const r = s.region,
    i = s.route[r],
    n = s.valves[r]
  if (i === 3) {
    dismiss()
    msg(t('A víz elérte a kaput!', 'The water reached the gate!'))
    return
  }
  const bits = (a: number) =>
    [1, 2, 4]
      .map((m) => '<i class="lamp' + (a & m ? ' lit' : '') + '">' + (a & m ? '✦' : '·') + '</i>')
      .join('')
  const mask = (tap: number) =>
    [1, 2, 4]
      .map((m, k) => (J.tapMask(i, tap) & m ? k + 1 : 0))
      .filter(Boolean)
      .join('+')
  popup(
    'pipes',
    t('A víz útja', 'Watercourse') + ' · ' + (i + 1) + '/3',
    txt(
      t(
        'Állítsd az alsó sort a felső rovás mintájára. A karokon látszik, melyik kapukat fordítják át.',
        'Match the lower row to the upper carving. Each lever lists the gates it flips.',
      ),
    ) +
      '<div class="pipes">' +
      head(t('Rovás', 'Carving')) +
      '<div>' +
      bits(J.pipeTarget(r, i)) +
      '</div>' +
      head(t('Vízállás', 'Water level')) +
      '<div>' +
      bits(n) +
      '</div><div>' +
      [0, 1, 2].map((x) => button('tap-' + x, mask(x))).join('') +
      '</div></div>' +
      button('hint', icon('leaf') + t('Egy kis segítség', 'One hint'), 'wide'),
  )
}
function guide() {
  const r = s.region
  story(
    'choice',
    J.guides[r],
    selected!.sprite,
    lore().meet[r],
    s.met[r]
      ? primary('journal', journalName())
      : primary('answer-1', t('Útravalót kérek.', 'Supplies, please.') + ' · +1 ' + item('tea')) +
          button(
            'answer-2',
            t('Segítenék a falunak.', 'I’ll help the village.') + ' · +3 ' + item('coin'),
            'wide',
          ),
    !s.met[r],
  )
}

function refresh() {
  obs = objects(s, Date.now())
  near = undefined
  hudView(true)
}
function jump(area: J.Area, region = s.region) {
  if (!J.moveTo(s, area, region)) {
    msg(objective())
    return
  }
  route = []
  target = undefined
  selected = undefined
  world.fx = []
  dismiss()
  refresh()
  save()
  msg(locationName())
}
function interact(o: Obj) {
  if (fight || panel) return
  selected = o
  const r = s.region,
    now = Date.now(),
    g = J.stage(s),
    l = lore()
  route = []
  target = undefined
  switch (o.k) {
    case 'plant': {
      const lootBag = J.gather(s, o.id, o.m!, now)
      if (lootBag) {
        world.float(s, loot(lootBag))
        if (s.sound) chime(840)
      } else msg(t('Újranő', 'Regrows in') + ' · ' + Math.ceil((s.timers[o.id] - now) / 1000) + ' s')
      break
    }
    case 'guide':
      guide()
      break
    case 'friend':
      s.chats[o.n] = true
      story(
        'chat',
        objName(o),
        o.sprite,
        l.npc[o.n],
        primary('journal', journalName()) + button('close', t('Viszlát!', 'Farewell!'), 'wide'),
      )
      break
    case 'chest': {
      if (s.treasures.includes(o.id)) return
      s.treasures.push(o.id)
      const c = { coin: 8, tea: 1, dew: 2 }
      J.add(s, c)
      J.earn(s, 10, 0)
      world.float(s, loot(c))
      break
    }
    case 'well':
      s.hp = J.maxHP(s)
      world.float(s, t('Élet feltöltve', 'Health restored'))
      break
    case 'stone':
      expedition()
      break
    case 'exit':
      jump('wild')
      return
    case 'work':
      craftMenu()
      break
    case 'nest':
      petMenu()
      break
    case 'garden':
      gardenMenu()
      break
    case 'wildpet':
      petMenu(o.n)
      break
    case 'home':
      if (s.area !== 'home') jump('home')
      else if (!s.gear.includes('house')) craftMenu()
      else {
        s.hp = J.maxHP(s)
        msg(t('Kipihented magad.', 'Well rested.'))
      }
      break
    case 'gate':
      if (s.fixed[r] && J.ready(s, r)) jump('ruin')
      else story('locked', l.ruin[r], 'f6', objective(), primary('track', goLabel()))
      break
    case 'echo':
      s.relic[r] = true
      story('echo', l.ruin[r], 'f7', l.echo[r], primary('close', t('Már értem', 'I see')))
      break
    case 'valve':
      if (s.route[r] === 3) msg(t('A csatorna nyitva.', 'The channel is open.'))
      else if (g !== 'pipes') msg(objective())
      else puzzle()
      break
    case 'boss':
      if (r < s.done) {
        track()
        break
      }
      if (g === 'repair') {
        if (J.finish(s))
          story(
            'end',
            l.chapter[r],
            'f6',
            l.after[r],
            primary(
              'next',
              r === 5 ? t('Egy év múlva', 'One year later') : l.region[r + 1] + icon('arrow'),
            ),
            true,
          )
        break
      }
      if (g !== 'boss') {
        msg(objective())
        break
      }
      beginFight(o)
      break
    case 'enemy':
      if (s.area === 'ruin' && !s.relic[r]) {
        msg(objective())
        break
      }
      beginFight(o)
      break
  }
  refresh()
  save()
}
function walkTo(o: Obj) {
  dismiss()
  target = o
  route = path(s, s, o)
  if (dist(s, o) <= 89) {
    interact(o)
    return
  }
  hudView(true)
}
function seek(m: J.Item) {
  if (s.area !== 'wild') jump('wild')
  const choices = obs
    .filter((o) => o.m === m)
    .sort(
      (a, b) =>
        Math.max(0, (s.timers[a.id] || 0) - Date.now()) -
          Math.max(0, (s.timers[b.id] || 0) - Date.now()) || dist(s, a) - dist(s, b),
    )
  if (choices[0]) walkTo(choices[0])
}
function track() {
  const g = J.stage(s),
    r = s.region
  dismiss()
  if (s.area === 'home') {
    jump('wild')
    return
  }
  if (g === 'clear') {
    if (r < 5) jump('wild', r + 1)
    else journal()
    return
  }
  if (g === 'trial') {
    if (r === 0) {
      if (s.bag.berry) petMenu(0)
      else seek('berry')
    } else if (r === 3) petMenu()
    else if (r === 5) {
      if (!s.gear.includes('house')) craftMenu()
      else if (!s.harvest) {
        if (!s.bag.berry && !s.garden) seek('berry')
        else {
          jump('home')
          gardenMenu()
        }
      } else journal()
    } else craftMenu()
    return
  }
  if (g === 'craft') {
    craftMenu()
    return
  }
  const a = goal(s, obs)
  if (a) walkTo(a)
}
function beginFight(o: Obj) {
  fight = C.start(s, { ...o })
  if (s.defeated === 0)
    msg(t('Üss háromszor, majd használd az erőt!', 'Strike three times, then use burst!'))
  route = []
  target = undefined
}
function endFight(won: boolean) {
  if (!fight) return
  const f = fight,
    fallen = s.hp <= 0
  fight = undefined
  route = []
  target = undefined
  C.outcome(s, f, Date.now(), won)
  if (won) {
    world.float(s, '+' + (f.boss ? 14 : 3) + ' ' + item('coin'))
    msg(
      f.boss
        ? t('Az őr megnyugodott. Nyisd ki a kaput!', 'The guardian calmed. Open the gate!')
        : t('Az őrszem megnyugodott.', 'The sentry calmed.'),
    )
    if (s.sound) chime(960)
  } else
    msg(
      fallen
        ? t('Biztonságban vagy. Nem veszítettél tárgyat.', 'You are safe. No items lost.')
        : t('Visszavonultál.', 'You withdrew.'),
    )
  save()
  refresh()
}
function hit(burst = false) {
  if (!fight) return
  if (dist(s, fight.o) > 132) {
    route = path(s, s, fight.o)
    return
  }
  const n = C.strike(s, fight, burst)
  if (n > 0) {
    world.float(fight.o, '−' + n, '#fffada')
    if (s.sound) chime(burst ? 180 : 265)
  }
  if (fight.hp <= 0) endFight(true)
}
function updateAction(success: boolean, again?: () => void) {
  if (success) {
    save()
    refresh()
    again?.()
    if (s.sound) chime(780)
  } else msg(t('Még nem teljesül minden feltétel.', 'Requirements not met yet.'))
}
async function play(i: number, initial?: J.Game) {
  if (!ok || !slots[i]) return
  slot = i
  const p = slots[i]
  if (p.bad && !initial) {
    popup(
      'bad',
      storageName(),
      txt(
        t(
          'Sérült profil. Üres játékkal nem írjuk felül.',
          'Damaged profile. It will not be overwritten with a new game.',
        ),
      ) +
        (p.backup ? primary('restore', t('Korábbi másolat', 'Backup')) : '') +
        button('import', t('Importálás', 'Import'), 'wide') +
        button('raw', t('Sérült fájl letöltése', 'Download damaged file'), 'wide'),
    )
    return
  }
  const lang = s.lang,
    mute = s.sound
  const chosen = initial || p.game
  s = chosen ? structuredClone(chosen) : J.base(lang)
  if (!chosen) s.sound = mute
  if (!initial && chosen && p.game && title.hidden === false) s.lang = lang
  document.documentElement.lang = s.lang
  title.hidden = true
  hud.hidden = false
  playing = true
  lastFrame = 0
  lastSave = Date.now()
  music(s.sound)
  route = []
  target = near = selected = fight = undefined
  world.fx = []
  world.resize()
  dismiss()
  refresh()
  if (!s.intro)
    story(
      'intro',
      lore().chapter[0],
      'p0',
      lore().intro,
      primary('intro', t('Talpra állok', 'Stand up')) +
        button('helpintro', t('Hogyan játszhatok?', 'How to play'), 'wide'),
      true,
    )
  else {
    const qty = J.collect(s, Date.now())
    msg(qty ? J.pets[s.helper] + ' · +' + qty + ' ' + item(s.job) : locationName())
  }
  save()
}
function download(raw: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
  a.download = 'Eldermoss-' + (slot + 1) + '-' + Date.now() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
function confirmImport(game: J.Game) {
  pending = game
  popup(
    'confirm',
    storageName(),
    txt(
      t('Ezzel a mentéssel váltod fel a kijelölt profilt', 'Replace the selected slot with this save') +
        ' (' +
        (slot + 1) +
        ')?',
    ) +
      txt(levelName(game) + ' · ' + lore().region[game.region]) +
      primary('replace', t('Visszaállítás', 'Restore')) +
      button('close', t('Mégse', 'Cancel'), 'wide'),
  )
}
async function doAction(a: string) {
  const [kind, p] = a.split('-'),
    n = Number(p)
  if (kind === 'close') {
    hide()
    return
  }
  if (kind === 'sound') {
    s.sound = !s.sound
    music(s.sound)
    if (playing) {
      save()
      settings()
    } else titlePage()
    return
  }
  if (kind === 'lang') {
    s.lang = s.lang === 'hu' ? 'en' : 'hu'
    document.documentElement.lang = s.lang
    if (playing) {
      settings()
      hudView(true)
      save()
    } else titlePage()
    return
  }
  if (kind === 'play') {
    await play(slot)
    return
  }
  if (kind === 'slots') {
    openSlots()
    return
  }
  if (kind === 'slot') {
    await play(n)
    return
  }
  if (kind === 'import') {
    $<HTMLInputElement>('import').click()
    return
  }
  if (kind === 'restore') {
    if (slots[slot].backup) confirmImport(slots[slot].backup!)
    return
  }
  if (kind === 'raw') {
    download(slots[slot].raw || '')
    return
  }
  if (kind === 'replace' && pending) {
    await queued
    try {
      await P.write(String(slot), slots[slot], pending, true)
      await play(slot, pending)
      pending = undefined
    } catch {
      msg(t('Nem sikerült a visszaállítás.', 'Restore failed.'))
    }
    return
  }
  if (!playing) return
  if (kind === 'heal') {
    updateAction(J.heal(s))
    return
  }
  if (fight) {
    if (kind === 'flee') endFight(false)
    if (kind === 'dash') {
      route = []
      C.dodge(s, fight, drag)
    }
    if (kind === 'attack' || kind === 'burst') hit(kind === 'burst')
    hudView()
    return
  }
  switch (kind) {
    case 'intro':
    case 'helpintro':
      s.intro = true
      dismiss()
      save()
      if (kind === 'helpintro') tutorial()
      break
    case 'title':
      save()
      await queued
      playing = false
      music(false)
      dismiss()
      titlePage()
      break
    case 'settings':
      settings()
      break
    case 'reduce':
    case 'assist':
      s[kind] = !s[kind]
      save()
      settings()
      break
    case 'help':
      tutorial()
      break
    case 'export':
      download(P.pack(s))
      break
    case 'bag':
      bag()
      break
    case 'map':
      mapMenu()
      break
    case 'run':
      expedition()
      break
    case 'startRun':
      updateAction(X.startRun(s, crypto.getRandomValues(new Uint32Array(1))[0]), expedition)
      break
    case 'fork':
      updateAction(X.stepRun(s, n), () => {
        expedition()
        if (!s.runActive)
          msg(
            t(
              'A társad hazavezetett. Az úti zsákmány elveszett.',
              'Your companion led you home. Trail loot lost.',
            ),
          )
      })
      break
    case 'bank': {
      const reward = loot(X.spoils(s))
      updateAction(X.returnRun(s), dismiss)
      if (reward) msg(reward)
      break
    }
    case 'craft':
      craftMenu()
      break
    case 'journal':
      journal()
      break
    case 'pet':
      petMenu(p ? n : s.buddy)
      break
    case 'track':
      track()
      break
    case 'act':
      if (target) walkTo(target)
      else if (near) interact(near)
      else track()
      break
    case 'seek':
      seek(p as J.Item)
      break
    case 'find': {
      const o = obs.find((v) => v.id === a.slice(5))
      if (o) walkTo(o)
      break
    }
    case 'answer':
      updateAction(J.talk(s, n), dismiss)
      break
    case 'make':
      updateAction(J.craft(s, p as J.Recipe), () => {
        craftMenu(true)
        msg('✓ ' + recipe(p as J.Recipe))
      })
      break
    case 'feed':
      updateAction(J.feed(s, n), () => petMenu(n, true))
      break
    case 'evolve':
      updateAction(J.evolve(s, n), () => {
        petMenu(n)
        msg('✦ ' + J.pets[n])
      })
      break
    case 'adopt':
      updateAction(J.adopt(s, n), () => petMenu(n))
      break
    case 'buddy':
      if (s.pets.includes(n)) {
        if (s.helper === n) {
          J.collect(s, Date.now(), true)
          s.helper = -1
        }
        s.buddy = n
        updateAction(true, () => petMenu(n))
      }
      break
    case 'job':
      if (picked !== s.buddy && s.pets.includes(picked)) {
        J.collect(s, Date.now(), true)
        s.helper = picked
        s.job = p as J.Item
        s.jobAt = Date.now()
        updateAction(true, () => petMenu(picked, true))
      }
      break
    case 'collect': {
      const qty = J.collect(s, Date.now(), true)
      petMenu(picked, true)
      if (qty) {
        msg('+' + qty + ' ' + item(s.job))
        save()
      } else msg(t('Még gyűjtöget.', 'Still gathering.'))
      break
    }
    case 'favor':
      updateAction(J.favour(s, n), () => journal(true))
      break
    case 'home':
    case 'wild':
    case 'ruin':
      jump(kind)
      break
    case 'region':
      jump('wild', n)
      break
    case 'garden':
      updateAction(J.garden(s, Date.now()), () => {
        gardenMenu()
        msg(s.garden ? t('Elültetve', 'Planted') : t('Sikeres aratás', 'Harvested'))
      })
      break
    case 'tap':
      updateAction(J.turn(s, n), puzzle)
      break
    case 'hint': {
      const r = s.region,
        i = s.route[r],
        diff = s.valves[r] ^ J.pipeTarget(r, i)
      for (let mask = 1; mask < 8; mask++) {
        const taps = [0, 1, 2].filter((j) => (1 << j) & mask)
        if (taps.reduce((v, j) => v ^ J.tapMask(i, j), 0) === diff) {
          msg(t('Ezt a kart próbáld', 'Try lever') + ' · ' + (taps[0] + 1))
          s.hints++
          break
        }
      }
      break
    }
    case 'next':
      if (s.region < 5) jump('wild', s.region + 1)
      else {
        s.epilogue = true
        save()
        story(
          'end',
          'Eldermoss',
          'p0',
          lore().epilogue,
          primary('home', t('Hazatérés', 'Return home')),
          true,
        )
      }
      break
  }
}
document.addEventListener('click', (ev) => {
  const btn = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-a]')
  if (btn && !btn.disabled) {
    if (s.sound && btn.dataset.a !== 'sound') chime(420)
    void doAction(btn.dataset.a!)
  }
  if (ev.target === shade) hide()
})
$<HTMLInputElement>('import').onchange = async (e) => {
  const input = e.target as HTMLInputElement,
    file = input.files?.[0]
  if (!file) return
  try {
    if (file.size > 1500000) throw Error()
    confirmImport(P.parse(await file.text()))
  } catch {
    msg(t('Hibás fájl. A mentésed változatlan.', 'Invalid file. Save unchanged.'))
  }
  input.value = ''
}

let press: { id: number; x: number; y: number } | undefined,
  elapsed = 0,
  scan = 0
canvas.onpointerdown = (e) => {
  if (!playing || panel || press) return
  press = { id: e.pointerId, x: e.clientX, y: e.clientY }
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (press?.id !== e.pointerId || panel) return
  const dx = e.clientX - press.x,
    dy = e.clientY - press.y,
    d = Math.hypot(dx, dy)
  if (d < 9 && !ptr) return
  route = []
  target = undefined
  const rect = canvas.getBoundingClientRect(),
    p = { x: (press.x - rect.left) / world.zoom, y: (press.y - rect.top) / world.zoom }
  drag = { x: dx / Math.max(1, d), y: dy / Math.max(1, d) }
  ptr = [p, { x: p.x + drag.x * Math.min(44, d), y: p.y + drag.y * Math.min(44, d) }]
}
canvas.onpointerup = (e) => {
  if (e.pointerId !== press?.id) return
  press = undefined
  if (ptr || panel) {
    ptr = drag = undefined
    return
  }
  const p = world.from(e.clientX, e.clientY)
  const d = (o: Obj) => dist({ x: o.x, y: o.y - o.size * 0.39 }, p)
  if (fight && d(fight.o) < fight.o.size * 0.64) {
    hit()
    return
  }
  target = fight
    ? undefined
    : obs.filter((o) => d(o) < Math.max(35, o.size * 0.56)).sort((a, b) => d(a) - d(b))[0]
  if (target) walkTo(target)
  else route = path(s, s, p)
}
const resetInput = () => {
  press = undefined
  drag = ptr = undefined
  keys.clear()
}
canvas.onpointercancel = resetInput
window.onblur = () => {
  resetInput()
  if (playing && !fight) save()
}
window.onresize = () => {
  world.resize()
  world.stamp = ''
}
window.onkeydown = (e) => {
  if (e.key === 'Escape') {
    if (panel) hide()
    else if (fight) endFight(false)
    else if (playing) settings()
    return
  }
  if (!playing || panel || e.ctrlKey || e.altKey || e.metaKey) return
  const k = e.key.toLowerCase()
  if (
    [
      ' ',
      'e',
      'q',
      'shift',
      'arrowup',
      'arrowdown',
      'arrowleft',
      'arrowright',
      'w',
      'a',
      's',
      'd',
    ].includes(k)
  )
    e.preventDefault()
  keys.add(k)
  if (k === ' ' || k === 'e') void doAction(fight ? 'attack' : 'act')
  if (k === 'shift') void doAction('dash')
  if (k === 'q') void doAction('burst')
}
window.onkeyup = (e) => keys.delete(e.key.toLowerCase())
function advance(dt: number) {
  const is = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  const dx = is('d', 'arrowright') - is('a', 'arrowleft'),
    dy = is('s', 'arrowdown') - is('w', 'arrowup')
  if (drag || dx || dy) {
    route = []
    target = undefined
  }
  const p =
    drag ||
    (dx || dy ? { x: dx, y: dy } : route[0] ? { x: route[0].x - s.x, y: route[0].y - s.y } : undefined)
  if (!p) return false
  if (target && dist(s, target) < 78) {
    interact(target)
    return false
  }
  const d = Math.hypot(p.x, p.y) || 0.001,
    step = Math.min(197 * dt, route.length ? d : 100)
  const x = s.x + (p.x * step) / d,
    y = s.y + (p.y * step) / d
  if (Math.abs(p.x) > 0.01) world.left = p.x < 0
  world.up = p.y < -Math.abs(p.x) * 0.5
  if (walkable(s, x, y)) {
    s.x = x
    s.y = y
  } else if (walkable(s, x, s.y)) s.x = x
  else if (walkable(s, s.x, y)) s.y = y
  else {
    route = []
    target = undefined
  }
  if (route.length && dist(s, route[0]) < 1.6) route.shift()
  if (target && (!route.length || dist(s, target) < 78)) {
    if (dist(s, target) < 90) interact(target)
    else target = undefined
  }
  return true
}
function frame(tick: number) {
  requestAnimationFrame(frame)
  if (!playing || !ok || document.hidden) {
    lastFrame = 0
    return
  }
  const dt = lastFrame ? Math.min(0.075, (tick - lastFrame) / 1000) : 0
  if (lastFrame && dt < 1 / 62) return
  lastFrame = tick
  if (panel) {
    if (panel === 'garden' && $('remaining')) {
      const remain = Math.ceil((s.garden - Date.now()) / 1000)
      if (remain <= 0) gardenMenu()
      else $('remaining').textContent = remain + ' s'
    }
    if (world.stamp !== s.area + s.region)
      world.draw(s, obs, undefined, [], undefined, false, undefined, tick, objName)
    return
  }
  const moving = advance(dt),
    now = Date.now()
  if (fight) {
    if (s.assist && !drag && !route.length && dist(s, fight.o) > 138) route = path(s, s, fight.o)
    const old = s.hp
    C.tick(s, fight, dt)
    if (old > s.hp) world.float(s, '−' + (old - s.hp), '#ffafa3')
    if (fight.hp <= 0) endFight(true)
    else if (!s.hp || dist(s, fight.o) > 354) endFight(false)
  }
  elapsed += dt
  if (elapsed >= 1) {
    s.play++
    elapsed--
  }
  if (now - lastSave > 10000 && !fight) save()
  if (now - scan > 1000) {
    scan = now
    if (!fight) obs = objects(s, now)
  }
  near = obs
    .filter((o) => dist(s, o) < 93 && (s.timers[o.id] || 0) <= now)
    .sort((a, b) => dist(s, a) - dist(s, b))[0]
  const aim = goal(s, obs)
  hudView()
  world.draw(s, obs, aim, route, near, moving, fight, tick, objName, ptr)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    resetInput()
    if (playing) save()
  }
  lastFrame = 0
})
addEventListener('pagehide', () => {
  if (playing) save()
})
async function init() {
  titlePage()
  try {
    await P.connect()
  } catch {}
  try {
    slots = await Promise.all(['0', '1', '2'].map(P.load))
  } catch {
    readOnly = true
    slots = [{}, {}, {}]
    warn(t('A tárhely nem érhető el. Exportálj kézzel!', 'Storage unavailable. Export manually.'))
  }
  if (slots[0].game) {
    s.lang = slots[0].game.lang
    s.sound = slots[0].game.sound
  }
  try {
    await loaded
    ok = true
    titlePage()
    requestAnimationFrame(frame)
  } catch {
    warn(t('Nem töltődött be a grafika. Frissítsd az oldalt!', 'Art failed to load. Please reload.'))
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && import.meta.env.PROD)
    navigator.serviceWorker.register('/sw.js').catch(() => {})
}
void init()
