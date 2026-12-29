import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, cpSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  define: { __PERF_TEST__: JSON.stringify(process.env.PERF_TEST === '1') },
  plugins: [
    // Two enemy pictures live in ref/, which is not served online: use their copies in public/
    { name: 'foes', apply: 'build', enforce: 'pre', transform: (c, id) => id.includes('/arcade-rig/') && c.includes('/ref/World-Map/Lumora/') ? c.replace(/\/ref\/World-Map\/Lumora\/(\w+)\.png/g, '/assets/stage1/foes/$1.webp') : null },
    react(),
    { // public/assets (227 MB) ora disalin menyang dist; mung kaca library + lib Pixi sing perlu
      name: 'copy-public-root',
      apply: 'build',
      closeBundle() {
        copyFileSync(join(root, 'public', 'library.html'), join(root, 'dist', 'library.html'))
        cpSync(join(root, 'public', 'lib'), join(root, 'dist', 'lib'), { recursive: true })
      },
    },
    {
      // In dev the Arctron town lives under its source folder; server.js serves the built page at this address
      name: 'arctron-city-dev',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => { req.url = req.url.replace(/^\/arctron-(city|combat)\.html/, '/hud-preview/city/arctron-$1.html'); next() })
      }
    },
    {
      // /vite-proxy?url=<encoded> — fetch any external URL server-side (no CORS)
      // Used by animation-3D-lab.html to load GLBs from Tripo CDN
      name: 'vite-fetch-proxy',
      configureServer(server) {
        server.middlewares.use('/vite-proxy', async (req, res) => {
          const target = new URL('http://x' + req.url).searchParams.get('url')
          if (!target) { res.statusCode = 400; res.end('missing url'); return }
          try {
            const r = await fetch(target)
            const buf = Buffer.from(await r.arrayBuffer())
            res.setHeader('Content-Type', r.headers.get('content-type') || 'application/octet-stream')
            res.setHeader('Access-Control-Allow-Origin', '*')
            res.end(buf)
          } catch (e) {
            res.statusCode = 500; res.end(e.message)
          }
        })
      }
    }
  ],
  server: {
    port: 5174,
    host: true,
    proxy: {
      '/api': { target: 'http://localhost:4001', changeOrigin: true, ws: true },
      '/tripo-v3': { target: 'https://openapi.tripo3d.ai', changeOrigin: true, rewrite: p => p.replace(/^\/tripo-v3/, '/v3') },
      '/tripo-v2': { target: 'https://api.tripo3d.ai',    changeOrigin: true, rewrite: p => p.replace(/^\/tripo-v2/, '/v2/openapi') },
    },
  },
  build: {
    assetsInlineLimit: 0,
    copyPublicDir: false,
    // The game plus the Arctron city demo page (server.js serves it at /arctron-city.html)
    rolldownOptions: { input: { main: 'index.html', 'town-menu': 'town-menu.html', 'arctron-city': 'hud-preview/city/arctron-city.html', 'arctron-combat': 'hud-preview/city/arctron-combat.html', 'field-game': 'hud-preview/field-alt/field-game.html' } }
  }
})
