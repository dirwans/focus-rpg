import { create } from 'zustand'
import { apiRegister, apiLogin, apiMe, apiLogout, apiGoogleAuth, setToken, clearToken, getToken } from '../lib/api'

const clearStaleSessionState = () => {
  localStorage.removeItem('focus-rpg-save')
}

export const useAuthStore = create((set) => ({
  user: null,      // { username, faction }
  loading: true,
  error: null,

  init: async () => {
    if (!getToken()) { set({ user: null, loading: false }); return }
    try {
      const { username, faction } = await apiMe()
      set({ user: { username, faction: faction ?? null }, loading: false })
    } catch {
      clearToken()
      clearStaleSessionState()
      set({ user: null, loading: false })
    }
  },

  refreshMe: async () => {
    if (!getToken()) return null
    try {
      const { username, faction } = await apiMe()
      const next = { username, faction: faction ?? null }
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
      const me = await apiMe().catch(() => ({ username: u, faction: null }))
      set({ user: { username: me.username || u, faction: me.faction ?? null }, loading: false })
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
      const me = await apiMe().catch(() => ({ username: u, faction: null }))
      set({ user: { username: me.username || u, faction: me.faction ?? null }, loading: false })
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
      const me = await apiMe().catch(() => ({ username, faction: null }))
      set({ user: { username: me.username || username, faction: me.faction ?? null }, loading: false })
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
