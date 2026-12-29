/* Bengkel kutha Arctron. Lokal thok: /api/* dijawab data conto saka kene, ora ana sing nyambung menyang server asli. */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), PAGE = '/hud-preview/city/arctron-city.html', OLD = ['/', '/hud-preview/city', '/hud-preview/city/', '/hud-preview/city/index.html'] // alamat lawas dialihake
const json = (f) => { try { return JSON.parse(readFileSync(join(ROOT, 'src/data', f), 'utf8')) } catch { return null } }
const stamp = new Map(), mtime = (f) => { try { return statSync(f).mtimeMs } catch { return 0 } }
const API = { // liyane dijawab ing arctron-city.html
  '/game/gear_coords': () => json('LOCK-GEARS-CALIBRATION.json') || {},
  '/audit/all_data': () => { const g = ['arctron', 'bionex', 'celestra', 'universal'].flatMap((r) => json(r + '_gears.json') || []); return { items: { items: [...(json('items.json')?.items || []), ...g] }, enemies: json('enemies.json'), recipes: json('recipes.json'), lore: json('lore.json'), jobs: json('jobs.json'), races: json('races.json'), drafts: [] } },
}

export default defineConfig({
  // envDir dhewe: .env proyek nunjuk server asli, bengkel iki ora oleh nyenggol kono
  define: { __PERF_TEST__: 'false' },
  root: ROOT, envDir: join(ROOT, 'hud-preview/city'), configFile: false, cacheDir: join(ROOT, 'node_modules/.vite-city'),
  plugins: [react(), { name: 'kutha', enforce: 'pre', transform: (code, id) => { const f = id.split('?')[0]; if (!f.includes('node_modules')) stamp.set(f, mtime(f)); return null }, configureServer(s) {
    // file sing lagi dikunci program liya (EBUSY) ora oleh mateni server
    s.watcher.on('error', (e) => console.warn('[kutha] watch:', e.code, e.path))
    s.middlewares.use((q, r, next) => {
      const u = q.url.split('?')[0]; if (OLD.includes(u)) { r.statusCode = 302; r.setHeader('Location', PAGE); return r.end() }
      // pangawas berkas kadhang kelangan owahan: saben mbukak kaca, mung berkas sing jam-e malih sing diolah maneh (sadurunge kabeh, suwe banget)
      if (u === PAGE) for (const [f, t] of stamp) if (mtime(f) !== t) { stamp.delete(f); for (const m of s.moduleGraph.getModulesByFile(f) || []) s.moduleGraph.invalidateModule(m) }
      if (!u.startsWith('/api/')) return next(); const p = u.slice(4), f = API[p]; r.setHeader('Content-Type', 'application/json')
      if (!f && q.method === 'GET') console.warn('[kutha] durung ana data conto:', p); if (!f && q.method !== 'GET') { r.statusCode = 503; return r.end('{"error":"Local workshop: no server running"}') } r.end(JSON.stringify(f ? f() : {}))
    })
  } }],
  server: { warmup: { clientFiles: ['./hud-preview/city/main.jsx', './hud-preview/city/CityApp.jsx', './src/arcade-rig/*.js', './src/store/*.js', './src/screens/*.jsx', './src/components/*.jsx'] }, port: 4180, strictPort: true, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/android/**', '**/godot*/**', '**/ref/**', '**/data/**', '**/public/**', '**/dist/**', '**/.claude/**', '**/graphify-out/**'] } },
  optimizeDeps: { entries: ['hud-preview/city/main.jsx'] },
})
