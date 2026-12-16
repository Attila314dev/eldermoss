import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
const root = 'dist-genesis'
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => join(entry.parentPath, entry.name).slice(root.length).replaceAll('\\', '/'))
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync(join(root, file)))
const tag = `genesis-${hash.digest('hex').slice(0, 16)}`
writeFileSync(
  join(root, 'sw.js'),
  `const key=${JSON.stringify(tag)}
const paths=${JSON.stringify(files)}
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(cache=>cache.addAll(paths))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const old of await caches.keys())if(old.startsWith('genesis-')&&old!==key)await caches.delete(old)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(event.request.method!=='GET'||url.origin!==self.location.origin)return
 const path=url.pathname==='/lab'?'/lab/index.html':url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname
 if(!paths.includes(path))return
 event.respondWith(caches.open(key).then(cache=>cache.match(path)).then(hit=>hit||fetch(event.request)))
})`,
)
console.log(tag, files.length, 'offline files')
