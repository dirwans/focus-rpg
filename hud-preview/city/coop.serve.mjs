/* CO-OP DEMO on this computer: the page and the rooms in one process, port 4185.
 *   node hud-preview/city/coop.serve.mjs         only this computer
 *   node hud-preview/city/coop.serve.mjs --lan   phones on the same Wi-Fi too (prints the address) */
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { networkInterfaces } from 'node:os'
import { join } from 'node:path'
import { attachCoop } from '../../coop-server.js'

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), PORT = 4185, LAN = process.argv.includes('--lan'), PAGE = '/hud-preview/city/arctron-combat.html'
const OPEN = /^\/(hud-preview|src\/arcade-rig|node_modules|assets|ref\/World-Map|@id|@vite)(\/|$)/ // nothing else of the project is served: no saves, no accounts
const vite = await createServer({
  root: ROOT, envDir: join(ROOT, 'hud-preview/city'), configFile: false, cacheDir: join(ROOT, 'node_modules/.vite-coop'), appType: 'mpa',
  plugins: [{ name: 'coop', configureServer(s) { s.middlewares.use((q, r, next) => {
    const u = new URL(q.url, 'http://x'); if (u.pathname === '/' || u.pathname === '/hud-preview/city/arctron-city.html') { r.statusCode = 302; r.setHeader('Location', PAGE + '?coop=1'); return r.end() }
    if (u.pathname === PAGE) s.moduleGraph.invalidateAll() // files are not watched: every page load reads them again
    if (OPEN.test(decodeURIComponent(u.pathname))) return next(); r.statusCode = 404; r.end()
  }) } }],
  server: { port: PORT, strictPort: true, host: LAN ? '0.0.0.0' : '127.0.0.1', hmr: false, ws: false, watch: null, fs: { strict: true, allow: [ROOT], deny: ['.env', '.env.*', '**/data/**', '**/.git/**', '*.{crt,pem,key}'] } },
  optimizeDeps: { noDiscovery: true, include: ['three', 'three/addons/environments/RoomEnvironment.js'] },
})
await vite.listen(); attachCoop(vite.httpServer)
console.log(`Co-op demo: http://localhost:${PORT}/`)
if (LAN) for (const a of Object.values(networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`On your phone: http://${a.address}:${PORT}/`)
