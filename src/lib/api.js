import { useGameStore } from '../store/gameStore'

// Client ID unik per device/tab — biar SSE ga echo balik ke pengirim
let clientId = localStorage.getItem('focus-rpg-client-id')
if (!clientId) {
  clientId = Math.random().toString(36).slice(2) + Date.now().toString(36)
  localStorage.setItem('focus-rpg-client-id', clientId)
}
export const CLIENT_ID = clientId

const TOKEN_KEY = 'focus-rpg-token'
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

const API_BASE = import.meta.env.VITE_API_URL || ''

// Warn (without blocking) if a locally served page is built pointing at a live remote API
if (typeof window !== 'undefined' && API_BASE) {
  const isLocalPage = /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname)
  const isLiveApi = /nip\.io/i.test(API_BASE) || (/^https?:\/\//i.test(API_BASE) && !/\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(API_BASE))
  if (isLocalPage && isLiveApi) {
    console.warn(
      '%c⚠ LOCAL PAGE -> LIVE API %c ' + API_BASE,
      'background:#b91c1c;color:#fff;font-weight:900;padding:2px 6px;border-radius:3px',
      'color:#fca5a5;font-weight:700'
    )
    const showBanner = () => {
      if (document.getElementById('local-live-api-banner')) return
      const el = document.createElement('div')
      el.id = 'local-live-api-banner'
      el.textContent = `LOCAL PAGE -> LIVE API (${API_BASE})`
      el.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99999;background:#b91c1c;color:#fff;font:700 11px/1.3 system-ui,sans-serif;padding:5px 10px;border-radius:6px;border:1px solid #fecaca;box-shadow:0 4px 14px rgba(0,0,0,.45);pointer-events:none;opacity:.92'
      document.body.appendChild(el)
    }
    if (document.body) showBanner()
    else window.addEventListener('DOMContentLoaded', showBanner, { once: true })
  }
}

async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json', 'X-Client-Id': CLIENT_ID }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API_BASE}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

export const apiRegister = (username, password) => api('/register', { method: 'POST', body: { username, password } })
export const apiLogin    = (username, password) => api('/login',    { method: 'POST', body: { username, password } })
export const apiGoogleAuth = (credential) => api('/auth/google',  { method: 'POST', body: { credential } })
export const apiMe       = () => api('/me')
export const apiLogout   = () => api('/logout', { method: 'POST' })
export const apiCreateChar = (payload) => api('/chars', { method: 'POST', body: payload })
export const apiSelectChar = (charId) => api(`/chars/${encodeURIComponent(charId)}/select`, { method: 'POST' })
export const apiLoadSave = () => api('/save').then((d) => {
  if (d.winnerRace) {
    try {
      useGameStore.getState().setWinnerRace(d.winnerRace)
      if (d.runnerUpRace) useGameStore.getState().setRunnerUpRace(d.runnerUpRace)
      if (d.lastPlaceRace) useGameStore.getState().setLastPlaceRace(d.lastPlaceRace)
    } catch (e) {}
  }
  return d.game_state
})
export const apiSyncSave = (gameState) => api('/save', { method: 'POST', body: { game_state: gameState } }).then((d) => {
  if (d.winnerRace) {
    try {
      useGameStore.getState().setWinnerRace(d.winnerRace)
      if (d.runnerUpRace) useGameStore.getState().setRunnerUpRace(d.runnerUpRace)
      if (d.lastPlaceRace) useGameStore.getState().setLastPlaceRace(d.lastPlaceRace)
    } catch (e) {}
  }
  return d
})

export const apiGetMarket = () => api('/market')
export const apiSellMarket = (item, price) => api('/market/sell', { method: 'POST', body: { item, price } })
export const apiBuyMarket = (marketId) => api('/market/buy', { method: 'POST', body: { marketId } })
export const apiCancelMarket = (marketId) => api('/market/cancel', { method: 'POST', body: { marketId } })
export const apiClaimMail = (mailId) => api('/mailbox/claim', { method: 'POST', body: { mailId } })

export const apiPvpTargets = () => api('/pvp/targets')
export const apiPvpBattle = (target) => api('/pvp/battle', { method: 'POST', body: { target } })
export const apiPvpWar = () => api('/pvp/war')

export const apiChipWar = () => api('/chip-war')
export const apiChipWarAttack = (towerId, attackPower) =>
  api('/chip-war/attack', { method: 'POST', body: { towerId, attackPower } })

export const apiGetArchon = () => api('/archon')
export const apiVoteArchon = (candidate) => api('/archon/vote', { method: 'POST', body: { candidate } })
export const apiForceEndArchon = () => api('/archon/force-end', { method: 'POST' })
export const apiGetLeaderboard = () => api('/leaderboard')


