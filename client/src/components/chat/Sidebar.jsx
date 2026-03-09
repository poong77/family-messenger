import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, Plus, Settings, Shield, X, Trash2, MessageCircle } from 'lucide-react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import useChatStore from '../../store/chatStore'
import useAuthStore from '../../store/authStore'
import useSettingsStore from '../../store/settingsStore'
import api from '../../services/api'

export default function Sidebar({ onClose }) {
  const { rooms, fetchRooms, currentRoom, setCurrentRoom, createRoom } = useChatStore()
  const { user, logout } = useAuthStore()
  const { getTheme } = useSettingsStore()
  const navigate = useNavigate()
  const theme = getTheme()

  const [showCreate, setShowCreate] = useState(false)
  const [roomName, setRoomName] = useState('')
  const [users, setUsers] = useState([])
  const [selectedUsers, setSelectedUsers] = useState([])
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => { fetchRooms() }, [])

  const handleCreateOpen = async () => {
    try {
      const res = await api.get('/rooms/users')
      setUsers(res.data.users)
    } catch {}
    setShowCreate(true)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!roomName.trim()) return
    const room = await createRoom(roomName.trim(), selectedUsers)
    if (room) {
      setCurrentRoom(room)
      setShowCreate(false)
      setRoomName('')
      setSelectedUsers([])
      onClose()
    }
  }

  const handleSelectRoom = (room) => {
    setCurrentRoom(room)
    onClose()
  }

  const handleDeleteRoom = async (roomId) => {
    try {
      await api.delete(`/rooms/${roomId}`)
      useChatStore.setState(s => ({
        rooms: s.rooms.filter(r => r.id !== roomId),
        currentRoom: s.currentRoom?.id === roomId ? null : s.currentRoom,
      }))
    } catch {}
    setDeleteConfirm(null)
  }

  const formatTime = (dateStr) => {
    if (!dateStr) return ''
    try { return format(new Date(dateStr), 'HH:mm', { locale: ko }) } catch { return '' }
  }

  const getLastMsg = (room) => {
    if (!room.last_message && !room.last_message_type) return '메시지 없음'
    if (room.last_message_type === 'IMAGE') return '📷 사진'
    if (room.last_message_type === 'VIDEO') return '🎥 동영상'
    if (room.last_message_type === 'FILE') return '📎 파일'
    return room.last_message || '메시지 없음'
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700">
      {/* 헤더 */}
      <div className="px-4 py-4 border-b border-gray-100 dark:border-slate-700" style={{ background: theme.light }}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm shadow"
              style={{ background: theme.primary }}
            >
              {user?.avatar ? (
                <img src={user.avatar} className="w-full h-full rounded-full object-cover" alt="" />
              ) : user?.name?.[0] || '?'}
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{user?.name}</p>
              <p className="text-xs text-gray-400">{user?.role === 'admin' ? '👑 관리자' : '가족'}</p>
            </div>
          </div>
          {/* 모바일 닫기 */}
          <button onClick={onClose} className="md:hidden p-1.5 text-gray-400 hover:text-gray-600 rounded-lg">
            <X size={18} />
          </button>
        </div>

        <div className="flex gap-1">
          <button onClick={handleCreateOpen} title="새 채팅방"
            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium text-white shadow transition-opacity hover:opacity-90"
            style={{ background: theme.primary }}>
            <Plus size={14} /> 새 채팅방
          </button>
          <button onClick={() => { navigate('/settings'); onClose() }} title="설정"
            className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg">
            <Settings size={18} />
          </button>
          {user?.role === 'admin' && (
            <button onClick={() => { navigate('/admin'); onClose() }} title="관리자"
              className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg">
              <Shield size={18} />
            </button>
          )}
          <button onClick={logout} title="로그아웃"
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* 채팅방 목록 */}
      <div className="flex-1 overflow-y-auto">
        {rooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm gap-2">
            <MessageCircle size={32} className="opacity-40" />
            <p>채팅방이 없습니다</p>
          </div>
        ) : (
          rooms.map((room) => (
            <div key={room.id} className="group relative">
              <button
                onClick={() => handleSelectRoom(room)}
                className={`w-full flex items-center gap-3 px-4 py-3 transition-colors text-left
                  hover:bg-gray-50 dark:hover:bg-slate-700
                  ${currentRoom?.id === room.id ? 'border-r-2' : ''}`}
                style={currentRoom?.id === room.id
                  ? { background: theme.light, borderColor: theme.primary }
                  : {}}
              >
                <div className="w-11 h-11 rounded-full flex items-center justify-center text-xl flex-shrink-0 shadow-sm"
                  style={{ background: theme.light }}>
                  {room.is_group ? '👨‍👩‍👧‍👦' : '💬'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{room.name}</p>
                    <span className="text-xs text-gray-400 flex-shrink-0 ml-1">{formatTime(room.last_message_at)}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">{getLastMsg(room)}</p>
                </div>
              </button>

              {/* 삭제 버튼 */}
              <button
                onClick={() => setDeleteConfirm(room)}
                className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100
                  p-1.5 text-gray-300 hover:text-red-500 transition-all rounded"
                title="채팅방 삭제"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* 채팅방 삭제 확인 모달 */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-6 w-full max-w-xs">
            <p className="text-center font-semibold text-gray-800 dark:text-gray-100 mb-1">채팅방 삭제</p>
            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-5">
              <span className="font-medium text-gray-700 dark:text-gray-200">"{deleteConfirm.name}"</span>을 삭제할까요?<br />
              모든 메시지가 삭제됩니다.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 border border-gray-200 dark:border-slate-600 rounded-xl py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700">
                취소
              </button>
              <button onClick={() => handleDeleteRoom(deleteConfirm.id)}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-xl py-2 text-sm font-medium">
                삭제
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 채팅방 만들기 모달 */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">새 채팅방 만들기</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">채팅방 이름</label>
                <input type="text" value={roomName} onChange={(e) => setRoomName(e.target.value)} required
                  className="w-full border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2"
                  style={{ '--tw-ring-color': theme.primary }} placeholder="예: 가족 공지방" />
              </div>
              {users.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">초대할 가족</label>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {users.map((u) => (
                      <label key={u.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg px-2 py-1.5">
                        <input type="checkbox" checked={selectedUsers.includes(u.id)}
                          onChange={() => setSelectedUsers(prev => prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id])} />
                        <span className="text-sm text-gray-700 dark:text-gray-200">{u.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => { setShowCreate(false); setRoomName(''); setSelectedUsers([]) }}
                  className="flex-1 border border-gray-300 dark:border-slate-600 rounded-xl py-2 text-sm text-gray-600 dark:text-gray-300">취소</button>
                <button type="submit" className="flex-1 text-white rounded-xl py-2 text-sm font-medium"
                  style={{ background: theme.primary }}>만들기</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
