import { create } from 'zustand'
import { apiRegister, apiLogin, apiMe, apiLogout, apiGoogleAuth, setToken, clearToken, getToken } from '../lib/api'

const clearStaleSessionState = () => {
  localStorage.removeItem('focus-rpg-save')
}

const normalizeMe = (me, fallbackUsername = null) => ({
  username: me?.username || fallbackUsername,
  faction: me?.faction ?? null,
  characters: Array.isArray(me?.characters) ? me.characters : [],
  activeCharId: me?.activeCharId ?? null,
})

export const useAuthStore = create((set) => ({
  user: null,      // { username, faction, characters, activeCharId }
  loading: true,
  error: null,

  init: async () => {
    if (!getToken()) { set({ user: null, loading: false }); return }
    try {
      const me = await apiMe()
      set({ user: normalizeMe(me), loading: false })
    } catch {
      clearToken()
      clearStaleSessionState()
      set({ user: null, loading: false })
    }
  },

  refreshMe: async () => {
    if (!getToken()) return null
    try {
      const me = await apiMe()
      const next = normalizeMe(me)
      set({ user: next })
      return next
    } catch {
      return null
    }
  },

  signUp: async (username, password) => {
    set({ error: null, loading: true })
    try {
      clearStaleSessionState()
      const { token, username: u } = await apiRegister(username, password)
      setToken(token)
      const me = await apiMe().catch(() => ({ username: u, faction: null, characters: [], activeCharId: null }))
      set({ user: normalizeMe(me, u), loading: false })
      return true
    } catch (e) {
      set({ error: e.message, loading: false })
      return false
    }
  },

  signIn: async (username, password) => {
    set({ error: null, loading: true })
    try {
      clearStaleSessionState()
      const { token, username: u } = await apiLogin(username, password)
      setToken(token)
      const me = await apiMe().catch(() => ({ username: u, faction: null, characters: [], activeCharId: null }))
      set({ user: normalizeMe(me, u), loading: false })
      return true
    } catch (e) {
      set({ error: e.message, loading: false })
      return false
    }
  },

  signInWithGoogle: async (credential) => {
    set({ error: null, loading: true })
    try {
      clearStaleSessionState()
      const { token, username } = await apiGoogleAuth(credential)
      setToken(token)
      const me = await apiMe().catch(() => ({ username, faction: null, characters: [], activeCharId: null }))
      set({ user: normalizeMe(me, username), loading: false })
      return true
    } catch (e) {
      set({ error: e.message, loading: false })
      return false
    }
  },

  signOut: async () => {
    try { await apiLogout() } catch (err) { console.warn('[authStore] logout request fail:', err) }
    clearToken()
    clearStaleSessionState()
    set({ user: null })
  },

  clearError: () => set({ error: null }),
}))
