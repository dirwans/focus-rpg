import { useState } from 'react'
import './deploy.css'
import { leave } from './full.js'
import { useGameStore } from '../../src/store/gameStore'

/* War Gate: class kudu dipilih dhisik, lagi iso budhal menyang field. Jagoan loro liyane melu AUTO. */
const CLASSES = [
  ['warrior', 'Warrior', 'Front line. Axe and sword, heavy ground slam.', 1250, ['Damage', 5], ['Range', 1]],
  ['ranger', 'Ranger', 'Long-range rifle. Dodges, hits from afar.', 850, ['Damage', 4], ['Range', 5]],
  ['technician', 'Technician', 'Steady gunner. Holds the middle line.', 1000, ['Damage', 3], ['Range', 4]],
]

const HOW = { team: 'You lead one mecha. The other two fight beside you on AUTO.', solo: 'You fight alone, with more HP and attack power.', coop: 'Up to three players online. Create a room or join with a code.' }

export default function DeployPanel({ onClose }) {
  const [cls, setCls] = useState(null), [mode, setMode] = useState('team'), [going, setGoing] = useState(false), name = CLASSES.find((c) => c[0] === cls)?.[1]
  const deploy = () => { if (!cls || going) return; setGoing(true); useGameStore.setState((s) => ({ player: { ...s.player, job: cls } })); leave('./arctron-combat.html?class=' + cls + { team: '', solo: '&mode=solo', coop: '&coop=1' }[mode], window.closeCity) }
  return <div className="dp">
    <div className="dp-head"><div><h2>Choose your class</h2><p>{HOW[mode]}</p></div><div className="dp-field"><b>Lumora Fields</b><span>Stage 1 · 4 fields + Boss</span></div></div>
    <div className="dp-cards" role="radiogroup" aria-label="Class">{CLASSES.map(([id, n, text, hp, ...bars]) => <button key={id} role="radio" aria-checked={cls === id} className={'dp-card ' + id} disabled={going} onClick={() => setCls(id)}>
      <img src={`/assets/arctron/mecha/${id}_front.webp`} alt="" /><span className="dp-txt"><b>{n}</b><small>{text}</small><em>HP {hp.toLocaleString('en-US')}</em>{bars.map(([t, v]) => <i key={t}><u>{t}</u><s style={{ '--v': v / 5 }} /></i>)}</span></button>)}</div>
    <div className="dp-foot"><div className="dp-mode" role="radiogroup" aria-label="Party">{[['team', 'Team', '3 mechas'], ['solo', 'Solo', '1 mecha'], ['coop', 'Co-op', 'online']].map(([v, t, n]) => <button key={t} role="radio" aria-checked={mode === v} disabled={going} onClick={() => setMode(v)}>{t}<small>{n}</small></button>)}</div><button onClick={onClose} disabled={going}>Back to city</button><button className="dp-go" disabled={!cls || going} onClick={deploy}>{going ? (mode === 'coop' ? 'Opening rooms…' : 'Deploying…') : cls ? (mode === 'coop' ? `Find a party as ${name}` : `Deploy ${name} ${mode === 'solo' ? 'solo' : '+ team'}`) : 'Choose a class first'}</button></div>
  </div>
}
