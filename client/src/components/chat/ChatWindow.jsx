import React, { useEffect, useRef } from 'react'
import { Menu } from 'lucide-react'
import useChatStore from '../../store/chatStore'
import useAuthStore from '../../store/authStore'
import useSettingsStore from '../../store/settingsStore'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import { useSocket } from '../../hooks/useSocket'

export default function ChatWindow({ onMenuToggle }) {
  const { currentRoom, messages, typingUsers } = useChatStore()
  const user = useAuthStore((s) => s.user)
  const { getTheme } = useSettingsStore()
  const theme = getTheme()
  const { joinRoom, sendMessage, sendTyping, toggleReaction } = useSocket()
  const bottomRef = useRef(null)

  useEffect(() => {
    if (currentRoom) joinRoom(currentRoom.id)
  }, [currentRoom?.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (!currentRoom) {
    return (
      <div className="flex-1 flex flex-col">
        {/* 모바일 헤더 (방 미선택 시) */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 md:hidden">
          <button onClick={onMenuToggle} className="p-1.5 text-gray-500 dark:text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700">
            <Menu size={22} />
          </button>
          <span className="font-semibold text-gray-700 dark:text-gray-200">가족 메신저</span>
        </div>
        <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-slate-900">
          <div className="text-center text-gray-400 dark:text-gray-500 px-4">
            <div className="text-6xl mb-4">💬</div>
            <p className="text-lg font-medium">채팅방을 선택하세요</p>
            <p className="text-sm mt-1">왼쪽 메뉴에서 채팅방을 선택하세요</p>
          </div>
        </div>
      </div>
    )
  }

  const typingList = Object.values(typingUsers)

  return (
    <div className="flex flex-col h-full">
      {/* 헤더 */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex-shrink-0">
        <button onClick={onMenuToggle}
          className="md:hidden p-1.5 text-gray-500 dark:text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700">
          <Menu size={22} />
        </button>
        <div className="w-9 h-9 rounded-full flex items-center justify-center text-lg flex-shrink-0"
          style={{ background: theme.light }}>
          {currentRoom.is_group ? '👨‍👩‍👧‍👦' : '💬'}
        </div>
        <div className="min-w-0">
          <h2 className="font-semibold text-gray-800 dark:text-gray-100 truncate">{currentRoom.name}</h2>
        </div>
      </div>

      {/* 메시지 영역 */}
      <div className="flex-1 overflow-y-auto px-3 py-4" style={{ background: theme.chat }}>
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isMine={msg.sender_id === user?.id}
            onReact={toggleReaction}
          />
        ))}

        {typingList.length > 0 && (
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-white dark:bg-slate-700 rounded-2xl rounded-bl-sm px-3 py-2 shadow-sm">
              <p className="text-xs text-gray-500 dark:text-gray-400">{typingList.join(', ')}님이 입력 중...</p>
              <div className="flex gap-1 mt-1">
                {[0, 150, 300].map(d => (
                  <span key={d} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* 입력창 */}
      <MessageInput
        onSend={(content, type, fileUrl, fileName, fileSize) =>
          sendMessage(currentRoom.id, content, type, fileUrl, fileName, fileSize)}
        onTyping={(isTyping) => sendTyping(currentRoom.id, isTyping)}
      />
    </div>
  )
}
