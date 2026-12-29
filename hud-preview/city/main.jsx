import { createRoot } from 'react-dom/client'
import '../../src/index.css'
import './rig.js'
import './full.js'
import gears from '../../src/data/arctron_gears.json'
import { useGameStore } from '../../src/store/gameStore'
import { useAuthStore } from '../../src/store/authStore'
import CityApp from './CityApp.jsx'
import { optReady } from '../../src/chars/mecha/opt-assets.js'

/* Pemain conto: ora ana login lan ora ana server. Simpenan browser lan /api dipisah saka game asli dening skrip ing arctron-city.html. */
const NAME = 'CITY-DEMO'; let uid = 900100
const G = (id) => { const i = gears.find((q) => q.id === id); return i && { ...i, uid: ++uid } }
function demo() {
  const s = useGameStore.getState(); if (s.player.username !== NAME || typeof s.player.inventory?.[0]?.uid === 'string') {
    const set = (t) => G(`${t}_armorset_arctron_lv42`), gl = set('gloves'), bt = set('boots')
    useGameStore.setState({ player: { ...s.player, name: 'Arctron Demo', username: NAME, race: 'arctron', gender: 'male', job: 'warrior', level: 44, exp: 210, sector: 1, highestSector: 3, totalSessions: 38, totalMinutes: 950, streak: 4, resources: { ...s.player.resources, crd: 250000, potions: 40, nxc: 120 },
      equipment: { ...s.player.equipment, weapon: G('wep_job_iron_trooper_A'), helmet: set('helmet'), armor: set('armor'), pants: set('pants'), gloves_l: gl, gloves_r: gl, boots_l: bt, boots_r: bt },
      inventory: ['armor', 'helmet', 'gloves', 'boots', 'pants'].map((t) => G(`${t}_armorset_arctron_lv32`)).concat(G('wep_job_striker_S')).filter(Boolean), savedAt: Date.now() } })
  }
  useGameStore.setState({ screen: 'hq', showRaceSelect: false }); useAuthStore.setState({ user: { username: NAME }, loading: false }); useGameStore.getState().fetchGearCoords()
}
/** Put the real pilot (name, class, level, gear) in place of the sample one. */
window.myPilot = async () => {
  const g = await window.REAL_PLAYER?.(); if (g?.race !== 'arctron') return
  useGameStore.setState((s) => ({ player: { ...s.player, name: g.name || g.username, gender: g.gender, job: g.job, level: g.level, resources: { ...s.player.resources, ...g.resources }, equipment: { ...s.player.equipment, ...g.equipment }, inventory: g.inventory || [] } }))
}
if (__PERF_TEST__) (await import('./perf-timing.js')).perfStart('city')
await optReady
demo(); await window.myPilot(); document.documentElement.setAttribute('data-faction', 'arctron')
const app = createRoot(document.getElementById('root')); app.render(<CityApp />)
window.closeCity = () => setTimeout(() => app.unmount(), 0)
