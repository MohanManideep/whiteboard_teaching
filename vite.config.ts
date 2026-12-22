import { createHash } from 'node:crypto'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Scripts only from this site; requests may go to the AI services, Wikipedia and pages the learner links to. */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' https: data: blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

const SERVICE_WORKER = `const CACHE = 'whiteboard-__VERSION__'
const FILES = __FILES__
// Large parts that not everybody needs, such as the PDF reader. The page asks for them once it is idle.
const LATER = __LATER__
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))))
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('whiteboard-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  ),
)
const keep = (request, response) => {
  if (response.ok) {
    const copy = response.clone()
    caches.open(CACHE).then((c) => c.put(request, copy))
  }
  return response
}
self.addEventListener('message', (e) => {
  if (e.data !== 'store-the-rest') return
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(LATER.map((f) => c.match(f).then((hit) => hit || c.add(f))))).catch(() => {}))
})
self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  // The page itself comes from the network when there is one, so updates arrive at once.
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then((r) => keep('./', r)).catch(() => caches.match('./', { ignoreVary: true })))
    return
  }
  // Built files have their contents in their name and never change.
  e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request).then((r) => keep(request, r))))
})
`

/** Writes sw.js, which keeps the app usable without internet. The PDF reader follows a little later, and the AI teacher is stored on first use. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const later = /\/(?:ai|pdf|pdf\.worker[\w.]*)-[\w-]+\.m?js$|\.(?:ttf|woff|map)$|cyrillic|greek|vietnamese/
      const files = Object.keys(bundle).filter((f) => f !== 'index.html' && !later.test(f)).sort()
      const reader = /\/(?:pdf|pdf\.worker[\w.]*)-[\w-]+\.m?js$/
      const rest = Object.keys(bundle).filter((f) => reader.test(f)).sort()
      const version = createHash('sha256').update([...files, ...rest].join()).digest('hex').slice(0, 12)
      const all = ['./', './favicon.svg', './manifest.webmanifest', ...files.map((f) => `./${f}`)]
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: SERVICE_WORKER.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(all)).replace('__LATER__', JSON.stringify(rest.map((f) => `./${f}`))) })
    },
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
  }
}

export default defineConfig({
  plugins: [react(), offline()],
  // Relative paths so the build works on GitHub Pages or any static host.
  base: './',
  test: { environment: 'happy-dom', include: ['tests/**/*.test.ts'] },
})
