/* Build beku kaca demo tarung: node_modules/.bin/vite build -c hud-preview/city/combat-demo.build.mjs → dist-demo/ (gambar tetep saka public/) */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
const ROOT = fileURLToPath(new URL('../../', import.meta.url))
export default defineConfig({ root: ROOT, envDir: ROOT + 'hud-preview/city', configFile: false, publicDir: false,
  // gambar mungsuh ing ref/ ora melu online: alamate dialihake menyang salinan ing public/
  plugins: [react(), { name: 'foes', enforce: 'pre', transform: (c) => c.includes('/ref/World-Map/Lumora/') ? c.replace(/\/ref\/World-Map\/Lumora\/(\w+)\.png/g, '/assets/stage1/foes/$1.webp') : null }],
  build: { target: 'esnext', outDir: 'dist-demo', emptyOutDir: true, assetsDir: 'demo-assets', assetsInlineLimit: 0, rolldownOptions: { input: { city: 'hud-preview/city/arctron-city.html', combat: 'hud-preview/city/arctron-combat.html' } } } })
