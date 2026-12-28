/* Compact build of the tester only, into field-alt/release (not the live app, not dist/).  node node_modules/vite/bin/vite.js build --config hud-preview/field-alt/field-game.vite.mjs */
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
const ROOT = fileURLToPath(new URL('../../', import.meta.url))
export default defineConfig({
  root: ROOT, configFile: false, envDir: ROOT + 'hud-preview/field-alt',
  define: { __PERF_TEST__: 'false' },
  build: { outDir: ROOT + 'hud-preview/field-alt/release', emptyOutDir: true, copyPublicDir: false, assetsDir: 'code', assetsInlineLimit: 0, rolldownOptions: { input: ROOT + 'hud-preview/field-alt/field-game.html' } },
})
