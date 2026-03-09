import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Camera, Moon, Sun, Check } from 'lucide-react'
import useAuthStore from '../store/authStore'
import useSettingsStore, { THEMES, FONTS } from '../store/settingsStore'
import api from '../services/api'
import { compressImage } from '../utils/imageCompressor'

const TAB = { PROFILE: 'profile', THEME: 'theme', FONT: 'font' }

export default function SettingsPage() {
  const navigate = useNavigate()
  const { user, updateProfile, error, clearError } = useAuthStore()
  const { themeId, fontId, darkMode, setTheme, setFont, toggleDarkMode, getTheme } = useSettingsStore()
  const theme = getTheme()

  const [tab, setTab] = useState(TAB.PROFILE)
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [username, setUsername] = useState(user?.username || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [birthDate, setBirthDate] = useState(user?.birth_date || '')
  const [birthHour, setBirthHour] = useState(user?.birth_hour != null && user?.birth_hour >= 0 ? String(user.birth_hour) : '')
  const [mbti, setMbti] = useState(user?.mbti || '')
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [sajuLoading, setSajuLoading] = useState(false)
  const fileInputRef = useRef(null)

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    try {
      const fileToUpload = await compressImage(file)
      formData.append('file', fileToUpload)
      const res = await api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setAvatarPreview(res.data.fileUrl)
    } catch { alert('이미지 업로드 실패') }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    clearError()
    if (password && password !== confirm) return alert('비밀번호가 일치하지 않습니다')
    setSaving(true)
    const data = {
      name,
      email,
      username: username || undefined,
      phone: phone || undefined,
      avatar: avatarPreview,
      birth_date: birthDate || undefined,
      birth_hour: birthHour !== '' ? parseInt(birthHour) : -1,
      mbti: mbti || undefined,
    }
    if (password) data.password = password
    const ok = await updateProfile(data)
    setSaving(false)
    if (ok) { setSaved(true); setTimeout(() => setSaved(false), 2000) }
  }

  const handleSajuTrigger = async () => {
    setSajuLoading(true)
    try {
      const res = await api.post('/saju/trigger')
      alert(res.data.message || '사주 분석을 시작합니다!')
    } catch {
      alert('사주 분석 요청 실패')
    } finally {
      setSajuLoading(false)
    }
  }

  const tabs = [
    { id: TAB.PROFILE, label: '프로필' },
    { id: TAB.THEME, label: '테마/색상' },
    { id: TAB.FONT, label: '글씨체' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      {/* 헤더 */}
      <div className="sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100">설정</h1>
        <div className="ml-auto">
          <button onClick={toggleDarkMode}
            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors">
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </div>

      {/* 탭 */}
      <div className="flex border-b border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${
              tab === t.id ? 'border-current' : 'border-transparent text-gray-500 dark:text-gray-400'
            }`}
            style={tab === t.id ? { color: theme.primary } : {}}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-w-lg mx-auto p-4">
        {/* ─── 프로필 탭 ─── */}
        {tab === TAB.PROFILE && (
          <form onSubmit={handleSaveProfile} className="space-y-5">
            {/* 아바타 */}
            <div className="flex flex-col items-center py-4">
              <div className="relative">
                <div className="w-24 h-24 rounded-full overflow-hidden shadow-lg"
                  style={{ background: theme.light }}>
                  {avatarPreview ? (
                    <img src={avatarPreview} className="w-full h-full object-cover" alt="프로필" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl font-bold"
                      style={{ color: theme.primary }}>
                      {user?.name?.[0] || '?'}
                    </div>
                  )}
                </div>
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full text-white flex items-center justify-center shadow-lg"
                  style={{ background: theme.primary }}>
                  <Camera size={14} />
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">프로필 사진 변경</p>
            </div>

            {error && <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl px-4 py-3 text-sm">{error}</div>}

            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm divide-y divide-gray-100 dark:divide-slate-700">
              {[
                { label: '이름', value: name, onChange: setName, type: 'text', placeholder: '이름 입력' },
                { label: '이메일', value: email, onChange: setEmail, type: 'email', placeholder: 'example@gmail.com' },
                { label: '아이디', value: username, onChange: (v) => setUsername(v.replace(/[^a-zA-Z0-9_]/g, '')), type: 'text', placeholder: '영문,숫자,_ 조합' },
                { label: '전화번호', value: phone, onChange: (v) => setPhone(v.replace(/[^0-9]/g, '')), type: 'tel', placeholder: '01012345678' },
                { label: '새 비밀번호', value: password, onChange: setPassword, type: 'password', placeholder: '변경 시에만 입력' },
                { label: '비밀번호 확인', value: confirm, onChange: setConfirm, type: 'password', placeholder: '비밀번호 재입력' },
              ].map(f => (
                <div key={f.label} className="flex items-center px-4 py-3 gap-3">
                  <label className="text-sm text-gray-500 dark:text-gray-400 w-24 flex-shrink-0">{f.label}</label>
                  <input type={f.type} value={f.value} onChange={e => f.onChange(e.target.value)}
                    placeholder={f.placeholder}
                    className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none" />
                </div>
              ))}

              {/* 생년월일 */}
              <div className="flex items-center px-4 py-3 gap-3">
                <label className="text-sm text-gray-500 dark:text-gray-400 w-24 flex-shrink-0">생년월일</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={e => setBirthDate(e.target.value)}
                  className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none"
                />
              </div>

              {/* 출생시각 */}
              <div className="flex items-center px-4 py-3 gap-3">
                <label className="text-sm text-gray-500 dark:text-gray-400 w-24 flex-shrink-0">출생시각</label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={birthHour}
                  onChange={e => setBirthHour(e.target.value)}
                  placeholder="0-23 (모르면 비워두세요)"
                  className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none"
                />
              </div>

              {/* MBTI */}
              <div className="flex items-center px-4 py-3 gap-3">
                <label className="text-sm text-gray-500 dark:text-gray-400 w-24 flex-shrink-0">MBTI</label>
                <input
                  type="text"
                  maxLength={4}
                  value={mbti}
                  onChange={e => setMbti(e.target.value.toUpperCase())}
                  placeholder="MBTI (예: INFP)"
                  className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm px-4 py-3">
              <p className="text-xs text-gray-400 dark:text-gray-500">회원 고유번호 (변경 불가)</p>
              <p className="text-sm font-medium font-mono text-gray-700 dark:text-gray-300 mt-1">{user?.uid || 'FM' + String(user?.id || 0).padStart(6, '0')}</p>
            </div>

            <button type="submit" disabled={saving}
              className="w-full py-3 rounded-2xl text-white font-semibold shadow transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: theme.primary }}>
              {saved ? <><Check size={18} /> 저장됐습니다!</> : saving ? '저장 중...' : '프로필 저장'}
            </button>

            {/* 사주 분석 버튼 */}
            <button
              type="button"
              onClick={handleSajuTrigger}
              disabled={sajuLoading}
              className="w-full py-3 rounded-2xl font-semibold shadow transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 bg-purple-600 text-white">
              {sajuLoading ? '분석 중...' : '🔮 사주 분석 요청'}
            </button>
          </form>
        )}

        {/* ─── 테마/색상 탭 ─── */}
        {tab === TAB.THEME && (
          <div className="space-y-3">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">10가지 테마 색상 중 선택하세요</p>
            <div className="grid grid-cols-2 gap-3">
              {THEMES.map(t => (
                <button key={t.id} onClick={() => setTheme(t.id)}
                  className={`relative rounded-2xl p-4 text-left transition-all shadow-sm border-2 ${
                    themeId === t.id ? 'border-current shadow-md scale-[1.02]' : 'border-transparent bg-white dark:bg-slate-800'
                  }`}
                  style={themeId === t.id ? { borderColor: t.primary, background: t.light } : {}}>
                  {/* 미리보기 */}
                  <div className="flex gap-1.5 mb-3">
                    <div className="w-10 h-10 rounded-full flex-shrink-0" style={{ background: t.light }} />
                    <div className="space-y-1 flex-1">
                      <div className="h-3 rounded-full" style={{ background: t.light }} />
                      <div className="h-3 rounded-full w-3/4 ml-auto" style={{ background: t.primary, opacity: 0.8 }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{t.name}</span>
                    {themeId === t.id && (
                      <div className="w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: t.primary }}>
                        <Check size={12} />
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ─── 글씨체 탭 ─── */}
        {tab === TAB.FONT && (
          <div className="space-y-2">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">메신저 전체에 적용되는 글씨체를 선택하세요</p>
            {FONTS.map(f => (
              <button key={f.id} onClick={() => setFont(f.id)}
                className={`w-full flex items-center justify-between px-4 py-4 rounded-2xl text-left transition-all border-2 ${
                  fontId === f.id ? 'border-current shadow-md' : 'border-transparent bg-white dark:bg-slate-800'
                }`}
                style={fontId === f.id ? { borderColor: theme.primary, background: theme.light } : {}}>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{f.name}</p>
                  <p className="text-lg text-gray-800 dark:text-gray-100" style={{ fontFamily: f.family }}>
                    가족과 함께하는 메신저 💕
                  </p>
                </div>
                {fontId === f.id && (
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white flex-shrink-0"
                    style={{ background: theme.primary }}>
                    <Check size={13} />
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
