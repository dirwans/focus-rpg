// Single source of truth for faction hub URLs (shared by server.js and src/)
export const FACTION_HUBS = {
  arctron: '/hud-preview/city-3d/arctron-city-3d.html',
  celestra: '/hud-preview/sanctuary/sanctuary-3d.html',
}

export function hubForFaction(faction) {
  const key = String(faction || '').trim().toLowerCase()
  return FACTION_HUBS[key] || null
}
