/* Server demo beku (dist-demo + public/assets), mung ing laptop iki: node hud-preview/city/combat-demo.serve.mjs → http://localhost:4190/ */
import express from 'express'
import compression from 'compression'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const R = fileURLToPath(new URL('../../', import.meta.url)), app = express()
app.use(compression()); for (const n of ['city', 'combat']) app.get(`/arctron-${n}.html`, (_q, r) => r.sendFile(R + `dist-demo/hud-preview/city/arctron-${n}.html`))
app.get('/', (_q, r) => r.redirect('/arctron-city.html'))
const J = (f) => { try { return JSON.parse(readFileSync(R + 'src/data/' + f, 'utf8')) } catch { return null } }
app.get('/api/game/gear_coords', (_q, r) => r.json(J('LOCK-GEARS-CALIBRATION.json') || {}))
app.get('/api/audit/all_data', (_q, r) => r.json({ items: { items: [...(J('items.json')?.items || []), ...['arctron', 'bionex', 'celestra', 'universal'].flatMap((n) => J(n + '_gears.json') || [])] }, enemies: J('enemies.json'), recipes: J('recipes.json'), lore: J('lore.json'), jobs: J('jobs.json'), races: J('races.json'), drafts: [] }))
app.use('/demo-assets', express.static(R + 'dist-demo/demo-assets')); app.use('/assets', express.static(R + 'public/assets', { maxAge: '1h' }))
app.listen(4190, '127.0.0.1', () => console.log('demo http://localhost:4190/'))
