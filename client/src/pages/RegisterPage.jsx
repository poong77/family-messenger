import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import useAuthStore from '../store/authStore'
import useSettingsStore from '../store/settingsStore'
import { ChevronDown, ChevronUp } from 'lucide-react'

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showOptional, setShowOptional] = useState(false)
  const [searchParams] = useSearchParams()
  const inviteToken = searchParams.get('invite')

  const { register, googleLogin, isLoading, error, clearError } = useAuthStore()
  const { getTheme } = useSettingsStore()
  const theme = getTheme()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearError()
    if (password !== confirm) return alert('비밀번호가 일치하지 않습니다')
    if (!email && !username && !phone) return alert('이메일, 아이디, 전화번호 중 하나를 입력해주세요')
    const ok = await register({
      name,
      email: email || undefined,
      username: username || undefined,
      phone: phone || undefined,
      password,
      inviteToken,
    })
    if (ok) navigate('/')
  }

  const handleGoogleSuccess = async (credentialResponse) => {
    clearError()
    const ok = await googleLogin(credentialResponse.credential)
    if (ok) navigate('/')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 dark:bg-slate-900"
      style={{ background: `linear-gradient(135deg, ${theme.light}, white)` }}>
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-xl p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">👨‍👩‍👧‍👦</div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">회원가입</h1>
          {inviteToken && (
            <div className="mt-2 text-xs px-3 py-1.5 rounded-full text-white inline-block"
              style={{ background: theme.primary }}>
              🎉 초대 링크로 가입
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl px-4 py-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              이름 <span className="text-red-400">*</span>
            </label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} required
              className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
              placeholder="홍길동" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">이메일</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
              placeholder="example@gmail.com" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              비밀번호 <span className="text-red-400">*</span>
            </label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              required minLength={4}
              className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
              placeholder="4자 이상" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              비밀번호 확인 <span className="text-red-400">*</span>
            </label>
            <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required
              className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 dark:bg-slate-700 dark:text-gray-100 ${
                confirm && confirm !== password
                  ? 'border-red-300 dark:border-red-600'
                  : 'border-gray-200 dark:border-slate-600'
              }`}
              placeholder="비밀번호 재입력" />
            {confirm && confirm !== password && (
              <p className="text-xs text-red-500 mt-1">비밀번호가 일치하지 않습니다</p>
            )}
          </div>

          {/* 선택 항목 */}
          <button type="button" onClick={() => setShowOptional(v => !v)}
            className="w-full flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 py-1 transition-colors">
            <span>아이디 / 전화번호 추가 (선택)</span>
            {showOptional ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showOptional && (
            <div className="space-y-3 border-t border-gray-100 dark:border-slate-700 pt-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">아이디</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">@</span>
                  <input type="text" value={username}
                    onChange={e => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                    className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 rounded-xl pl-7 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                    placeholder="영문, 숫자, _ 조합" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">전화번호</label>
                <input type="tel" value={phone}
                  onChange={e => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                  placeholder="01012345678 (숫자만)" maxLength={11} />
              </div>
            </div>
          )}

          <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
            이메일, 아이디, 전화번호 중 하나는 있어야 로그인 가능합니다
          </p>

          <button type="submit" disabled={isLoading}
            className="w-full text-white font-semibold rounded-xl py-3 transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: theme.primary }}>
            {isLoading ? '가입 중...' : '회원가입'}
          </button>
        </form>

        {/* 구분선 */}
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-gray-200 dark:bg-slate-600" />
          <span className="text-xs text-gray-400">또는</span>
          <div className="flex-1 h-px bg-gray-200 dark:bg-slate-600" />
        </div>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {}}
            text="signup_with"
            shape="rectangular"
            width="320"
            locale="ko"
          />
        </div>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="font-medium hover:underline" style={{ color: theme.primary }}>로그인</Link>
        </p>
      </div>
    </div>
  )
}
