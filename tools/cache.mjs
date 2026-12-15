import { createHash } from 'node:crypto'
import { readFileSync as read, writeFileSync as write, readdirSync as dir, mkdirSync } from 'node:fs'
const root = 'dist'
const paths = dir(root, { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile() && x.name !== 'sw.js')
  .map((x) => x.parentPath.slice(root.length).replaceAll('\\', '/') + '/' + x.name)
  .sort()
const hash = createHash('sha256')
paths.forEach((p) => hash.update(read(root + p)))
const id = 'eldermoss-' + hash.digest('hex').slice(0, 16)
write(
  root + '/sw.js',
  `const key=${JSON.stringify(id)}, urls=${JSON.stringify(['/', ...paths])};
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(urls.map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('eldermoss-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET'||!urls.includes(u.pathname))return
 e.respondWith(caches.open(key).then(c=>c.match(u.pathname)).then(r=>r||fetch(e.request)))
})`,
)
const data = (p) =>
  'data:' +
  (p.endsWith('woff2')
    ? 'font/woff2'
    : p.endsWith('woff')
      ? 'font/woff'
      : p.endsWith('png')
        ? 'image/png'
        : 'image/webp') +
  ';base64,' +
  read(root + p).toString('base64')
const assets = Object.fromEntries(
  paths.filter((p) => p.endsWith('.webp')).map((p) => [p.split('/').pop().split('.')[0], data(p)]),
)
const css = read(root + paths.find((p) => p.endsWith('.css')), 'utf8').replace(
  /url\(["']?(\/[^)'"]+)["']?\)/g,
  (_, p) => 'url(' + data(p) + ')',
)
const script = read(root + paths.find((p) => p.endsWith('.js')), 'utf8').replace(
  /<\/script/gi,
  '<\\/script',
)
const html = read(root + '/index.html', 'utf8')
  .replace(/<link[^>]+>/g, '')
  .replace(/<script[^>]+><\/script>/g, '')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    '</body>',
    () =>
      '<script>window.__art=' +
      JSON.stringify(assets) +
      '</script><script type="module">' +
      script +
      '</script></body>',
  )
mkdirSync('standalone', { recursive: true })
write('standalone/Eldermoss.html', html)
console.log(id, paths.length, 'assets, offline HTML', html.length, 'characters')
