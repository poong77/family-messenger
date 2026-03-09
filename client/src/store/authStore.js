import { create } from 'zustand'
import api from '../services/api'

const useAuthStore = create((set) => ({
  user: null,
  token: localStorage.getItem('token') || null,
  isLoading: false,
  error: null,

  // 통합 로그인 (이메일/아이디/전화번호/uid)
  login: async (identifier, password) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.post('/auth/login', { identifier, password })
      const { token, user } = res.data
      localStorage.setItem('token', token)
      set({ token, user, isLoading: false })
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || '로그인 실패', isLoading: false })
      return false
    }
  },

  // Google 로그인 — credential은 Google ID Token (JWT)
  googleLogin: async (credential) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.post('/auth/google', { credential })
      const { token, user } = res.data
      localStorage.setItem('token', token)
      set({ token, user, isLoading: false })
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || 'Google 로그인 실패', isLoading: false })
      return false
    }
  },

  register: async (fields) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.post('/auth/register', fields)
      const { token, user } = res.data
      localStorage.setItem('token', token)
      set({ token, user, isLoading: false })
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || '회원가입 실패', isLoading: false })
      return false
    }
  },

  fetchMe: async () => {
    try {
      const res = await api.get('/auth/me')
      set({ user: res.data.user })
    } catch {
      set({ user: null, token: null })
      localStorage.removeItem('token')
    }
  },

  updateProfile: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.put('/auth/profile', data)
      set({ user: res.data.user, isLoading: false })
      return true
    } catch (err) {
      set({ error: err.response?.data?.error || '프로필 수정 실패', isLoading: false })
      return false
    }
  },

  logout: () => {
    localStorage.removeItem('token')
    set({ user: null, token: null })
  },

  clearError: () => set({ error: null }),
}))

export default useAuthStore
