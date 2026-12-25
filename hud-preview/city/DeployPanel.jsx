import { useState } from 'react'
import './deploy.css'
import { useGameStore } from '../../src/store/gameStore'

/* War Gate: class kudu dipilih dhisik, lagi iso budhal menyang field. Jagoan loro liyane melu AUTO. */
const CLASSES = [
  ['warrior', 'Warrior', 'Front line. Axe and sword, heavy ground slam.', 1250, ['Damage', 5], ['Range', 1]],
  ['ranger', 'Ranger', 'Long-range rifle. Dodges, hits from afar.', 850, ['Damage', 4], ['Range', 5]],
  ['technician', 'Technician', 'Steady gunner. Holds the middle line.', 1000, ['Damage', 3], ['Range', 4]],
]

export default function DeployPanel({ onClose }) {
  const [cls, setCls] = useState(null), [going, setGoing] = useState(false), name = CLASSES.find((c) => c[0] === cls)?.[1]
  const deploy = () => { if (!cls || going) return; setGoing(true); useGameStore.setState((s) => ({ player: { ...s.player, job: cls } })); location.href = './arctron-combat.html?class=' + cls }
  return <div className="dp">
    <div className="dp-head"><div><h2>Choose your class</h2><p>You lead one mecha. The other two fight beside you on AUTO.</p></div><div className="dp-field"><b>Lumora Fields</b><span>Stage 1 · 4 fields + Boss</span></div></div>
    <div className="dp-cards" role="radiogroup" aria-label="Class">{CLASSES.map(([id, n, text, hp, ...bars]) => <button key={id} role="radio" aria-checked={cls === id} className={'dp-card ' + id} disabled={going} onClick={() => setCls(id)}>
      <img src={`/assets/arctron/mecha/${id}_front.webp`} alt="" /><span className="dp-txt"><b>{n}</b><small>{text}</small><em>HP {hp.toLocaleString('en-US')}</em>{bars.map(([t, v]) => <i key={t}><u>{t}</u><s style={{ '--v': v / 5 }} /></i>)}</span></button>)}</div>
    <div className="dp-foot"><button onClick={onClose} disabled={going}>Back to city</button><button className="dp-go" disabled={!cls || going} onClick={deploy}>{going ? 'Deploying…' : cls ? `Deploy as ${name}` : 'Choose a class first'}</button></div>
  </div>
}
