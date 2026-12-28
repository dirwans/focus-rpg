// CHARACTER and GEARS of the real account, shown in a frame over a 3D town (it opens this page as ?tab=unit|inventory).
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import './menu.css'
import { useGameStore } from '../store/gameStore'
import { useAuthStore } from '../store/authStore'
import { loadSave, syncSave } from '../lib/saveSync'
import { apiGetArchon } from '../lib/api'
import Unit from '../screens/Unit'
import Inventory from '../screens/Inventory'

const TABS = { unit: ['Character', Unit], inventory: ['Gears', Inventory] }
const snap = () => JSON.stringify(useGameStore.getState().getSyncState())

function TownMenu() {
  const [state, setState] = useState('Loading…'), screen = useGameStore((s) => s.screen), player = useGameStore((s) => s.player)
  const saved = useRef(null), timer = useRef(0) // saved stays null until the server save is in: nothing is written before that

  const save = async () => {
    clearTimeout(timer.current)
    if (saved.current === null || snap() === saved.current) return
    saved.current = snap()
    const r = await syncSave(useGameStore.getState().getSyncState())
    if (r?.stale && r.game_state) { useGameStore.getState().applySyncState(r.game_state); saved.current = snap() } // another device saved later
  }
  const close = async () => { await save(); window.parent.postMessage('town-menu:close', window.location.origin) }

  useEffect(() => {
    (async () => {
      await useAuthStore.getState().init()
      const user = useAuthStore.getState().user
      const cloud = user && await loadSave()
      if (!cloud) return setState(user ? 'Could not load your character. Close and try again.' : 'Please log in again.')
      const game = useGameStore.getState()
      game.applySyncState({ ...cloud, username: user.username, name: cloud.name || user.username })
      saved.current = snap()
      const tab = new URLSearchParams(window.location.search).get('tab')
      useGameStore.setState({ screen: TABS[tab] ? tab : 'unit', showRaceSelect: false })
      game.fetchGearCoords()
      apiGetArchon().then((r) => r?.archons && useGameStore.getState().setArchons(r.archons)).catch(() => {})
      document.documentElement.setAttribute('data-faction', cloud.race || '')
      setState('')
    })()
  }, [])

  useEffect(() => { clearTimeout(timer.current); timer.current = setTimeout(save, 800) }, [player])
  useEffect(() => { if (!state && !TABS[screen]) close() }, [screen, state]) // the ❮ button of a screen goes "home" = back to the town

  const Screen = !state && TABS[screen]?.[1]
  return (
    <div className="game-root">
      <div className="game-container landscape" data-faction={player?.race || ''}>
        <nav className="tm-bar">
          {Object.entries(TABS).map(([id, [label]]) => <button key={id} aria-pressed={screen === id} disabled={!!state} onClick={() => useGameStore.getState().setScreen(id)}>{label}</button>)}
          <button className="tm-close" onClick={close}>Close ✕</button>
        </nav>
        <div className="no-scrollbar tm-body">{Screen ? <Screen /> : <p className="tm-note">{state}</p>}</div>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<TownMenu />)
