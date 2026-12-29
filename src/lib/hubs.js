// Single source of truth for faction hub URLs (shared by server.js and src/)
export const FACTION_HUBS = {
  arctron: '/arctron-city.html',
  celestra: '/hud-preview/sanctuary/sanctuary-3d.html',
}

export function hubForFaction(faction, job) {
  const key = String(faction || '').trim().toLowerCase()
  const hub = FACTION_HUBS[key] || null
  // The Sanctuary picks its hero from ?class=
  const cls = String(job || '')
  return hub && key === 'celestra' && /^[a-z]+$/.test(cls) ? `${hub}?class=${cls[0].toUpperCase()}${cls.slice(1)}` : hub
}
