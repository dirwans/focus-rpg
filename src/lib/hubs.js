// Single source of truth for faction hub URLs (shared by server.js and src/)
export const FACTION_HUBS = {
  arctron: '/hud-preview/city-3d/arctron-city-3d.html',
  celestra: '/hud-preview/sanctuary/sanctuary-3d.html',
}

export function hubForFaction(faction, job) {
  const key = String(faction || '').trim().toLowerCase()
  const hub = FACTION_HUBS[key] || null
  // Both 3D towns pick their hero from ?class= (Sanctuary names are capitalised, Arctron ids are not)
  // an old save may hold a lane name (the store starts as 'warrior'): a Celestra warrior is a Sentinel
  const raw = String(job || '').toLowerCase()
  const cls = key === 'celestra' ? { warrior: 'sentinel', ranger: 'pathfinder', mystic: 'arcanist', specialist: 'oracle' }[raw] || raw : raw
  if (!hub || !/^[a-z]+$/.test(cls)) return hub
  return `${hub}?class=${key === 'celestra' ? cls[0].toUpperCase() + cls.slice(1) : cls}`
}
