;async () => {
  const text = () => document.body.innerText.slice(0, 600),
    get = (k) => [...document.querySelectorAll('[data-a="' + k + '"]')].find((x) => x.offsetHeight > 0)
  const click = (k) => {
    const el = get(k)
    if (!el || el.disabled) throw Error('Missing ' + k + ' ' + text())
    el.click()
    advanceTime(1)
  }
  const wait = (fn, n = 120) => {
    while (n-- > 0 && !fn()) advanceTime()
    if (!fn()) throw Error('Condition failed ' + text())
  }
  const job = () => get('track')?.innerText || ''
  const sleep = () => new Promise((r) => setTimeout(r, 80))
  const seek = (k) => {
    click('bag')
    click('seek-' + k)
    advanceTime(80)
  }
  const make = (k) => {
    for (let i = 0; i < 14; i++) {
      click('craft')
      if (get('make-' + k) && !get('make-' + k).disabled) {
        click('make-' + k)
        click('close')
        return
      }
      const names = {
        pin: ['Malomszeg', 'Nádszűrő', 'Fújtató', 'Élő kéreg', 'Tükörlencse', 'Visszacsapó szelep'][r],
        antidote: 'Lápi ellenméreg',
        boots: 'Parázscsizma',
        amulet: 'Déramulett',
        house: 'Kunyhó',
        jacket: 'Mohaköpeny',
        lantern: 'Fénylámpás',
      }
      const row = [...document.querySelectorAll('#sheet .row')].find(
        (x) => x.querySelector('b').textContent === names[k],
      )
      const action = row?.querySelector('button')?.dataset.a
      if (!action?.startsWith('seek-')) throw Error('Missing ingredient ' + k + ' ' + text())
      click('close')
      seek(action.slice(5))
    }
    throw Error('Could not make ' + k)
  }
  const fight = () => {
    click('track')
    wait(() => get('flee'))
    let warning = 0
    for (let i = 0; i < 850 && get('flee'); i++) {
      if (document.querySelector('.alert')) warning++
      else warning = 0
      if (warning >= 8 && get('dash') && !get('dash').disabled) click('dash')
      const hp = Number(document.querySelector('.life .bar span').textContent.split('/')[0])
      if (hp < 50 && get('heal') && !get('heal').disabled) click('heal')
      advanceTime()
    }
    if (get('flee')) throw Error(text())
  }
  click('play')
  click('intro')
  click('settings')
  click('assist')
  click('close')
  let r = 0
  for (r = 0; r < 6; r++) {
    click('track')
    wait(() => get('answer-1'))
    click('answer-1')
    console.log('Guide', r + 1, job())
    if (r === 0) {
      seek('berry')
      click('pet')
      click('feed-0')
      click('close')
      click('journal')
      click('favor-3')
      click('close')
      make('jacket')
      make('lantern')
      make('house')
      click('map')
      click('home')
      click('map')
      click('find-0-home-garden-0')
      wait(() => get('garden'))
      click('garden')
      click('close')
      click('map')
      click('wild')
    }
    if (r === 1) make('antidote')
    if (r === 2) make('boots')
    if (r === 3) {
      seek('berry')
      seek('leaf')
      seek('leaf')
      click('pet')
      click('feed-0')
      click('feed-0')
      click('evolve-0')
      click('close')
    }
    if (r === 4) make('amulet')
    if (r === 5) {
      click('map')
      click('home')
      click('map')
      click('find-5-home-garden-0')
      wait(() => get('garden'))
      click('garden')
      click('close')
      click('map')
      click('wild')
    }
    make('pin')
    click('track')
    wait(() => job().includes('kristályt'))
    click('track')
    wait(() => get('close'))
    click('close')
    fight()
    fight()
    click('track')
    wait(() => get('tap-0'))
    for (let i = 0; i < 3; i++) {
      const target = [5, 3, 6, 1, 2, 4][(r + i * 2) % 6]
      for (let n = 1; n < 8; n++) {
        const taps = [0, 1, 2].filter((j) => (1 << j) & n)
        if (
          taps.reduce(
            (v, j) =>
              v ^
              [
                [1, 2, 4],
                [3, 6, 4],
                [3, 7, 6],
              ][i][j],
            0,
          ) === target
        ) {
          for (const j of taps) click('tap-' + j)
          break
        }
      }
    }
    fight()
    if (!job().includes('visszaáramlást')) throw Error(text())
    click('track')
    wait(() => get('next'))
    click('next')
    await sleep()
    console.log('Gate', r + 1, job())
  }
  if (!job().includes('Szabad játék')) throw Error('Epilogue missing')
  click('home')
  await sleep()
  return text()
}
