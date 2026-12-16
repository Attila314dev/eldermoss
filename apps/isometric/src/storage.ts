import { Session } from '../../../packages/simulation/index.ts'
const slot = 'current'
type State = 'saved' | 'saving' | 'conflict' | 'corrupt' | 'temporary'
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('eldermoss-genesis', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('worlds')
    req.onerror = req.onblocked = () => reject(Error('Storage unavailable'))
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close()
      resolve(req.result)
    }
  })
}
function read(db: IDBDatabase): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = db.transaction('worlds').objectStore('worlds').get(slot)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
// The read and conditional write use a single exclusive transaction, including across tabs.
function commit(db: IDBDatabase, expected: unknown, value: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('worlds', 'readwrite'),
      store = tx.objectStore('worlds'),
      req = store.get(slot)
    let matches = false
    req.onsuccess = () => {
      if (req.result !== expected) return
      matches = true
      store.put(value, slot)
    }
    tx.oncomplete = () => resolve(matches)
    tx.onabort = () => reject(tx.error)
  })
}
export class SaveSlot {
  session = Session.start()
  state: State = 'temporary'
  onChange: () => void = () => {}
  private db?: IDBDatabase
  private previous: unknown
  private chain = Promise.resolve()
  private pending = 0
  private update(state: State) {
    this.state = state
    this.onChange()
  }
  static async connect(village = false) {
    const store = new SaveSlot()
    if (village) store.session = Session.start(314, 'village')
    try {
      store.db = await open()
      store.previous = await read(store.db)
      if (store.previous !== undefined) {
        try {
          if (typeof store.previous !== 'string') throw Error('Invalid record')
          store.session = Session.restore(store.previous)
        } catch {
          store.state = 'corrupt'
          return store
        }
      }
      store.state = 'saved'
      if (village) store.session.enableRegions()
      if (store.previous === undefined || village) await store.save()
    } catch {
      store.state = 'temporary'
    }
    return store
  }
  save(replace = false) {
    const raw = this.session.serialize()
    this.pending++
    this.chain = this.chain.then(async () => {
      try {
        if (!this.db || this.state === 'conflict' || (this.state === 'corrupt' && !replace)) return
        this.update('saving')
        if (!(await commit(this.db, this.previous, raw))) {
          this.update('conflict')
          return
        }
        this.previous = raw
        if (this.pending === 1) this.update('saved')
      } catch {
        this.update('temporary')
      } finally {
        this.pending--
      }
    })
    return this.chain
  }
  async flush() {
    await this.chain
  }
  async replace(next: Session) {
    await this.flush()
    if (this.state === 'conflict') return false
    const old = this.session
    this.session = next
    await this.save(true)
    if ((this.state as State) === 'conflict') {
      this.session = old
      return false
    }
    return true
  }
}
