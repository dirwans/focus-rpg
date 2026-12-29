import { useEffect, useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { apiSelectChar } from '../lib/api'
import { hubForFaction } from '../lib/hubs'
import { PilotSprite } from './PilotSprites'
import jobs from '../data/jobs.json'
import '../styles/faction-ui.css'

const MAX_SLOTS = 4

// Exact faction themes matching CharacterCreate.jsx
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
    logo: '/assets/arctron/arctron_logo.png',
    logoClass: 'arctron-logo-img',
    wrapClass: 'arctron-logo-wrap',
    floatAnim: 'arctronLogoFloat 6s ease-in-out infinite',
    tagline: 'STEEL BODY. UNBREAKABLE WILL.',
    traits: [
      { name: 'ATTACK', val: 5 },
      { name: 'DEFENSE', val: 5 },
      { name: 'HEALTH', val: 5 },
      { name: 'EVASION', val: 1 },
      { name: 'FORCE', val: 0 },
    ],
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
    logo: '/assets/bionex/bionex_logo.png',
    logoClass: 'bionex-logo-img',
    wrapClass: 'bionex-logo-wrap',
    floatAnim: 'bionexLogoFloat 6s ease-in-out infinite',
    tagline: 'ENGINEERED FOR VICTORY.',
    traits: [
      { name: 'ATTACK', val: 3 },
      { name: 'DEFENSE', val: 4 },
      { name: 'HEALTH', val: 4 },
      { name: 'EVASION', val: 3 },
      { name: 'FORCE', val: 3 },
    ],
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
    logo: '/assets/celestra/celestra_logo.png',
    logoClass: 'celestra-logo-img',
    wrapClass: 'celestra-logo-wrap',
    floatAnim: 'celestraLogoFloat 6s ease-in-out infinite',
    tagline: 'MAGIC BENDS TO THOSE WHO DARE.',
    traits: [
      { name: 'ATTACK', val: 4 },
      { name: 'DEFENSE', val: 2 },
      { name: 'HEALTH', val: 2 },
      { name: 'EVASION', val: 5 },
      { name: 'FORCE', val: 5 },
    ],
  },
}

const THEME_KEYS = ['arctron', 'bionex', 'celestra']

function getClassBaseName(jobId) {
  if (jobId === 'warrior' || jobId === 'sentinel') return 'WARRIOR'
  if (jobId === 'guardian') return 'GUARDIAN'
  if (jobId === 'ranger' || jobId === 'marksman' || jobId === 'pathfinder') return 'RANGER'
  if (jobId === 'technician' || jobId === 'engineer') return 'ENGINEER'
  if (jobId === 'psion' || jobId === 'arcanist') return 'MAGE'
  if (jobId === 'oracle') return 'SUMMONER'
  return 'PILOT'
}

function getJobName(race, jobId) {
  if (!jobId) return 'Pilot'
  const r = String(race || '').toLowerCase()
  const tiers = jobs[r]
  if (tiers) {
    for (const key of ['tier1', 'tier2', 'tier3', 'tier4']) {
      const found = tiers[key]?.find((j) => j.id === jobId)
      if (found?.name) return found.name
    }
  }
  return String(jobId)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatClassAndJob(race, jobId) {
  const base = getClassBaseName(jobId)
  const job = getJobName(race, jobId)
  if (!job || job.toUpperCase() === base) return base
  return `${base} · ${job}`
}

function getCharGender(char) {
  if (char?.gender) return char.gender
  return String(char?.race || '').toLowerCase() === 'celestra' ? 'female' : 'male'
}

function formatLastPlayed(iso) {
  if (!iso) return 'Never'
  const ts = Date.parse(iso)
  if (!Number.isFinite(ts)) return 'Unknown'
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 30) return `${diffDay}d ago`
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function CharacterSelect({ onCreateNew, onSelectLocal }) {
  const { user, signOut } = useAuthStore()
  const characters = Array.isArray(user?.characters) ? user.characters : []
  const lastCharId = user?.activeCharId || characters[0]?.id || null

  const [selectedId, setSelectedId] = useState(lastCharId)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  // Keep selectedId valid if characters list updates
  useEffect(() => {
    if (!characters.length) {
      setSelectedId(null)
      return
    }
    if (!selectedId || !characters.some((c) => c.id === selectedId)) {
      setSelectedId(lastCharId)
    }
  }, [characters, lastCharId, selectedId])

  const selectedChar = characters.find((c) => c.id === selectedId) || characters[0] || null
  const activeRace = String(selectedChar?.race || 'arctron').toLowerCase()
  const theme = FACTION_THEMES[activeRace] || FACTION_THEMES.arctron

  // Always render 4 slots (filled characters + "+ Create New" placeholders)
  const slots = Array.from({ length: MAX_SLOTS }, (_, idx) => characters[idx] || null)

  const handleEnter = async () => {
    if (!selectedChar || busy) return
    setErr('')
    setBusy(true)
    try {
      const res = await apiSelectChar(selectedChar.id)
      localStorage.removeItem('focus-rpg-save')
      const targetHub = res.hubUrl || hubForFaction(res.faction || selectedChar.race)
      if (targetHub) {
        window.location.replace(targetHub)
        return
      }
      await onSelectLocal?.(res)
      setBusy(false)
    } catch (e) {
      setErr(e?.message || 'Failed to enter world.')
      setBusy(false)
    }
  }

  return (
    <div className="cs-root">
      <style>{`
        .cs-root {
          position: relative;
          width: 100%;
          height: 100dvh;
          overflow: hidden;
          color: #eef3fb;
          font-family: 'Saira', 'Rajdhani', sans-serif;
          user-select: none;
          background: #07061a;
        }

        /* Layered faction backgrounds for smooth 300ms cross-fade */
        .cs-bg-layer {
          position: absolute;
          inset: 0;
          opacity: 0;
          transition: opacity 300ms ease;
          pointer-events: none;
          z-index: 0;
        }
        .cs-bg-layer.is-active {
          opacity: 1;
        }
        .cs-bg-vignette {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 52% 38%, transparent 28%, rgba(6, 5, 6, 0.78) 100%);
          pointer-events: none;
          z-index: 1;
        }
        .cs-glow-orb {
          position: absolute;
          left: 50%;
          top: 42%;
          width: min(520px, 60vw);
          height: min(520px, 60vh);
          transform: translate(-50%, -50%);
          filter: blur(40px);
          animation: glowPulse 3.6s ease-in-out infinite;
          transition: background 300ms ease;
          pointer-events: none;
          z-index: 1;
        }

        /* Grid layout: desktop default (left 4-slot rail | center full-body stage | right stats + ENTER WORLD) */
        .cs-shell {
          position: relative;
          z-index: 5;
          width: 100%;
          height: 100%;
          display: grid;
          grid-template-rows: auto minmax(0, 1fr);
          grid-template-columns: minmax(250px, 290px) minmax(0, 1fr) minmax(260px, 310px);
          grid-template-areas:
            "head  head   head"
            "slots stage  info";
          gap: 12px 24px;
          padding: 18px 28px 22px;
        }

        /* Header */
        .cs-head {
          grid-area: head;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          min-width: 0;
        }
        .cs-head-right {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-shrink: 0;
        }
        .cs-account {
          font-family: 'Share Tech Mono', monospace;
          font-size: 15px;
          letter-spacing: 1px;
          color: #dde5f4;
          white-space: nowrap;
        }
        .cs-logout {
          padding: 8px 16px;
          background: rgba(8, 22, 36, 0.6);
          border: 1px solid var(--cs-primary-50);
          color: var(--cs-light);
          font-family: 'Orbitron', sans-serif;
          font-size: 15px;
          font-weight: 800;
          letter-spacing: 1px;
          clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);
          cursor: pointer;
          white-space: nowrap;
          transition: border-color 0.2s, background 0.2s;
        }
        .cs-logout:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: var(--cs-primary);
        }

        /* Slot list (left vertical rail on desktop) */
        .cs-slots {
          grid-area: slots;
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-height: 0;
          justify-content: center;
        }
        .cs-slot {
          position: relative;
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
          max-height: 122px;
          min-height: 76px;
          width: 100%;
          padding: 10px 14px;
          text-align: left;
          background: rgba(8, 12, 22, 0.62);
          border: 1px solid rgba(255, 255, 255, 0.14);
          clip-path: polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px);
          color: #eef3fb;
          cursor: pointer;
          transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease, transform 0.16s ease;
          overflow: hidden;
          min-width: 0;
        }
        .cs-slot:hover {
          border-color: var(--slot-accent, rgba(255,255,255,0.45));
          background: rgba(18, 22, 36, 0.78);
        }
        .cs-slot.is-selected {
          background: var(--slot-tint);
          border: 1.5px solid var(--slot-accent);
          box-shadow: 0 0 22px var(--slot-glow), inset 0 0 18px var(--slot-tint);
          transform: translateX(4px);
        }
        .cs-slot-bar {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 4px;
          background: var(--slot-accent);
          opacity: 0.45;
        }
        .cs-slot.is-selected .cs-slot-bar {
          opacity: 1;
          box-shadow: 0 0 12px var(--slot-accent);
        }
        .cs-slot-avatar-wrap {
          position: relative;
          width: 62px;
          height: 62px;
          flex-shrink: 0;
        }
        .cs-slot-avatar {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          overflow: hidden;
          background: radial-gradient(circle at 50% 35%, var(--slot-tint), rgba(6, 5, 10, 0.92));
          border: 1.5px solid var(--slot-accent);
          display: flex;
          align-items: flex-start;
          justify-content: center;
        }
        .cs-slot-avatar img {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          object-position: 50% 6% !important;
          transform: scale(1.45);
          transform-origin: 50% 8%;
        }
        .cs-slot-emblem {
          position: absolute;
          right: -2px;
          bottom: -2px;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: rgba(6, 8, 16, 0.92);
          border: 1px solid var(--slot-accent);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 3px;
          z-index: 3;
        }
        .cs-slot-emblem img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
        .cs-slot-body {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .cs-slot-name-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          min-width: 0;
        }
        .cs-slot-name {
          font-family: 'Orbitron', sans-serif;
          font-size: 16px;
          font-weight: 800;
          color: #ffffff;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .cs-slot-last {
          font-family: 'Share Tech Mono', monospace;
          font-size: 15px;
          line-height: 1;
          color: #ffd700;
          flex-shrink: 0;
        }
        .cs-slot-meta {
          font-family: 'Share Tech Mono', monospace;
          font-size: 15px;
          color: #c7d4ea;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .cs-slot-lv {
          color: #ffd76a;
          font-weight: 700;
        }
        .cs-slot-empty {
          justify-content: center;
          align-items: center;
          border: 1.5px dashed rgba(255, 255, 255, 0.25);
          background: rgba(10, 14, 24, 0.36);
          color: #cdd8ec;
        }
        .cs-slot-empty:hover {
          border-color: var(--cs-primary);
          color: #ffffff;
          background: rgba(255, 255, 255, 0.06);
        }
        .cs-slot-plus {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 1.5px solid rgba(255, 255, 255, 0.38);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Orbitron', sans-serif;
          font-size: 22px;
          font-weight: 700;
          line-height: 1;
          flex-shrink: 0;
        }
        .cs-slot-empty-label {
          font-family: 'Orbitron', sans-serif;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.5px;
          white-space: nowrap;
        }

        /* Center Stage: big semi-transparent star emblem + full-body hero (~70% height) + name/class/Lv below */
        .cs-stage {
          grid-area: stage;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          min-width: 0;
          min-height: 0;
          padding-bottom: 6px;
        }
        .cs-stage-emblem-bg {
          position: absolute;
          left: 50%;
          top: 44%;
          width: min(440px, 68%);
          height: min(440px, 76%);
          transform: translate(-50%, -50%);
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0.24;
          pointer-events: none;
          z-index: 1;
        }
        .cs-stage-emblem-bg img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
        .cs-stage-hero-wrap {
          position: relative;
          z-index: 2;
          flex: 1;
          width: 100%;
          min-height: 0;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: 4px;
        }
        .cs-stage-hero {
          position: relative;
          height: 100%;
          max-height: 70vh;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          animation: csHeroBob 6s ease-in-out infinite;
        }
        @keyframes csHeroBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }
        .cs-stage-hero img {
          height: 100%;
          max-height: 70vh;
          width: auto;
          max-width: 100%;
          object-fit: contain;
          display: block;
        }
        .cs-stage-pedestal {
          position: absolute;
          bottom: 4px;
          left: 50%;
          transform: translateX(-50%);
          width: min(290px, 62%);
          height: 26px;
          border-radius: 50%;
          filter: blur(8px);
          z-index: 1;
          pointer-events: none;
        }
        .cs-stage-caption {
          position: relative;
          z-index: 3;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 4px;
          padding: 4px 12px 0;
          max-width: 100%;
        }
        .cs-stage-faction-line {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .cs-stage-faction-logo {
          width: 24px;
          height: 24px;
          object-fit: contain;
        }
        .cs-stage-name {
          font-size: 40px;
          transform-origin: center;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 100%;
        }
        .cs-stage-sub {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 8px 14px;
          font-family: 'Share Tech Mono', monospace;
          font-size: 15px;
          color: #dde5f4;
        }
        .cs-stage-lv {
          color: #ffd76a;
          font-weight: 700;
        }

        /* Right Info Column: tagline + 5-row star stats + ENTER WORLD bar */
        .cs-info {
          grid-area: info;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          gap: 20px;
          min-width: 0;
          min-height: 0;
          padding: 12px 0 6px;
        }
        .cs-info-card {
          background: rgba(6, 5, 12, 0.56);
          border: 1px solid var(--cs-primary-35);
          clip-path: polygon(0 14px, 16px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%);
          padding: 18px 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .cs-err {
          padding: 8px 12px;
          background: rgba(185, 28, 28, 0.32);
          border: 1px solid rgba(252, 165, 165, 0.55);
          color: #fee2e2;
          font-size: 15px;
          font-weight: 600;
        }
        .cs-cta-wrap {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        /* ── Tablet / Compact Laptop Landscape (e.g. 1024x768, 1024x540) ── */
        @media (max-width: 1120px), (max-height: 620px) {
          .cs-shell {
            grid-template-columns: minmax(210px, 240px) minmax(0, 1fr) minmax(240px, 270px);
            gap: 8px 16px;
            padding: 12px 18px 14px;
          }
          .cs-logout {
            padding: 6px 12px;
          }
          .cs-slots {
            gap: 8px;
          }
          .cs-slot {
            min-height: 62px;
            padding: 6px 10px;
            gap: 10px;
          }
          .cs-slot-avatar-wrap {
            width: 48px;
            height: 48px;
          }
          .cs-slot-emblem {
            width: 20px;
            height: 20px;
            padding: 2px;
          }
          .cs-slot-name {
            font-size: 15px;
          }
          .cs-slot-plus {
            width: 34px;
            height: 34px;
            font-size: 20px;
          }
          .cs-stage-hero,
          .cs-stage-hero img {
            max-height: 66vh;
          }
          .cs-stage-name {
            font-size: 28px;
          }
          .cs-info {
            gap: 12px;
            padding: 4px 0;
          }
          .cs-info-card {
            padding: 12px 14px;
            gap: 10px;
          }
          .fui-traits {
            gap: 5px;
          }
          .fui-trait-name {
            width: 88px;
          }
          .fui-cta-btn {
            padding: 12px 16px;
            font-size: 15px;
          }
        }

        /* ── Phone Landscape (e.g. 915x412, 844x390, 667x375) ── */
        @media (max-height: 480px) {
          .cs-shell {
            grid-template-columns: minmax(190px, 212px) minmax(0, 1fr) minmax(208px, 228px);
            gap: 4px 12px;
            padding: 8px 14px 10px;
          }
          .cs-account {
            display: none;
          }
          .cs-kicker {
            letter-spacing: 2px;
          }
          .cs-logout {
            padding: 5px 12px;
          }
          .cs-slots {
            gap: 6px;
            justify-content: stretch;
          }
          .cs-slot {
            min-height: 0;
            max-height: none;
            padding: 5px 8px;
            gap: 8px;
            clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);
          }
          .cs-slot-avatar-wrap {
            width: 44px;
            height: 44px;
          }
          .cs-slot-emblem {
            width: 18px;
            height: 18px;
            padding: 2px;
          }
          .cs-slot-name {
            font-size: 15px;
          }
          .cs-slot-last {
            display: none;
          }
          .cs-slot-meta {
            font-size: 15px;
          }
          .cs-slot-plus {
            width: 30px;
            height: 30px;
            font-size: 18px;
          }
          .cs-slot-empty-label {
            font-size: 15px;
          }
          .cs-stage {
            padding-bottom: 0;
          }
          .cs-stage-emblem-bg {
            width: 240px;
            height: 240px;
            top: 40%;
          }
          .cs-stage-hero,
          .cs-stage-hero img {
            max-height: 62vh;
          }
          .cs-stage-caption {
            gap: 1px;
            padding: 2px 6px 0;
          }
          .cs-stage-faction-logo {
            width: 18px;
            height: 18px;
          }
          .cs-stage-name {
            font-size: 24px;
          }
          .cs-stage-sub {
            gap: 4px 10px;
          }
          .cs-info {
            gap: 8px;
            padding: 0;
            justify-content: flex-end;
          }
          .cs-info-card {
            padding: 9px 10px;
            gap: 6px;
          }
          .cs-info-tagline {
            display: none;
          }
          .fui-traits {
            gap: 4px;
          }
          .fui-trait-row {
            gap: 4px;
            justify-content: space-between;
          }
          .fui-trait-name {
            width: auto;
            font-size: 15px;
            letter-spacing: 0;
          }
          .fui-trait-stars {
            gap: 1px;
          }
          .fui-star {
            font-size: 15px;
          }
          .fui-cta-btn {
            padding: 11px 12px;
            font-size: 15px;
            letter-spacing: 2px;
          }
        }
      `}</style>

      {/* Cross-fading faction backgrounds (300ms transition) */}
      {THEME_KEYS.map((key) => (
        <div
          key={key}
          className={`cs-bg-layer${activeRace === key ? ' is-active' : ''}`}
          style={{ background: FACTION_THEMES[key].bg }}
        />
      ))}

      <div className="cs-bg-vignette" />
      <div
        className="cs-glow-orb"
        style={{ background: `radial-gradient(circle, ${theme.primary}59, transparent 70%)` }}
      />

      {/* Ambient embers matching CharacterCreate.jsx */}
      <div
        className="fui-particle"
        style={{ right: '14%', top: '62%', background: theme.particle, boxShadow: `0 0 6px ${theme.particle}`, animation: 'emberRise 4.2s ease-in infinite', zIndex: 2 }}
      />
      <div
        className="fui-particle"
        style={{ right: '34%', top: '54%', background: theme.particle, boxShadow: `0 0 6px ${theme.particle}`, animation: 'emberRise 3.4s ease-in infinite 0.8s', zIndex: 2 }}
      />
      <div
        className="fui-particle"
        style={{ left: '28%', top: '22%', background: theme.particle, opacity: 0.7, animation: 'twinkle 2.6s ease-in-out infinite', zIndex: 2 }}
      />

      <div
        className="cs-shell"
        style={{
          '--cs-primary': theme.primary,
          '--cs-primary-50': `${theme.primary}66`,
          '--cs-primary-35': `${theme.primary}52`,
          '--cs-light': theme.light,
        }}
      >
        {/* Header */}
        <header className="cs-head">
          <div className="fui-kicker cs-kicker">
            SELECT CHARACTER {characters.length}/{MAX_SLOTS}
          </div>
          <div className="cs-head-right">
            <span className="cs-account">{user?.username || ''}</span>
            <button type="button" className="cs-logout" onClick={signOut}>
              Log out
            </button>
          </div>
        </header>

        {/* 4 Slot List */}
        <aside className="cs-slots" aria-label="Character slots">
          {slots.map((char, idx) => {
            if (!char) {
              return (
                <button
                  key={`empty-${idx}`}
                  type="button"
                  className="cs-slot cs-slot-empty"
                  disabled={busy}
                  onClick={onCreateNew}
                  aria-label={`Create New Character slot ${idx + 1}`}
                >
                  <span className="cs-slot-plus">+</span>
                  <span className="cs-slot-empty-label">Create New</span>
                </button>
              )
            }

            const raceKey = String(char.race || 'arctron').toLowerCase()
            const sTheme = FACTION_THEMES[raceKey] || FACTION_THEMES.arctron
            const isSelected = selectedChar?.id === char.id
            const isLast = lastCharId === char.id
            const gender = getCharGender(char)

            return (
              <button
                key={char.id}
                type="button"
                className={`cs-slot${isSelected ? ' is-selected' : ''}`}
                disabled={busy}
                onClick={() => setSelectedId(char.id)}
                style={{
                  '--slot-accent': sTheme.primary,
                  '--slot-glow': `${sTheme.primary}55`,
                  '--slot-tint': `${sTheme.primary}22`,
                }}
                aria-pressed={isSelected}
                aria-label={`${char.name}, Level ${char.level || 1} ${getJobName(raceKey, char.class)}`}
              >
                <span className="cs-slot-bar" />
                <div className="cs-slot-avatar-wrap">
                  <div className="cs-slot-avatar">
                    <PilotSprite
                      race={raceKey}
                      job={char.class}
                      gender={gender}
                      fill={false}
                      showGears={false}
                      width="100%"
                      height="100%"
                    />
                  </div>
                  <span className="cs-slot-emblem">
                    <img src={sTheme.logo} alt={sTheme.name} className={sTheme.logoClass} />
                  </span>
                </div>
                <div className="cs-slot-body">
                  <div className="cs-slot-name-row">
                    <span className="cs-slot-name">{char.name || 'Unnamed'}</span>
                    {isLast && <span className="cs-slot-last">LAST</span>}
                  </div>
                  <div className="cs-slot-meta">
                    <span className="cs-slot-lv">Lv.{char.level || 1}</span> · {getJobName(raceKey, char.class)}
                  </div>
                </div>
              </button>
            )
          })}
        </aside>

        {/* Center Full-Body Stage */}
        <main className="cs-stage">
          {/* Large semi-transparent star faction emblem behind character */}
          <div className="cs-stage-emblem-bg">
            <div className={theme.wrapClass} style={{ width: '100%', height: '100%', animation: theme.floatAnim }}>
              <img src={theme.logo} alt="" className={theme.logoClass} />
            </div>
          </div>

          {selectedChar && (
            <>
              <div className="cs-stage-hero-wrap">
                <div className="cs-stage-hero">
                  <PilotSprite
                    key={`${selectedChar.id}-${selectedChar.race}-${selectedChar.class}`}
                    race={activeRace}
                    job={selectedChar.class}
                    gender={getCharGender(selectedChar)}
                    showGears={false}
                    height="100%"
                    width="auto"
                  />
                </div>
                <div
                  className="cs-stage-pedestal"
                  style={{ background: `radial-gradient(ellipse at center, ${theme.primary}88 0%, transparent 72%)` }}
                />
              </div>

              <div className="cs-stage-caption">
                <div className="cs-stage-faction-line">
                  <img src={theme.logo} alt={theme.name} className={`cs-stage-faction-logo ${theme.logoClass}`} />
                  <span className="fui-kicker" style={{ color: theme.light }}>{theme.name}</span>
                </div>
                <h1
                  className="fui-faction-title cs-stage-name"
                  style={{ textShadow: `0 0 24px ${theme.primary}B3, 0 4px 12px rgba(0,0,0,0.8)` }}
                >
                  {selectedChar.name || 'Unnamed'}
                </h1>
                <div className="cs-stage-sub">
                  <span>{formatClassAndJob(activeRace, selectedChar.class)}</span>
                  <span className="cs-stage-lv">Lv. {selectedChar.level || 1}</span>
                  <span>{formatLastPlayed(selectedChar.lastPlayedAt)}</span>
                </div>
              </div>
            </>
          )}
        </main>

        {/* Right Info Panel (or compact row on portrait): Tagline + Star Stats + ENTER WORLD */}
        <section className="cs-info">
          <div className="cs-info-card">
            <div className="fui-tagline cs-info-tagline" style={{ color: theme.light }}>
              {theme.tagline}
            </div>
            <div className="fui-traits">
              {theme.traits.map((trait) => (
                <div key={trait.name} className="fui-trait-row">
                  <span className="fui-trait-name">{trait.name}</span>
                  <div className="fui-trait-stars" aria-label={`${trait.name} ${trait.val} of 5`}>
                    {[1, 2, 3, 4, 5].map((starNum) => (
                      <span
                        key={starNum}
                        className={`fui-star${starNum <= trait.val ? ' is-active' : ''}`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="cs-cta-wrap">
            {err && <div className="cs-err">{err}</div>}
            <button
              type="button"
              className="fui-cta-btn"
              disabled={!selectedChar || busy}
              onClick={handleEnter}
              style={{
                background: theme.secondary,
                border: `1px solid ${theme.primary}66`,
                color: theme.onSecondary,
                boxShadow: `0 0 15px ${theme.primary}40`,
              }}
            >
              <span className="fui-cta-sweep" />
              {busy ? 'ENTERING...' : 'ENTER WORLD'}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
