import React, { useState } from 'react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Download } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import useSettingsStore from '../../store/settingsStore'

const QUICK_EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '👏', '🎉', '🔥']

export default function MessageBubble({ message, isMine, onReact }) {
  const [showPicker, setShowPicker] = useState(false)
  const user = useAuthStore((s) => s.user)
  const { getTheme } = useSettingsStore()
  const theme = getTheme()
  const reactions = message.reactions || []
  const time = format(new Date(message.created_at), 'HH:mm', { locale: ko })

  const renderContent = () => {
    if (message.type === 'IMAGE') {
      return (
        <div className="max-w-[220px] sm:max-w-xs">
          <img src={message.file_url} alt={message.file_name}
            className="rounded-xl max-w-full cursor-pointer"
            onClick={() => window.open(message.file_url, '_blank')} />
          {message.content && <p className="mt-1 text-sm">{message.content}</p>}
        </div>
      )
    }
    if (message.type === 'VIDEO') {
      return (
        <div className="max-w-[220px] sm:max-w-xs">
          <video src={message.file_url} controls className="rounded-xl max-w-full" />
        </div>
      )
    }
    if (message.type === 'FILE') {
      const sizeKB = message.file_size ? Math.round(message.file_size / 1024) : 0
      return (
        <a href={message.file_url} download={message.file_name}
          className="flex items-center gap-2 max-w-[200px] sm:max-w-xs bg-white/20 rounded-xl px-3 py-2 hover:bg-white/30 transition-colors">
          <Download size={16} className="flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{message.file_name}</p>
            <p className="text-xs opacity-70">{sizeKB} KB</p>
          </div>
        </a>
      )
    }
    return <p className="text-sm whitespace-pre-wrap break-words max-w-[220px] sm:max-w-xs">{message.content}</p>
  }

  return (
    <div className={`flex items-end gap-1.5 mb-3 group ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
      {!isMine && (
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mb-1 overflow-hidden"
          style={{ background: theme.light, color: theme.primary }}>
          {message.sender_avatar
            ? <img src={message.sender_avatar} className="w-full h-full object-cover" alt="" />
            : message.sender_name?.[0] || '?'}
        </div>
      )}

      <div className={`flex flex-col max-w-[75%] ${isMine ? 'items-end' : 'items-start'}`}>
        {!isMine && (
          <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 ml-1">{message.sender_name}</span>
        )}

        <div className={`flex items-end gap-1 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
          {/* 이모지 반응 버튼 */}
          <div className="relative flex-shrink-0">
            <button
              onClick={() => setShowPicker(v => !v)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-base leading-none select-none p-1 text-gray-400 hover:text-yellow-500"
              title="반응"
            >😊</button>
            {showPicker && (
              <div className={`absolute bottom-8 z-50 bg-white dark:bg-slate-700 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-600 px-2 py-1.5 flex gap-1 ${isMine ? 'right-0' : 'left-0'}`}>
                {QUICK_EMOJIS.map(emoji => (
                  <button key={emoji} onClick={() => { onReact(message.id, emoji); setShowPicker(false) }}
                    className="text-xl hover:scale-125 transition-transform leading-none p-0.5">
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 말풍선 */}
          <div className={`rounded-2xl px-3 py-2 shadow-sm ${isMine ? 'rounded-br-sm text-white' : 'rounded-bl-sm bg-white dark:bg-slate-700 text-gray-800 dark:text-gray-100'}`}
            style={isMine ? { background: theme.bubble } : {}}>
            {renderContent()}
          </div>

          <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0 mb-0.5">{time}</span>
        </div>

        {/* 이모지 반응 표시 */}
        {reactions.length > 0 && (
          <div className={`flex flex-wrap gap-1 mt-1 ${isMine ? 'justify-end mr-6' : 'ml-9'}`}>
            {reactions.map(r => {
              const isMe = r.users?.split(',').includes(user?.name)
              return (
                <button key={r.emoji} onClick={() => onReact(message.id, r.emoji)} title={r.users}
                  className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs border transition-colors ${
                    isMe ? 'border-2 text-white' : 'bg-white dark:bg-slate-700 border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300'
                  }`}
                  style={isMe ? { background: theme.primary, borderColor: theme.primary } : {}}>
                  <span>{r.emoji}</span><span className="font-medium">{r.count}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
