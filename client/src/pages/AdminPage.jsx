import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Trash2, Link, Shield, User, Copy, Check, RefreshCw, Pencil, X } from 'lucide-react'
import api from '../services/api'
import useSettingsStore from '../store/settingsStore'
import useAuthStore from '../store/authStore'

export default function AdminPage() {
  const navigate = useNavigate()
  const { getTheme } = useSettingsStore()
  const theme = getTheme()
  const currentUser = useAuthStore(s => s.user)

  const [users, setUsers] = useState([])
  const [invites, setInvites] = useState([])
  const [tab, setTab] = useState('users')
  const [loading, setLoading] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [copiedId, setCopiedId] = useState(null)

  // Edit modal state
  const [editingUser, setEditingUser] = useState(null)
  const [editForm, setEditForm] = useState({
    name: '', email: '', username: '', phone: '', role: 'user',
    birth_date: '', birth_hour: '', mbti: '', password: '',
  })
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState('')

  const fetchData = async () => {
    setLoading(true)
    try {
      const [uRes, iRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/invites'),
      ])
      setUsers(uRes.data.users)
      setInvites(iRes.data.invites)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [])

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`)
      setUsers(prev => prev.filter(u => u.id !== id))
    } catch (e) { alert(e.response?.data?.error || '삭제 실패') }
    setDeleteConfirm(null)
  }

  const handleToggleRole = async (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin'
    try {
      const res = await api.patch(`/admin/users/${user.id}/role`, { role: newRole })
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role: res.data.user.role } : u))
    } catch {}
  }

  const openEditModal = (user) => {
    setEditingUser(user)
    setEditError('')
    setEditForm({
      name: user.name || '',
      email: user.email || '',
      username: user.username || '',
      phone: user.phone || '',
      role: user.role || 'user',
      birth_date: user.birth_date || '',
      birth_hour: user.birth_hour != null && user.birth_hour >= 0 ? String(user.birth_hour) : '',
      mbti: user.mbti || '',
      password: '',
    })
  }

  const handleEditSave = async () => {
    setEditSaving(true)
    setEditError('')
    try {
      const payload = {
        name: editForm.name,
        email: editForm.email || undefined,
        username: editForm.username || undefined,
        phone: editForm.phone || undefined,
        role: editForm.role,
        birth_date: editForm.birth_date || undefined,
        birth_hour: editForm.birth_hour !== '' ? parseInt(editForm.birth_hour) : -1,
        mbti: editForm.mbti || undefined,
      }
      if (editForm.password) payload.password = editForm.password
      const res = await api.put(`/admin/users/${editingUser.id}`, payload)
      setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...res.data.user } : u))
      setEditingUser(null)
    } catch (e) {
      setEditError(e.response?.data?.error || '저장 실패')
    } finally {
      setEditSaving(false)
    }
  }

  const handleCreateInvite = async () => {
    try {
      const res = await api.post('/admin/invites')
      setInvites(prev => [{ ...res.data, creator_name: currentUser?.name, used: 0 }, ...prev])
      await handleCopy(res.data.inviteUrl, 'new')
    } catch { alert('초대 링크 생성 실패') }
  }

  const handleCopy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {}
  }

  const formatDate = (d) => {
    if (!d) return ''
    try { return new Date(d).toLocaleDateString('ko-KR') } catch { return d }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      {/* 헤더 */}
      <div className="sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
          <Shield size={18} style={{ color: theme.primary }} /> 관리자 페이지
        </h1>
        <button onClick={fetchData} className="ml-auto p-2 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* 탭 */}
      <div className="flex bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
        {[{ id: 'users', label: `계정 관리 (${users.length})` }, { id: 'invites', label: '초대 관리' }].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id ? 'border-current' : 'border-transparent text-gray-500 dark:text-gray-400'
            }`}
            style={tab === t.id ? { color: theme.primary } : {}}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-w-2xl mx-auto p-4">
        {loading ? (
          <div className="text-center py-12 text-gray-400">불러오는 중...</div>
        ) : tab === 'users' ? (
          /* ─── 계정 관리 ─── */
          <div className="space-y-2">
            {users.map(u => (
              <div key={u.id} className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-4 flex items-center gap-3">
                <div className="w-11 h-11 rounded-full flex items-center justify-center text-lg font-bold flex-shrink-0 overflow-hidden"
                  style={{ background: theme.light, color: theme.primary }}>
                  {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" alt="" /> : u.name?.[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-medium text-gray-800 dark:text-gray-100 truncate">{u.name}</p>
                    {u.role === 'admin' && (
                      <span className="text-xs px-1.5 py-0.5 rounded-full text-white font-medium flex-shrink-0"
                        style={{ background: theme.primary }}>👑 관리자</span>
                    )}
                    {u.id === currentUser?.id && (
                      <span className="text-xs text-gray-400 flex-shrink-0">(나)</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{u.email}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">가입일: {formatDate(u.created_at)}</p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {/* Edit button always shown */}
                  <button onClick={() => openEditModal(u)} title="편집"
                    className="p-2 rounded-xl text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                    <Pencil size={16} />
                  </button>
                  {u.id !== currentUser?.id && (
                    <>
                      <button onClick={() => handleToggleRole(u)} title={u.role === 'admin' ? '관리자 해제' : '관리자 지정'}
                        className="p-2 rounded-xl text-gray-400 hover:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 transition-colors">
                        {u.role === 'admin' ? <User size={16} /> : <Shield size={16} />}
                      </button>
                      <button onClick={() => setDeleteConfirm(u)} title="계정 삭제"
                        className="p-2 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* ─── 초대 관리 ─── */
          <div className="space-y-4">
            <button onClick={handleCreateInvite}
              className="w-full py-3 rounded-2xl text-white font-semibold flex items-center justify-center gap-2 shadow transition-opacity hover:opacity-90"
              style={{ background: theme.primary }}>
              <Link size={18} /> 초대 링크 생성 (7일 유효)
            </button>

            <div className="space-y-2">
              {invites.map((inv, i) => {
                const inviteUrl = `${window.location.origin}/register?invite=${inv.token}`
                const isExpired = new Date(inv.expires_at) < new Date()
                return (
                  <div key={inv.id || i}
                    className={`bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-4 ${inv.used || isExpired ? 'opacity-60' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          inv.used ? 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                          : isExpired ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                          : 'text-white'
                        }`}
                          style={!inv.used && !isExpired ? { background: theme.primary } : {}}>
                          {inv.used ? '사용됨' : isExpired ? '만료됨' : '사용 가능'}
                        </span>
                        <span className="text-xs text-gray-400">만든이: {inv.creator_name}</span>
                      </div>
                      <span className="text-xs text-gray-400">만료: {formatDate(inv.expires_at)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-mono truncate flex-1 bg-gray-50 dark:bg-slate-700 rounded-lg px-2 py-1.5">
                        {inviteUrl}
                      </p>
                      <button onClick={() => handleCopy(inviteUrl, inv.id || inv.token)}
                        disabled={inv.used || isExpired}
                        className="p-2 rounded-xl text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors disabled:opacity-40 flex-shrink-0">
                        {copiedId === (inv.id || inv.token) ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                      </button>
                    </div>
                    {inv.used_by_name && (
                      <p className="text-xs text-gray-400 mt-1">사용자: {inv.used_by_name}</p>
                    )}
                  </div>
                )
              })}
              {invites.length === 0 && (
                <p className="text-center text-gray-400 dark:text-gray-500 py-8">생성된 초대 링크가 없습니다</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 계정 삭제 확인 */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-6 w-full max-w-xs">
            <p className="text-center font-semibold text-gray-800 dark:text-gray-100 mb-1">계정 삭제</p>
            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-5">
              <span className="font-medium text-gray-700 dark:text-gray-200">{deleteConfirm.name}</span>의 계정을 삭제할까요?
            </p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 border border-gray-200 dark:border-slate-600 rounded-xl py-2 text-sm text-gray-600 dark:text-gray-300">취소</button>
              <button onClick={() => handleDelete(deleteConfirm.id)}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-xl py-2 text-sm font-medium">삭제</button>
            </div>
          </div>
        </div>
      )}

      {/* 유저 편집 모달 */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-6 w-full max-w-sm my-4">
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold text-gray-800 dark:text-gray-100">유저 편집</p>
              <button onClick={() => setEditingUser(null)} className="p-1 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700">
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div className="mb-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl px-3 py-2 text-sm">
                {editError}
              </div>
            )}

            <div className="space-y-3">
              {[
                { label: '이름', key: 'name', type: 'text', placeholder: '이름' },
                { label: '이메일', key: 'email', type: 'email', placeholder: 'example@gmail.com' },
                { label: '아이디', key: 'username', type: 'text', placeholder: '영문,숫자,_' },
                { label: '전화번호', key: 'phone', type: 'tel', placeholder: '01012345678' },
              ].map(f => (
                <div key={f.key} className="flex items-center gap-3 border-b border-gray-100 dark:border-slate-700 pb-2">
                  <label className="text-sm text-gray-500 dark:text-gray-400 w-20 flex-shrink-0">{f.label}</label>
                  <input
                    type={f.type}
                    value={editForm[f.key]}
                    onChange={e => setEditForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none"
                  />
                </div>
              ))}

              {/* Role selector */}
              <div className="flex items-center gap-3 border-b border-gray-100 dark:border-slate-700 pb-2">
                <label className="text-sm text-gray-500 dark:text-gray-400 w-20 flex-shrink-0">역할</label>
                <select
                  value={editForm.role}
                  onChange={e => setEditForm(prev => ({ ...prev, role: e.target.value }))}
                  className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 focus:outline-none">
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </div>

              {/* Birth date */}
              <div className="flex items-center gap-3 border-b border-gray-100 dark:border-slate-700 pb-2">
                <label className="text-sm text-gray-500 dark:text-gray-400 w-20 flex-shrink-0">생년월일</label>
                <input
                  type="date"
                  value={editForm.birth_date}
                  onChange={e => setEditForm(prev => ({ ...prev, birth_date: e.target.value }))}
                  className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 focus:outline-none"
                />
              </div>

              {/* Birth hour */}
              <div className="flex items-center gap-3 border-b border-gray-100 dark:border-slate-700 pb-2">
                <label className="text-sm text-gray-500 dark:text-gray-400 w-20 flex-shrink-0">출생시각</label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={editForm.birth_hour}
                  onChange={e => setEditForm(prev => ({ ...prev, birth_hour: e.target.value }))}
                  placeholder="0-23 (모르면 비워두세요)"
                  className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none"
                />
              </div>

              {/* MBTI */}
              <div className="flex items-center gap-3 border-b border-gray-100 dark:border-slate-700 pb-2">
                <label className="text-sm text-gray-500 dark:text-gray-400 w-20 flex-shrink-0">MBTI</label>
                <input
                  type="text"
                  maxLength={4}
                  value={editForm.mbti}
                  onChange={e => setEditForm(prev => ({ ...prev, mbti: e.target.value.toUpperCase() }))}
                  placeholder="예: INFP"
                  className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none"
                />
              </div>

              {/* Password */}
              <div className="flex items-center gap-3 border-b border-gray-100 dark:border-slate-700 pb-2">
                <label className="text-sm text-gray-500 dark:text-gray-400 w-20 flex-shrink-0">비밀번호</label>
                <input
                  type="password"
                  value={editForm.password}
                  onChange={e => setEditForm(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="새 비밀번호 (비워두면 변경 안 함)"
                  className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-5">
              <button onClick={() => setEditingUser(null)}
                className="flex-1 border border-gray-200 dark:border-slate-600 rounded-xl py-2 text-sm text-gray-600 dark:text-gray-300">취소</button>
              <button onClick={handleEditSave} disabled={editSaving}
                className="flex-1 text-white rounded-xl py-2 text-sm font-medium disabled:opacity-50"
                style={{ background: theme.primary }}>
                {editSaving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
