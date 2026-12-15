const paths: Record<string, string> = {
  play: 'M7 4L20 12 7 20Z',
  arrow: 'M3 12H20M13 5L20 12 13 19',
  back: 'M21 12H4M11 5L4 12 11 19',
  map: 'M3 6L9 3 15 6 21 3V18L15 21 9 18 3 21ZM9 3V18M15 6V21',
  bag: 'M4 20V10Q4 5 9 5H15Q20 5 20 10V20Q12 23 4 20ZM9 5V3H15V5M7 19V14Q12 12 17 14V19M8 9Q12 11 16 9',
  pet: 'M12 11C10 11 3 17 6 20Q8 22 12 20Q16 22 18 20C21 17 14 11 12 11ZM5 9a1.6 2 0 1 1-3 0a1.6 2 0 1 1 3 0M22 9a1.6 2 0 1 1-3 0a1.6 2 0 1 1 3 0M10 5a1.6 2 0 1 1-3 0a1.6 2 0 1 1 3 0M17 5a1.6 2 0 1 1-3 0a1.6 2 0 1 1 3 0',
  book: 'M5 5Q5 3 8 3H20V21H7Q4 21 4 18V6ZM20 16H7Q4 16 4 19M9 10L12 6 15 10 12 13Z',
  gear: 'M10 2H14L15 5 18 6 20 6 22 10 20 12 22 15 20 18 17 18 15 20 14 22H10L9 20 6 18 4 18 2 15 4 12 2 9 4 6 7 6 9 5ZM16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
  craft: 'M3 19L13 9 16 12 6 22ZM7 5Q12 1 16 5L20 9 21 8 23 10 18 15 16 13 17 12 11 6Z',
  leaf: 'M3 21L15 9M6 17C2 4 16 7 21 2Q21 22 6 17ZM11 13V9M11 13H16',
  coin: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 6L16 12 12 18 8 12Z',
  close: 'M5 5L19 19M19 5L5 19',
  save: 'M4 4H16L21 9V21H4ZM8 4V10H16V4M8 21V15H16V21',
  heart: 'M12 21C11 20 2 14 2 9C2 3 9 2 12 7C15 2 22 3 22 9C22 14 13 20 12 21Z',
  sound: 'M3 9H7L13 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',
  mute: 'M3 9H7L13 4V20L7 15H3ZM16 9L22 15M22 9L16 15',
  home: 'M2 12L12 3 22 12M5 10V21H19V10M10 21V14H14V21',
  quest: 'M12 2L22 12 12 22 2 12ZM12 7V13M12 16V17',
  star: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
  tea: 'M9 3H15M10 3V8C2 12 3 21 12 21S22 12 14 8V3M5 14Q8 12 12 14T19 14',
  dash: 'M5 5L12 12 5 19M13 5L20 12 13 19',
  hand: 'M8 13V5A1.5 1.5 0 0 1 11 5V11V3A1.5 1.5 0 0 1 14 3V11V5A1.5 1.5 0 0 1 17 5V12V8A1.5 1.5 0 0 1 20 8V15Q20 22 13 22Q9 22 7 19L2 12Q3 9 5 11Z',
  compass: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M16 8L10 10 8 16 14 14Z',
}
export function icon(name: string) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[name] +
    '"/></svg>'
  )
}
let ac: AudioContext | undefined,
  bgm = 0
export function chime(note = 620, long = false) {
  try {
    if (!ac) ac = new AudioContext()
    if (ac.state === 'suspended') void ac.resume()
    const g = ac.createGain(),
      o = ac.createOscillator(),
      t = ac.currentTime
    o.type = 'sine'
    o.frequency.value = note
    o.connect(g)
    g.connect(ac.destination)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(long ? 0.033 : 0.06, t + 0.035)
    g.gain.exponentialRampToValueAtTime(0.0001, t + (long ? 2 : 0.35))
    o.start(t)
    o.stop(t + 2)
  } catch {}
}
export function music(on: boolean) {
  clearInterval(bgm)
  if (on) {
    let i = 0
    chime(523)
    bgm = window.setInterval(() => {
      if (!document.hidden) {
        chime(
          [
            196, 293.66, 392, 440, 493.88, 392, 329.63, 293.66, 164.81, 246.94, 329.63, 392, 440, 392,
            329.63, 220,
          ][i++ % 16],
          true,
        )
      }
    }, 890)
  }
}
