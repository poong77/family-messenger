import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import useAuthStore from '../store/authStore'
import useSettingsStore from '../store/settingsStore'

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const { login, googleLogin, isLoading, error, clearError } = useAuthStore()
  const { getTheme } = useSettingsStore()
  const theme = getTheme()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearError()
    const ok = await login(identifier, password)
    if (ok) navigate('/')
  }

  const handleGoogleSuccess = async (credentialResponse) => {
    clearError()
    // credentialResponse.credential = Google ID Token (JWT)
    const ok = await googleLogin(credentialResponse.credential)
    if (ok) navigate('/')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 dark:bg-slate-900"
      style={{ background: `linear-gradient(135deg, ${theme.light}, white)` }}>
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-xl p-8 w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">👨‍👩‍👧‍👦</div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">가족 메신저</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">가족과 함께하는 소통 공간</p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl px-4 py-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              아이디 / 이메일 / 전화번호
            </label>
            <input
              type="text"
              value={identifier}
              onChange={e => { setIdentifier(e.target.value); clearError() }}
              required
              autoComplete="username"
              className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 transition-all"
              placeholder="아이디, 이메일, 전화번호 중 하나"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 transition-all"
              placeholder="비밀번호 입력"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full text-white font-semibold rounded-xl py-3 transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: theme.primary }}>
            {isLoading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        {/* 구분선 */}
        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-gray-200 dark:bg-slate-600" />
          <span className="text-xs text-gray-400 dark:text-gray-500">또는</span>
          <div className="flex-1 h-px bg-gray-200 dark:bg-slate-600" />
        </div>

        {/* Google 공식 버튼 — redirect URI 불필요, JS origin만 필요 */}
        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {}}
            text="signin_with"
            shape="rectangular"
            width="320"
            locale="ko"
          />
        </div>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
          계정이 없으신가요?{' '}
          <Link to="/register" className="font-medium hover:underline" style={{ color: theme.primary }}>회원가입</Link>
        </p>
      </div>
    </div>
  )
}
