import { useState } from 'react'
import { useGameStore, verifyStarterShield, verifyStarterArmorSet, verifyStarterWeapon } from '../store/gameStore'
import { useAuthStore } from '../store/authStore'
import races from '../data/races.json'
import jobs from '../data/jobs.json'
import { syncSave } from '../lib/saveSync'
import { apiCreateChar } from '../lib/api'
import { hubForFaction } from '../lib/hubs'
import { t } from '../lib/translate'
import CharIntro from './CharIntro'

// Import faction hero art assets

const HERO_IMAGES = {
  arctron: "/assets/arctron/arctron_logo.png",
  bionex: "/assets/bionex/bionex_logo.png",
  celestra: "/assets/celestra/celestra_logo.png"
}

// Races that render as a glowing emblem (rings + recolor animation) instead of
// a standing character sprite during race select. Ring order = paint order
// (outermost first so later ones layer on top).
const LOGO_RACE_CONFIG = {
  celestra: { rings: [], floatAnim: 'celestraLogoFloat 6s ease-in-out infinite' },
  arctron: { rings: [], floatAnim: 'arctronLogoFloat 6s ease-in-out infinite' },
  bionex: { rings: [], floatAnim: 'bionexLogoFloat 6s ease-in-out infinite' }
}

const FACTION_THEMES = {
  arctron: {
    id: 'arctron',
    name: 'ARCTRON',
    primary: '#ff5222',
    dark: '#b32c0d',
    light: '#ffb48f',
    secondary: 'linear-gradient(135deg, #dde2ea, #9aa2ae)',
    onSecondary: '#16181c',
    muted: '#8a94a3',
    bg: 'radial-gradient(120% 70% at 62% 8%, #201f22 0%, #141317 55%, #0a0a0c 100%)',
    particle: '#ffd3ae',
    crest: 'AR',
    tagline: 'STEEL BODY. UNBREAKABLE WILL.',
    traits: [
      { name: 'ATTACK', val: 5 },
      { name: 'DEFENSE', val: 5 },
      { name: 'HEALTH', val: 5 },
      { name: 'EVASION', val: 1 },
      { name: 'FORCE', val: 0 }
    ],
    confirmText: 'ENTER THE WAR'
  },
  bionex: {
    id: 'bionex',
    name: 'BIONEX',
    primary: '#3b82f6',
    dark: '#1c4fa8',
    light: '#a9c8ff',
    secondary: 'linear-gradient(135deg, #e8c07a, #b5883a)',
    onSecondary: '#2c1f08',
    muted: '#7d92a3',
    bg: 'radial-gradient(120% 70% at 62% 8%, #0c1f48 0%, #07132c 55%, #040a1c 100%)',
    particle: '#cfe0ff',
    crest: 'BX',
    tagline: 'ENGINEERED FOR VICTORY.',
    traits: [
      { name: 'ATTACK', val: 3 },
      { name: 'DEFENSE', val: 4 },
      { name: 'HEALTH', val: 4 },
      { name: 'EVASION', val: 3 },
      { name: 'FORCE', val: 3 }
    ],
    confirmText: 'LAUNCH SEQUENCE'
  },
  celestra: {
    id: 'celestra',
    name: 'CELESTRA',
    primary: '#a855f7',
    dark: '#7e22ce',
    light: '#d9acff',
    secondary: 'linear-gradient(135deg, #a855f7, #7e22ce)',
    onSecondary: '#f5e8ff',
    muted: '#8188c2',
    bg: 'radial-gradient(120% 70% at 62% 8%, #1a1642 0%, #100e2c 55%, #07061a 100%)',
    particle: '#f0d9ff',
    crest: 'CL',
    tagline: 'MAGIC BENDS TO THOSE WHO DARE.',
    traits: [
      { name: 'ATTACK', val: 4 },
      { name: 'DEFENSE', val: 2 },
      { name: 'HEALTH', val: 2 },
      { name: 'EVASION', val: 5 },
      { name: 'FORCE', val: 5 }
    ],
    confirmText: 'AWAKEN THE PATH'
  }
}

export default function CharacterCreate({ onBack, onCreated } = {}) {
  const { signOut, user, refreshMe } = useAuthStore()

  // Step 1: faction. Step 2: CharIntro (class, name, start).
  const [step, setStep] = useState(1)
  const [focusedRace, setFocusedRace] = useState('arctron')
  const [raceId, setRaceId] = useState('arctron')
  const [jobId, setJobId] = useState('destroyer')
  const [gender, setGender] = useState('male')
  const [charName, setCharName] = useState(user?.username || '')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  const currentTheme = FACTION_THEMES[focusedRace] || FACTION_THEMES.arctron
  const finalTheme = FACTION_THEMES[raceId] || FACTION_THEMES.arctron

  // Sync / create character handler
  const handleCreate = async () => {
    if (creating) return
    const cleanedName = charName.trim()
    if (cleanedName.length < 3) {
      alert("Callsign too short (min 3 characters)!")
      return
    }
    if (cleanedName.length > 16) {
      alert("Callsign too long (max 16 characters)!")
      return
    }

    setCreateError('')
    setCreating(true)
    try {
      // Arctron and Celestra start in Set 1; Bionex has no look data.
      const appearance = raceId === 'celestra' || raceId === 'arctron' ? { gearSet: 'set1' } : undefined
      const res = await apiCreateChar({
        name: cleanedName,
        race: raceId,
        class: jobId,
        ...(appearance ? { appearance } : {}),
      })
      const basePlayer = useGameStore.getState().player
      const freshPlayer = {
        ...basePlayer,
        id: res.activeCharId,
        name: cleanedName,
        username: user?.username || cleanedName.toLowerCase(),
        race: raceId,
        job: jobId,
        class: jobId,
        gender: gender,
        appearance,
        level: 1,
        exp: 0,
        resources: { crd: 200, nxc: 10, potions: 5 },
        upgrades: { atk: 0, def: 0, hp: 0 },
        equipment: { weapon: null, armor: null, shield: null, helmet: null, mantle: null, gloves: null, boots: null, pants: null, amulet1: null, amulet2: null, ring1: null, ring2: null },
        sector: 1,
        highestSector: 1,
        streak: 0,
        lastSessionDate: null,
        inventory: [],
        warehouse: [],
        totalSessions: 0,
        totalMinutes: 0,
        savedAt: Date.now(),
        auraColor: basePlayer?.auraColor || '#00e5ff',
        avatarMode: basePlayer?.avatarMode || 'full',
        server: res.character?.server || 'default',
        hasChangedName: true,
      }
      const verifiedPlayer = verifyStarterArmorSet(verifyStarterWeapon(verifyStarterShield(freshPlayer)))
      await syncSave(verifiedPlayer).catch(() => {})
      localStorage.removeItem('focus-rpg-save')
      for (const k of Object.keys(localStorage)) if (k.startsWith('sanctuary-look-')) localStorage.removeItem(k) // the new character starts in set 1

      const targetHub = res.hubUrl || hubForFaction(raceId, jobId)
      if (targetHub) {
        window.location.replace(targetHub)
        return
      }

      await refreshMe()
      useGameStore.setState({ player: verifiedPlayer })
      onCreated?.(res)
      useGameStore.getState().setScreen('main')
    } catch (e) {
      setCreateError(e?.message || 'Failed to create character.')
      setCreating(false)
    }
  }

  // Swap to first job of race
  const selectRaceAndNext = (raceKey) => {
    setRaceId(raceKey)
    if (raceKey === 'celestra') {
      setGender('female')
    } else {
      setGender('male')
    }
    const availableJobs = jobs[raceKey]?.tier1 || []
    if (availableJobs.length > 0) {
      setJobId(availableJobs[0].id)
    }
    setStep(2)
  }

  const activeJobs = jobs[raceId]?.tier1 || []

  if (step === 2) {
    return (
      <CharIntro
        raceId={raceId}
        theme={finalTheme}
        logo={HERO_IMAGES[raceId]}
        jobId={jobId}
        onJob={setJobId}
        gender={gender}
        onGender={setGender}
        name={charName}
        onName={setCharName}
        creating={creating}
        error={createError}
        onStart={handleCreate}
        onBack={() => { setStep(1); setFocusedRace(raceId) }}
        onRoster={onBack}
        onLogout={signOut}
      />
    )
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: currentTheme.bg }}>
      
      <style>{`
        @media (orientation: landscape) and (max-height: 560px) {
          .cc-top { position: absolute !important; top: 0; right: 0; padding: 8px 10px 0 !important; z-index: 10 !important; }
          .cc-head { margin: 8px 0 0 74px !important; }
          .cc-name { font-size: 24px !important; }
          .cc-faction { left: auto !important; width: 46%; max-width: 420px; padding: 14px 18px 12px !important; }
          .cc-traits { gap: 3px !important; margin-bottom: 8px !important; }
          .cc-faction > div:last-child { padding: 11px !important; }
          .cc-art { right: 46%; }
        }
        @media (orientation: portrait) and (max-width: 900px) {
          .cc-head { margin: 10px 0 0 74px !important; }
        }
      `}</style>

      {/* Drifting Embers & Twinkling Particles */}
      <div style={{ position: 'absolute', right: '10%', top: '60%', width: 3, height: 3, borderRadius: '50%', background: currentTheme.particle, boxShadow: `0 0 6px ${currentTheme.particle}`, animation: 'emberRise 4.2s ease-in infinite' }} />
      <div style={{ position: 'absolute', right: '30%', top: '52%', width: 3, height: 3, borderRadius: '50%', background: currentTheme.particle, boxShadow: `0 0 6px ${currentTheme.particle}`, animation: 'emberRise 3.4s ease-in infinite 0.8s' }} />
      <div style={{ position: 'absolute', right: '16%', top: '20%', width: 3, height: 3, borderRadius: '50%', background: currentTheme.particle, opacity: 0.7, animation: 'twinkle 2.6s ease-in-out infinite' }} />
      
      {/* Faction glow backdrop */}
      <div style={{ position: 'absolute', left: '64%', top: '38%', width: 300, height: 300, transform: 'translate(-50%, -50%)', background: `radial-gradient(circle, ${currentTheme.primary}59, transparent 70%)`, filter: 'blur(20px)', animation: 'glowPulse 3.6s ease-in-out infinite', zIndex: 1 }} />

      {/* 1. Hero Full Bleed Art (Race Select Only) */}
      {step === 1 && (
        <>
          {LOGO_RACE_CONFIG[focusedRace] ? (
            <div className="cc-art" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2, pointerEvents: 'none' }}>
              <div
                className={`${focusedRace}-logo-wrap`}
                style={{
                  height: '46%',
                  aspectRatio: '1 / 1',
                  maxHeight: '380px',
                  animation: LOGO_RACE_CONFIG[focusedRace].floatAnim
                }}
              >
                {LOGO_RACE_CONFIG[focusedRace].rings.map((r) => (
                  <div key={r} className={`${focusedRace}-logo-ring ${r}`} />
                ))}
                <img
                  src={HERO_IMAGES[focusedRace]}
                  alt={focusedRace}
                  className={`${focusedRace}-logo-img`}
                  style={{ width: '62%', height: '62%', objectFit: 'contain' }}
                />
              </div>
            </div>
          ) : (
            <img
              src={HERO_IMAGES[focusedRace]}
              alt={focusedRace}
              style={{
                position: 'absolute',
                left: '58%',
                bottom: '-10px',
                height: '62%',
                width: 'auto',
                maxHeight: '530px',
                transform: 'translateX(-50%)',
                animation: 'heroFloat 6s ease-in-out infinite',
                filter: `drop-shadow(0 30px 40px rgba(0,0,0,0.8)) drop-shadow(0 0 40px ${currentTheme.primary}4D)`,
                zIndex: 2
              }}
            />
          )}
          {/* Shadow vignette overlay */}
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 64% 32%, transparent 34%, rgba(6,5,6,0.85) 100%)`, pointerEvents: 'none', zIndex: 3 }} />
        </>
      )}

      {/* 2. Class Select & Character Creation — remove floating background sprite */}


      {/* 2. Left Rail Progress / Faction Tabs */}
      <div style={{ 
        position: 'absolute', 
        left: 0, 
        top: 0, 
        bottom: 0, 
        width: 64, 
        zIndex: 9, 
        background: 'linear-gradient(180deg, rgba(6,5,6,0.92), rgba(6,5,6,0.8))', 
        borderRight: `1px solid ${currentTheme.primary}52`, 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        gap: step === 1 ? '22px' : 0 
      }}>
        {// Race Select: Monogram faction selector
          ['arctron', 'bionex', 'celestra'].map((key) => {
            const theme = FACTION_THEMES[key]
            const isSelected = focusedRace === key
            return (
              <div 
                key={key}
                onClick={() => setFocusedRace(key)}
                style={{ 
                  width: isSelected ? 42 : 36, 
                  height: isSelected ? 42 : 36, 
                  clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)', 
                  background: isSelected ? `linear-gradient(135deg, ${theme.light}, ${theme.primary})` : 'rgba(255,255,255,0.06)', 
                  border: isSelected ? 'none' : '1px solid rgba(255,255,255,0.15)',
                  boxShadow: isSelected ? `0 0 16px ${theme.primary}B3` : 'none',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  fontFamily: "'Orbitron', sans-serif", 
                  fontSize: isSelected ? 14 : 13, 
                  fontWeight: 800, 
                  color: isSelected ? theme.onSecondary : '#a9c8ff',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                {theme.crest}
              </div>
            )
          })}
      </div>

      {/* 3. Top Right Close / Back / Sign Out */}
      <div className="cc-top" style={{ position: 'relative', zIndex: 6, display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '16px 16px 0' }}>
        {onBack && (
          <button
            onClick={onBack}
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(8,22,36,0.6)',
              border: `1px solid ${currentTheme.primary}59`,
              color: currentTheme.light,
              fontFamily: "'Orbitron', sans-serif",
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            title="Back to Character Select"
          >
            ❮ ROSTER
          </button>
        )}
        <button 
          onClick={signOut}
          style={{ 
            width: 32, 
            height: 32, 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            background: 'rgba(8,22,36,0.6)', 
            border: `1px solid ${currentTheme.primary}59`, 
            color: currentTheme.light, 
            fontSize: 14,
            fontWeight: 800,
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          title={t('logout')}
        >
          ✕
        </button>
      </div>

      {/* 4. Page Header Section */}
      <div className="cc-head" style={{ position: 'relative', zIndex: 6, margin: '64px 0 0 82px' }}>
        {(
          <>
            <div style={{ fontFamily: "'Share Tech Mono', monospace", fontStyle: 'italic', fontSize: 13, letterSpacing: '3px', color: '#ffffff', textTransform: 'uppercase' }}>
              Step 1 of 2 · Faction
            </div>
            <div className="cc-name" style={{ fontFamily: "'Orbitron', sans-serif", fontSize: 40, fontWeight: 900, letterSpacing: '2px', color: '#fff', textShadow: `0 0 24px ${currentTheme.primary}B3, 0 4px 12px rgba(0,0,0,0.8)`, transform: 'skewX(-8deg)', marginTop: 4 }}>
              {currentTheme.name}
            </div>
            <div style={{ fontFamily: "'Share Tech Mono', monospace", fontStyle: 'italic', fontSize: 13, letterSpacing: '3px', color: currentTheme.light, marginTop: 6, fontWeight: 600 }}>
              {currentTheme.tagline}
            </div>
          </>
        )}
      </div>

      {/* 6. Bottom Console Panel */}

      {/* ───────── STEP 1: FACTION CONSOLE ───────── */}
      {step === 1 && (
        <div className="cc-faction" style={{ 
          position: 'absolute', 
          left: 0, 
          right: 0, 
          bottom: 0, 
          zIndex: 7, 
          padding: '24px 20px 24px 82px', 
          background: 'linear-gradient(180deg, transparent, rgba(6,5,6,0.82) 26%, rgba(6,5,6,0.96) 100%)', 
          clipPath: 'polygon(0 14px, 20px 0, 100% 0, 100% 100%, 0 100%)' 
        }}>
          <div className="cc-traits" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {currentTheme.traits.map((trait) => (
              <div key={trait.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 84, fontFamily: "'Orbitron', sans-serif", fontSize: 13, fontWeight: 800, letterSpacing: 0.5, color: '#ffffff' }}>
                  {trait.name}
                </span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {[1, 2, 3, 4, 5].map((starNum) => {
                    const active = starNum <= trait.val
                    return (
                      <span 
                        key={starNum}
                        style={{
                          fontSize: 16,
                          color: active ? '#ffd700' : 'rgba(255,255,255,0.12)',
                          textShadow: active ? '0 0 10px #ffd700, 0 0 5px #ffaa00' : 'none',
                          transition: 'all 0.3s'
                        }}
                      >
                        ★
                      </span>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Confirm Select CTA */}
          <div 
            onClick={() => selectRaceAndNext(focusedRace)}
            style={{ 
              position: 'relative', 
              padding: 16, 
              textAlign: 'center', 
              background: currentTheme.secondary, 
              border: `1px solid ${currentTheme.primary}66`, 
              overflow: 'hidden', 
              fontFamily: "'Orbitron', sans-serif", 
              fontSize: 15, 
              fontWeight: 900, 
              letterSpacing: '3px', 
              color: currentTheme.onSecondary, 
              clipPath: 'polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)',
              cursor: 'pointer',
              boxShadow: `0 0 15px ${currentTheme.primary}40`
            }}
          >
            {/* Gloss shine sweep */}
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: '-70%', width: '50%', background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.65), transparent)', animation: 'energySweep 3.2s linear infinite' }} />
            SELECT {currentTheme.name}
          </div>
        </div>
      )}

    </div>
  )
}
