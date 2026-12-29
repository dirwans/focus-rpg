/* Class intro + name, the second step of character creation: class tabs, intro and name on the left,
 * the live Set 1 hero in the middle, stats on the right. Numbers come from jobs.json. */
import { useRef, useState } from 'react'
import jobs from '../data/jobs.json'
import { TIERS, LOADOUT, armFor, nameOf, turn } from '../chars/loadout.js'
import CharStage3D from './CharStage3D'
import { PilotSprite } from './PilotSprites'

const STARTER = { crd: 200, nxc: 10, potions: 5 }

const INTRO = {
  warrior: 'The Warrior is the steel wall of Arctron. Heavy plate and a heavy blade hold the front line while others find their mark. Slow to fall and hard to push back, a Warrior wins by standing where nobody else can.',
  ranger: 'The Ranger strikes from range with Arctron heavy weapons. Lighter than a Warrior and far deadlier in attack, a Ranger picks the target, pierces its armour and ends the fight before it gets close.',
  technician: 'The Technician is the mind behind the Arctron line. Pulse shots and careful control of Force energy keep the squad supplied and the ground defended, rewarding pilots who think one step ahead.',
  sentinel: 'The Sentinel is the blade of the Celestra groves. Moonlit steel and the guard of nature keep this elven warrior in the heart of the fight, striking in flowing chains and shrugging off blows.',
  pathfinder: 'The Pathfinder reads wind and leaf before loosing an arrow. With the sharpest attack of her people and unerring aim, she hunts from afar and is gone before the enemy turns.',
  arcanist: 'The Arcanist bends raw moonlight into bolts and rings of power. Frail in body but fierce in spellcraft, she keeps her Force flowing and burns down foes at a distance.',
  oracle: 'The Oracle walks with spirits at her side. She answers danger with spirit bolts and a deep bond that feeds her Force, outlasting enemies through patience and foresight.',
  guardian: 'The Guardian holds the Bionex line with shield and grit, turning every strike into an opening for the squad.',
  marksman: 'The Marksman is the Bionex sharpshooter: light armour, quick fire and a steady eye.',
  engineer: 'The Engineer crafts, drives and repairs, turning Bionex machinery into an advantage on any field.',
  psion: 'The Psion channels Force through pure focus, striking the mind where armour cannot help.',
}

export default function CharIntro({ raceId, theme, logo, jobId, onJob, gender, onGender, name, onName, creating, error, onStart, onBack, onRoster, onLogout }) {
  const list = jobs[raceId]?.tier1 || []
  const job = list.find((j) => j.id === jobId) || list[0]
  const trait = (n) => theme.traits.find((t) => t.name === n)?.val || 0
  const share = (k) => job.bonus[k] / Math.max(...list.map((j) => j.bonus[k]))
  const bars = [['HEALTH', share('hp') * trait('HEALTH') / 5], ['ATTACK', share('atk') * trait('ATTACK') / 5], ['DEFENSE', share('def') * trait('DEFENSE') / 5], ['EVASION', trait('EVASION') / 5]]
  const ok = !creating && name.trim().length >= 3
  const [active, passive] = job.skills
  // Gear preview: a new character always starts in set 1; the other sets are only to look at.
  const key = raceId === 'celestra' ? job.name : job.id
  const [pick, setPick] = useState(null)
  const [attack, setAttack] = useState(0)
  const space = useRef(null)
  const look = pick?.key === key ? pick : { key, set: '1', ...armFor(key, '1') }
  const change = (next) => setPick({ ...look, ...next })

  return (
    <div className="ci" style={{ '--p': theme.primary, '--l': theme.light, '--on': theme.onSecondary, '--go': theme.secondary, background: theme.bg }}>
      <style>{css}</style>
      {raceId !== 'bionex' && <CharStage3D race={raceId} job={job.id} set={look.set} weapon={look.weapon} shield={look.shield} attack={attack} focus={space} />}

      <header className="ci-bar">
        <div className="ci-crest"><img src={logo} alt="" /></div>
        <h1>{theme.name} RECRUITS</h1>
        <span className="ci-money">{STARTER.crd.toLocaleString('en-US')} CRD · {STARTER.nxc} NXC</span>
        {onRoster && <button onClick={onRoster}>❮ ROSTER</button>}
        <button onClick={onLogout} title="Log out" aria-label="Log out">✕</button>
      </header>

      <div className="ci-body">
        <div className="ci-tabs">
          {list.map((j) => (
            <button key={j.id} className={j.id === job.id ? 'on' : ''} onClick={() => onJob(j.id)}>{j.name}</button>
          ))}
        </div>

        <form className="ci-intro" onSubmit={(e) => { e.preventDefault(); if (ok) onStart() }}>
          <p>{INTRO[job.id] || job.desc}</p>
          {raceId === 'bionex' && (
            <div className="ci-gender">
              {['male', 'female'].map((g) => <button type="button" key={g} className={gender === g ? 'on' : ''} onClick={() => onGender(g)}>{g}</button>)}
            </div>
          )}
          <input value={name} onChange={(e) => onName(e.target.value.replace(/[^a-zA-Z0-9_\-@#]/g, ''))} placeholder="Name" aria-label="Character name" maxLength={16} />
          {error && <div className="ci-error">{error}</div>}
          <div className="ci-go">
            <button type="button" onClick={onBack}>❮ RACE</button>
            <button type="submit" disabled={!ok}>{creating ? 'CREATING…' : 'START'}</button>
          </div>
        </form>

        <div className="ci-hero">
          <div className="ci-space" ref={space} />
          {raceId === 'bionex' && <div className="ci-flat"><PilotSprite race={raceId} job={job.id} gender={gender} height="90%" width="auto" /></div>}
          {raceId !== 'bionex' && (
            <div className="ci-gear">
              <div>
                <small>PREVIEW SET</small>
                {TIERS.map((t) => <button type="button" key={t} className={look.set === t ? 'on' : ''} onClick={() => change({ set: t, ...armFor(key, t) })}>{t}</button>)}
              </div>
              {['weapon', 'shield'].filter((k) => LOADOUT[key]?.[k].length).map((k) => (
                <div key={k}>
                  <button type="button" aria-label={'Previous ' + k} onClick={() => change({ [k]: turn(LOADOUT[key][k], look[k], -1) })}>‹</button>
                  <span>{look[k] ? nameOf(look[k]) : 'No ' + k}</span>
                  <button type="button" aria-label={'Next ' + k} onClick={() => change({ [k]: turn(LOADOUT[key][k], look[k], 1) })}>›</button>
                </div>
              ))}
              <button type="button" className="ci-attack" onClick={() => setAttack((n) => n + 1)}>⚔ ATTACK</button>
            </div>
          )}
        </div>

        <aside className="ci-stats">
          <h2>NEW CHARACTER!</h2>
          {bars.map(([k, v]) => (
            <div className="ci-stat" key={k}>
              <span>{k}</span>
              <i><b style={{ width: Math.round(v * 100) + '%' }} /></i>
            </div>
          ))}
          <dl>
            <dt>Class</dt><dd>{job.name} · Set 1</dd>
            <dt>Health bonus</dt><dd>+{job.bonus.hp}</dd>
            <dt>Attack bonus</dt><dd>+{job.bonus.atk}</dd>
            <dt>Defense bonus</dt><dd>+{job.bonus.def}</dd>
            <dt>{active.name}</dt><dd>{active.desc.replace(/^Active: /, '').split('.')[0]}</dd>
            <dt>{passive.name}</dt><dd>{passive.desc.replace(/^Passive: /, '')}</dd>
          </dl>
        </aside>
      </div>
    </div>
  )
}

const css = `
.ci { --u: clamp(11px, min(2.1vh, 1.15vw), 17px); position: absolute; inset: 0; display: flex; flex-direction: column; color: #fff; font-family: 'Share Tech Mono', monospace; font-size: var(--u); overflow: hidden; }
.ci button { font-family: 'Orbitron', sans-serif; font-weight: 800; cursor: pointer; color: var(--l); background: rgba(255,255,255,0.04); border: 1px solid color-mix(in srgb, var(--p) 35%, transparent); font-size: inherit; }
.ci h1, .ci h2 { font-family: 'Orbitron', sans-serif; margin: 0; letter-spacing: 2px; }
.ci-bar { position: relative; z-index: 1; display: flex; align-items: center; gap: 1em; height: 3.6em; flex: none; padding-right: 1em; border-bottom: 2px solid var(--p); background: rgba(0,0,0,0.2); }
.ci-crest { align-self: stretch; width: 9em; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--p) 22%, transparent); clip-path: polygon(0 0, 100% 0, 78% 100%, 0 100%); }
.ci-crest img { height: 80%; object-fit: contain; }
.ci-bar h1 { flex: 1; font-size: 1.45em; font-weight: 700; }
.ci-money { color: var(--l); }
.ci-bar button { min-width: 2.4em; height: 2.4em; padding: 0 0.8em; border-radius: 4px; white-space: nowrap; }
.ci-body { position: relative; z-index: 1; pointer-events: none; flex: 1; min-height: 0; display: grid; grid-template-columns: 10em minmax(15em, 1fr) minmax(0, 1.35fr) minmax(16em, 1fr); gap: 1.4em; padding-right: 1.6em; }
.ci-tabs { display: flex; flex-direction: column; justify-content: center; gap: 0.6em; border-right: 1px solid color-mix(in srgb, var(--p) 35%, transparent); }
.ci .ci-tabs button { position: relative; padding: 1.5em 0.4em; border: 0; background: none; color: #8a8f9c; text-transform: uppercase; letter-spacing: 1px; }
.ci .ci-tabs button.on { color: #fff; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--p) 55%, transparent)); }
.ci-tabs button.on::after { content: '»'; position: absolute; left: calc(100% + 0.25em); top: 50%; translate: 0 -50%; font-size: 2.4em; color: var(--l); }
.ci-intro { align-self: center; display: flex; flex-direction: column; gap: 0.8em; min-height: 0; max-height: 100%; padding: 0.6em 0 0.6em 1.8em; }
.ci-intro p { margin: 0; line-height: 1.45; color: #e6e8ee; min-height: 0; overflow-y: auto; padding: 0.7em 0.9em; background: rgba(8,8,12,0.28); text-shadow: 0 1px 2px #000, 0 0 6px #000; }
.ci-intro input { flex: none; width: 100%; padding: 0.7em 0.9em; font: inherit; font-size: max(16px, 1.15em); color: #fff; background: rgba(0,0,0,0.25); border: 1px solid color-mix(in srgb, var(--p) 55%, transparent); border-radius: 2px; }
.ci-go { display: flex; gap: 0.6em; flex: none; }
.ci-go button { padding: 0.8em 1em; }
.ci .ci-go button[type=submit] { flex: 1; letter-spacing: 3px; color: var(--on); background: var(--go); clip-path: polygon(0 0, 100% 0, calc(100% - 1.4em) 100%, 0 100%); }
.ci .ci-go button:disabled { opacity: 0.4; cursor: not-allowed; }
.ci-gender { display: flex; gap: 0.6em; flex: none; }
.ci-gender button { flex: 1; padding: 0.4em; text-transform: uppercase; }
.ci .ci-gender button.on { color: #fff; border-color: var(--p); }
.ci-error { color: #fca5a5; }
.ci-hero { position: relative; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.ci-space { flex: 1; min-height: 0; }
.ci-tabs, .ci-intro, .ci-stats, .ci-flat { pointer-events: auto; }
.ci-gear { flex: none; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.4em; padding-bottom: 0.6em; pointer-events: auto; }
.ci-gear > div { display: flex; align-items: center; gap: 0.3em; padding: 0.3em; background: rgba(0,0,0,0.25); border: 1px solid color-mix(in srgb, var(--p) 35%, transparent); border-radius: 4px; }
.ci .ci-gear button { min-width: 2.4em; height: 2.4em; border-radius: 3px; }
.ci .ci-gear button.on { color: #fff; background: color-mix(in srgb, var(--p) 55%, transparent); }
.ci-gear span { min-width: 6.5em; text-align: center; }
.ci-gear > div { order: 3; }
.ci-gear > div:first-child { order: 1; }
.ci-gear > .ci-attack { order: 2; }
.ci .ci-gear .ci-attack { padding: 0 1.2em; height: 2.9em; letter-spacing: 2px; color: var(--on); background: var(--go); }
.ci-gear small { color: var(--l); padding: 0 0.4em; }
.ci-flat { position: absolute; inset: 0; display: flex; align-items: flex-end; justify-content: center; }
.ci-stats { align-self: center; display: flex; flex-direction: column; gap: 0.55em; min-height: 0; max-height: 100%; overflow-y: auto; padding: 0.6em 0; }
.ci-stats h2 { font-size: 1.35em; }
.ci-stat span { color: var(--l); font-family: 'Orbitron', sans-serif; font-weight: 700; letter-spacing: 1px; }
.ci-stat i { display: block; height: 0.5em; margin-top: 0.25em; background: color-mix(in srgb, var(--p) 25%, #1a1a1e); }
.ci-stat b { display: block; height: 100%; background: linear-gradient(90deg, var(--p), var(--l)); transition: width 0.3s; }
.ci-stats dl { display: grid; grid-template-columns: auto 1fr; gap: 0.3em 0.8em; margin: 0.3em 0 0; padding: 0.8em 1em; background: rgba(0,0,0,0.18); text-shadow: 0 1px 2px #000; border-left: 2px solid var(--p); border-right: 2px solid var(--p); }
.ci-stats dt { color: #b9bdc8; }
.ci-stats dd { margin: 0; text-align: right; }
/* phone held sideways */
@media (orientation: landscape) and (max-height: 560px) {
  .ci { --u: clamp(10px, 3vh, 13px); }
  .ci-bar { height: 3em; }
  .ci-body { grid-template-columns: 7.5em minmax(0, 1fr) minmax(0, 1.45fr) minmax(0, 1fr); gap: 0.8em; padding-right: 0.8em; }
  .ci .ci-tabs button { padding: 1em 0.2em; font-size: 0.85em; letter-spacing: 0; }
  .ci-intro { gap: 0.5em; padding-left: 1.6em; }
  .ci-intro p { line-height: 1.3; padding: 0.4em 0.6em; }
  .ci-intro input { padding: 0.4em 0.7em; }
  .ci-go button { padding: 0.55em 0.8em; }
  .ci-stats { gap: 0.3em; }
  .ci-stats dl { padding: 0.5em 0.6em; gap: 0.15em 0.6em; }
  .ci-gear { gap: 0.25em; padding-bottom: 0.3em; }
  .ci-gear > div { padding: 0.15em; gap: 0.2em; }
  .ci .ci-gear button { min-width: 2.2em; height: 2.2em; }
  .ci .ci-gear .ci-attack { height: 2.4em; }
  .ci-gear small { display: none; }
  .ci-gear span { min-width: 4.6em; }
  .ci .ci-gear .ci-attack { padding: 0 0.7em; letter-spacing: 1px; }
}
@media (orientation: portrait) {
  .ci-body { display: flex; flex-direction: column; overflow-y: auto; gap: 0.8em; padding: 0 0.8em 1em; }
  .ci-tabs { flex-direction: row; border: 0; }
  .ci .ci-tabs button { flex: 1; padding: 0.8em 0.2em; }
  .ci-tabs button.on::after { display: none; }
  .ci-hero { flex: none; height: 55vh; }
  .ci-intro, .ci-stats { flex: none; max-height: none; padding-left: 0; }
  .ci-money { display: none; }
}
`
