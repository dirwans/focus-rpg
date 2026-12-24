import { useEffect, useState } from 'react'
import { useGameStore } from '../store/gameStore'
import CombatArena3D from './CombatArena3D'
import ArcadeArena from './ArcadeArena'

const SETS = [
  ['lv1', 'Lv.1'],
  ['lv32', 'Lv.32'],
  ['lv42', 'Lv.42'],
  ['lv55', 'Lv.55'],
]
const WEAPONS = [
  ['defallfactionslv1sword1', 'Lv.1 Sword', 'Blade Lv.1', 1],
  ['defallfactionslv32sword', 'Lv.32 Sword', 'Blade Lv.32', 32],
  ['defallfactionslv42sword', 'Lv.42 Sword', 'Greatsword Lv.42 [S]', 42],
  ['defallfactionslv55sword', 'Lv.55 Sword', 'Blood Blade Lv.55 [SSS]', 55],
  ['defallfactionslv32axe', 'Lv.32 Axe', 'Battle Axe Lv.32', 32],
  ['defallfactionslv42axe', 'Lv.42 Axe', 'Oblivion Axe Lv.42 [S]', 42],
  ['defallfactionslv55axe', 'Lv.55 Axe', 'War Axe Lv.55 [SSS]', 55],
]
const SHIELDS = [
  ['none', 'None', 0],
  ['arctron_shield_1', 'Shield 1', 1],
  ['arctron_shield_2', 'Shield 2', 32],
  ['arctron_shield_3', 'Shield 3', 55],
]
const ENEMIES = [
  ['1F Sentry Dementor', '/assets/1F-SentryDementor_rembg.png', false],
  ['2F Borg Dementor', '/assets/2F-BorgDementor_rembg.png', false],
  ['3F Mutation Dementor', '/assets/3F-MutationDementor_rembg.png', false],
  ['4F Orc Dementor', '/assets/4F-OrcDementor_rembg.png', false],
  ['5F Ghost Dementor (Boss)', '/assets/5F-GhostDementor_rembg.png', true],
]

/**
 * Dev-only login-free sandbox (/?combat3d=1) that mounts the REAL Stage 1 CombatArena3D
 * component so we can test camera, enemy billboard, gear swapping, and FX immediately.
 */
export default function CombatPreview() {
  const [setTier, setSetTier] = useState('lv42')
  const [weaponIdx, setWeaponIdx] = useState(2)
  const [shieldIdx, setShieldIdx] = useState(2)
  const [enemyIdx, setEnemyIdx] = useState(0)
  const [auto, setAuto] = useState(false)
  const [mode3d, setMode3d] = useState(true)

  const tierLv = parseInt(setTier.replace('lv', ''), 10)
  const [wId, , wName, wLv] = WEAPONS[weaponIdx]
  const [sId, sName, sLv] = SHIELDS[shieldIdx]
  const [eName, eImg, eBoss] = ENEMIES[enemyIdx]

  const player = {
    username: 'preview',
    name: 'Arctron Warrior',
    race: 'arctron',
    job: 'warrior',
    gender: 'male',
    level: Math.max(tierLv, wLv),
    equipment: {
      helmet: { id: `helm_${setTier}`, name: `Helm ${setTier}`, level: tierLv },
      armor: { id: `armor_${setTier}`, name: `Armor ${setTier}`, level: tierLv },
      pants: { id: `pants_${setTier}`, name: `Pants ${setTier}`, level: tierLv },
      gloves_l: { id: `gloves_${setTier}`, name: `Gloves ${setTier}`, level: tierLv },
      boots_l: { id: `boots_${setTier}`, name: `Boots ${setTier}`, level: tierLv },
      weapon: { id: wId, name: wName, level: wLv, image: `/assets/weapons/${wId}.png` },
      shield: sId === 'none' ? null : { id: sId, name: sName, level: sLv, image: `/assets/arctron/${sId}_rembg.png` },
    },
  }

  useEffect(() => {
    useGameStore.setState((s) => ({
      battle: {
        ...s.battle,
        isBoss: eBoss,
        currentMob: { name: eName, image: eImg, hp: 50000, maxHp: 50000 },
      },
    }))
  }, [eName, eImg, eBoss])

  const fire = (patch) => {
    useGameStore.setState((s) => ({
      battle: {
        ...s.battle,
        fx: { seq: Date.now() + Math.random(), ...patch },
      },
    }))
  }

  useEffect(() => {
    if (!auto) return undefined
    let n = 0
    const id = setInterval(() => {
      n++
      if (n % 5 === 0) fire({ hurt: 420, block: true })
      else if (n % 6 === 0) fire({ hurt: 680 })
      else if (n % 4 === 0) fire({ dmg: 4820, crit: true, skill: true })
      else fire({ dmg: 1450 + Math.floor(Math.random() * 600), crit: n % 3 === 0 })
    }, 900)
    return () => clearInterval(id)
  }, [auto])

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#070b14', color: '#e6eefc', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', background: '#0d1424', borderBottom: '1px solid rgba(255,140,26,0.35)' }}>
        <strong style={{ color: '#ff8c1a', fontSize: 13, letterSpacing: 1 }}>⚔️ STAGE 1 COMBAT 3D — DIRECT PREVIEW (NO LOGIN)</strong>
        <button onClick={() => setMode3d((v) => !v)} style={btn(mode3d ? '#00b4d8' : '#334155')}>
          {mode3d ? 'MODE: 3D (CombatArena3D)' : 'MODE: 2D (ArcadeArena)'}
        </button>
      </div>

      <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
        {mode3d
          ? <CombatArena3D player={player} fallback={<ArcadeArena player={player} fallback={<div style={{ padding: 24 }}>WebGL fallback</div>} />} />
          : <ArcadeArena player={player} fallback={<div style={{ padding: 24 }}>WebGL2 fallback</div>} />}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '10px 14px', background: '#0d1424', borderTop: '1px solid rgba(255,140,26,0.35)', alignItems: 'center' }}>
        <button onClick={() => fire({ dmg: 1620 })} style={btn('#e67e22')}>⚔️ Attack</button>
        <button onClick={() => fire({ dmg: 3890, crit: true })} style={btn('#f59e0b')}>✨ Crit</button>
        <button onClick={() => fire({ dmg: 5400, crit: true, skill: true })} style={btn('#ec4899')}>💥 Skill</button>
        <button onClick={() => fire({ dmg: 9999, crit: true, kill: true })} style={btn('#ef4444')}>☠️ Finisher</button>
        <button onClick={() => fire({ hurt: 420, block: true })} style={btn('#06b6d4')}>🛡️ Block</button>
        <button onClick={() => fire({ hurt: 680 })} style={btn('#7f1d1d')}>💢 Hurt</button>
        <button onClick={() => setAuto((v) => !v)} style={btn(auto ? '#10b981' : '#334155')}>
          {auto ? '🔁 Auto: ON' : '🔁 Auto: OFF'}
        </button>

        <span style={{ flex: 1 }} />

        <select value={setTier} onChange={(e) => setSetTier(e.target.value)} style={sel}>
          {SETS.map(([v, l]) => <option key={v} value={v}>Set {l}</option>)}
        </select>
        <select value={weaponIdx} onChange={(e) => setWeaponIdx(+e.target.value)} style={sel}>
          {WEAPONS.map((w, i) => <option key={w[0]} value={i}>{w[1]}</option>)}
        </select>
        <select value={shieldIdx} onChange={(e) => setShieldIdx(+e.target.value)} style={sel}>
          {SHIELDS.map((s, i) => <option key={s[0]} value={i}>{s[1]}</option>)}
        </select>
        <select value={enemyIdx} onChange={(e) => setEnemyIdx(+e.target.value)} style={sel}>
          {ENEMIES.map((en, i) => <option key={en[0]} value={i}>{en[0]}</option>)}
        </select>
      </div>
    </div>
  )
}

const btn = (bg) => ({
  background: bg, color: '#fff', border: 'none', borderRadius: 7,
  padding: '7px 11px', fontWeight: 700, fontSize: 12, cursor: 'pointer',
})
const sel = {
  background: '#172033', color: '#e6eefc', border: '1px solid #334155',
  borderRadius: 7, padding: '6px 8px', fontSize: 12,
}
